import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Meter, compare } from '../site/meter.mjs';

// hit: 쿵 한 번의 크기. 주변 소리는 0.001 안팎
function run(hit, every = 500, secs = 8) {
  const m = new Meter(); let seed = 7; const bg = () => 0.0008 + 0.0004 * ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let t = 0; t < 2000; t += 20) m.push(t, bg());
  m.settle(); m.begin();
  for (let t = 2000; t < 2000 + secs * 1000; t += 20) m.push(t, Math.hypot(bg(), hit * Math.exp(-((t - 2000) % every) / 60)));
  return m;
}
test('세게 구르면 크게, 비율은 구른 세기를 따라간다', () => {
  const walk = run(0.01), jump = run(0.04), c = compare(jump.level(), walk.level());
  assert.ok(c.ratio > 3.8 && c.ratio < 4.2, String(c.ratio)); assert.equal(c.band, 'day');
  assert.equal(compare(walk.level(), walk.level()).band, 'night');
});
test('발 구른 횟수를 센다', () => assert.equal(run(0.02).hits.length, 16));
test('울림이 길게 남는 큰 소리도 한 번으로 센다', () => {
  for (const [tail, every] of [[90, 560], [140, 560], [90, 350]]) { const m = new Meter(); for (let t = 0; t < 1000; t += 20) m.push(t, 0.001); m.settle(); m.begin(); for (let t = 0; t < every * 10; t += 20) m.push(t, 0.001 + 0.3 * Math.exp(-(t % every) / tail) * (1 + 0.15 * Math.sin(t / 7))); assert.equal(m.hits.length, 10, `${tail} ${every}`); }
});
test('가만히 두면 0번, 못 들은 크기는 문턱값', () => { const m = run(0); assert.equal(m.hits.length, 0); assert.equal(m.heard(), false); assert.equal(m.level(), m.gate); });
test('조용한 걸음도 주변 소리의 네 배면 듣는다', () => assert.ok(run(0.004).heard()));
test('조용히 있을 때 한 번 난 큰 소리에 끌려가지 않는다', () => { const m = new Meter(); for (let i = 0; i < 100; i++) m.push(i * 20, i === 50 ? 0.5 : 0.001); assert.equal(m.settle(), 0.001); });
test('재는 동안 난 문 닫는 소리 하나로 값이 바뀌지 않는다', () => { const m = run(0.01), before = m.level(); m.push(20000, 0.9); assert.ok(Math.abs(m.level() / before - 1) < 0.05); });
test('열 번을 듣고 조용해지면 일찍 끝낸다', () => {
  const m = run(0.02, 500, 5); const last = m.hits.at(-1).t; assert.equal(m.hits.length, 10); assert.equal(m.enough(last + 100), false); assert.equal(m.enough(last + 500), true);
  assert.equal(run(0.02, 500, 4).enough(99999), false); assert.equal(run(0.02, 500, 7).enough(0), true);
});
test('기록지에는 구간마다 가장 큰 값을 남긴다', () => { const s = run(0.03).strip(120); assert.equal(s.length, 120); assert.ok(Math.max(...s) > 0.029); });
