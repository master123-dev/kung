import { test } from 'node:test';
import assert from 'node:assert/strict';
import { times, josa, verdict, night, letter, calendar } from '../site/words.mjs';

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
