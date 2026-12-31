// 아래층에서 듣는 '쿵'을 만든다. 녹음이 아니라 계산한 소리다.
// 콘크리트 바닥을 지나면 높은 소리는 깎이고 63~125Hz가 남는다. 폰 스피커는 그렇게 낮은 소리를 내지 못하므로,
// 낮은 소리를 일부러 찌그러뜨려 배음을 만든다. 사람 귀는 배음만 들어도 원래의 낮은 소리로 알아듣는다.
const curve = (k) => Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((k * (i - 512)) / 512));
const hiss = new WeakMap(); // 한 번 만든 잡음은 다시 쓴다
function noise(audio) {
  if (!hiss.has(audio)) { const b = audio.createBuffer(1, audio.sampleRate * 0.6, audio.sampleRate), d = b.getChannelData(0); let s = 7; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; } hiss.set(audio, b); }
  return hiss.get(audio);
}
const node = (audio, kind, set) => { const n = audio[`create${kind}`](); for (const [k, v] of Object.entries(set)) if (n[k] instanceof AudioParam) n[k].value = v; else n[k] = v; return n; };
const chain = (...l) => { l.reduce((a, b) => (a.connect(b), b)); return l[0]; };

// 불 꺼진 방. 들어온 소리를 찌그러뜨려 배음을 만들고, 벽에 부딪혀 0.3초쯤 남게 한다
export function room(audio) {
  const len = Math.round(audio.sampleRate * 0.32), ir = audio.createBuffer(1, len, audio.sampleRate), d = ir.getChannelData(0), n = noise(audio).getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = n[i] * Math.exp((-6 * i) / len);
  const all = node(audio, 'DynamicsCompressor', { threshold: -10, ratio: 14, attack: 0.002, release: 0.08 }), dull = node(audio, 'BiquadFilter', { type: 'lowpass', frequency: 900, Q: 0.5 });
  const input = chain(node(audio, 'WaveShaper', { curve: curve(2.6) }), dull, all, node(audio, 'Gain', { gain: 0.8 }), audio.destination); chain(dull, node(audio, 'Convolver', { buffer: ir }), node(audio, 'Gain', { gain: 0.5 }), all);
  return { input, dry: all };
}

// at 초에 loud(0~1) 크기로 한 번. weight 는 바닥을 친 무게로, 무거울수록 낮고 길게 울린다
export function thud(audio, { input, dry }, at, loud, weight = 1) {
  const low = 62 - 7 * Math.min(2.5, weight), long = 0.1 + 0.05 * Math.min(2.5, weight);
  const shape = (peak, len, t = at) => { const g = audio.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + len); return g; };
  // 바닥 판이 우는 소리와 그 위에 얹힌 세 배, 다섯 배 소리. 뒤의 둘이 폰 스피커에서 들리는 몫이다
  for (const [k, part, last] of [[1, 0.45, 2.4], [3, 0.6, 1.7], [5, 0.5, 1.2]]) {
    const o = audio.createOscillator(); o.frequency.setValueAtTime(low * k * 1.7, at); o.frequency.exponentialRampToValueAtTime(low * k, at + 0.05);
    chain(o, shape(loud * part, long * last), input); o.start(at); o.stop(at + long * last + 0.02);
  }
  const slap = node(audio, 'BufferSource', { buffer: noise(audio) }); chain(slap, node(audio, 'BiquadFilter', { type: 'bandpass', frequency: 300, Q: 0.8 }), shape(loud * 1.1, 0.07), input); slap.start(at); slap.stop(at + 0.09);
  // 세게 치면 전등갓이 파르르 떤다
  if (loud > 0.4) { const t = at + 0.05, r = node(audio, 'BufferSource', { buffer: noise(audio) }); chain(r, node(audio, 'BiquadFilter', { type: 'bandpass', frequency: 2900, Q: 12 }), shape(loud * 0.09, 0.09, t), dry); r.start(t); r.stop(t + 0.1); }
}
// 자전거처럼 발이 바닥을 치지 않는 기구는 웅 하는 떨림만 전해진다
export function hum(audio, { input }, at, loud, len = 0.6) {
  const o = node(audio, 'Oscillator', { type: 'sawtooth', frequency: 86 }), g = audio.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + len * 0.4); g.gain.linearRampToValueAtTime(0, at + len);
  chain(o, node(audio, 'BiquadFilter', { type: 'lowpass', frequency: 420, Q: 0.7 }), g, input); o.start(at); o.stop(at + len);
}
// 조용한 방인 줄 알게 해 주는 시계 소리
export function tick(audio, { dry }, at) {
  const s = node(audio, 'BufferSource', { buffer: noise(audio) }), g = audio.createGain(); g.gain.setValueAtTime(0.7, at); g.gain.exponentialRampToValueAtTime(0.0008, at + 0.03);
  chain(s, node(audio, 'BiquadFilter', { type: 'bandpass', frequency: 2300, Q: 5 }), g, dry); s.start(at); s.stop(at + 0.04);
}
