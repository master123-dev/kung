import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rooms } from './fake-room.mjs';

const HOME = 'https://home.test', kinds = (p) => p.heard().map((m) => m.t);

test('먼저 와 있던 폰의 상태를 나중에 온 폰이 듣는다', async () => {
  const enter = rooms(HOME), up = await enter('abcdefghjk/up'); up.say({ t: 'me', side: 'up', s: 'walk' });
  const down = await enter('abcdefghjk/down'); assert.deepEqual(down.heard(), [{ t: 'me', side: 'up', s: 'walk' }, { t: 'here', up: true, down: true }]);
  down.say({ t: 'me', side: 'down', s: 'listen', at: [1, 2] }); assert.deepEqual(up.heard().at(-1), { t: 'me', side: 'down', s: 'listen', at: [1, 2] });
  down.leave(); assert.deepEqual(up.heard().at(-1), { t: 'here', up: true, down: false });
});
test('다른 방의 말은 들리지 않는다', async () => { const enter = rooms(HOME), a = await enter('aaaaaaaaaa/up'), b = await enter('bbbbbbbbbb/down'); a.say({ t: 'me', side: 'up', s: 'walk' }); assert.deepEqual(kinds(b), ['here']); });
test('같은 집에서 새로 열면 새 창이 이어받는다', async () => {
  const enter = rooms(HOME), old = await enter('abcdefghjk/up'), down = await enter('abcdefghjk/down'), now = await enter('abcdefghjk/up');
  assert.equal(old.line.shut, 4000); down.say({ t: 'me', side: 'down', s: 'open' }); assert.equal(now.heard().at(-1).s, 'open'); assert.equal(down.heard().at(-1).up, true);
});
test('시계를 물으면 중계의 시각을 알려 준다', async () => { const up = await rooms(HOME)('abcdefghjk/up'), t = Date.now(); up.say({ t: 'clock', c: 5 }); const m = up.heard().at(-1); assert.equal(m.c, 5); assert.ok(Math.abs(m.s - t) < 1000); });
test('쿵이 아닌 곳에서 열거나, 너무 길거나 많은 말은 받지 않는다', async () => {
  const enter = rooms(HOME); assert.equal((await enter('abcdefghjk/up', { origin: 'https://other.test' })).status, 403); assert.equal((await enter('abcdefghjk/up', { upgrade: '' })).status, 426);
  for (const p of ['', 'short/up', 'abcdefghjk/side', 'ABCDEFGHJK/up']) assert.equal((await enter(p)).status, 302, p);
  const long = await enter('abcdefghjk/up'); long.say('x'.repeat(2001)); assert.equal(long.line.shut, 1008);
  const many = await enter('abcdefghjk/up'); for (let i = 0; i <= 900 && !many.line.shut; i++) many.say({ t: 'clock', c: i }); assert.equal(many.line.shut, 1008);
  const odd = await enter('abcdefghjk/up'); odd.say('{'); odd.say('null'); odd.say({ t: 'boo' }); assert.equal(odd.line.readyState, 1);
});
