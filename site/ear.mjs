// 폰 마이크에서 바닥으로 울리는 낮은 소리(30~200Hz)의 크기를 20ms마다 꺼낸다. 재는 쪽과 아랫집에서 듣는 쪽이 함께 쓴다.
// 아이폰은 음성 안내와 마이크를 함께 쓰면 소리 처리를 멈춘다. 그래서 말을 다 한 뒤에 connect()로 새로 잇고, 재는 동안에는 삐 소리만 낸다.
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const within = (p, ms, name) => Promise.race([p, wait(ms).then(() => { throw Object.assign(new Error(name), { name }); })]);

// 소리로 안내한다. 폰이 바닥에 있어서 화면을 볼 수 없다
export function speak(text) {
  return new Promise((ok) => {
    if (!('speechSynthesis' in window)) return setTimeout(ok, 1500);
    const u = new SpeechSynthesisUtterance(text); u.lang = 'ko-KR'; u.rate = 1.08;
    const cap = setTimeout(ok, 2500 + text.length * 230); // 아이폰은 끝났다는 신호를 빠뜨리기도 한다
    u.onend = u.onerror = () => { clearTimeout(cap); setTimeout(ok, 250); };
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  });
}

export class Ear {
  audio = null; mic = null; feed = null; lock = null;
  got = 0; lost = 0; loud = 0; // 들어온 값, 끊긴 값, 너무 커서 잘린 값
  evened = false; where = '시작';
  constructor(take, note = () => {}) { this.take = take; this.note = note; }

  // 단추를 누른 그 순간에 불러야 소리와 음성이 열린다
  async open() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no-mic-api'), { name: 'no-mic-api' });
    try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch { /* 없는 브라우저 */ }
    this.audio?.close?.().catch(() => {}); this.audio = new (window.AudioContext ?? window.webkitAudioContext)(); this.audio.resume();
    try { speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch { /* 음성 없음 */ }
    await this.ask();
    navigator.wakeLock?.request('screen').then((l) => { this.lock = l; }).catch(() => {});
  }
  async ask() {
    this.mic?.getTracks().forEach((t) => t.stop());
    this.mic = await within(navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }), 30000, 'mic-timeout');
    this.evened = this.mic.getAudioTracks()[0].getSettings?.().autoGainControl === true;
  }
  wire() {
    this.unplug(); const { audio } = this;
    const src = audio.createMediaStreamSource(this.mic), raw = audio.createAnalyser(), low = audio.createAnalyser();
    const hp = audio.createBiquadFilter(), lp = audio.createBiquadFilter(), lp2 = audio.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 30; lp.type = lp2.type = 'lowpass'; lp.frequency.value = lp2.frequency.value = 200;
    raw.fftSize = low.fftSize = 2048; src.connect(raw); src.connect(hp).connect(lp).connect(lp2).connect(low);
    const mute = audio.createGain(); mute.gain.value = 0; low.connect(mute); raw.connect(mute); mute.connect(audio.destination); // 사파리는 출력까지 이어져야 계산한다
    const a = new Float32Array(2048), r = new Float32Array(2048); let same = 0, n = 0;
    this.feed = setInterval(() => {
      low.getFloatTimeDomainData(a); raw.getFloatTimeDomainData(r);
      let e = 0, top = 0; for (let i = 0; i < 2048; i++) { e += a[i] * a[i]; if (Math.abs(r[i]) > top) top = Math.abs(r[i]); }
      // 값이 없거나 0.5초 넘게 똑같으면 소리가 끊긴 것이다
      const now = r[0] + r[700] + r[2047]; n = now === same ? n + 1 : 0; same = now;
      if (!top || n > 25) { this.lost++; return; } this.got++;
      if (top > 0.985) this.loud++;
      this.take(Math.sqrt(e / 2048));
    }, 20);
  }
  // 말이 끝난 뒤에 부른다. 소리가 들어오지 않으면 두 번 더 새로 잇는다
  async connect() {
    for (let i = 1; i <= 3; i++) {
      this.where = `연결 ${i}번째`;
      try {
        if (i > 1) { this.note(`마이크를 다시 잇는 중입니다 (${i}/3)`); this.audio?.close?.().catch(() => {}); this.audio = null; await this.ask(); }
        this.audio ??= new (window.AudioContext ?? window.webkitAudioContext)();
        if (this.audio.state !== 'running') await Promise.race([this.audio.resume(), wait(1000)]);
        this.fresh(); this.wire(); await wait(900);
        if (this.got >= 12) return true;
      } catch (e) { this.where += ` ${e.name}`; }
      this.unplug();
    }
    return false;
  }
  fresh() { this.got = this.lost = this.loud = 0; }
  get cut() { return this.lost > this.got; }
  beep(n = 1, f = 880) {
    const { audio } = this; if (!audio) return;
    for (let i = 0; i < n; i++) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.18; o.frequency.value = f; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.14); }
  }
  unplug() { clearInterval(this.feed); this.feed = null; }
  close() { this.unplug(); this.mic?.getTracks().forEach((t) => t.stop()); this.mic = null; this.lock?.release?.().catch(() => {}); this.lock = null; }
  report() { const t = this.mic?.getAudioTracks()[0]; return `상태 ${this.audio?.state ?? '없음'}, ${t?.readyState ?? '마이크 없음'}${t?.muted ? ', 막힘' : ''}, ${this.audio?.sampleRate ?? 0}Hz, ${this.where}`; }
}

// 마이크를 못 쓸 때 무엇을 하면 되는지
export function micHelp(e) {
  const inApp = /KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|Line\//i.test(navigator.userAgent);
  if (inApp) return '앱 안에서 연 창이라 마이크를 쓸 수 없습니다. 아래 단추로 크롬이나 사파리에서 열어 주세요.';
  if (e.name === 'no-mic-api') return '이 브라우저에서는 마이크를 쓸 수 없습니다. 크롬이나 사파리로 열어 주세요.';
  if (e.name === 'NotFoundError') return '이 기기에서 마이크를 찾지 못했습니다. 폰에서 열어 주세요.';
  return `마이크가 허용되지 않았습니다. 주소창 옆 사이트 설정에서 마이크를 허용하고 다시 눌러 주세요. (${e.name})`;
}
// 카카오톡은 바깥 브라우저로 여는 주소가 있고, 나머지 앱은 주소를 복사해 준다
export function openOutside() {
  if (/KAKAOTALK/i.test(navigator.userAgent)) { location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}`; return '바깥 브라우저로 여는 중입니다.'; }
  navigator.clipboard?.writeText(location.href); return '주소를 복사했습니다. 크롬이나 사파리에 붙여 넣어 주세요.';
}
