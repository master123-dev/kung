// 윗집 폰과 아랫집 폰을 바로 이어 주는 중계. Cloudflare Pages가 문을 열고, 방 하나에 Durable Object 하나가 돈다.
// 지나가는 것은 지금 무엇을 하는지와 쿵 소리가 난 시각뿐이다. 소리는 오지 않고, 어디에도 저장하지 않는다. 두 폰이 나가면 방에는 아무것도 남지 않는다.
// 이 중계가 꺼져 있어도 쿵은 된다. 그때는 아랫집이 답장 주소에 시각을 실어 보낸다(site/words.mjs 의 pack).
const HOME = 'https://master123-dev.github.io';
const LONG = 2000, MANY = 900; // 한 번에 보낼 수 있는 글자 수, 한 폰이 보낼 수 있는 횟수

export default {
  async fetch(request, env) {
    const door = new URL(request.url).pathname.match(/^\/([a-z2-9]{10})\/(up|down)$/);
    if (!door) return Response.redirect(`${HOME}/kung/`, 302);
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('두 폰을 잇는 주소입니다. 창으로 여는 쪽이 아닙니다.', { status: 426, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    if (request.headers.get('Origin') !== (env.HOME ?? HOME)) return new Response(null, { status: 403 });
    return env.ROOM.get(env.ROOM.idFromName(door[1])).fetch(request);
  },
};

export class Room {
  constructor(state) { this.state = state; }
  fetch(request) {
    const side = new URL(request.url).pathname.endsWith('/up') ? 'up' : 'down', [mine, theirs] = Object.values(new WebSocketPair());
    for (const old of this.state.getWebSockets(side)) old.close(4000, 'replaced'); // 같은 쪽에서 새로 열면 새 창이 이어받는다
    this.state.acceptWebSocket(theirs, [side]); theirs.serializeAttachment({ side, n: 0 });
    // 먼저 와 있던 폰이 마지막으로 보낸 상태를 들려준다
    for (const ws of this.there(side)) { const { last } = ws.deserializeAttachment(); if (last) theirs.send(last); }
    this.count(); return new Response(null, { status: 101, webSocket: mine });
  }
  there(side) { return this.state.getWebSockets(side === 'up' ? 'down' : 'up').filter((ws) => ws.readyState === 1); }
  count(left) {
    const here = (side) => this.state.getWebSockets(side).some((ws) => ws !== left && ws.readyState === 1), text = JSON.stringify({ t: 'here', up: here('up'), down: here('down') });
    for (const ws of this.state.getWebSockets()) if (ws !== left && ws.readyState === 1) ws.send(text);
  }
  webSocketMessage(ws, text) {
    const now = Date.now(), me = ws.deserializeAttachment(); let m;
    if (typeof text !== 'string' || text.length > LONG || ++me.n > MANY) return ws.close(1008, 'too much');
    try { m = JSON.parse(text); } catch { return; }
    if (m?.t === 'clock') ws.send(JSON.stringify({ t: 'clock', c: m.c, s: now })); // 두 폰의 시계를 이 시계에 맞춘다
    if (m?.t === 'me') { me.last = text; for (const x of this.there(me.side)) x.send(text); }
    ws.serializeAttachment(me);
  }
  webSocketClose(ws) { this.count(ws); }
  webSocketError(ws) { this.count(ws); }
}
