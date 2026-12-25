// 두 폰을 잇는 중계(src/relay.mjs)를 Cloudflare 없이 node 에서 그대로 돌린다. Durable Object 가 주는 것만 흉내 낸다
import relay, { Room } from '../src/relay.mjs';

const Real = globalThis.Response; // node 의 Response 는 101 을 만들지 못한다
globalThis.Response = Object.assign(function (body, init) { return init?.status === 101 ? init : new Real(body, init); }, { redirect: (...a) => Real.redirect(...a) });
class Socket {
  readyState = 1; got = [];
  send(text) { if (this.readyState !== 1) throw new Error('닫힌 줄에 보냈다'); this.peer.got.push(text); this.peer.onmessage?.(text); }
  close(code = 1000, reason = '') { if (this.readyState !== 1) return; this.readyState = this.peer.readyState = 3; this.peer.shut = code; this.peer.onclose?.(code, reason); }
  serializeAttachment(v) { this.kept = JSON.stringify(v); }
  deserializeAttachment() { return JSON.parse(this.kept); }
}
globalThis.WebSocketPair = class { constructor() { const [a, b] = [new Socket(), new Socket()]; a.peer = b; b.peer = a; this[0] = a; this[1] = b; } };

export function rooms(HOME) {
  const open = new Map(), get = (name) => {
    if (!open.has(name)) { const all = []; open.set(name, new Room({ acceptWebSocket: (ws, tags) => all.push([ws, tags]), getWebSockets: (tag) => all.filter(([ws, tags]) => ws.readyState !== 3 && (!tag || tags.includes(tag))).map(([ws]) => ws) })); }
    return open.get(name);
  };
  // 폰 하나가 문을 두드린다. 들어가면 말하기(say), 나가기(leave), 여태 들은 말(got)이 생긴다
  return async (path, { origin = HOME, upgrade = 'websocket' } = {}) => {
    const r = await relay.fetch(new Request(`https://relay.test/${path}`, { headers: { ...(upgrade ? { Upgrade: upgrade } : {}), Origin: origin } }), { HOME, ROOM: { idFromName: (n) => n, get } });
    if (r.status !== 101) return { status: r.status, to: r.headers.get('location') };
    const line = r.webSocket, theirs = line.peer, room = get(path.split('/')[0]);
    return { status: 101, line, got: line.got, heard: () => line.got.map((t) => JSON.parse(t)), say: (m) => room.webSocketMessage(theirs, typeof m === 'string' ? m : JSON.stringify(m)), leave: () => { theirs.readyState = 2; room.webSocketClose(theirs); theirs.readyState = line.readyState = 3; } };
  };
}
