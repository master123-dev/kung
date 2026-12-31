import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PACE, beats, tempo, session, count, replay, calm, ceiling } from '../src/ceiling.mjs';
import { due, reminders, fine, iso } from '../src/plan.mjs';
import { soothing } from '../src/finding.mjs';
import { readdir, readFile } from 'node:fs/promises';

test('천장에서 듣는 박자는 기구마다 다르고 15초 안에 끝난다', () => {
  for (const k of Object.keys(PACE)) { const l = beats(k); assert.ok(l.every((b, i) => !i || b.t > l[i - 1].t), k); assert.ok(l.at(-1).t < 12000, k); assert.ok(l.every((b) => b.loud > 0 && b.loud <= 1.1 && ceiling.includes(b.foot === 'b' ? 'data-foot="l"' : `data-foot="${b.foot}"`)), k); }
  const run = beats('run'), step = run.slice(4), gap = (step.at(-1).t - step[0].t) / (step.length - 1); assert.ok(Math.abs(60000 / gap - 162) < 4, '뛰는 간격은 논문의 1분 162걸음'); assert.deepEqual(run.slice(0, 4).map((b) => b.foot).join(''), 'lrlr');
});
test('자전거는 발이 바닥을 치지 않으므로 쿵이 아니라 웅이다', () => { assert.ok(beats('pedal').every((b) => b.weight === 0)); assert.ok(beats('run').every((b) => b.weight > 0)); });
test('운동 한 번이면 천장이 몇 번 울리는지', () => { assert.deepEqual(['run', 'pedal', 'drop', 'jump'].map((k) => session(k)?.n ?? 0), [4860, 0, 30, 570]); assert.equal(count(4860), '4,860'); assert.equal(count(30), '30'); });
test('쿵마다의 시각에서 박자를 잰다', () => { assert.equal(tempo([0, 370, 740, 1110, 1480]), 370); assert.equal(tempo([0, 400, 800, 2600, 3000, 3400]), 400, '한 번 놓쳐도 가운데 값을 쓴다'); assert.equal(tempo([0, 400, 800]), null); assert.equal(tempo(null), null); });
test('우리 집에서 잰 값으로 다시 들으면 걸음과 운동의 크기 비가 잰 배수와 같다', () => {
  const own = { k: 'run', walk: [100, 700, 1300, 1900, 2500], move: Array.from({ length: 10 }, (_, i) => 9000 + i * 410) }, r = replay(own, 2.4), [w, m] = [r.beats[0], r.beats.at(-1)];
  assert.ok(Math.abs(m.loud / w.loud - 2.4) < 1e-9); assert.equal(r.beats.length, 14); assert.equal(r.beats[5].t - r.beats[4].t, 410, '잰 간격 그대로'); assert.deepEqual(r.lines.map((l) => l.name), ['walk', 'move']);
  const mat = replay(own, 1.2, 3); assert.deepEqual(mat.lines.map((l) => l.name), ['walk', 'bare', 'mat']); assert.ok(mat.beats.at(-1).loud < mat.beats[5].loud); assert.ok(replay({ k: 'run', walk: [], move: [1] }, 0.4).beats.length === 1);
});
test('AI 답에서 안심시키는 대목만 칠하고 원문은 그대로 둔다', () => {
  for (const t of ['추천 대상: 층간 소음이나 흔들림 걱정 없이 속도감 있는 달리기를 원하는 분.', '집중 홈 러닝 보조용으로 좋다. 접이식.', '평균 소음 20.1dB로 매우 조용함']) assert.equal(calm(t).join(''), t);
  assert.equal(calm('추천 대상: 층간 소음이나 흔들림 걱정 없이 달리기')[1], '층간 소음이나 흔들림 걱정 없이'); assert.equal(calm('보조용으로 좋다')[1], '');
});
test('천장에서 읽는 문장은 모아 둔 답에 있는 그대로다', async () => {
  const files = (await readdir('data')).filter((f) => f.endsWith('.json')), weeks = await Promise.all(files.map(async (f) => JSON.parse(await readFile(`data/${f}`, 'utf8')))), words = soothing(weeks);
  assert.deepEqual(Object.keys(words).sort(), Object.keys(PACE).sort());
  for (const [k, l] of Object.entries(words)) for (const w of l) {
    const said = weeks.find((x) => x.week_start === w.week).questions.flatMap((q) => q.answers).filter((a) => a.model === w.model).flatMap((a) => [a.noise, ...a.db.map((d) => d.text)]);
    assert.ok(said.some((t) => t?.includes(w.text)), `${k}: ${w.text}`); assert.ok(calm(w.text)[1], w.text);
  }
});

test('받는 날부터 7일을 센다. 첫날은 세지 않는다', () => {
  const on = (t) => due('2027-01-05', '러닝머신', t); assert.equal(on('2027-01-01').mark, 'D-4'); assert.match(on('2027-01-05').text, /오늘 러닝머신 받는 날/); assert.equal(on('2027-01-05').left, 7); assert.equal(on('2027-01-10').mark, '반품 2일'); assert.equal(on('2027-01-12').mark, '오늘까지'); assert.equal(on('2027-01-13').state, 'over'); assert.equal(on('2027-01-10').last, '1월 12일');
  assert.equal(due('2026-12-28', '덤벨', '2027-01-04').mark, '오늘까지', '해가 바뀌어도 센다');
});
test('없는 날짜는 받지 않는다', () => { for (const x of ['', null, '2027-02-29', '2027-13-01', '20270105']) assert.equal(fine(x), false, x); assert.equal(fine('2028-02-29'), true); assert.equal(fine(iso()), true); });
test('달력 알림은 받은 날과 마지막 날 하루 전 저녁 7시에 울리고 다시 잴 주소가 들어 있다', () => {
  const s = reminders({ got: '2027-01-05', gear: '덤벨', url: 'https://x/#k=drop&got=2027-01-05', now: new Date(Date.UTC(2027, 0, 1)) }); assert.match(s, /DTSTART:20270105T100000Z/); assert.match(s, /DTSTART:20270111T100000Z/); assert.equal(s.match(/BEGIN:VALARM/g).length, 2); assert.ok(s.includes('URL:https://x/#k=drop&got=2027-01-05')); assert.ok(s.split('\r\n').length > 20);
});
