// 두 폰을 바로 잇는 줄. 서로 지금 상태를 통째로 보내므로 한두 번 빠져도 다음 것으로 맞는다.
// 중계(src/relay.mjs)에 닿지 않아도 쿵은 된다. 그때는 같은 브라우저의 다른 창과만 이어지고, 두 집 사이는 답장 주소가 대신한다.
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
export const newRoom = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => LETTERS[b % LETTERS.length]).join('');

export class Line {
  other = null; near = false; on = false; // 저쪽이 보낸 마지막 상태, 저쪽이 지금 이어져 있는지, 중계에 닿았는지
  skew = 0; best = Infinity; tries = 0; mine = null;
  constructor({ relay, room, side, change }) {
    Object.assign(this, { relay, room, side, change });
    try { this.tab = new BroadcastChannel(`kung-${room}`); this.tab.onmessage = (e) => this.take(e.data, true); this.tab.postMessage({ t: 'hi', side }); } catch { /* 없는 브라우저 */ }
    this.open(); this.beat = setInterval(() => this.ask(), 25000);
    // 카카오톡에 다녀오면 폰이 줄을 끊어 두었을 수 있다. 화면이 돌아오면 바로 다시 잇는다
    this.back = () => { if (!document.hidden && this.ws?.readyState !== 1) this.open(); };
    document.addEventListener('visibilitychange', this.back); addEventListener('online', this.back);
  }
  open() {
    clearTimeout(this.later); if (!this.relay || this.over || this.ws?.readyState === 0) return;
    let ws; try { ws = this.ws = new WebSocket(`${this.relay}${this.room}/${this.side}`); } catch { return; }
    ws.onopen = () => { if (ws !== this.ws) return; this.on = true; this.tries = 0; this.best = Infinity; for (let i = 0; i < 5; i++) setTimeout(() => this.ask(), i * 150); if (this.mine) this.push(this.mine); this.change(); };
    ws.onmessage = (e) => { try { this.take(JSON.parse(e.data)); } catch { /* 알 수 없는 말 */ } };
    ws.onclose = (e) => { if (ws !== this.ws) return; this.on = this.near = false; if (e.code === 4000) this.over = true; else if (!this.over) this.later = setTimeout(() => this.open(), Math.min(20000, 1000 * 2 ** this.tries++)); this.change(); };
  }
  push(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  ask() { this.push({ t: 'clock', c: Date.now() }); }
  // 내 폰의 시각을 두 폰이 함께 쓰는 중계의 시각으로 바꾼다
  common(t) { return Math.round(t + this.skew); }
  tell(state) { this.mine = { t: 'me', side: this.side, ...state }; this.push(this.mine); this.tab?.postMessage(this.mine); }
  take(m, tab = false) {
    if (m.t === 'clock') { const now = Date.now(), trip = now - m.c; if (trip >= 0 && trip < this.best && Number.isFinite(m.s)) { this.best = trip; this.skew = m.s - (m.c + now) / 2; } return; }
    if (m.t === 'hi' && m.side !== this.side && this.mine) return this.tab.postMessage(this.mine);
    if (m.t === 'here') { this.near = Boolean(m[this.side === 'up' ? 'down' : 'up']); if (!this.near) this.other = null; }
    else if (m.t === 'me' && m.side !== this.side) { this.other = m; this.near = true; } else return;
    this.change(tab);
  }
  close() { this.over = true; clearInterval(this.beat); clearTimeout(this.later); this.ws?.close(1000); this.tab?.close(); document.removeEventListener('visibilitychange', this.back); removeEventListener('online', this.back); }
}
