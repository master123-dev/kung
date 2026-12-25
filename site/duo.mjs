// 아랫집 폰과 같이 재기. 주소를 보내면 방이 하나 생기고, 아랫집이 듣기 시작하면 알려 주고, 다 재면 두 폰이 적은 시각을 맞춘다.
// 혼자 해 볼 때는 컴퓨터에 뜬 QR을 폰으로 찍는다. 그러면 컴퓨터가 아랫집 폰을 대신한다(desk).
import { Line, newRoom } from './line.mjs';
import { tidy, overlap } from './pair.mjs';
import { linked } from './words.mjs';

const $ = (id) => document.getElementById(id);
const HOURS = 3; // 보낸 주소로 다시 이어 주는 시간

export class Duo {
  line = null; own = null; busy = false; since = 0; drawn = ''; waiting = false; about = null; // about 지난번에 맞춰 알아낸 두 폰의 시계 차이
  constructor({ relay, start, draw }) {
    Object.assign(this, { relay, draw });
    $('duo-go').addEventListener('click', start);
    $('duo-off').addEventListener('click', () => { this.line?.close(); this.line = null; try { localStorage.removeItem('kung-room'); } catch { /* 막힘 */ } $('duo').hidden = true; });
    try { const kept = JSON.parse(localStorage.getItem('kung-room')); if (kept && Date.now() - kept.t < HOURS * 3600000) this.open(kept.room, kept.shy); } catch { /* 없음 */ }
  }
  // 보낼 주소에 실을 방 이름. 처음 보낼 때 만든다
  room() { this.enter(this.line?.room ?? newRoom()); return this.line.room; }
  // shy: QR을 찍고 들어왔다. 한 번 재기 전에는 아무 말도 띄우지 않다가, 재고 나면 컴퓨터와 같이 재는 길을 알려 준다
  enter(room, shy = false) {
    try { localStorage.setItem('kung-room', JSON.stringify({ room, shy, t: Date.now() })); } catch { /* 막힘 */ }
    if (this.line?.room === room) { this.shy = shy; this.look(); } else { this.line?.close(); this.open(room, shy); }
  }
  open(room, shy = false) { this.shy = shy; this.line = new Line({ relay: this.relay, room, side: 'up', change: () => this.look() }); this.line.tell({ s: 'idle' }); this.look(); }
  get lower() { return this.line?.other ? tidy(this.line.other) : null; }

  // 재는 동안 아래층에 지금 무엇을 하는지 알린다
  step(s, k) {
    if (!this.line) return; this.busy = !['idle', 'done'].includes(s); if (s === 'walk' || s === 'move') this.since = this.line.common(Date.now());
    if (s === 'place') { this.own = null; this.drawn = ''; } if (s !== 'done') this.line.tell({ s, k }); this.look();
  }
  // 다 쟀다: 내가 적은 시각을 보낸다. 아랫집 폰이 듣기를 마쳤다고 하면 맞춰 본다. 4초를 기다려도 말이 없으면 그때까지 받은 것으로 맞춘다. 맞춰 볼 아랫집 폰이 있으면 참
  finish(own) {
    if (!this.line) return false; const shift = (l) => l.map((t) => this.line.common(t)); this.waiting = true; clearTimeout(this.late); this.late = setTimeout(() => { this.waiting = false; this.look(); }, 4000);
    this.own = { ...own, about: this.about, walk: shift(own.walk), move: shift(own.move) }; this.line.tell({ s: 'done', ...this.own }); this.look(); return Boolean(this.lower && overlap(this.own, this.lower));
  }
  look() {
    if (!this.line) return; const { on, near, other } = this.line, low = this.lower, wait = Boolean(this.waiting && !this.drawn && near && low && overlap(this.own, low)), hearing = !wait && near && (other?.s === 'quiet' || other?.s === 'listen');
    const desk = Boolean(other?.desk); $('duo').hidden = this.busy || (this.shy && !near && !this.own); $('duo').classList.toggle('ready', hearing); $('duo-say').textContent = linked({ on: on || near, near, s: other?.s, done: Boolean(this.drawn), wait, desk, qr: this.shy }); $('duo-go').hidden = !hearing; $('duo-off').hidden = hearing || wait; $('duo-off').textContent = this.shy && !near ? '닫기' : '그만 잇기';
    $('lower').hidden = !(this.busy && hearing && this.since); $('lower').firstChild.textContent = desk ? '컴퓨터' : '아랫집 폰'; $('lower').querySelector('i').textContent = low?.at.filter((t) => t >= this.since - 200).length ?? 0;
    if (!this.own || !low || !overlap(this.own, low) || (this.waiting && other.s !== 'done')) return;
    const now = JSON.stringify(low); if (now === this.drawn) return; this.drawn = now; const r = this.draw(this.own, low, desk); if (r.sure && r.walk.on + r.move.on > 3) this.about = r.off;
  }
}
