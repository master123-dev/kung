import { test } from 'node:test';
import assert from 'node:assert/strict';
import { times, josa, verdict, night, letter, calendar, pack, unpack, reply, linked, above, much } from '../src/words.mjs';

test('배수 표기', () => { assert.equal(times(4.24), '4.2'); assert.equal(times(1), '1'); assert.equal(times(12.4), '12'); });
test('받침에 맞춰 조사를 붙인다', () => { assert.equal(josa('덤벨', '을', '를'), '덤벨을'); assert.equal(josa('실내 자전거', '을', '를'), '실내 자전거를'); });
test('숫자와 영어로 끝나는 제품 이름은 읽는 소리를 따른다', () => { for (const [w, p] of [['ES370', '을'], ['X3', '을'], ['718S', '를'], ['RX8', '을'], ['M', '을'], ['U2', '를']]) assert.equal(josa(w, '을', '를'), w + p); });
test('어떤 결과에서도 밤 10시 이야기를 빠뜨리지 않는다', () => { for (const band of ['night', 'evening']) assert.match(verdict({ ratio: 1, band }).body, /밤 10시/); });
test('폰이 듣지 못한 쪽이 있으면 적어도, 많아야로 적는다', () => {
  assert.equal(verdict({ ratio: 3, band: 'evening', heard: false }).edge, '적어도 '); assert.equal(verdict({ ratio: 0.5, band: 'night', got: false }).edge, '많아야 ');
});
test('매트를 깔아 줄어든 만큼을 말한다', () => {
  assert.match(verdict({ ratio: 1.5, band: 'evening', bare: 3 }).body, /50% 작아졌습니다/); assert.match(verdict({ ratio: 3, band: 'evening', bare: 3 }).body, /거의 그대로/);
});
test('밤 10시까지 남은 시간', () => {
  assert.deepEqual(night(new Date(2026, 11, 25, 18, 30)).text, '3시간 30분'); assert.equal(night(new Date(2026, 11, 25, 21, 15)).text, '45분');
  assert.equal(night(new Date(2026, 11, 25, 22, 0)).quiet, true); assert.equal(night(new Date(2026, 11, 25, 5, 59)).quiet, true); assert.equal(night(new Date(2026, 11, 25, 6, 0)).quiet, false);
});
test('쪽지에 잰 값과 듣기 주소가 들어간다', () => { const s = letter({ before: '집에서 쓸 덤벨을 사기 전에', ratio: 3.24, mat: 1.5, url: 'https://x/listen/' }); assert.match(s, /덤벨을 사기 전에/); assert.match(s, /3\.2배/); assert.match(s, /1\.5배/); assert.ok(s.endsWith('https://x/listen/')); });
test('알림은 밤 9시 50분', () => assert.match(calendar({ gear: '덤벨', now: new Date(2026, 11, 5) }), /DTSTART;TZID=Asia\/Seoul:20261205T215000/));
test('알림에 우리 집 값을 다시 볼 주소가 들어간다', () => assert.match(calendar({ gear: '덤벨', url: 'https://x/' }), /\r\nURL:https:\/\/x\/\r\n/));
test('쪽지와 답장 주소에 실은 값이 그대로 돌아온다', () => {
  const G = ['run', 'jump']; assert.equal(pack({ k: 'run', r: 4.24, room: 'abcdefghjk' }), 'k=run&r=4.2&room=abcdefghjk'); assert.equal(pack({ k: null, r: null, heard: 0 }), 'heard=0');
  assert.deepEqual(unpack(`#${pack({ k: 'jump', r: 12.4, heard: 7 })}`, G), { k: 'jump', r: 12, room: null, heard: 7, down: null, demo: false, lie: null, got: null }); assert.equal(unpack('#k=run&r=4&heard=7&demo', G).demo, true);
  const down = { from: 1.8e12, to: 1.8e12 + 60000, at: [1.8e12 + 5000, 1.8e12 + 5420] }; assert.deepEqual(unpack(`#${pack({ k: 'run', heard: 2, down })}`, G).down, down); assert.equal(unpack('#room=abcdefghjk', G).room, 'abcdefghjk');
});
test('주소를 손으로 고쳐도 엉뚱한 값은 받지 않는다', () => { for (const x of ['', '#find', '#k=x&r=-1&heard=1e9', '#r=<b>&heard=-3', '#heard=100', '#room=../x&s=<b>', '#room=ABCDEFGHJK&s=1-2']) assert.deepEqual(unpack(x, ['run']), { k: null, r: null, room: null, heard: null, down: null, demo: false, lie: null, got: null }, x); });
test('천장을 여는 주소와 받는 날 주소는 아는 기구와 있는 날짜만 받는다', () => {
  assert.equal(unpack('#lie=run', ['run']).lie, 'run'); assert.equal(unpack('#lie=<b>', ['run']).lie, null); assert.equal(unpack('#k=run&got=2027-01-05', ['run']).got, '2027-01-05'); for (const x of ['#got=2027-02-30', '#got=1', '#got=2027-1-5']) assert.equal(unpack(x, ['run']).got, null, x);
});
test('잰 박자로 운동을 다 하면 몇 번인지 센다', () => {
  const every = (ms) => Array.from({ length: 10 }, (_, i) => 1000 + i * ms), own = { k: 'run', move: every(400) }; assert.equal(much(own), '이 박자로 30분을 뛰면 바닥을 4,500번 칩니다.');
  assert.equal(much(own, { all: 10, on: 7 }), '이 박자로 30분을 뛰면 아랫집에 3,150번쯤 들립니다.'); assert.equal(much(own, { all: 10, on: 0 }), ''); assert.equal(much({ k: 'drop', move: every(1700) }), '열 번씩 세 세트면 바닥을 30번 칩니다.'); assert.equal(much({ k: 'pedal', move: every(650) }), '');
  assert.match(much({ k: 'run', move: [1, 2] }), /^30분을 뛰면 바닥을 4,860번/); // 다섯 번을 못 들었으면 보통 사람의 박자로 센다
});
test('아랫집이 들은 횟수에 따라 다음 할 일이 다르다', () => { assert.match(reply(0).head, /들리지 않았습니다/); assert.match(reply(3).body, /매트를 깔고 한 번 더/); assert.match(reply(8).body, /사기 전에 매트부터/); });
test('컴퓨터가 아랫집 폰을 대신하면 아랫집이 들었다고 말하지 않는다', () => {
  for (const s of ['open', 'listen', 'done']) for (const done of [false, true]) { const line = linked({ on: true, near: true, s, done, desk: true }); assert.match(line, /컴퓨터/); assert.ok(!/아랫집/.test(line), line); }
  assert.match(linked({ on: true, near: true, s: 'listen', wait: true, desk: true }), /맞추는 중/); assert.match(linked({ on: true, near: false, qr: true }), /컴퓨터에서 ‘이 컴퓨터는 아랫집 폰으로 쓰기’/);
});
test('두 폰이 이어진 상태를 한 줄로 알린다', () => {
  assert.match(linked({ on: false, near: false }), /답장 주소로도/); assert.match(linked({ on: true, near: false }), /주소를 열면/); assert.match(linked({ on: true, near: true, s: 'open' }), /주소를 열었습니다/); assert.match(linked({ on: true, near: true, s: 'listen' }), /듣고 있습니다/); assert.match(linked({ on: true, near: true, s: 'listen', wait: true }), /맞추는 중/); assert.match(linked({ on: true, near: true, s: 'done', done: true }), /같은 결과/);
  assert.match(above('move', '뛰기'), /윗집이 뛰기 열 번을 하고 있습니다/); assert.match(above(undefined, '뛰기'), /시작하면/);
});
