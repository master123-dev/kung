import { test } from 'node:test';
import assert from 'node:assert/strict';
import { match, overlap, packTimes, unpackTimes, tidy, tidyUp, pretend, beat } from '../src/pair.mjs';
import { through } from '../src/through.mjs';
import { paired } from '../src/words.mjs';

// 윗집: 열 번 걷고, 쉬고, 열 번 뛴다. 아랫집: 그 가운데 몇 번이 조금 늦게 들리고 시계는 off 만큼 다르다
const T = 1.8e12, walk = beat(T, 560), move = beat(T + 9000, 420), own = { k: 'run', walk, move };
const below = (list, { off = 0, stray = [] } = {}) => ({ from: T - 20000 + off, to: T + 40000 + off, at: [...list.map((t, i) => t + 55 + ((i * 7) % 5) * 9), ...stray].map((t) => t + off).sort((a, b) => a - b) });
const pick = (l, ...n) => n.map((i) => l[i - 1]);

test('두 폰의 시계가 달라도 아래층까지 간 쿵만 센다', () => {
  for (const off of [0, -300, 900, -2500, 41000]) { const r = match(own, below(pick(move, 1, 2, 4, 5, 7, 9, 10), { off })); assert.deepEqual([r.sure, r.walk.on, r.walk.all, r.move.on, r.move.all, r.other.length], [true, 0, 10, 7, 10, 0], String(off)); assert.deepEqual(r.move.at.map((x) => +x.on), [1, 1, 0, 1, 1, 0, 1, 0, 1, 1]); }
});
test('문 닫는 소리처럼 때가 맞지 않는 소리는 뺀다', () => {
  for (const off of [0, 300, -700]) { const r = match(own, below(pick(move, 1, 3, 4, 6, 8, 9), { off, stray: [T - 9000, walk[3] + 270, T + 7000, move[9] + 5000] })); assert.deepEqual([r.sure, r.walk.on, r.move.on, r.other.length], [true, 0, 6, 2], String(off)); }
});
test('두 번만 들렸을 때는 두 폰의 시계 차이를 알고 있어야 믿는다', () => {
  const low = below(pick(move, 3, 8), { off: 300 }), r = (about) => match({ ...own, walk: [], about }, { ...low, from: move[0] - 5000, to: move[9] + 2500 }); assert.deepEqual([r(null).sure, r(null).near], [false, 2]); assert.deepEqual([r(360).sure, r(360).move.on], [true, 2]);
});
test('우리 집과 상관없는 소리만 들렸으면 들렸다고 하지 않는다', () => {
  const r = match(own, below([], { stray: [T - 8000, T + 2280, T + 7300, T + 11150] })); assert.deepEqual([r.sure, r.move.on, r.walk.on, r.other.length], [false, 0, 0, 3]);
  const away = match(own, below([], { stray: [T - 8000, T + 25000] })); assert.deepEqual([away.sure, away.total], [true, 0], '재기 한참 앞뒤에 난 소리는 따지지 않는다');
});
test('아무것도 못 들었으면 0번이고, 듣고 있지 않던 때의 쿵은 세지 않는다', () => {
  const none = match(own, below([])); assert.deepEqual([none.sure, none.total, none.move.all, none.move.on], [true, 0, 10, 0]);
  const late = { ...below(move), from: move[0] - 100 }; assert.deepEqual([match(own, late).walk.all, match(own, late).move.on], [0, 10]);
});
test('시각을 주소에 실었다가 그대로 되살린다', () => {
  const low = below(pick(move, 1, 2, 5), { off: 1234 }), back = unpackTimes(packTimes(low)); assert.ok(packTimes(low).length < 40); assert.ok(Math.abs(back.from - low.from) <= 5); back.at.forEach((t, i) => assert.ok(Math.abs(t - low.at[i]) <= 10)); assert.deepEqual(unpackTimes(packTimes({ ...low, at: [] })).at, []);
  for (const x of [undefined, '', 'abc', '2alvl8e8', '2alvl8e8-zzzz', '<script>', `2alvl8e8-6y0${'-1'.repeat(80)}`]) assert.equal(unpackTimes(x), null, String(x));
});
test('저쪽 폰이 이상한 값을 보내도 숫자만 남긴다', () => { assert.equal(tidy({ from: 'x', to: 1 }), null); assert.deepEqual(tidy({ from: 1, to: 2, at: [3, '<b>', null, NaN] }).at, [3]); assert.deepEqual(tidyUp(null), { k: undefined, mat: false, was: null, about: null, walk: [], move: [] }); assert.equal(tidy({ from: 1, to: 2, at: Array(500).fill(1) }).at.length, 60); });
test('잰 때가 겹치지 않으면 맞춰 보지 않는다', () => { assert.equal(overlap(own, below([])), true); assert.equal(overlap(own, { from: T + 60000, to: T + 90000 }), false); assert.equal(overlap({ move: [] }, below([])), false); });
test('보기로 든 값도 진짜와 같은 계산을 거친다', () => { const r = match(own, pretend(own, 0.7)); assert.deepEqual([r.sure, r.walk.on, r.move.on, r.other.length], [true, 0, 7, 1]); });
test('그림에는 쿵마다 못이 하나씩 있고, 들린 것만 바닥을 지난다', () => {
  const s = through(match(own, pretend(own, 0.7)), { did: '뛰기' }), n = (re) => [...s.matchAll(re)].length; assert.deepEqual([n(/class="pin on/g), n(/class="pin off/g), n(/class="else"/g)], [7, 13, 1]); assert.match(s, /aria-label="걷기 10번 가운데 0번이 아랫집 폰에 들렸다\. 뛰기 10번 가운데 7번이/); assert.ok(!/NaN|undefined/.test(s));
  for (const one of [{ walk: [], move }, { walk, move: move.slice(0, 1) }, { walk: walk.slice(0, 1), move: [] }]) assert.ok(!/NaN|undefined/.test(through(match(one, below([])), { did: '뛰기' })));
});
test('컴퓨터와 맞춘 결과는 아랫집 값이 아니라고 말한다', () => {
  const say = (low, more) => { const v = paired(match(own, low), { did: '뛰기', desk: true, ...more }); return `${v.head} ${v.body}`; }, seven = below(pick(move, 1, 2, 4, 5, 7, 9, 10), { stray: [T + 7000] });
  assert.match(say(seven), /^뛰기 10번 가운데 7번이 컴퓨터에 들렸습니다.*사기 전에 아랫집 폰으로도 재 보세요.*다른 소리 1번은 내가 쿵 한 때와/); assert.match(say(seven, { up: false }), /^뛰기 10번 가운데 7번이 이 컴퓨터에 들렸습니다/);
  for (const low of [seven, below([]), below([], { stray: [T + 2280, T + 7300, T + 11150] })]) for (const up of [true, false]) assert.ok(!/아랫집에 들|윗집이|우리 집/.test(say(low, { up })), say(low, { up }));
  const s = through(match(own, seven), { did: '뛰기', desk: true, who: '이 폰', low: '컴퓨터' }); assert.match(s, /7번이 컴퓨터에 들렸다/); assert.ok(!/아랫집/.test(s));
});
test('맞춘 결과를 두 집 화면에 맞게 말한다', () => {
  const say = (low, { about = null, ...more } = {}) => { const v = paired(match({ ...own, about }, low), { did: '뛰기', ...more }); return `${v.head} ${v.body}`; }, seven = below(pick(move, 1, 2, 4, 5, 7, 9, 10), { stray: [T + 7000] });
  assert.match(say(seven), /^뛰기 10번 가운데 7번이 아랫집에 들렸습니다\. 걷는 소리는 들리지 않았습니다\. 사기 전에 매트부터.*다른 소리 1번은 우리 집이/); assert.match(say(seven, { up: false }), /7번이 이 폰에 들렸습니다.*다른 소리 1번은 윗집이/);
  assert.match(say(below(pick(move, 2, 6)), { mat: true, was: 7, about: 70 }), /^매트 위 뛰기 10번 가운데 2번이.*매트를 깔자 7번에서 2번으로 줄었습니다/); assert.match(say(seven, { mat: true, was: 7 }), /매트를 깔아도 줄지 않았습니다/);
  assert.match(say(below([])), /한 번도 들리지 않았습니다.*밤 10시 전에만/); assert.match(say(below([], { stray: [T + 2280, T + 7300, T + 11150] })), /들렸다고 보기 어렵습니다/);
});
