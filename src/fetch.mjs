// GenRank.com API에서 홈트 기구 질문의 이번 주 답변을 받아 data/<주>.json 으로 저장한다.
// 같은 주가 이미 있으면 첫 질문만 확인하고 멈춘다(--again 이면 다시 받는다). 키는 환경 변수 GENRANK_API_KEY 로만 읽는다.
import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { distill } from './distill.mjs';

const BASE = 'https://www.genrank.com/api/v2';
const CATEGORY = 'products-sports-fitness';
const key = process.env.GENRANK_API_KEY;
if (!key) { console.error('GENRANK_API_KEY 가 없습니다.'); process.exit(1); }

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(path, tries = 4) {
  for (let i = 1; ; i++) {
    const res = await fetch(BASE + path, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20000) }).catch((e) => ({ ok: false, status: 0, text: async () => String(e) }));
    if (res.ok) return res.json();
    const retry = res.status === 0 || res.status === 429 || res.status >= 500;
    if (!retry || i >= tries) throw new Error(`${path} -> ${res.status} ${(await res.text()).slice(0, 200)}`);
    await wait((Number(res.headers?.get?.('retry-after')) || 8 * i) * 1000);
  }
}

const list = await get(`/categories/${CATEGORY}/questions?language=ko&limit=50`);
const active = list.questions.filter((q) => q.status === 'active');
const results = [];
for (const q of active) {
  results.push(await get(`/questions/${q.slug}/results?language=ko`));
  // 첫 질문의 주가 이미 저장돼 있으면 새 측정이 아직 없는 것이다
  const held = await readFile(`data/${results[0].week_start}.json`, 'utf8').then(() => true, () => false);
  if (held && !process.argv.includes('--again')) { console.log('이미 가진 주', results[0].week_start); process.exit(0); }
  await wait(2500); // 분당 한도 30건 아래로
}
const week = distill(results, CATEGORY);
await mkdir('data', { recursive: true });
const file = `data/${week.week_start}.json`;
const next = JSON.stringify(week, null, 1) + '\n';
const prev = await readFile(file, 'utf8').catch(() => '');
if (prev === next) console.log('바뀐 것 없음', file);
else { await writeFile(file, next); console.log('저장', file, `질문 ${week.questions.length}개`); }
console.log('가진 주:', (await readdir('data')).filter((f) => /^\d{4}-/.test(f)).join(', '));
