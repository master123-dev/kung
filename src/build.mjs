// data/ 에 모인 주를 모두 읽어 dist/ 에 정적 페이지를 만든다.
import { mkdir, readFile, writeFile, readdir, cp, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { motionCss } from './scene.mjs';
import { color, rootCss, withWidths } from './design.mjs';
import { flat, quiet, compare, byMotion, fade, weekly, dots, names } from './finding.mjs';
import { GR, h, day, db, echo } from './parts.mjs';
import { pages as plan } from './pages.mjs';
import { draw } from './og.mjs';
import { describe } from './state.mjs';

const DATA = process.env.DATA_DIR ?? 'data', OUT = process.env.OUT_DIR ?? 'dist', STATUS = process.env.STATUS_FILE ?? '.status.json';
const ORIGIN = (process.env.SITE_ORIGIN ?? 'http://localhost:8000').replace(/\/$/, '');
const root = process.env.SITE_BASE ?? '/';
// 두 집 폰을 잇는 중계(src/relay.mjs)가 도는 주소. 비워 두면 잇지 않고 답장 주소로만 주고받는다
const relay = process.env.RELAY ?? 'wss://kung-room.pages.dev/';

const files = (await readdir(DATA)).filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort();
const weeks = (await Promise.all(files.map(async (f) => JSON.parse(await readFile(`${DATA}/${f}`, 'utf8'))))).filter((w) => w.questions.some((q) => q.answers.length));
if (!weeks.length) throw new Error('data/ 에 주별 자료가 없습니다. 먼저 src/fetch.mjs 를 돌리세요.');
const week = weeks.at(-1), checked = JSON.parse(await readFile('src/checked.json', 'utf8')), answers = flat(weeks);

const facts = { cmp: compare(weeks, checked), quiet: quiet(weeks), by: byMotion(weeks), fade: fade(weeks), weekly: weekly(weeks), dots: dots(weeks), cat: week.category, total: answers.length, told: answers.filter((a) => a.db.length).length, weeks: weeks.length, dates: weeks.map((w) => w.week_start), checked };
const site = { root, week, weeks, facts, all: names(weeks, checked), sources: Object.assign({}, ...weeks.map((w) => w.sources)) };
const main = new Map(site.all.flatMap((n) => n.slugs.map((x) => [x, n.slug])));
for (const o of [...facts.cmp.off, ...facts.cmp.same]) o.slug = o.items.map((x) => main.get(x)).find(Boolean) ?? o.slug;
const { pages, kit } = plan(site);

// 화면에 알릴 자료 상태. 받아 오는 쪽(fetch.mjs)이 적어 둔 것에 지금 보여 주는 주를 더한다
const now = week.questions, status = {
  state: 'ok', checked_at: new Date().toISOString(), ...(await readFile(STATUS, 'utf8').then(JSON.parse).catch(() => ({}))),
  week: week.week_start, answers: now.reduce((n, q) => n + q.answers.length, 0), asked: now.reduce((n, q) => n + q.asked, 0),
};
const first = describe(status);

await rm(OUT, { recursive: true, force: true });
await cp('site', OUT, { recursive: true });
// src/ 에 있지만 브라우저도 같이 쓰는 파일. 화면 없이도 돌아서 npm test 가 그대로 시험한다
for (const f of ['design', 'state', 'meter', 'pair', 'through', 'words', 'ceiling', 'thud', 'plan']) await cp(`src/${f}.mjs`, `${OUT}/${f}.mjs`);
await writeFile(`${OUT}/style.css`, `${withWidths(await readFile('src/style.css', 'utf8'))}\n/* src/scene.mjs 가 계산한 다리 움직임 */\n${motionCss}\n`);
// 색, 글꼴, 크기, 쌓는 순서는 첫 HTML 안에 넣어서 꾸밈 파일이 늦게 와도 첫 화면의 틀이 먼저 잡힌다
const firstCss = `/* 색과 크기를 정한 까닭: src/design.mjs */\n${rootCss}\n${withWidths(await readFile('src/first.css', 'utf8')).trim()}`;
// 파일 내용이 바뀌면 주소도 바뀌게 해서, 폰에 남은 옛 파일과 섞이지 않게 한다
const code = (await readdir(OUT)).filter((f) => /\.(mjs|css)$/.test(f)).sort(), hash = createHash('sha1');
for (const f of code) hash.update(await readFile(`${OUT}/${f}`));
const stamp = hash.digest('hex').slice(0, 8);
for (const f of code.filter((x) => x.endsWith('.mjs'))) await writeFile(`${OUT}/${f}`, (await readFile(`${OUT}/${f}`, 'utf8')).replace(/((?:from|import\()\s*'\.\/[\w-]+\.mjs)'/g, `$1?v=${stamp}'`));

const NAV = [['noise/', 'AI 출처 비교'], ['c/products-sports-fitness/', '이름 찾기'], ['listen/', '아랫집 폰']];
const script = (f) => `<script type="module" src="${root}${f}?v=${stamp}"></script>`;
const page = ({ path, title, desc, body, og, app, find, listen }) => {
  const url = `${ORIGIN}${root}${path}`;
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${h(title)}</title><meta name="description" content="${h(desc)}"><link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="쿵"><meta property="og:locale" content="ko_KR"><meta property="og:title" content="${h(title)}"><meta property="og:description" content="${h(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${ORIGIN}${root}og/${encodeURIComponent(og.k)}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${h(title)}"><meta name="twitter:image" content="${ORIGIN}${root}og/${encodeURIComponent(og.k)}.png"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${color.wall}"><link rel="icon" href="${root}icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${root}icon-180.png"><link rel="manifest" href="${root}manifest.webmanifest">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Gowun+Dodum&display=swap">
<style>
${firstCss}
.routes{background:var(--ink);color:var(--paper)}
.routes .in,.routes .in>div{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0 14px}
.routes a{display:inline-flex;align-items:center;min-height:44px;font-size:14px;color:inherit}
.routes .in>a{color:var(--lamp);font-weight:bold}
@media(max-width:359px),(max-height:480px){.routes .in>a{display:none}}
.trace-box{margin:18px 0;padding:16px;background:var(--wall);color:var(--ink);border-left:5px solid var(--ink);overflow-wrap:anywhere}
.trace-list summary{cursor:pointer;padding:10px 0;font-weight:bold;text-decoration:underline}
.trace-list ul{max-height:18em;overflow:auto;padding-left:20px}
.trace-list li{padding:6px 0;font-size:15px}
</style>
<link rel="stylesheet" href="${root}style.css?v=${stamp}"></head><body data-root="${root}" data-relay="${relay}">
<header><a class="logo" href="${root}">쿵</a><nav aria-label="쪽">${NAV.map(([p, t]) => `<a href="${root}${p}"${path === p ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav></header>
<p id="notice" class="notice" role="status" data-level="${first.level}"${first.level === 'ok' ? ' hidden' : ''}>${h(first.text)}</p>
<main>${body}</main>
<footer><div class="in"><p id="fresh">${h(first.text)}</p><p>출처: GenRank.com (<a href="${GR}/c/${week.category}" rel="noopener">홈트레이닝 및 피트니스 기구</a>, ${day(weeks[0].week_start)} 주부터 ${day(week.week_start)} 주까지 측정). 제품 사양은 다나와에서 ${day(checked.on)}에 확인했습니다.</p><p><a href="https://github.com/master123-dev/kung" rel="noopener">코드와 세는 방법</a></p></div></footer>
${app ? `<script type="application/json" id="kit">${JSON.stringify(kit).replace(/</g, '\\u003c')}</script>${script('app.mjs')}` : ''}${find ? script('find.mjs') : ''}${listen ? script('listen.mjs') : ''}${script('state.mjs')}</body></html>`;
};

for (const p of pages) { const dir = `${OUT}/${decodeURIComponent(p.path)}`; await mkdir(dir, { recursive: true }); await writeFile(`${dir}index.html`, page(p)); }
await writeFile(`${OUT}/404.html`, page({ path: '404.html', og: { k: 'home' }, title: '없는 주소 | 쿵', desc: '찾는 쪽이 없습니다.', find: true,
  body: `<section class="plainhead"><div class="in"><h1>이 주소에는<br>아무도 살지 않습니다</h1><p>주소가 바뀌었거나 잘못 적힌 것 같습니다. 찾는 제품이 있으면 <a href="${root}c/${week.category}/">이름 모두 보기</a>에서 찾고, 아니면 <a href="${root}">바닥부터 재 보세요</a>.</p></div></section>` }));

await writeFile(`${OUT}/status.json`, JSON.stringify(status));
await writeFile(`${OUT}/names.json`, JSON.stringify({ week: week.week_start, weeks: weeks.length, names: site.all.map((n) => ({ s: n.slug, n: n.name, ...(n.motion === 'any' ? {} : { m: n.motion }), l: n.last, ...(n.db.length ? { a: n.db.map(db).join(', ') } : {}), ...(n.spec ? { d: db({ v: n.spec.listed, hi: n.spec.hi }) } : {}), ...(n.noise && !echo(n) ? { q: n.noise.text } : {}) })) }));
await writeFile(`${OUT}/manifest.webmanifest`, JSON.stringify({ name: '쿵', short_name: '쿵', description: '우리 집 바닥이 얼마나 울리는지 폰으로 재 보기', lang: 'ko', start_url: root, scope: root, display: 'standalone', background_color: color.wall, theme_color: color.wall, icons: [192, 512].map((s) => ({ src: `${root}icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any maskable' })) }));
await writeFile(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.filter((p) => p.listed !== false).map((p) => `<url><loc>${ORIGIN}${root}${p.path}</loc><lastmod>${week.week_start}</lastmod></url>`).join('')}</urlset>`);
await writeFile(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}${root}sitemap.xml\n`);
const drawn = await draw(pages.map((p) => p.og), OUT);
console.log(`${week.week_start} 주까지 ${weeks.length}주, 답 ${answers.length}개, 이름 ${site.all.length}개. ${pages.length}쪽, 공유 그림 ${drawn}장. ${first.text}`);
