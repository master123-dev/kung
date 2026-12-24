const BASE = 'https://www.genrank.com/api/v2', key = process.env.GENRANK_API_KEY;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let calls = 0;
async function get(path, tries = 4) {
  for (let i = 1; ; i++) {
    calls++;
    const res = await fetch(BASE + path, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20000) }).catch((e) => ({ ok: false, status: 0, text: async () => String(e) }));
    await wait(2100);
    if (res.ok) return res.json();
    const t = (await res.text()).slice(0, 160);
    if (!(res.status === 0 || res.status === 429 || res.status >= 500) || i >= tries) { console.log('ERR', path, res.status, t); return null; }
    await wait((Number(res.headers?.get?.('retry-after')) || 8 * i) * 1000);
  }
}
const all = await get('/categories?language=ko&limit=1000');
console.log('TOTAL categories', all.total);
for (const c of all.categories.filter((c) => c.level <= 1 || c.parent_key === null)) console.log('ROOT', c.key, c.name_ko, 'q', c.questions, 'level', c.level);
for (const c of all.categories.filter((c) => c.key.startsWith('products'))) console.log('CAT', c.key, '|', c.name_ko, '| parent', c.parent_key, '| q', c.questions);
for (const w of ['층간소음', '소음', '매트', '러닝머신', '아파트']) {
  const r = await get('/categories?language=ko&limit=50&q=' + encodeURIComponent(w));
  for (const c of r?.categories ?? []) console.log('FIND', w, c.key, c.name_ko, JSON.stringify(c.match), c.questions);
}
const runs = await get('/runs?language=ko');
console.log('RUNS', JSON.stringify(runs).slice(0, 1500));
const qs = (await get('/categories/products-sports-fitness/questions?language=ko&limit=200')).questions;
for (const q of qs) console.log('Q', q.slug, '|', q.text, '|', q.status, q.first_measured_week, q.weeks_measured);
console.log('CALLS', calls);
