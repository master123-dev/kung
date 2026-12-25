// 실제로 떠 있는 중계가 두 폰을 이어 주는지 본다. 쓰는 법: node test/live.mjs [wss://중계 주소/] [쿵 주소] (node 22 이상)
const relay = process.argv[2] ?? 'wss://kung-room.pages.dev/', HOME = process.argv[3] ?? 'https://master123-dev.github.io', wait = (ms) => new Promise((r) => setTimeout(r, ms));
const room = Array.from({ length: 10 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');
const enter = (side, origin = HOME) => new Promise((ok, no) => {
  const ws = new WebSocket(`${relay}${room}/${side}`, { headers: { Origin: origin } }), p = { got: [], begun: performance.now(), say: (m) => ws.send(JSON.stringify(m)), leave: () => ws.close(1000) };
  ws.onmessage = (e) => p.got.push(JSON.parse(e.data)); ws.onclose = (e) => { p.shut = e.code; no(new Error(`닫힘 ${e.code}`)); }; ws.onerror = () => no(new Error('이어지지 않음')); ws.onopen = () => { p.took = Math.round(performance.now() - p.begun); ok(p); };
});
const check = (name, ok, more = '') => { console.log(`${ok ? '맞음' : '틀림'}  ${name}  ${more}`); if (!ok) process.exitCode = 1; };

const up = await enter('up'); up.say({ t: 'me', side: 'up', s: 'walk' }); await wait(600); const down = await enter('down'); await wait(800);
check('나중에 온 폰이 먼저 온 폰의 상태를 듣는다', down.got.some((m) => m.t === 'me' && m.s === 'walk'), `잇는 데 ${up.took}ms, ${down.took}ms`);
const sent = performance.now(); down.say({ t: 'me', side: 'down', s: 'listen', at: [1, 2] }); while (up.got.at(-1)?.s !== 'listen' && performance.now() - sent < 4000) await wait(5); check('아랫집이 들은 때가 윗집으로 간다', up.got.at(-1)?.s === 'listen', `${Math.round(performance.now() - sent)}ms`);
const c = Date.now(); up.say({ t: 'clock', c }); await wait(800); const k = up.got.find((m) => m.t === 'clock'); check('중계의 시계를 알려 준다', k?.c === c && Math.abs(k.s - c) < 5000, `차이 ${k ? k.s - c : '?'}ms`);
down.leave(); await wait(800); check('나가면 저쪽이 안다', up.got.at(-1)?.t === 'here' && !up.got.at(-1).down);
const again = await enter('up'); await wait(600); check('같은 집에서 새로 열면 새 창이 이어받는다', up.shut === 4000); again.leave();
check('쿵이 아닌 곳에서는 열리지 않는다', await enter('up', 'https://example.com').then(() => false, () => true));
await wait(300); process.exit();
