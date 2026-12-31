import { get } from './fetch.mjs';
import { body, motionOf } from './distill.mjs';
const { questions } = await get('/categories/products-sports-fitness/questions?language=ko&limit=100');
for (const q of questions) if (motionOf(q.text) === 'run') for (const w of ['2026-11-08', '2026-12-13']) {
  const r = await get(`/questions/${encodeURIComponent(q.slug)}/results?language=ko&week=${w}`), m = new Map((r.models ?? []).map((x) => [x.model_id, x.name]));
  for (const x of r.responses ?? []) if (/Gemini|GPT|Overviews/.test(m.get(x.model_id))) for (const s of body(x.response_text).split(/\n+/)) if (/아래층|아랫집|층간|진동|충격/.test(s)) console.log('@@', w, m.get(x.model_id), '|', s.replace(/https?:\/\/\S+/g, '').slice(0, 520));
}
