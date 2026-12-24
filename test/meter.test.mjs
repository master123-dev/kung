import test from 'node:test';
import assert from 'node:assert/strict';
import { Meter, lying, compare, times } from '../site/meter.mjs';
import { distill, motionOf, noiseSentence } from '../src/distill.mjs';

function run(hit, every = 500, secs = 8) {
  const m = new Meter(); let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.02;
  for (let t = 0; t < 2000; t += 16) m.push(t, rnd(), rnd(), 9.81 + rnd());
  m.settle(); m.begin();
  for (let t = 2000; t < 2000 + secs * 1000; t += 16) {
    const p = (t - 2000) % every; const s = hit * Math.exp(-p / 40) * Math.cos(p / 6);
    m.push(t, rnd(), rnd(), 9.81 + rnd() + s);
  }
  return m;
}
test('세게 구르면 크게, 비율은 두드린 세기를 따라간다', () => {
  const walk = run(0.4), jump = run(1.6);
  const c = compare(jump.level(), walk.level());
  assert.ok(c.ratio > 3.2 && c.ratio < 4.8, String(c.ratio));
  assert.equal(c.band, 'day');
  assert.equal(compare(walk.level(), walk.level()).band, 'night');
});
test('발 구른 횟수를 센다', () => { const n = run(0.8).peaks.length; assert.ok(n >= 15 && n <= 17, String(n)); });
test('가만히 두면 구른 횟수가 0', () => assert.equal(run(0).peaks.length, 0));
test('눕힌 폰만 알아본다', () => { assert.ok(lying(0.1, 0.2, 9.8)); assert.ok(lying(0, 0, -9.8)); assert.ok(!lying(0, 9.8, 0.3)); });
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
  assert.equal(q.items[1].noise.text, '1. 시험덤벨은 바닥에 놓을 때 소음이 적음');
  assert.equal(q.items[0].noise, null);
});
