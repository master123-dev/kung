// 아랫집 천장을 켜고 끈다. 소리와 발자국과 '쿵' 글자와 전등이 같은 박자표를 따라간다.
import { beats, replay, calm } from './ceiling.mjs';
import { room, thud, hum, tick } from './thud.mjs';
import { speak, wait } from './ear.mjs';
import { times } from './words.mjs';

const $ = (id) => document.getElementById(id), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LEAD = 2600; // 첫 쿵이 울리기 전에 조용한 방과 AI의 말을 먼저 듣는다
const AT = { bed: '밤 11시, 아랫집 침대', up: '밤 11시, 아랫집이 깼습니다', sleep: '밤 11시, 아랫집은 자고 있습니다' };
const SPOT = { l: [25, 47], r: [75, 47], b: [50, 46], d: [50, 47], w: [50, 50] }; // '쿵' 글자가 찍히는 자리(%). 발과 전등 사이다

export class Lie {
  turn = 0; n = 0; woke = 0; audio = null; bed = null; tapes = {}; x = 0; y = 0; vx = 0; vy = 0;
  constructor({ kit, root, measure, next, touch, send }) {
    Object.assign(this, { kit, root }); const box = (this.box = $('ceil')); this.kind = box.dataset.motion; this.mine = box.dataset.mine ? JSON.parse(box.dataset.mine) : null; this.home = this.kind;
    this.ask = touch ? $('ceil-go').textContent : '폰으로 우리 집 바닥 재기';
    $('ceil-off').addEventListener('click', () => box.close()); box.addEventListener('close', () => { if (this.audio) this.hush(); });
    $('ceil-on').addEventListener('click', () => this.play(this.kind)); $('ceil-more').addEventListener('click', () => this.play(this.kind, this.own));
    for (const b of box.querySelectorAll('[data-hear]')) b.addEventListener('click', () => this.play(b.dataset.hear));
    $('ceil-go').addEventListener('click', () => { this.hush(); box.close(); if (this.own && !this.own.play) next(); else measure(); });
    $('ceil-send').addEventListener('click', () => send($('ceil-send'), { text: `이 주소를 열고 누르면 네 폰이 우리 아랫집 천장이 돼. AI가 조용하다던 ${kit.motions[this.kind].gear} 소리야. ${new URL(`${root}#lie=${this.kind}`, location.href).href}` }));
    addEventListener('resize', () => this.fit()); setTimeout(() => this.warm(1), 2500);
    document.addEventListener('visibilitychange', () => { if (document.hidden && box.open && box.dataset.state === 'hear') box.close(); });
  }
  state(s) { this.box.dataset.state = s; $('ceil-ready').hidden = s !== 'ready'; $('ceil-said').hidden = s !== 'hear'; $('ceil-end').hidden = s !== 'end'; this.fit(); }
  // 글이 길면 천장을 그만큼 줄인다. 눕힌 폰에서는 글이 옆에 있어 줄이지 않는다
  fit() {
    this.box.style.removeProperty('--b'); if (this.box.dataset.state !== 'end' || !this.box.open || matchMedia('(orientation: landscape) and (max-height: 560px)').matches) return;
    this.box.style.setProperty('--b', `${Math.min(innerHeight - 64, this.box.querySelector('.words').offsetHeight + 14)}px`);
  }
  open() { if (!this.box.open) this.box.showModal(); }
  // 받은 주소로 열었을 때. 브라우저는 누르기 전에는 소리를 내지 못한다
  ready(kind) { this.own = null; this.pick(kind); this.state('ready'); this.open(); $('ceil-on').focus(); }
  pick(kind) { this.kind = this.box.dataset.motion = kind; for (const b of this.box.querySelectorAll('[data-hear]')) b.setAttribute('aria-pressed', b.dataset.hear === kind); for (const d of this.box.querySelectorAll('[data-heard]')) d.hidden = d.dataset.heard !== kind; this.warm(); }

  // own 이 있으면 우리 집에서 잰 박자와 크기로, 없으면 그 기구를 쓰는 보통 사람의 박자로 울린다
  async play(kind, own = null) {
    this.hush(); this.pick(kind); this.own = own; const turn = ++this.turn, here = () => this.turn === turn && this.box.open; this.open(); this.state('hear'); delete this.box.dataset.awake; this.box.toggleAttribute('data-own', Boolean(own)); this.n = this.woke = 0; $('ceil-n').textContent = ''; for (const s of this.box.querySelectorAll('.step.on')) s.classList.remove('on'); $('ceil-at').textContent = AT.bed;
    const score = own ? replay(own.hops, own.ratio, own.bare) : { beats: beats(kind), lines: [] }, lead = own ? 1100 : LEAD, list = score.beats, last = list.at(-1).t;
    const from = performance.now() + 120 + lead, now = () => performance.now() - from, sound = this.sound([...Array(Math.ceil(lead / 1000))].map((_, i) => ({ t: i * 1000 - lead })).concat(list), now); let i = 0, line = 0;
    const read = own ? null : this.read(kind, () => here() && now() < last - 2500);
    if (own) { this.who('방금 잰 박자와 크기입니다'); if (score.lines.length) this.label(score.lines[line++], own); }
    const loop = () => {
      if (!here()) return; const t = now(); sound();
      while (score.lines[line] && t >= score.lines[line].t - 500) this.label(score.lines[line++], own);
      while (i < list.length && t >= list[i].t) this.hit(list[i++]);
      this.sway(); if (t < last + 900) requestAnimationFrame(loop); else this.end(turn, read, own);
    };
    requestAnimationFrame(loop); $('ceil-off').focus();
  }
  // 소리는 0.35초 앞서 오디오 시계에 건다. 폰에 든 음성이 읽는 동안 아이폰이 소리를 끊으면 말을 멈추고 쿵을 살린다
  sound(cues, now) {
    let zero = null, k = 0; this.dumb = false; this.bed = null;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* 없는 브라우저 */ }
    try { this.audio = new (window.AudioContext ?? window.webkitAudioContext)(); this.audio.resume(); this.bed = room(this.audio); } catch { return () => {}; } // 소리를 못 내는 창에서는 그림만 움직인다
    return () => {
      const a = this.audio, bed = this.bed, t = now(); if (!a) return;
      if (a.state !== 'running') { if (a.state === 'interrupted' && !this.dumb) { this.dumb = true; speechSynthesis.cancel(); } a.resume().catch(() => {}); zero = null; return; }
      const start = a.currentTime - t / 1000; if (zero === null || Math.abs(start - zero) > 0.1) zero = start;
      for (; k < cues.length && cues[k].t < t + 350; k++) { const c = cues[k], at = Math.max(a.currentTime, zero + c.t / 1000); if (c.t < t - 80) continue; if (!c.loud) tick(a, bed, at); else if (c.weight) thud(a, bed, at, c.loud, c.weight); else hum(a, bed, at, c.loud, 0.62); }
    };
  }
  // 미리 읽어 둔 목소리(voice/make.py)를 받아 둔다
  tape(v) { return (this.tapes[v] ??= fetch(this.root + v).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((d) => new Promise((ok, no) => { new (window.OfflineAudioContext ?? window.webkitOfflineAudioContext)(1, 1, 44100).decodeAudioData(d, ok, no); })).catch(() => { delete this.tapes[v]; return null; })); }
  warm(n = 3) { for (const w of (this.kit.words[this.kind] ?? []).slice(0, n)) if (w.v) this.tape(w.v); }
  // 읽어 둔 목소리는 쿵과 같은 소리 통로로 튼다. 그래야 아이폰이 말하는 동안 쿵을 끊지 않는다. 없거나 늦으면 폰에 든 한국어 음성이 읽는다
  async say({ text, v }) {
    const turn = this.turn, b = v && !this.dumb ? await Promise.race([this.tape(v), wait(1500)]) : null, a = this.audio;
    if (b && a && a.state !== 'running') await Promise.race([a.resume().catch(() => {}), wait(800)]); if (this.turn !== turn) return;
    if (!b || !this.bed || a?.state !== 'running') return this.dumb ? wait(1200 + text.length * 90) : speak(text);
    const s = a.createBufferSource(); s.buffer = b; s.connect(this.bed.dry); s.start(); await wait(b.duration * 1000 + 300);
  }
  // AI가 적은 말을 한 문장씩 띄우고 읽는다
  async read(kind, more) {
    const list = [...(this.mine && kind === this.home ? [this.mine] : []), ...(this.kit.words[kind] ?? [])]; if (!list.length) list.push({ text: this.kit.said[kind], who: 'GenRank.com에 쌓인 답', url: this.kit.tagged[kind].url });
    for (const w of list) { const [a, b, c] = calm(w.text), m = Object.assign(document.createElement('mark'), { textContent: b }); this.who(w.who, w.url); $('ceil-q').replaceChildren(a, m, c); await Promise.all([this.say(w), wait(3200)]); if (!more()) return; }
  }
  // 누가 언제 적은 말인지. 누르면 GenRank.com 의 그 답으로 간다
  who(text, url) { const a = $('ceil-who'); a.textContent = text; if (url) a.href = url; else a.removeAttribute('href'); }
  label({ name, r }, own) { const did = this.kit.motions[this.kind].did, m = Object.assign(document.createElement('mark'), { textContent: name === 'walk' ? '내 걸음' : `${times(r)}배` }); $('ceil-q').replaceChildren(...(name === 'walk' ? [m, '입니다. 이 소리를 1로 놓습니다.'] : [`${name === 'mat' ? '매트 위 ' : ''}${did}, 내 걸음의 `, m, own.bare && name === 'bare' ? ', 맨바닥' : ''])); }

  hit({ foot, loud, weight }) {
    this.n++; if (!this.own) $('ceil-n').textContent = `${this.n}번째`;
    if (still) for (const s of this.box.querySelectorAll('.step.on')) s.classList.remove('on');
    for (const s of this.box.querySelectorAll(foot === 'b' ? '[data-foot=l],[data-foot=r]' : `[data-foot=${foot}]`)) { s.classList.remove('on'); s.getBoundingClientRect(); s.classList.add('on'); }
    navigator.vibrate?.(Math.round(8 + loud * 34));
    // 참다 못한 이웃이 불을 켠다. 자전거나, 우리 집에서 잰 값이 밤에도 괜찮은 크기면 계속 잔다
    if (this.own ? this.own.wakes && this.n > 7 : weight > 0.9) this.woke += loud; if (this.woke > 3) { this.box.dataset.awake = ''; $('ceil-at').textContent = AT.up; }
    if (still) return;
    const [x, y] = SPOT[foot], b = document.createElement('b'), a = this.n * 2.4; b.textContent = weight ? '쿵' : '웅'; b.style.cssText = `left:${(x + Math.sin(a) * (x === 50 ? 22 : 7)).toFixed(1)}%;top:${(y + Math.cos(a * 1.7) * 6).toFixed(1)}%;--r:${(Math.sin(a * 3) * 13).toFixed(1)}deg;--s:${(0.5 + loud * 0.95).toFixed(2)}`;
    b.addEventListener('animationend', () => b.remove()); $('kungs').append(b); while ($('kungs').childElementCount > 5) $('kungs').firstChild.remove();
    const view = this.box.querySelector('.view'); view.style.setProperty('--k', loud.toFixed(2)); view.classList.toggle('j0', this.n % 2 === 0); view.classList.toggle('j1', this.n % 2 === 1);
    this.vx += Math.cos(a) * loud * 2.6; this.vy += Math.sin(a) * loud * 2.6;
  }
  // 아래에서 올려다본 전등갓. 매단 줄만큼 흔들린다
  sway() {
    this.vx += -this.x * 0.02 - this.vx * 0.02; this.vy += -this.y * 0.02 - this.vy * 0.02; this.x += this.vx; this.y += this.vy;
    $('shade').setAttribute('transform', `translate(${this.x.toFixed(1)} ${this.y.toFixed(1)})`); $('wire').setAttribute('d', `M150 292l${this.x.toFixed(1)} ${this.y.toFixed(1)}`);
  }
  async end(turn, read, own) {
    await Promise.race([read, wait(3500)]); if (this.turn !== turn || !this.box.open) return;
    const o = $('ceil-own'); o.hidden = !own; if (own) { o.innerHTML = own.html; for (const d of this.box.querySelectorAll('[data-heard]')) d.hidden = true; }
    if (this.woke <= 3) $('ceil-at').textContent = AT.sleep; $('ceil-go').textContent = own && !own.play ? '이제 할 일 보기' : this.ask; this.state('end'); (own ? $('ceil-more') : $('ceil-go')).focus({ preventScroll: true });
    const rest = () => { if (this.turn !== turn || !this.box.open) return; this.sway(); if (Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.vx) + Math.abs(this.vy) > 0.3) requestAnimationFrame(rest); }; rest();
  }
  hush() { this.turn++; try { speechSynthesis.cancel(); } catch { /* 음성 없음 */ } navigator.vibrate?.(0); this.audio?.close?.().catch(() => {}); this.audio = null; $('kungs').replaceChildren();
    try { if (navigator.audioSession?.type === 'playback') navigator.audioSession.type = 'auto'; } catch { /* 없는 브라우저 */ }
  }
}
