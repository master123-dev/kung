import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quiet, compare, byMotion, names, fade } from '../src/finding.mjs';

const a = (model, db, cites, more = {}) => ({ model, db, cites, noise: null, floor: false, step: null, ...more });
const week = (start, answers, items = [{ slug: 'x', name: '가나 A1', by: ['가'] }]) => ({ week_start: start, questions: [{ slug: 'bike', text: '자전거', motion: 'pedal', asked: answers.length, answers, items }], sources: { m1: { url: 'https://a.kr/1', title: '글' } } });
const weeks = [
  week('2026-12-06', [a('가', [{ v: 8, item: 'x', text: '8dB' }], ['m1', 'z']), a('나', [], ['z'])]),
  week('2026-12-13', [a('나', [{ v: 9, item: 'x', text: '9dB' }], ['m1']), a('다', [{ v: 45, item: 'x', text: '45dB' }], ['z'], { floor: true })], [{ slug: 'x', name: '가나 A1', by: ['나'] }, { slug: 'y', name: '다라 B2', by: ['다'] }]),
];

test('조용하다는 숫자를 적은 답들이 함께 단 출처를 찾는다', () => {
  const q = quiet(weeks);
  assert.deepEqual([q.n, q.of, q.lo, q.hi, q.shared, q.source.url], [2, 4, 8, 9, 2, 'https://a.kr/1']);
  assert.deepEqual(q.without, { n: 2, told: 0 });
  assert.equal(quiet([week('2026-12-06', [a('가', [], [])])]), null);
});
test('사양과 10dB 넘게 벌어진 숫자만 다르다고 센다', () => {
  const c = compare(weeks, { on: '2026-12-24', by: '다나와', specs: [{ items: ['x'], name: '가나 A1', listed: 45, url: 'u' }, { items: ['없음'], name: '안 나온 것', listed: 1, url: 'u' }] });
  assert.equal(c.n, 1); assert.equal(c.off[0].n, 2); assert.equal(c.off[0].right, 1); assert.deepEqual(c.gaps, [37, 37]);
});
test('기구마다 답을 센다', () => { const b = byMotion(weeks).pedal; assert.deepEqual([b.n, b.floor, b.told, b.lo, b.hi, b.slug], [4, 1, 3, 8, 45, 'bike']); });
test('주를 넘겨 이름을 모은다', () => {
  const l = names(weeks, { specs: [] }), x = l.find((n) => n.slug === 'x');
  assert.deepEqual([x.first, x.last, x.weeks, x.db.length], ['2026-12-06', '2026-12-13', 2, 3]); assert.equal(l.length, 2);
});

const run = (start, said) => ({ week_start: start, questions: [{ slug: 'mill', text: '러닝머신', motion: 'run', asked: said.length, items: [], answers: said.map(([m, step]) => a(m, [], [], { step, noise: step ?? '저소음입니다' })) }], sources: {} });
test('발소리를 알린 AI에게 한 주 뒤 다시 물었을 때 그 말이 남았는지 센다', () => {
  const f = fade([run('2026-11-29', [['가', '발 충격은 따로입니다'], ['나', null]]), run('2026-12-06', [['가', '발 충격은 따로입니다'], ['나', '뛰면 울립니다']]), run('2026-12-13', [['가', null], ['나', null]]), run('2026-12-20', [['가', '발 충격은 따로입니다'], ['다', null]])]);
  assert.deepEqual([f.n, f.of, f.asked, f.lost, f.always, f.models], [4, 8, 3, 2, 0, 3]); // 마지막 주에 알린 것은 다음 주가 없어 세지 않는다
  assert.deepEqual(f.gone, { from: '2026-12-06', to: '2026-12-13', n: 2, of: 2 });
  assert.deepEqual(f.rows, [[true, true, false, true], [false, true, false, null], [null, null, null, false]], '묻지 않은 주는 비워 둔다');
  assert.deepEqual(f.said[1].next, { week: '2026-12-13', told: false, text: '저소음입니다' }); assert.equal(f.said.at(-1).next, null);
});
test('빠진 주가 있으면 건너뛰어 견주지 않고, 묻는 곳이 달라졌으면 사라졌다고 하지 않는다', () => {
  const skip = fade([run('2026-12-06', [['가', '뛰면 울립니다'], ['나', '뛰면 울립니다']]), run('2026-12-20', [['가', null], ['나', null]])]); assert.deepEqual([skip.asked, skip.lost, skip.gone], [0, 0, null]);
  const other = fade([run('2026-12-06', [['가', '뛰면 울립니다'], ['나', '뛰면 울립니다']]), run('2026-12-13', [['가', null], ['다', null]])]); assert.deepEqual([other.asked, other.lost, other.gone], [1, 1, null]); assert.equal(fade(weeks), null);
});

test('한 글을 뺄 때 중복 인용, 겹친 모델, 상한 20dB를 구별한다', () => {
  const sample = week('2026-12-06', [
    a('가', [{ v: 8 }, { v: 12 }], ['m1','m1','m2']),
    a('나', [{ v: 10 }], ['m1']),
    a('가', [{ v: 8, hi: 20 }], ['m2']),
    a('다', [], []),
  ]);
  sample.sources.m2 = { url: 'https://a.kr/2', title:'다른 글' };
  const q = quiet([sample]);
  assert.deepEqual([q.n, q.shared, q.omit.distinct, q.omit.common], [2,2,2,1]);
  assert.deepEqual(q.omit.choices.map(c => [c.excluded, c.remaining, c.low, c.models, c.weeks]), [[2,2,0,0,0],[2,2,1,1,1]]);
});

test('비교할 그룹이 비면 0건으로 오인할 선택지를 만들지 않는다', () => {
  const q = quiet([week('2026-12-06', [a('가', [{ v: 8 }], ['m1'])])]);
  assert.deepEqual(q.omit.choices, []);
});
