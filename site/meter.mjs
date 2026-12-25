// 폰 마이크로 들어온 낮은 소리(30~200Hz)의 짧은 구간 크기를 받아 쿵 소리만 골라낸다.
// 화면과 떨어져 있어 node 로도 시험한다.
export class Meter {
  constructor() { this.floor = 0; this.begin(); }
  begin() { this.v = []; this.hits = []; this.dip = Infinity; }
  get gate() { return this.floor * 2.5; }
  // 세게 구르면 울림이 0.3초 넘게 남는다. 소리가 한 번 줄었다가 두 배 넘게 다시 커질 때만 새 쿵으로 센다
  push(t, v) {
    if (!Number.isFinite(v)) return;
    this.v.push(v); this.dip = Math.min(this.dip, v);
    if (!this.floor || v < this.gate) return;
    const p = this.hits.at(-1);
    if (!p || (t - p.t >= 250 && v > this.dip * 2)) this.hits.push({ t, v }); else if (t - p.t < 250 && v > p.v) p.v = v; else return;
    this.dip = v;
  }
  // 조용히 있는 동안의 크기. 어쩌다 난 소리 하나에 끌려가지 않게 80번째 백분위를 쓴다
  settle() { const s = [...this.v].sort((a, b) => a - b); this.floor = s.length ? s[Math.floor(s.length * 0.8)] : 0; return this.floor; }
  heard() { return this.hits.length >= 3; }
  // 쿵마다 난 시각. 다른 폰과 맞춰 보려고 1970년부터 센 ms로 바꾼다
  times() { const zero = Date.now() - performance.now(); return this.hits.map((h) => Math.round(zero + h.t)); }
  // 열 번을 다 들었고 마지막 소리가 끝났으면 더 기다리지 않는다. 멈추지 않고 계속하면 몇 번 더 듣고 끝낸다
  enough(t, n = 10) { return this.hits.length >= n + 4 || (this.hits.length >= n && t - this.hits.at(-1).t > 450); }
  // 기록지에 그릴 만큼만 남긴 크기. 구간마다 가장 큰 값을 쓴다
  strip(n = 120) { const k = Math.max(1, this.v.length / n); return Array.from({ length: Math.min(n, this.v.length) }, (_, i) => Math.max(...this.v.slice(Math.floor(i * k), Math.max(Math.floor(i * k) + 1, Math.floor((i + 1) * k))))); }
  // 큰 쪽 여덟 번의 가운뎃값에서 주변 소리를 뺀 크기. 문 닫는 소리 하나에 흔들리지 않는다. 못 들었으면 들을 수 있는 가장 작은 크기
  level() {
    if (!this.heard()) return this.gate;
    const top = this.hits.map((h) => h.v).sort((a, b) => b - a).slice(0, 8);
    const k = top.length >> 1, mid = top.length % 2 ? top[k] : (top[k - 1] + top[k]) / 2;
    return Math.sqrt(mid * mid - this.floor * this.floor);
  }
}

export function compare(level, walk) {
  const ratio = level / walk;
  const db = 20 * Math.log10(ratio);
  const band = db <= 3 ? 'night' : db <= 10 ? 'evening' : 'day';
  return { ratio, db, band };
}
