// 두 폰이 적은 시각을 맞추는 계산(src/pair.mjs)이 얼마나 맞는지 지어낸 쿵으로 센다. README 의 '두 폰을 맞추는 계산이 맞는지' 표가 여기서 나온다.
// 쓰는 법: node test/match.mjs
// 지어낸 조건: 윗집은 열 걸음 걷고 열 번 움직인다. 쿵마다 바닥을 지날지는 제비로 뽑고, 지난 것은 아랫집 폰에 0.02초쯤 흔들리며 늦게 적힌다. 상관없는 소리는 아무 때나 난다.
import { match } from '../src/pair.mjs';

let seed; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, bell = () => { let s = 0; for (let i = 0; i < 12; i++) s += rnd(); return s - 6; }, whole = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const PACE = { run: [380, 18], pedal: [650, 30], jump: [1050, 60], drop: [1700, 180] }, EACH = 500; // 기구마다 한 번 한 번 사이(ms)와 흔들림, 줄마다 기구 네 가지를 500번씩

// clock 두 폰 시계의 차이(ms), walk·move 걸음과 운동이 바닥을 지날 확률, only 운동 가운데 딱 이만큼만 지남, stray 상관없는 소리
function made(kind, { clock, walk, move, only, stray }) {
  let t = 1.8e12 + rnd() * 1e6; const start = t, w = [], m = []; t += 12000 + rnd() * 8000;
  for (let i = 0; i < 10; i++) { w.push(t); t += 560 + bell() * 27; } t += 3500;
  for (let i = 0; i < 10; i++) { m.push(t); t += PACE[kind][0] + bell() * PACE[kind][1]; }
  const late = rnd() * 120, pick = new Set(); while (only && pick.size < only) pick.add(whole(0, 9));
  const wOn = w.map(() => rnd() < walk), mOn = m.map((_, i) => (only ? pick.has(i) : rnd() < move)), down = (x) => x + clock + late + Math.abs(bell()) * 18;
  const all = [...w.filter((_, i) => wOn[i]), ...m.filter((_, i) => mOn[i])].map(down), from = start + clock, to = t + 1500 + clock;
  for (let i = 0; i < stray; i++) all.push(from + rnd() * (to - from));
  // 폰은 0.25초 안에 이어진 소리를 한 번으로 센다
  const at = all.sort((a, b) => a - b).reduce((l, x) => (l.length && x - l.at(-1) < 250 ? l : [...l, x]), []);
  return { own: { walk: w, move: m }, low: { from, to, at }, truth: mOn.filter(Boolean).length };
}
const row = (name, loose, how) => {
  seed = 11; let same = 0, near = 0, held = 0, n = 0;
  for (const kind of Object.keys(PACE)) for (let i = 0; i < EACH; i++) { const x = made(kind, how()), r = match(x.own, x.low, loose), off = Math.abs(r.move.on - x.truth); n++; if (!r.sure) held++; else if (!off) same++; else if (off < 2) near++; }
  const p = (k) => `${Math.round((k / n) * 100)}%`; console.log(`| ${name} | ${p(same)} | ${p(near)} | ${p(n - same - near - held)} | ${p(held)} |`);
};
const mixed = () => ({ walk: rnd() < 0.6 ? 0 : 0.4, move: 0.2 + rnd() * 0.8, stray: whole(0, 4) });
console.log(`줄마다 ${EACH * 4}번\n| 지어낸 상황 | 횟수가 딱 맞음 | 한 번 어긋남 | 더 어긋남 | 모르겠으니 한 번 더 재라고 함 |\n|---|---|---|---|---|`);
row('중계로 바로 이어서, 다른 소리 0번', 100, () => ({ ...mixed(), stray: 0, clock: bell() * 30 }));
row('중계로 바로 이어서, 다른 소리 1~4번', 100, () => ({ ...mixed(), stray: whole(1, 4), clock: bell() * 30 }));
row('답장 주소로, 폰 시계가 0.3초까지 다름', 300, () => ({ ...mixed(), clock: (rnd() - 0.5) * 600 }));
row('답장 주소로, 폰 시계가 40초 다름', 300, () => ({ ...mixed(), clock: rnd() < 0.5 ? 40000 : -40000 }));
row('열 번 가운데 세 번만 아래로 감, 다른 소리 0~2번', 100, () => ({ walk: 0, only: 3, stray: whole(0, 2), clock: bell() * 30 }));

// 윗집 소리는 하나도 내려가지 않았는데 윗집 소리라고 잘못 말한 비율
seed = 5; const wrong = [[1, 3], [4, 8], [9, 14]].map(([a, b]) => { let bad = 0, n = 0; for (const kind of Object.keys(PACE)) for (let i = 0; i < EACH; i++) { const x = made(kind, { clock: bell() * 30, walk: 0, move: 0, stray: whole(a, b) }), r = match(x.own, x.low, 100); n++; if (r.walk.on + r.move.on) bad++; } return `${a}~${b}번이면 ${((bad / n) * 100).toFixed(1)}%`; });
console.log(`\n다른 소리만 났을 때 우리 집 소리라고 잘못 센 비율: ${wrong.join(', ')}`);
