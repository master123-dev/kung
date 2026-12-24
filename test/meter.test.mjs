import test from 'node:test';
import assert from 'node:assert/strict';
import { Meter, compare, times } from '../site/meter.mjs';
import { distill, motionOf, noiseSentence } from '../src/distill.mjs';

// hit: 쿵 한 번의 크기. 주변 소리는 0.001 안팎
function run(hit, every = 500, secs = 8) {
  const m = new Meter(); let seed = 7; const bg = () => 0.0008 + 0.0004 * ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let t = 0; t < 2000; t += 20) m.push(t, bg());
  m.settle(); m.begin();
  for (let t = 2000; t < 2000 + secs * 1000; t += 20) m.push(t, Math.hypot(bg(), hit * Math.exp(-((t - 2000) % every) / 60)));
  return m;
}
test('세게 구르면 크게, 비율은 구른 세기를 따라간다', () => {
  const walk = run(0.01), jump = run(0.04); const c = compare(jump.level(), walk.level());
  assert.ok(c.ratio > 3.8 && c.ratio < 4.2, String(c.ratio)); assert.equal(c.band, 'day');
  assert.equal(compare(walk.level(), walk.level()).band, 'night');
});
test('발 구른 횟수를 센다', () => { const n = run(0.02).hits.length; assert.equal(n, 16); });
test('가만히 두면 0번, 못 들은 크기는 문턱값', () => { const m = run(0); assert.equal(m.hits.length, 0); assert.equal(m.heard(), false); assert.equal(m.level(), m.gate); });
test('조용한 걸음도 주변 소리의 네 배면 듣는다', () => assert.ok(run(0.004).heard()));
test('조용히 있을 때 한 번 난 큰 소리에 끌려가지 않는다', () => { const m = new Meter(); for (let i = 0; i < 100; i++) m.push(i * 20, i === 50 ? 0.5 : 0.001); assert.equal(m.settle(), 0.001); });
test('배수 표기', () => { assert.equal(times(4.24), '4.2'); assert.equal(times(1), '1'); assert.equal(times(12.4), '12'); });
test('질문을 운동으로 나눈다', () => {
  assert.equal(motionOf('집에서 쓰기 좋은 접이식 러닝머신 추천해 줘'), 'run');
  assert.equal(motionOf('가정용 실내 자전거 추천해 줘'), 'pedal');
  assert.equal(motionOf('홈트용 덤벨 추천해 줘'), 'drop');
  assert.equal(motionOf('미끄럽지 않은 요가매트 추천해 줘'), 'jump');
  assert.equal(motionOf('가성비 좋은 홈트 기구 브랜드는?'), 'any');
});
test('소음 문장만 뽑고 없으면 null', () => {
  assert.equal(noiseSentence('**특징**: 고무 헤드로 층간 소음을 줄여 줌\n가격은 쌈'), '특징: 고무 헤드로 층간 소음을 줄여 줌');
  assert.equal(noiseSentence('가격이 쌉니다. 색이 곱습니다.'), null);
});
test('응답을 줄인다', () => {
  const w = distill([{ week_start: '2000-01-02', question: { slug: 's', text: '홈트용 덤벨 추천해 줘' }, models: [{ model_id: 'a', name: 'A' }, { model_id: 'b', name: 'B' }],
    responses: [
      { model_id: 'a', status: 'ok', response_text: '1. 시험덤벨은 바닥에 놓을 때 소음이 적음\n2. 둘째', entities: [{ id: '1', slug: 'x', name: '시험덤벨', rank: 1 }, { id: '2', slug: 'y', name: '둘째', rank: 2 }] },
      { model_id: 'b', status: 'ok', response_text: '둘째가 좋습니다', entities: [{ id: '2', slug: 'y', name: '둘째', rank: 1 }] },
      { model_id: 'c', status: 'failed', response_text: null, entities: [] }] }], 'c');
  const q = w.questions[0];
  assert.equal(q.answers.length, 2);
  assert.deepEqual(q.items.map((i) => i.name), ['둘째', '시험덤벨']);
  assert.equal(q.items[1].noise.text, '시험덤벨은 바닥에 놓을 때 소음이 적음');
  assert.equal(q.items[0].noise, null);
});
test('재는 동안 난 문 닫는 소리 하나로 값이 바뀌지 않는다', () => {
  const m = run(0.01), before = m.level(); m.push(20000, 0.9); assert.ok(Math.abs(m.level() / before - 1) < 0.05);
});
