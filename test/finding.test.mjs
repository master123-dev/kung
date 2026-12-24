import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quiet, compare, byMotion, names } from '../src/finding.mjs';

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
