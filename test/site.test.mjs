// 받기부터 쪽 만들기까지 한 번에: 모의 API 를 켜고 fetch.mjs 와 build.mjs 를 그대로 돌린다
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { serve, WEEKS } from './mock-api.mjs';
import { describe as say } from '../src/state.mjs';
import { matExample, match } from '../src/pair.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const run = (file, cwd, env, ...args) => new Promise((ok) => execFile(process.execPath, [join(ROOT, file), ...args], { cwd, env: { ...process.env, CI: '', GENRANK_API_KEY: 'test-key', FETCH_GAP: '0', ...env } }, (e, out, err) => ok({ code: e?.code ?? 0, out: out + err })));
const json = async (f) => JSON.parse(await readFile(f, 'utf8'));
const dirs = []; const temp = async () => { const d = await mkdtemp(join(tmpdir(), 'kung-')); dirs.push(d); return d; };
after(() => Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true }))));

async function fetchWith(mode, opts, cwd) { const api = await serve(mode, opts), dir = cwd ?? await temp(), r = await run('src/fetch.mjs', dir, { GENRANK_API: api.url }); await api.close(); return { dir, ...r, seen: api.seen, status: await json(join(dir, '.status.json')), files: existsSync(join(dir, 'data')) ? await readdir(join(dir, 'data')) : [] }; }

test('빠진 주를 모두 채우고, 두 번째에는 새 주가 있는지만 본다', async () => {
  const first = await fetchWith('ok'); assert.equal(first.code, 0, first.out); assert.deepEqual(first.files.sort(), WEEKS.map((w) => `${w}.json`)); assert.equal(first.status.state, 'ok');
  const again = await fetchWith('ok', {}, first.dir); assert.equal(again.seen.length, 2); assert.equal(again.status.state, 'ok');
  assert.ok(!(await readFile(join(first.dir, 'data', first.files[0]), 'utf8')).includes('response_text'), '답 원문은 저장하지 않는다');
});
test('새 주를 재는 중이면 그렇게 적는다', async () => { const r = await fetchWith('ok', { newest: '2026-12-27' }); assert.deepEqual([r.status.state, r.status.next_week], ['measuring', '2026-12-27']); });
test('답이 빈 주는 저장하지 않고 알린다', async () => { const r = await fetchWith('blank'); assert.equal(r.status.state, 'empty'); assert.equal(r.status.empty_week, WEEKS.at(-1)); assert.equal(r.files.length, 2); });
test('요청이 많다는 답을 받으면 기다렸다 다시 부른다', async () => { const r = await fetchWith('busy'); assert.equal(r.status.state, 'ok'); assert.equal(r.files.length, 3); });
test('API 가 멈추면 오류를 적고, 저장해 둔 주로 쪽을 만든다', async () => {
  const { dir } = await fetchWith('ok'), down = await fetchWith('down', {}, dir); assert.equal(down.code, 1); assert.deepEqual([down.status.state, down.status.code], ['error', 500]); assert.equal(down.files.length, 3);
  const out = join(dir, 'dist'), b = await run('src/build.mjs', ROOT, { DATA_DIR: join(dir, 'data'), OUT_DIR: out, STATUS_FILE: join(dir, '.status.json'), OG: '0' }); assert.equal(b.code, 0, b.out);
  const home = await readFile(join(out, 'index.html'), 'utf8'); assert.match(home, /id="notice"[^>]*data-level="warn"[^>]*>오늘 GenRank\.com에서 새 답을 받지 못했습니다\(500\)/);
});

test('자료 상태를 사람 말로 알린다', () => {
  const now = Date.parse('2026-12-25T03:00:00Z'), s = { state: 'ok', checked_at: '2026-12-25T01:20:00Z', week: '2026-12-20', answers: 36, asked: 38 };
  assert.deepEqual([say(s, now).level, /2개는 비어/.test(say(s, now).text)], ['ok', true]);
  assert.match(say({ ...s, checked_at: '2026-12-22T01:20:00Z' }, now).text, /이틀 넘게/); assert.match(say({ ...s, state: 'empty', empty_week: '2026-12-27' }, now).text, /12월 27일 주는 답이 비어/);
  assert.equal(say({ ...s, state: 'measuring', next_week: '2026-12-27' }, now).level, 'info'); assert.equal(say({ ...s, state: 'error', code: 503 }, now).level, 'warn');
});

let out, pages;
before(async () => {
  const { dir } = await fetchWith('ok'); out = join(dir, 'dist'); await mkdir(out, { recursive: true });
  const b = await run('src/build.mjs', ROOT, { DATA_DIR: join(dir, 'data'), OUT_DIR: out, STATUS_FILE: join(dir, '.status.json'), SITE_ORIGIN: 'https://ex.test', SITE_BASE: '/k/' }); if (b.code) throw new Error(b.out);
  pages = (await readdir(out, { recursive: true })).filter((f) => f.endsWith('index.html')); pages = await Promise.all(pages.map(async (f) => [f.replaceAll('\\', '/'), await readFile(join(out, f), 'utf8')]));
});
test('기구, 질문, 이름, 카테고리마다 주소가 따로 있다', () => { const has = (re) => pages.filter(([f]) => re.test(f)).length; assert.deepEqual([has(/^q\//), has(/^e\//), has(/^c\//), has(/^(run|bike|dumbbell|mat|noise|listen)\//)], [5, 10, 1, 6]); });
test('쪽마다 제목, 설명, 공유 그림이 다르고 그림이 실제로 있다', () => {
  for (const re of [/<title>([^<]+)/, /name="description" content="([^"]+)/, /og:image" content="([^"]+)/]) { const l = pages.map(([, h]) => h.match(re)[1]); assert.equal(new Set(l).size, l.length, String(re)); }
  for (const [f, h] of pages) assert.ok(existsSync(join(out, decodeURIComponent(h.match(/og:image" content="https:\/\/ex\.test\/k\/([^"]+)/)[1]))), f);
});
test('검색을 막지 않고, 본문이 첫 HTML 에 들어 있고, 출처와 측정 주가 보인다', async () => {
  for (const [f, h] of pages) { assert.ok(!/noindex/.test(h), f); assert.match(h, /<h1/, f); assert.match(h, /출처: GenRank\.com/, f); assert.match(h, /12월 20일 주/, f); assert.match(h, /genrank\.com\/ko-kr\//, f); }
  assert.match(await readFile(join(out, 'robots.txt'), 'utf8'), /Allow: \//); assert.ok((await readFile(join(out, 'sitemap.xml'), 'utf8')).includes('https://ex.test/k/noise/'));
});
test('안에서 거는 링크가 모두 열린다', () => {
  const missing = new Set(); for (const [, h] of pages) for (const m of h.matchAll(/(?:href|src)="\/k\/([^"#?]*)/g)) { const p = decodeURIComponent(m[1]); if (!existsSync(join(out, p.endsWith('/') || !p ? `${p}index.html` : p))) missing.add(p); }
  assert.deepEqual([...missing], []);
});
test('숫자를 보여 주는 자리마다 그 답이 있는 GenRank.com 쪽으로 가는 길이 있다', () => {
  const home = pages.find(([f]) => f === 'index.html')[1], to = (re) => { const m = home.match(re); assert.ok(m, String(re)); return decodeURIComponent(m[1]); };
  assert.match(to(/id="tagl"[^>]*href="([^"]+)"/), /genrank\.com\/ko-kr\/(q|e)\/ex-/); assert.match(to(/id="ceil-who" href="([^"]+)"/), /genrank\.com\/ko-kr\/(q|e)\/ex-/);
  for (const part of [/<div class="claim" data-for="run">([\s\S]+?)<\/div>/, /<p class="news" data-for="run">([\s\S]+?)<\/p>/, /<div class="fact" data-heard="run">([\s\S]+?)<\/div>/]) assert.match(home.match(part)[1], /genrank\.com\/ko-kr\/q\/ex-run/, String(part));
  for (const s of home.match(/<section class="board"[\s\S]+?<\/section>/)[0].split('<article').slice(1)) assert.match(s, /genrank\.com\/ko-kr\//);
});
test('키가 화면이나 자료에 들어가지 않는다', async () => { for (const f of await readdir(out, { recursive: true })) if (/\.(html|m?js|json|xml|txt)$/.test(f)) assert.ok(!(await readFile(join(out, f), 'utf8')).includes('test-key'), f); });
test('화면의 틀과 폭 기준이 첫 HTML 안에 있고, 답장이 놓일 자리와 새로 나온 이름이 있다', () => {
  for (const [f, h] of pages) { const css = h.match(/<style>([\s\S]+?)<\/style>/)[1]; assert.match(css, /--count:clamp/, f); assert.match(css, /@media\(min-width:900px\)/, f); assert.ok(!/\(--(two|wide|flat)\)/.test(css), f); }
  const home = pages.find(([f]) => f === 'index.html')[1]; assert.match(home, /id="reply" hidden/); assert.match(home, /class="news" data-for="run"><em>매주<\/em><span>12월 20일 주 AI 답에/);
});
test('첫 화면의 첫 HTML은 제목 다음이 바로 누를 단추이고, 다른 기구의 글은 접어 둔 자리에 있다', () => {
  const home = pages.find(([f]) => f === 'index.html')[1], body = home.slice(home.indexOf('<body')), at = body.indexOf('id="lie"'), h1 = body.indexOf('</h1>');
  assert.ok(h1 > 0 && at > h1 && at - h1 < 80, `${h1} ${at}`);
  const fold = body.indexOf('<template id="later">'); assert.ok(fold > 0);
  for (const k of ['pedal', 'drop', 'jump']) assert.ok(body.indexOf(`class="claim" data-for="${k}"`) > fold, k);
  for (const box of body.slice(fold, body.indexOf('</template>', fold)).match(/data-to="[^"]+"/g)) assert.ok(body.slice(0, fold).includes(`id="${box.slice(9, -1)}"`) || body.includes(`id="${box.slice(9, -1)}"`), box);
});

test('상단에서 이름·질문·카테고리 원문 쪽으로 이동한다. 각각 해시 없는 독립 문서다', () => {
  const home = pages.find(([f]) => f === 'index.html')[1];
  const header = home.match(/<header>([\s\S]+?)<\/header>/)[1];
  for (const [kind, label] of [['e','브랜드'], ['q','질문'], ['c','카테고리']]) {
    const path = header.match(new RegExp('href="/k/(' + kind + '/[^"#?]+/)" aria-label="' + label + ' ·'))?.[1];
    assert.ok(path, label);
    const doc = pages.find(([f]) => f === decodeURIComponent(path) + 'index.html')?.[1];
    assert.ok(doc?.includes('rel="canonical" href="https://ex.test/k/' + path + '"'), path);
  }
  for (const [, doc] of pages.filter(([, html]) => html.includes('id="house"'))) {
    const next = doc.split('id="out"')[1].split('id="pairs"')[0];
    assert.match(doc, /id="see-demo" href="#k=(run|pedal|jump|drop)&amp;r=4&amp;heard=8&amp;demo"/);
    assert.match(next, /id="follow"/);
    for (const id of ['compare-mat', 'measure-next', 'pair-next']) assert.ok(next.includes('id="' + id + '"'), id);
    assert.match(next, /data-cal/);
    assert.match(next, /role="status"/);
  }
});

test('예시의 매트 전후는 네 운동 모두 같은 열 번으로 계산하고, 무관한 소리를 뺀다', () => {
  for (const k of ['run','pedal','drop','jump']) {
    const {own, base, before, after} = matExample(k, 4);
    const a = match(own, base), b = match(own, after);
    assert.deepEqual([a.sure, b.sure, a.move.all, b.move.all, before.on, b.move.on, a.other.length], [true,true,10,10,7,2,1]);
    assert.deepEqual(b.move.at.map(x => x.t), a.move.at.map(x => x.t));
    assert.deepEqual(match(own, base).move, before);
  }
});
