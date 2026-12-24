// 폰 마이크로 들어온 낮은 소리(30~200Hz)의 짧은 구간 크기를 받아 쿵 소리만 골라낸다.
// 화면과 떨어져 있어 node 로도 시험한다.
export class Meter {
  constructor() { this.floor = 0; this.begin(); }
  begin() { this.v = []; this.hits = []; }
  get gate() { return this.floor * 2.5; }
  push(t, v) {
    if (!Number.isFinite(v)) return;
    this.v.push(v);
    if (!this.floor || v < this.gate) return;
    const p = this.hits.at(-1);
    if (p && t - p.t < 250) { if (v > p.v) p.v = v; } else this.hits.push({ t, v });
  }
  // 조용히 있는 동안의 크기. 어쩌다 난 소리 하나에 끌려가지 않게 80번째 백분위를 쓴다
  settle() { const s = [...this.v].sort((a, b) => a - b); this.floor = s.length ? s[Math.floor(s.length * 0.8)] : 0; return this.floor; }
  heard() { return this.hits.length >= 3; }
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

export const times = (r) => (r >= 9.95 ? String(Math.round(r)) : (Math.round(r * 10) / 10).toFixed(1).replace(/\.0$/, ''));
