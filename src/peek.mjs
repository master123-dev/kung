// 확인용: 발소리를 알린 답과 알리지 않은 답에 발, 충격, 진동이라는 말이 어떻게 들어 있는지 문장만 뽑아 눈으로 맞춰 본다
import { get } from './fetch.mjs';
import { body, stepSentence, motionOf } from './distill.mjs';
import { readdir } from 'node:fs/promises';
const weeks = (await readdir('data')).filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).map((f) => f.slice(0, 10)).sort();
const { questions } = await get('/categories/products-sports-fitness/questions?language=ko&limit=100');
const RE = { run: /발|충격|진동|쿵|울리|울려|아래층|아랫집|매트/, drop: /충격|진동|쿵|울리|아래층|아랫집|층간|바닥/, jump: /충격|진동|쿵|울리|아래층|아랫집|층간|점프/, pedal: /발|충격|진동|쿵|아래층|아랫집/ };
for (const q of questions) {
  const k = motionOf(q.text); if (!RE[k]) continue;
  for (const w of weeks) {
    let r; try { r = await get(`/questions/${encodeURIComponent(q.slug)}/results?language=ko&week=${w}`); } catch (e) { if (e.code === 404) continue; throw e; }
    const m = new Map((r.models ?? []).map((x) => [x.model_id, x.name]));
    for (const x of r.responses ?? []) {
      if ((x.status ?? 'ok') !== 'ok' || !x.response_text) continue;
      const l = body(x.response_text).split(/\n+|(?<=[.!?。])\s+/).map((s) => s.replace(/https?:\/\/\S+/g, '').replace(/[*_#`>|]/g, ' ').replace(/\s+/g, ' ').trim()).filter((s) => RE[k].test(s));
      console.log(`@@ ${k} ${w} ${m.get(x.model_id) ?? x.model_id} ${stepSentence(x.response_text) ? 'STEP' : '-'} (${x.response_text.length}자)`);
      for (const s of l.slice(0, k === 'run' ? 9 : 4)) console.log('   ' + s.slice(0, 190));
    }
  }
}
