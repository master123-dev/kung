import { test } from 'node:test'; import assert from 'node:assert/strict'; import { distill } from '../src/distill.mjs';
const run = (text, ents) => distill([{ week_start: '2026-12-20', question: { slug: 's', text: '실내 자전거 추천' }, models: [{ model_id: 'a', name: '가' }], responses: [{ model_id: 'a', response_text: text, entities: ents.map((name, i) => ({ id: String(i), slug: String(i), name, rank: i + 1 })) }] }], 'c').questions[0];
test('옆줄의 소음 이야기를 다른 제품에 붙이지 않는다', () => {
  const q = run('- 엑사이더 ES370: 튼튼합니다\n- 숀리 엑스바이크: 층간소음 걱정이 적습니다', ['엑사이더 ES370', '숀리 엑스바이크']);
  assert.equal(q.items[0].noise, null); assert.match(q.items[1].noise.text, /층간소음/);
});
test('굵은 글씨 표시와 강조 표시 글자를 지운다', () => {
  const q = run('[강조 표시 시작]**층간소음** 이 걱정이면 매트를 까세요[강조 표시 끝]', []);
  assert.equal(q.answers[0].noise, '층간소음 이 걱정이면 매트를 까세요'); assert.equal(q.answers[0].floor, true);
});
