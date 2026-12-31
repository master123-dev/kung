import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distill, motionOf, noiseSentence, stepSentence, decibels, mark } from '../src/distill.mjs';

const one = (text, names = [], more = {}) => distill([{ week_start: '2026-12-20', question: { slug: 's', text: '실내 자전거 추천' }, models: [{ model_id: 'a', name: '가' }],
  responses: [{ model_id: 'a', response_text: text, entities: names.map((name, i) => ({ slug: `n${i}`, name, rank: i + 1 })), ...more }] }], 'c');

test('질문을 운동으로 나눈다', () => {
  assert.equal(motionOf('집에서 쓰기 좋은 접이식 러닝머신 추천해 줘'), 'run');
  assert.equal(motionOf('가정용 실내 자전거 추천해 줘'), 'pedal');
  assert.equal(motionOf('홈트용 덤벨 추천해 줘'), 'drop');
  assert.equal(motionOf('미끄럽지 않은 요가매트 추천해 줘'), 'jump');
  assert.equal(motionOf('가성비 좋은 홈트 기구 브랜드는?'), 'any');
});
test('소음 문장만 뽑고, 없으면 null', () => {
  assert.equal(noiseSentence('**특징**: 고무 헤드로 층간 소음을 줄여 줌\n가격은 쌈'), '특징: 고무 헤드로 층간 소음을 줄여 줌');
  assert.equal(noiseSentence('가격이 쌉니다. 색이 곱습니다.'), null);
});
test('발 충격은 따로라고 말한 문장을 찾는다', () => {
  assert.match(stepSentence('조용합니다. 저소음 모터라도 달릴 때 바닥에 전해지는 충격은 따로입니다.'), /충격/);
  assert.equal(stepSentence('조용합니다. 접어서 보관합니다.'), null);
  assert.equal(stepSentence('아파트라면 광고의 저소음만 믿기보다 층간 진동 방지 매트를 확인하세요.'), null, '발이나 충격이라는 말이 없으면 세지 않는다');
  assert.match(stepSentence('모터 소리보다 발이 구르는 진동이 아랫집에 울립니다.'), /발이 구르는/);
  assert.match(stepSentence('달리기를 하면 진동이 생기므로 아파트라면 걷기 위주가 안전합니다.'), /달리기를 하면/);
  assert.equal(stepSentence('강한 충격을 동반한 달리기보다는 넓은 벨트를 원하는 경우에 맞습니다.'), null);
});
test('옆줄의 소음 이야기를 다른 제품에 붙이지 않는다', () => {
  const q = one('- 가나 A1: 튼튼합니다\n- 다라 B2: 층간소음 걱정이 적습니다', ['가나 A1', '다라 B2']).questions[0];
  assert.equal(q.items[0].noise, null); assert.match(q.items[1].noise.text, /층간소음/);
});
test('dB 숫자를 바로 앞 이름에 붙이고, 범위는 두 값으로 읽는다', () => {
  const e = [{ slug: 'x', name: '가나 A1' }, { slug: 'y', name: '다라 B2' }];
  assert.deepEqual(decibels('가나 A1은 8dB, 다라 B2는 32~47dB입니다.', e).map(({ v, hi, item }) => [v, hi, item]), [[8, undefined, 'x'], [32, 47, 'y']]);
  assert.deepEqual(decibels('## 1) 가나 A1\n- 소음 20.1dB', e).map((d) => d.item), ['x']);
  assert.equal(decibels('도서관은 40dB쯤입니다.', e)[0].item, undefined);
});
test('Copilot 이 줄 끝에 남기는 각주 숫자를 지운다', () => {
  const q = one('가나 A1은 소음이 9dB로 조용함 1\n\n- 접이식', ['가나 A1'], { model_id: 'x-copilot' }).questions[0];
  assert.equal(q.answers[0].noise, '가나 A1은 소음이 9dB로 조용함');
});
test('언어별 주소와 추적 꼬리표가 달라도 같은 글로 본다', () => {
  assert.equal(mark('https://a.kr/en/pages/1?utm_source=x#top'), mark('https://a.kr/pages/1'));
  assert.notEqual(mark('https://a.kr/pages/1'), mark('https://a.kr/pages/2'));
});
test('출처 주소는 숫자를 적은 답의 것만 남긴다', () => {
  const c = { citations: [{ url: 'https://a.kr/1', title: '글' }] };
  assert.equal(Object.keys(one('가나 A1은 9dB', ['가나 A1'], c).sources).length, 1);
  assert.equal(Object.keys(one('가나 A1이 좋습니다', ['가나 A1'], c).sources).length, 0);
});
test('비어 있거나 실패한 답은 세되 보여 주지 않는다', () => {
  const w = distill([{ week_start: '2026-12-20', question: { slug: 's', text: '홈트용 덤벨 추천해 줘' }, models: [], responses: [{ model_id: 'a', status: 'ok', response_text: '둘째', entities: [] }, { model_id: 'c', status: 'failed', response_text: null, entities: [] }] }], 'c');
  assert.equal(w.questions[0].asked, 2); assert.equal(w.questions[0].answers.length, 1);
});
test('이름에 적힌 특징을 읽는다', () => {
  const t = one('가나 A1은 최고 6km/h입니다. 다라 매트 10mm는 두껍습니다. 고무 코팅된 마바 벨입니다.', ['가나 A1', '다라 매트 10mm', '마바 벨']).questions[0].items;
  assert.equal(t[0].walk, true); assert.equal(t[1].mm, 10); assert.equal(t[2].soft, true);
});
