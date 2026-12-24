// GenRank.com API에서 홈트 기구 질문의 답을 주마다 받아 data/<주>.json 으로 저장한다.
// 가진 주는 다시 받지 않는다(--again 이면 최근 주를, --all 이면 모두 다시 받는다). 키는 환경 변수 GENRANK_API_KEY 로만 읽는다.
// 받은 결과가 어땠는지는 .status.json 에 적고, 화면은 그걸 보고 늦었거나 받지 못했다고 알린다.
import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { distill } from './distill.mjs';

const BASE = process.env.GENRANK_API ?? 'https://www.genrank.com/api/v2';
const CATEGORY = 'products-sports-fitness';
const FIRST = '2026-10-18'; // 지금 질문들이 처음 재진 주
const GAP = Number(process.env.FETCH_GAP ?? 2100); // 분당 한도 30건 아래로
const key = process.env.GENRANK_API_KEY;
const status = { state: 'ok', checked_at: new Date().toISOString() };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function get(path, tries = 4) {
  for (let i = 1; ; i++) {
    const res = await fetch(BASE + path, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20000) }).catch((e) => ({ ok: false, status: e.name === 'TimeoutError' ? 'timeout' : 'network', text: async () => String(e) }));
    if (res.ok) { await wait(GAP); return res.json(); }
    const text = (await res.text()).slice(0, 200), again = typeof res.status === 'string' || res.status === 429 || res.status >= 500;
    if (!again || i >= tries) throw Object.assign(new Error(`${decodeURIComponent(path)} -> ${res.status} ${text}`), { code: res.status });
    await wait((Number(res.headers?.get?.('retry-after')) || 8 * i) * 1000 * (GAP ? 1 : 0));
  }
}

async function main() {
  if (!key) throw Object.assign(new Error('GENRANK_API_KEY 가 없습니다.'), { code: 'no-key' });
  await mkdir('data', { recursive: true });
  const held = (await readdir('data')).filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).map((f) => f.slice(0, 10)).sort();
  const { runs } = await get('/runs?language=ko');
  const national = runs.filter((r) => r.scope === 'national');
  const done = national.filter((r) => r.status === 'completed' && r.week_start >= FIRST).map((r) => r.week_start).sort().reverse();
  const newest = national.map((r) => r.week_start).sort().at(-1);
  if (newest > (done[0] ?? '')) Object.assign(status, { state: 'measuring', next_week: newest }); // GenRank.com 이 새 주를 재는 중
  const all = process.argv.includes('--all'), again = process.argv.includes('--again');
  const want = done.filter((w, i) => all || !held.includes(w) || (again && i === 0));
  if (!want.length) { console.log('새 주 없음. 가진 가장 새 주', held.at(-1)); return; }
  const { questions } = await get(`/categories/${CATEGORY}/questions?language=ko&limit=100`);
  const active = questions.filter((q) => q.status === 'active');
  for (const w of want) {
    const results = [];
    for (const q of active) if (w >= (q.first_measured_week ?? FIRST)) results.push(await get(`/questions/${encodeURIComponent(q.slug)}/results?language=ko&week=${w}`));
    const week = distill(results, CATEGORY);
    if (!week.questions.some((q) => q.answers.length)) { Object.assign(status, { state: 'empty', empty_week: w }); console.log('빈 주', w); continue; }
    await writeFile(`data/${w}.json`, JSON.stringify(week, null, 1) + '\n');
    console.log('저장', w, `질문 ${week.questions.length}개, 답 ${week.questions.reduce((n, q) => n + q.answers.length, 0)}/${week.questions.reduce((n, q) => n + q.asked, 0)}개`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try { await main(); } catch (e) {
    Object.assign(status, { state: 'error', code: e.code ?? 'unknown' });
    console.error(e.message); process.exitCode = 1;
  }
  await writeFile('.status.json', JSON.stringify(status, null, 1) + '\n');
  console.log('상태', status.state, status.code ?? '');
}
