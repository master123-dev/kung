// 아랫집 침대에 누워 올려다본 천장. 폰을 들고 누우면 화면이 그대로 천장이 된다.
// AI가 소음은 걱정 없다고 적은 답을 소리 내어 읽는 동안, 위층에서 그 기구를 쓰는 발이 천장을 친다.
// 박자와 크기는 여기서 정하고, 소리는 thud.mjs, 켜고 끄는 일은 site/lie.mjs 가 한다. 화면과 떨어져 있어 node 로도 시험한다.

// gap 바닥을 치는 간격(ms), n 몇 번, loud 크기(0~1), weight 무게, foot 닿는 자리(lr 왼발 오른발 번갈아, b 두 발 함께, d 덤벨, w 자전거 받침)
// 뛰는 간격은 초보 러너가 러닝머신에서 편하게 뛸 때의 평균인 1분 162걸음(Agresta 외, Gait & Posture 2019)이다
export const PACE = {
  run: { gap: 60000 / 162, n: 24, loud: 0.62, weight: 1, foot: 'lr', per: 30, did: '뛰면' },
  pedal: { gap: 720, n: 13, loud: 0.34, weight: 0, foot: 'w' },
  drop: { gap: 2500, n: 4, loud: 0.95, weight: 2.4, foot: 'd', sets: 30 },
  jump: { gap: 1050, n: 9, loud: 0.9, weight: 2, foot: 'b', per: 10, did: '뛰면' },
};
const WALK = { gap: 560, n: 4, loud: 0.26, weight: 0.4 };
const sway = (i) => 1 + Math.sin(i * 5.1) * 0.13; // 사람 걸음이라 크기가 조금씩 다르다
const feet = (foot, i) => (foot === 'lr' ? 'lr'[i % 2] : foot);

// 그 기구를 처음 켜는 순간부터. 러닝머신은 네 걸음 걷다가 뛰기 시작한다
export function beats(kind) {
  const p = PACE[kind], out = []; let t = 0;
  if (kind === 'run') for (let i = 0; i < WALK.n; i++, t += WALK.gap) out.push({ t, loud: WALK.loud, weight: WALK.weight, foot: feet('lr', i) });
  for (let i = 0; i < p.n; i++, t += p.gap) out.push({ t: Math.round(t + Math.sin(i * 7.3) * p.gap * 0.04), loud: p.loud * sway(i), weight: p.weight, foot: feet(p.foot, out.length) });
  return out;
}

const mid = (l) => { const s = [...l].sort((a, b) => a - b); return s[s.length >> 1]; };
// 쿵마다의 시각에서 한 번 한 번 사이(ms). 다섯 번은 들어야 박자로 친다
export function tempo(times) { const gaps = (times ?? []).slice(1).map((t, i) => t - times[i]).filter((g) => g > 0); return gaps.length >= 4 ? mid(gaps) : null; }
// 그 박자로 운동 한 번을 다 하면 몇 번인지. 뛰기는 30분, 점프는 10분, 덤벨은 열 번씩 세 세트로 친다
export function session(kind, gap = PACE[kind].gap) {
  const p = PACE[kind]; if (p.sets) return { n: p.sets, text: '열 번씩 세 세트면' }; if (!p.per || !gap) return null;
  return { n: Math.round((p.per * 60000) / gap / 10) * 10, text: `${p.per}분을 ${p.did}` };
}
export const count = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

// 우리 집에서 방금 잰 박자와 크기로 다시 들려준다. 녹음한 소리가 아니라 폰이 적어 둔 시각과 배수로 만든다
// own {k, walk, move} 쿵마다의 시각, ratio 내 걸음의 몇 배, bare 매트를 깔기 전의 배수
export function replay({ k, walk, move }, ratio, bare = null) {
  const top = Math.max(1, ratio, bare ?? 0), foot = PACE[k].foot, out = [], lines = []; let t = 0;
  const part = (list, r, n, name, f) => {
    const l = list.slice(0, n); if (!l.length) return; lines.push({ t, name, r });
    for (const x of l) out.push({ t: Math.round(t + x - l[0]), loud: Math.max(0.05, (0.95 * r) / top), weight: Math.min(2.4, 0.4 + r * 0.6), foot: feet(f, out.length) });
    t = out.at(-1).t + 1500;
  };
  part(walk, 1, 4, 'walk', 'lr'); if (bare) part(move, bare, 6, 'bare', foot); part(move, ratio, bare ? 6 : 10, bare ? 'mat' : 'move', foot);
  return { beats: out, lines };
}

// AI 답에서 안심시키는 대목. 화면에서 노랗게 칠한다. 앞의 것일수록 세게 말한 것이다
const CALM = [
  /(?:층간\s*)?(?:소음|흔들림|진동)(?:이나\s*흔들림)?\s*(?:걱정|부담)\s*없이|(?<!보)조용[^.,|]{0,20}부담\s*없이|소음이\s*전혀\s*없음/,
  /밤에도\s*조용하게|(?:평균\s*)?(?:소음\s*)?\d+dB로\s*매우\s*조용함|\d+dB\s*(?:초저소음|저소음)|층간\s*소음[^.,|]{0,16}(?:탁월함|강함)/,
  /층간\s*소음[^.,|]{0,12}(?:줄이며|줄여\S*|방지|완화|감소|적합)|저소음|(?<!보)조용[가-힣]*/,
  /(?:평균\s*)?(?:소음\s*)?\d+(?:\.\d+)?\s*dB/,
];
export function calm(text) { for (const re of CALM) { const m = text.match(re); if (m) return [text.slice(0, m.index), m[0], text.slice(m.index + m[0].length)]; } return [text, '', '']; }

// 천장에 보이는 것: 창에서 든 빛, 전등, 위층 발이 닿는 자리. 화면이 어떤 모양이든 가운데에 놓인다
export const SOLE = ['M1-62c18 0 26 15 25 34-1 17-6 27-9 40h-28c-3-15-12-25-13-42-1-19 8-32 25-32z', 'M-11 22h27c1 16-1 38-14 38s-14-22-13-38z', 'M-20-34h42M-18-20h41M-14-6h34M-11 34h26M-10 45h23']; // 앞창, 뒤꿈치, 골
const sole = (x, y, turn, id) => `<g class="step" data-foot="${id}" transform="translate(${x} ${y}) rotate(${turn})"><path d="${SOLE[0]}"/><path d="${SOLE[1]}"/><path class="tread" d="${SOLE[2]}"/></g>`;
export const ceiling = `<svg class="over" viewBox="0 0 300 420" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs><radialGradient id="lit"><stop offset="0" stop-color="#ffd56a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd56a" stop-opacity="0"/></radialGradient></defs>
<path class="blind" d="M-60 392L112 294l8 13L-60 410zM-60 424L122 320l8 13L-60 442zM-60 456L132 346l8 13L-60 474z"/>
<circle class="shine" cx="150" cy="292" r="190"/>
<g class="hits">${sole(92, 122, -7, 'l')}${sole(208, 122, 7, 'r')}
<g class="step" data-foot="d"><path d="M66 78h34v88H66zM200 78h34v88h-34z"/><path d="M100 108h100v28H100z"/></g>
<g class="step" data-foot="w"><path d="M78 62h144v20H78zM78 170h144v20H78z"/><path class="beam" d="M144 82h12v88h-12z"/></g></g>
<g class="rose"><circle cx="150" cy="292" r="10"/><path id="wire" d="M150 292L150 292"/></g>
<g id="shade" class="shade2"><circle cx="150" cy="292" r="50"/><circle class="in" cx="150" cy="292" r="36"/><circle class="bulb" cx="150" cy="292" r="13"/></g></svg>`;
