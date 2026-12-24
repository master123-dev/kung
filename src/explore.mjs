// 답 원문은 공개 로그에 남기지 않는다. 분석하는 쪽 공개키로 잠가서만 내보낸다.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { randomBytes, createCipheriv, publicEncrypt } from 'node:crypto';
const BASE = 'https://www.genrank.com/api/v2', key = process.env.GENRANK_API_KEY;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let calls = 0, next = 0, stop = false;
async function get(path, tries = 4) {
  if (stop) return null;
  for (let i = 1; ; i++) {
    const now = Date.now(); if (now < next) await wait(next - now); next = Math.max(now, next) + 2080; calls++;
    const res = await fetch(BASE + path, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20000) }).catch((e) => ({ ok: false, status: 0, text: async () => String(e) }));
    if (res.ok) { if (calls % 100 === 1) console.log('left', calls, [...res.headers].filter(([k]) => /limit|remain|reset/i.test(k)).map((x) => x.join('=')).join(' ')); return res.json(); }
    const t = (await res.text()).slice(0, 200);
    console.log('ERR', decodeURIComponent(path), res.status, t);
    if (/DAILY|MONTH|day|month/i.test(t) && res.status === 429) { stop = true; return null; }
    if (!(res.status === 0 || res.status === 429 || res.status >= 500) || i >= tries) return null;
    await wait((Number(res.headers?.get?.('retry-after')) || 8 * i) * 1000);
  }
}
function seal(name, obj) {
  const k = randomBytes(32), iv = randomBytes(12), c = createCipheriv('aes-256-gcm', k, iv);
  const body = Buffer.concat([c.update(gzipSync(JSON.stringify(obj))), c.final()]);
  const head = publicEncrypt(readFileSync('src/pub.pem'), Buffer.concat([k, iv, c.getAuthTag()])).toString('base64');
  console.log(`SEAL ${name} HEAD ${head}`);
  const b = body.toString('base64'); for (let i = 0, n = 0; i < b.length; i += 8000, n++) console.log(`SEAL ${name} ${n} ${b.slice(i, i + 8000)}`);
}
const slim = (r, extra = {}) => r && ({ slug: r.question.slug, text: r.question.text, cats: r.question.categories, week: r.week_start, ...extra,
  models: Object.fromEntries((r.models ?? []).map((m) => [m.model_id, m.name])),
  answers: (r.responses ?? []).map((x) => ({ m: x.model_id, s: x.status, at: x.measured_at, t: x.response_text, e: (x.entities ?? []).map((e) => [e.slug, e.name, e.rank]), c: (x.citations ?? []).map((c) => [c.domain, c.type, c.title, c.url]) })) });
const mode = process.argv[2];
if (mode === 'history') {
  const qs = (await get('/categories/products-sports-fitness/questions?language=ko&limit=200')).questions.filter((q) => q.status === 'active');
  const weeks = ['2026-10-18', '2026-10-25', '2026-11-01', '2026-11-08', '2026-11-15', '2026-11-22', '2026-11-29', '2026-12-06', '2026-12-13', '2026-12-20'];
  const out = [];
  for (const q of qs) for (const w of weeks) if (w >= q.first_measured_week) { const r = await get(`/questions/${encodeURIComponent(q.slug)}/results?language=ko&week=${w}`); if (r) out.push(slim(r)); }
  console.log('got', out.length, 'calls', calls); seal('history', out);
} else {
  const out = [], seen = new Set();
  for (const c of process.argv.slice(3)) {
    const l = await get(`/categories/${c}/questions?language=ko&limit=200`); if (!l) continue;
    for (const q of l.questions) { if (q.status !== 'active' || seen.has(q.slug)) continue; seen.add(q.slug);
      const r = await get(`/questions/${encodeURIComponent(q.slug)}/results?language=ko`); if (r) out.push(slim(r, { cat: c })); }
    console.log(c, l.questions.length, 'got', out.length, 'calls', calls); if (stop) break;
  }
  seal(mode, out);
}
