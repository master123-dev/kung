import { Meter, compare, times } from './meter.mjs';

const $ = (id) => document.getElementById(id);
const tool = document.querySelector('.tool');
if (tool) start();

function start() {
  const M = JSON.parse($('motions').textContent);
  const root = document.body.dataset.root;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WALK = 9000, MOVE = 11000;
  let motion = tool.dataset.motion, run = 0, meter = null, first = null, busy = false, practice = false, lock = null, audio = null;
  let env = 0, trail = new Array(180).fill(0), swing = 0, kick = 0;

  const store = { get() { try { return JSON.parse(localStorage.getItem('kung') ?? '[]'); } catch { return []; } }, put(v) { try { localStorage.setItem('kung', JSON.stringify(v.slice(-12))); } catch { /* 저장이 막힌 창 */ } } };
  const state = (s) => { tool.dataset.state = s; };
  const live = (s) => { $('live').textContent = s; };

  // --- 소리 안내: 폰이 바닥에 있어서 화면을 볼 수 없다
  function beep(n = 1, f = 880) { if (!audio) return; for (let i = 0; i < n; i++) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.18; o.frequency.value = f; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.14); } }
  function tell(s) {
    live(s);
    return new Promise((ok) => {
      if (!('speechSynthesis' in window) || practice) return setTimeout(ok, 1300);
      const u = new SpeechSynthesisUtterance(s); u.lang = 'ko-KR'; u.rate = 1.05;
      const cap = setTimeout(ok, 2500 + s.length * 230); // 아이폰은 끝났다는 신호를 빠뜨리기도 한다
      u.onend = u.onerror = () => { clearTimeout(cap); setTimeout(ok, 250); };
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    });
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // --- 마이크와 연습용 소리
  let feed = null, mic = null, unit = 0, loud = 0, evened = false;
  function take(v) {
    if (!meter) return;
    meter.push(performance.now(), v);
    const m = meter.floor && v > meter.gate ? (0.3 * v) / (unit || meter.floor * 12) : 0;
    env = Math.max(env * 0.86, Math.min(2, m)); if (m > 0.05) kick = Math.max(kick, Math.min(1, m / 1.2));
  }
  // 음성 안내와 마이크를 함께 쓰면 아이폰이 소리 처리를 멈춘다. 그래서 말을 다 한 뒤에 여기서 새로 잇고, 재는 동안에는 삐 소리만 쓴다
  let live0 = 0, dead = 0, where = '';
  const within = (p, ms, name) => Promise.race([p, wait(ms).then(() => { throw Object.assign(new Error(name), { name }); })]);
  const drop = () => { clearInterval(feed); feed = null; };
  async function ask() {
    mic?.getTracks().forEach((t) => t.stop());
    mic = await within(navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }), 30000, 'mic-timeout');
    evened = mic.getAudioTracks()[0].getSettings?.().autoGainControl === true;
  }
  function wire() {
    drop();
    const src = audio.createMediaStreamSource(mic), raw = audio.createAnalyser(), low = audio.createAnalyser();
    const hp = audio.createBiquadFilter(), lp = audio.createBiquadFilter(), lp2 = audio.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 30; lp.type = lp2.type = 'lowpass'; lp.frequency.value = lp2.frequency.value = 200;
    raw.fftSize = low.fftSize = 2048; src.connect(raw); src.connect(hp).connect(lp).connect(lp2).connect(low);
    const mute = audio.createGain(); mute.gain.value = 0; low.connect(mute); raw.connect(mute); mute.connect(audio.destination); // 사파리는 출력까지 이어져야 계산한다
    const a = new Float32Array(2048), r = new Float32Array(2048); let same = 0, n = 0;
    feed = setInterval(() => {
      low.getFloatTimeDomainData(a); raw.getFloatTimeDomainData(r);
      let e = 0, top = 0; for (let i = 0; i < 2048; i++) { e += a[i] * a[i]; if (Math.abs(r[i]) > top) top = Math.abs(r[i]); }
      // 값이 없거나 0.5초 넘게 똑같으면 소리가 끊긴 것이다
      const now = r[0] + r[700] + r[2047]; n = now === same ? n + 1 : 0; same = now;
      if (!top || n > 25) { dead++; return; } live0++;
      if (top > 0.985) loud++;
      take(Math.sqrt(e / 2048));
    }, 20);
  }
  const report = () => `상태 ${audio?.state ?? '없음'}, ${mic?.getAudioTracks()[0]?.readyState ?? '마이크 없음'}${mic?.getAudioTracks()[0]?.muted ? ', 막힘' : ''}, ${audio?.sampleRate ?? 0}Hz, ${where}`;
  async function connect() {
    for (let i = 1; i <= 3; i++) {
      where = `연결 ${i}번째`;
      try {
        if (i > 1) { live(`마이크를 다시 잇는 중입니다 (${i}/3)`); audio.close?.().catch(() => {}); audio = null; await ask(); }
        audio ??= new (window.AudioContext ?? window.webkitAudioContext)();
        if (audio.state !== 'running') await Promise.race([audio.resume(), wait(1000)]);
        live0 = dead = 0; wire(); await wait(900);
        if (live0 >= 12) return true;
      } catch (e) { where += ` ${e.name}`; }
      drop();
    }
    return false;
  }
  let thump = 0;
  const soft = { run: 1, pedal: 0.35, drop: 1.4, jump: 1.8 };
  function fake() { thump *= 0.8; take(0.001 + Math.random() * 0.0004 + thump * 0.05); }
  const stomp = (e) => { if (!practice || !busy) return; if (e.type === 'keydown') { if (e.code !== 'Space' || e.repeat) return; e.preventDefault(); } const s = tool.dataset.state; if (s !== 'walk' && s !== 'move') return; thump = s === 'walk' ? 0.4 : (run === 2 ? 0.55 : 1) * soft[motion]; };
  addEventListener('keydown', stomp); tool.querySelector('.stage').addEventListener('pointerdown', stomp);

  // --- 그림
  const svg = $('scene'), trace = $('trace'), lamp = $('lamp'), me = $('me');
  let lampV = 0, wake = 0;
  function draw(t) {
    trail.push(meter && busy ? env : 0); trail.shift(); env *= 0.93;
    trace.setAttribute('points', trail.map((v, i) => `${i * 2},${(201 + (i % 2 ? 1 : -1) * Math.min(26, Math.sqrt(v) * 24)).toFixed(1)}`).join(' '));
    if (!calm) { lampV += -swing * 0.012 - lampV * 0.025 + kick * (Math.random() > 0.5 ? 0.9 : -0.9); swing = Math.max(-24, Math.min(24, swing + lampV)); lamp.style.transform = `rotate(${swing.toFixed(2)}deg)`; }
    if (kick > 0.42) wake = t + 1500; svg.classList.toggle('awake', t < wake); kick = 0;
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);

  // --- 고른 기구
  function pick(k) {
    motion = k; tool.dataset.motion = k; first = null; run = 0; $('out').hidden = true;
    $('how').textContent = `${M[k].gear} 대신 할 동작: ${M[k].act}`;
    document.querySelectorAll('[data-for]').forEach((d) => { d.hidden = d.dataset.for !== k; });
    past();
  }
  tool.querySelectorAll('[name=m]').forEach((r) => r.addEventListener('change', () => { if (!busy) pick(r.value); }));

  function past() {
    const l = store.get().filter((r) => r.k === motion); const p = $('past'); p.hidden = !l.length; if (!l.length) return;
    const r = l.at(-1); const d = new Date(r.t);
    p.textContent = `지난번(${d.getMonth() + 1}월 ${d.getDate()}일)에는 걸음의 ${times(r.r)}배${r.mat ? `, 매트를 깔고 ${times(r.mat)}배` : ''}였습니다.`;
  }

  const fail = (msg) => {
    const spoken = !practice && tool.dataset.state !== 'idle';
    busy = false; state('idle'); stopFeed(); $('note').hidden = false; $('note').textContent = msg; $('note').classList.add('bad'); $('go').hidden = false; $('go').textContent = '다시 재기';
    if (spoken) tell(`멈췄습니다. ${msg.split('(')[0]}`).then(() => live('')); else live('');
    $('note').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  };
  function stopFeed() { drop(); meter = null; mic?.getTracks().forEach((t) => t.stop()); mic = null; lock?.release?.().catch(() => {}); lock = null; }

  // 남은 시간을 화면에 보여 주며 듣는다
  async function hear(ms, label) {
    meter.begin(); live0 = dead = 0; loud = 0; where = label; const end = performance.now() + ms;
    for (let left = ms; left > 0; left = end - performance.now()) { live(`${label} ${Math.ceil(left / 1000)}`); await wait(Math.min(250, left)); }
    if (!practice && dead > live0) throw Object.assign(new Error('cut'), { name: 'cut' });
  }

  async function measure() {
    if (busy) return; busy = true;
    $('note').hidden = false; $('note').classList.remove('bad'); $('go').hidden = true; $('out').hidden = true; $('desk').hidden = true;
    try { await steps(); } catch (e) {
      where += ` ${e.name}`;
      fail(e.name === 'cut' ? `재는 도중 마이크 소리가 끊겼습니다. 전화나 다른 앱 소리가 없는지 보고 다시 눌러 주세요. (${report()})` : `재다가 멈췄습니다. 다시 눌러 주세요. (${report()})`);
    }
  }

  async function steps() {
    where = '시작';
    if (!practice) {
      if (!navigator.mediaDevices?.getUserMedia) return fail('이 브라우저에서는 마이크를 쓸 수 없습니다. 카카오톡 같은 앱 안이라면 크롬이나 사파리로 열어 주세요.');
      try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch { /* 없는 브라우저 */ }
      audio?.close?.().catch(() => {}); audio = new (window.AudioContext ?? window.webkitAudioContext)(); audio.resume();
      try { speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch { /* 음성 없음 */ }
      live('마이크 허용을 눌러 주세요.');
      try { await ask(); } catch (e) { return fail(e.name === 'NotFoundError' ? '마이크를 찾지 못했습니다.' : `마이크가 허용되지 않았습니다. 주소창 옆 사이트 설정에서 마이크를 허용하고 다시 눌러 주세요. (${e.name})`); }
    } else { audio ??= new AudioContext(); audio.resume(); }
    navigator.wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => {});

    let walk = first?.walk, heard = first?.heard ?? true, count = first?.count ?? 0;
    state('place'); where = '안내';
    if (practice) await tell('연습입니다. 폰을 바닥에 놓았다고 치겠습니다.');
    else if (walk) await tell(`매트를 깔고, 폰은 아까 그 자리 맨바닥에 두세요. 삐 하면 ${M[motion].say} 삐삐삐 하면 끝입니다.`);
    else await tell(`폰을 맨바닥에 놓고 한 걸음 옆에 서세요. 삐 하면 열 걸음 걷고, 삐삐 하면 멈추세요. 다시 삐 하면 ${M[motion].say} 삐삐삐 하면 끝입니다.`);
    for (let i = practice ? 0 : 4; i > 0; i--) { live(`곧 시작합니다. 폰 옆에 서세요. ${i}`); await wait(1000); }

    if (practice) feed = setInterval(fake, 20);
    else if (!await connect()) return fail(`마이크에서 소리가 들어오지 않습니다. 다른 앱이 마이크를 쓰고 있는지 보고 다시 눌러 주세요. (${report()})`);
    meter = new Meter(); unit = walk ?? 0;
    await hear(2000, '조용히 서 계세요'); meter.settle();

    if (!walk) {
      state('walk'); beep(1); live('열 걸음 걸으세요'); await wait(500);
      await hear(WALK, practice ? '스페이스바나 그림을 열 번 두드리세요' : '열 걸음 걸으세요'); walk = meter.level(); heard = meter.heard(); count = meter.hits.length; beep(2, 660);
      if (practice && !heard) return fail('두드림이 없었습니다. 스페이스바를 누르거나 그림을 두드려 보세요.');
      unit = walk;
      state('rest'); live('멈추세요'); await wait(2500);
    }
    state('move'); beep(1); live(M[motion].say); await wait(500);
    await hear(MOVE, practice ? '이번에는 운동입니다. 다시 열 번 두드리세요' : M[motion].say.replace(/\.$/, '')); const lv = meter.level(); const got = meter.heard(), clip = loud > 6, facts = { count, moves: meter.hits.length, floor: meter.floor }; beep(3, 990);
    await wait(600);
    if (!got && (!heard || practice)) return fail('걸음도 운동도 폰이 듣지 못했습니다. 폰을 발에서 한 뼘 거리에 두고, 충전구가 있는 아래쪽을 발 쪽으로 돌려 다시 해 보세요.');
    stopFeed(); busy = false; done(walk, lv, heard, got, clip, facts);
  }

  const words = {
    night: ['밤에도 걷는 정도입니다', '밤 10시 넘어서도 평소 걸음과 비슷하게 울립니다. 그래도 아랫집에 한 번 물어보면 가장 확실합니다.'],
    evening: ['저녁 10시 전에 끝내세요', '걸음보다 또렷하게 울립니다. 밤 10시부터는 쉬고, 매트를 깔아 얼마나 줄어드는지 재 보세요.'],
    day: ['낮에만, 그것도 매트부터', '걸음과는 다른 크기로 울립니다. 사기 전에 매트를 깔고 다시 재 보고, 그래도 이 값이면 다른 기구를 보세요.'],
  };
  function done(walk, lv, heard, got, clip, facts) {
    const c = compare(lv, walk); state('done'); live('');
    const again = run === 2 && first;
    const base = again ? first : { walk, heard, count: facts.count, r: c.ratio };
    if (!again) first = base;
    const edge = !got ? '많아야 ' : !heard ? '적어도 ' : '';
    $('note').hidden = true; $('out').hidden = false; $('out').classList.toggle('practice', practice);
    $('big').innerHTML = `<small>${practice ? '연습 값, ' : ''}${again ? '매트를 깔면 ' : ''}내 걸음의 ${edge}</small> <b>${times(c.ratio)}</b><i>배</i>`;
    let [a, b] = words[c.band];
    if (again) { const cut = Math.round((1 - c.ratio / base.r) * 100); b = cut >= 5 ? `맨바닥일 때보다 소리가 ${cut}% 줄었습니다. ${b.split('. ')[0]}.` : '매트를 깔아도 거의 줄지 않았습니다. 더 두꺼운 것이거나 다른 기구가 필요합니다.'; }
    if (!heard) b += ' 걸음은 폰이 듣지 못할 만큼 조용해서, 들을 수 있는 가장 작은 소리와 견줬습니다.';
    if (!got) b += ' 운동 소리는 폰이 듣지 못할 만큼 작았습니다.';
    if (clip) b += ' 소리가 너무 커서 폰이 다 담지 못했습니다. 실제 차이는 더 큽니다. 한 걸음 더 떨어져서 다시 재 보세요.';
    if (got && heard && c.ratio < 1 && (motion === 'run' || motion === 'jump')) b += ' 걸음보다 작게 나왔으니 살살 움직였을 수 있습니다. 실제로 운동할 세기로 한 번 더 재 보세요.';
    if (evened && !practice) b += ' 이 폰은 소리 크기를 스스로 고르게 맞춰서 차이가 실제보다 작게 나올 수 있습니다.';
    $('say').innerHTML = `<strong>${a}</strong> ${b}`;
    const top = Math.max(1, base.r, c.ratio); const w = (v) => `${Math.max(1.5, (v / top) * 100)}%`;
    $('b0').style.width = w(1); $('b1').style.width = w(base.r); $('b2').style.width = again ? w(c.ratio) : '0';
    $('legend').textContent = `위에서부터 내 걸음 1배, ${M[motion].act} ${times(base.r)}배${again ? `, 매트 위 ${times(c.ratio)}배` : ''}. 걸음 ${facts.count}번, 운동 ${facts.moves}번을 들었고 조용할 때보다 걸음은 ${times(walk / facts.floor)}배, 운동은 ${times(lv / facts.floor)}배 컸습니다.`;
    $('mat').textContent = again ? '다른 매트로 다시 재기' : '매트 깔고 다시 재기';
    if (!practice) { const l = store.get(); if (again && l.at(-1)?.k === motion) l.at(-1).mat = c.ratio; else l.push({ k: motion, t: Date.now(), r: c.ratio }); store.put(l); }
    tool.dataset.band = c.band;
    if (!practice) tell(`${again ? '매트를 깔면 ' : ''}내 걸음의 ${edge}${times(c.ratio)}배입니다. ${a}.`).then(() => live(''));
  }

  $('go').addEventListener('click', () => { run = 1; practice = false; first = null; measure(); });
  $('try').addEventListener('click', () => { run = 1; practice = true; first = null; measure(); });
  $('mat').addEventListener('click', () => { run = 2; measure(); });
  $('again').addEventListener('click', () => { run = 0; first = null; practice = false; $('out').hidden = true; delete tool.dataset.band; state('idle'); $('go').hidden = false; $('go').textContent = '폰을 바닥에 놓고 재기'; past(); });
  $('send').addEventListener('click', async () => {
    const text = `우리 집 바닥에서 ${M[motion].gear} 동작이 걸음의 ${$('big').querySelector('b').textContent}배로 울려.${practice ? ' (연습 값)' : ''}`; const url = new URL(`${root}${M[motion].path}/`, location.href).href;
    try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); $('send').textContent = '복사했습니다'; } } catch { /* 사용자가 닫음 */ }
  });
  $('ics').addEventListener('click', () => {
    const d = new Date(); const day = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//kung//ko', 'BEGIN:VEVENT', `UID:kung-${motion}-${day}`, `DTSTAMP:${day}T000000Z`, `DTSTART;TZID=Asia/Seoul:${day}T215000`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY', `SUMMARY:${M[motion].gear} 멈출 시간`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:10분 뒤 밤 10시', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'kung-10pm.ics'; a.click();
  });

  async function qr() {
    const { default: make } = await import('./qrcode.mjs'); const q = make(0, 'M'); q.addData(new URL(`${root}${M[motion].path}/`, location.href).href); q.make();
    $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true, title: '폰으로 여는 QR' });
  }
  // 손가락으로 쓰는 화면이 아니면 처음부터 QR을 보여 준다
  if (!matchMedia('(pointer: coarse)').matches) { $('go').hidden = true; $('desk').hidden = false; qr(); }
  pick(motion);
}
