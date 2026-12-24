// 그림을 움직인다: 바닥 기록지, 아래층 전등과 이웃, 벽시계와 창밖.
import { night } from './words.mjs';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);

export class Stage {
  env = 0; kick = 0; swing = 0; speed = 0; wake = 0; stay = false; on = false; idle = 0;
  trail = new Array(180).fill(0);
  constructor(house) { this.house = house; this.trace = $('trace'); this.lamp = $('lamp'); this.below = $('below'); }

  // m 은 걸음 하나를 1로 본 크기
  hit(m) {
    this.env = Math.max(this.env * 0.86, Math.min(3, m));
    if (m > 0.15) this.kick = Math.max(this.kick, Math.min(1, m / 2));
    if (!this.on) { this.on = true; this.idle = 0; requestAnimationFrame(this.draw); }
  }
  draw = (t) => {
    const { trail } = this; trail.push(this.env); trail.shift(); this.env *= 0.9;
    this.trace.setAttribute('points', trail.map((v, i) => `${i * 2.0112},${(26 + (i % 2 ? 1 : -1) * Math.min(25, Math.sqrt(v) * 15)).toFixed(1)}`).join(' '));
    if (this.lamp && !calm) { this.speed += -this.swing * 0.012 - this.speed * 0.025 + this.kick * (this.swing > 0 ? -0.9 : 0.9); this.swing = Math.max(-22, Math.min(22, this.swing + this.speed)); this.lamp.style.transform = `rotate(${this.swing.toFixed(2)}deg)`; }
    if (this.kick > 0.55) this.wake = t + 1400;
    this.below?.classList.toggle('awake', this.stay || t < this.wake); this.kick = 0;
    this.idle = this.env > 0.01 || Math.abs(this.swing) + Math.abs(this.speed) > 0.05 || t < this.wake ? 0 : this.idle + 1;
    if (this.idle < 200) requestAnimationFrame(this.draw); else this.on = false;
  };

  // 고른 동작을 잠깐 보여 준다. 재는 중이 아닐 때만
  show(motion) {
    if (calm) return;
    const [gap, force, n] = { run: [260, 1.1, 9], pedal: [400, 0.25, 6], drop: [1500, 1.6, 2], jump: [1050, 2.4, 3] }[motion];
    this.hush(); this.house.dataset.act = 'move'; let i = 0;
    this.demo = setInterval(() => { this.hit(force * (0.8 + Math.random() * 0.4)); if (++i >= n) this.hush(); }, gap);
  }
  hush() { clearInterval(this.demo); if (this.house.dataset.state === 'idle' || this.house.dataset.state === 'done') this.house.dataset.act = 'still'; }

  // 벽시계는 지금 시각이다. 밤 10시까지 얼마나 남았는지 함께 적는다
  clock() {
    const tick = () => {
      const d = new Date(), n = night(d); this.house.dataset.sky = n.sky;
      $('now').textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      $('left').textContent = n.quiet ? '밤 10시부터 6시까지' : `밤 10시까지 ${n.text}`; $('left2').textContent = n.quiet ? '운동기구는 쉬는 시간' : '그 뒤엔 운동기구 금지';
    };
    tick(); setInterval(tick, 15000);
  }
}
