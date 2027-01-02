// 두 폰이 따로 적은 '쿵' 시각을 맞춰, 윗집이 낸 소리만 골라 센다. 화면과 떨어져 있어 node 로도 시험한다.
// 아랫집 폰에는 문 닫는 소리나 옆집 소리도 들어온다. 윗집이 쿵 한 그 순간에 난 것만 윗집 소리로 본다.
const NEAR = 120; // 두 폰이 적은 시각이 이만큼(ms) 안에 들면 같은 쿵일 수 있다
const BLUR = 25; // 같은 쿵이라도 두 폰이 적은 시각은 보통 이만큼 어긋난다
const SURE = Math.log(10); // 우연일 때보다 열 배 넘게 그럴듯해야 윗집 소리로 친다
const mid = (l) => { const s = [...l].sort((a, b) => a - b), k = s.length >> 1; return s.length ? (s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2) : 0; };

// 아랫집 시계가 off 만큼 빠르다고 보고 앞에서부터 하나씩 짝짓는다. 쿵은 250ms 넘게 떨어져 있어 짝이 겹치지 않는다
function couple(up, down, off) {
  const pairs = []; let i = 0, j = 0;
  while (i < up.length && j < down.length) {
    const gap = down[j] - off - up[i];
    if (gap < -NEAR) j++; else if (gap > NEAR) i++; else pairs.push([i++, j++, gap]);
  }
  return pairs;
}
// 바닥이 얼마나 통과시키는지 모를 때, n번 가운데 딱 그 k번만 들릴 확률의 로그
const only = (k, n) => { let s = -Math.log(n + 1); for (let i = 1; i <= k; i++) s -= Math.log((n - k + i) / i); return s; };

// 두 폰 시계의 차이를 찾는다. 있을 법한 차이마다 '윗집에서 온 소리'가 '우연히 겹친 소리'보다 몇 배 그럴듯한지(로그) 셈해서 가장 큰 것을 고른다.
// 시각이 가까이 붙을수록, 다른 소리가 드물수록, 두 시계의 차이가 짐작(about)에서 멀지 않을수록 커진다
function align(up, walks, down, span, about, loose) {
  let best = { odds: -Infinity, off: about, pairs: [] };
  for (const u of up) for (const d of down) {
    let off = d - u, pairs = couple(up, down, off); off += mid(pairs.map((p) => p[2])); pairs = couple(up, down, off);
    const k = pairs.length, w = pairs.filter((p) => walks.has(up[p[0]])).length, rare = Math.log(span / (down.length - k + 1)), far = (off - about) / loose;
    const odds = pairs.reduce((s, p) => s + rare - Math.log(2 * BLUR) - Math.abs(p[2]) / BLUR, 0) + only(w, walks.size) + only(k - w, up.length - walks.size) + Math.log((2 * BLUR) / (Math.PI * loose * (1 + far * far)));
    if (odds > best.odds) best = { odds, off, pairs };
  }
  return best;
}

// own {walk, move, about} 윗집이 걸음과 운동마다 적은 시각과 전에 맞춰 알아낸 시계 차이, theirs {from, to, at} 아랫집이 들은 동안과 쿵마다의 시각. 모두 1970년부터 센 ms
// loose 두 시계가 보통 이만큼(ms) 어긋날 수 있다. 저마다 인터넷으로 맞춘 폰 시계면 300, 중계의 시계에 함께 맞췄으면 100
export function match({ walk, move, about = null }, { from, to, at }, loose = 300) {
  const up = [...walk, ...move].sort((a, b) => a - b), down = [...at].sort((a, b) => a - b);
  const guess = align(up, new Set(walk), down, Math.max(1000, to - from), about ?? 0, about === null ? loose : 40), sure = guess.odds > SURE;
  // 우연히도 그만큼 맞을 수 있으면 들린 것으로 치지 않고 모두 다른 소리로 둔다
  const off = sure ? guess.off : about ?? 0, pairs = sure ? guess.pairs : [], on = new Set(pairs.map((p) => up[p[0]])), used = new Set(pairs.map((p) => p[1]));
  // 윗집이 재던 동안에 난 소리만 본다. 그 앞뒤에 난 소리는 윗집이 폰을 놓으러 걸은 소리일 수도 있어 따지지 않는다. 시계 차이를 모르면 3초까지 넉넉히 본다
  const edge = sure ? 300 : 3000, other = down.map((t) => t - off).filter((t, j) => !used.has(j) && t > up[0] - edge && t < up.at(-1) + edge), total = pairs.length + other.length;
  // 아랫집이 듣고 있지 않던 때의 쿵은 못 들은 것으로 치지 않는다
  const row = (l) => { const seen = l.filter((t) => t + off >= from - NEAR && t + off <= to + NEAR).map((t) => ({ t, on: on.has(t) })); return { all: seen.length, on: seen.filter((x) => x.on).length, at: seen }; };
  return { off, sure: sure || !total, near: sure ? pairs.length : couple(up, down, off).length, total, walk: row(walk), move: row(move), other };
}
// 저쪽 폰이 보낸 값에서 숫자만 추린다
const nums = (l) => (Array.isArray(l) ? l.filter(Number.isFinite).slice(0, 60) : []);
export const tidy = (m) => (Number.isFinite(m?.from) && Number.isFinite(m?.to) ? { from: m.from, to: m.to, at: nums(m.at) } : null);
const one = (n) => (Number.isFinite(n) ? n : null);
export const tidyUp = (m) => ({ k: m?.k, mat: Boolean(m?.mat), was: one(m?.was), about: one(m?.about), walk: nums(m?.walk), move: nums(m?.move) });
// 두 폰이 잰 때가 겹치는지. 겹치지 않으면 맞춰 볼 수 없다
export const overlap = ({ move }, { from, to }) => move.length > 0 && move.at(-1) > from - 3000 && move[0] < to + 3000;

// 쿵마다의 시각을 주소에 싣는 짧은 글자로 바꾼다. 10ms 단위로, 앞 소리와의 사이만 적는다
const b36 = (n) => Math.max(0, Math.round(n)).toString(36);
export function packTimes({ from, to, at }) {
  let last = Math.round(from / 10); const out = [b36(last), b36((to - from) / 10)];
  for (const t of at.slice(0, 60)) { const x = Math.round(t / 10); out.push(b36(x - last)); last = Math.max(last, x); }
  return out.join('-');
}
export function unpackTimes(s) {
  if (!/^[0-9a-z]{6,9}(-[0-9a-z]{1,4}){1,61}$/.test(s ?? '')) return null;
  const [a, len, ...gaps] = s.split('-').map((x) => parseInt(x, 36)); let t = a; if (len > 30000) return null;
  return { from: a * 10, to: (a + len) * 10, at: gaps.map((g) => (t += g) * 10) };
}

// 보기로 보여 줄 아랫집 폰. 윗집이 적은 시각에서 share 만큼만 바닥을 지나게 하고, 윗집과 상관없는 소리를 하나 섞는다
export function pretend({ walk, move }, share, other = true) {
  const pass = move.filter((_, i) => ((i + 1) * 0.618) % 1 < share).map((t, i) => t + 60 + (i % 3) * 14), all = [...walk, ...move], gap = walk.length && move.length ? (walk.at(-1) + move[0]) / 2 : all.at(-1) + 1500;
  const from = Math.min(...all) - 25000; return { from, to: from + 90000, at: (other ? [...pass, gap] : pass).sort((a, b) => a - b) };
}
// 박자가 조금씩 흔들리는 열 번. 화면에 넣을 보기 그림에 쓴다
export const beat = (from, gap, n = 10) => Array.from({ length: n }, (_, i) => Math.round(from + i * gap + Math.sin(i * 7.3) * gap * 0.08));

// 두 상황에 같은 열 번을 쓴다. 시각 차이를 아는 두 폰의 예시로만 쓰고, 실측과 합치지 않는다.
export function matExample(k, ratio) {
  const gap = { run: 420, pedal: 650, drop: 1700, jump: 1050 }[k];
  const walk = beat(1.8e12, 560);
  const own = { k, walk, move: beat(walk.at(-1) + 3600, gap), about: 70 };
  const base = pretend(own, 0.7);
  return { own, base, before: match(own, base).move, after: pretend(own, 0.2, false), ratio };
}
