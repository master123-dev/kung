// 바닥에 놓인 폰의 가속도에서 중력을 빼고 떨림만 남긴다. 화면과 떨어져 있어 node 로도 시험한다.
export class Meter {
  constructor() { this.g = null; this.last = null; this.d = []; this.peaks = []; this.hold = 0; this.floor = 0.012; }
  push(t, x, y, z) {
    if (x == null || Number.isNaN(x)) return 0;
    if (!this.g) { this.g = [x, y, z]; this.last = t; return 0; }
    const dt = Math.min(100, Math.max(1, t - this.last)); this.last = t;
    const k = 1 - Math.exp(-dt / 350);
    const v = [x, y, z].map((a, i) => { const r = a - this.g[i]; this.g[i] += r * k; return r; });
    const m = Math.hypot(...v);
    this.d.push([t, m]);
    const gate = Math.max(this.floor * 5, 0.05);
    if (m > gate) {
      const p = this.peaks[this.peaks.length - 1];
      if (p && t - p.t < 230) { if (m > p.m) { p.m = m; } } else this.peaks.push({ t, m });
    }
    return m;
  }
  begin() { this.d = []; this.peaks = []; }
  rms() { return this.d.length ? Math.sqrt(this.d.reduce((s, [, m]) => s + m * m, 0) / this.d.length) : 0; }
  settle() { this.floor = Math.max(0.004, this.rms()); return this.floor; }
  // 가만히 둔 폰의 떨림을 빼고 남은 크기
  level() { return Math.sqrt(Math.max(1e-8, this.rms() ** 2 - this.floor ** 2)); }
}

export const lying = (x, y, z) => { const n = Math.hypot(x, y, z); return n > 7 && n < 13 && Math.abs(z) / n > 0.94; };

export function compare(level, walk) {
  const ratio = level / walk;
  const db = 20 * Math.log10(ratio);
  const band = db <= 3 ? 'night' : db <= 10 ? 'evening' : 'day';
  return { ratio, db, band };
}

export const times = (r) => (r >= 9.95 ? String(Math.round(r)) : (Math.round(r * 10) / 10).toFixed(1).replace(/\.0$/, ''));
