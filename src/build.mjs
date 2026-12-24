// data/ 의 가장 새 주를 읽어 dist/ 에 정적 페이지를 만든다.
import { mkdir, readFile, writeFile, readdir, cp, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { scene } from './scene.mjs';

const DATA = process.env.DATA_DIR ?? 'data';
const ORIGIN = (process.env.SITE_ORIGIN ?? 'http://localhost:8000').replace(/\/$/, '');
const ROOT = process.env.SITE_BASE ?? '/';
const files = (await readdir(DATA)).filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort();
if (!files.length) throw new Error('data/ 에 주별 자료가 없습니다. 먼저 src/fetch.mjs 를 돌리세요.');
const week = JSON.parse(await readFile(`${DATA}/${files.at(-1)}`, 'utf8'));
const before = files.length > 1 ? JSON.parse(await readFile(`${DATA}/${files.at(-2)}`, 'utf8')) : null;

const h = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const GR = 'https://www.genrank.com/ko-kr';
const enc = (s) => encodeURIComponent(s);
const [, mm, dd] = week.week_start.split('-').map(Number);
const measured = `${mm}월 ${dd}일 주 측정`;

export const MOTIONS = {
  run: { path: 'run', gear: '러닝머신', act: '제자리에서 뛰기', say: '제자리에서 열 번 뛰세요.', lead: '러닝머신을 사기 전에, 그 뜀이 아랫집에 어떤지' },
  pedal: { path: 'bike', gear: '실내 자전거', act: '발뒤꿈치 들고 제자리 페달질', say: '발뒤꿈치를 들고 페달을 밟듯 열 번 움직이세요.', lead: '실내 자전거를 들이기 전에, 페달질이 바닥에 얼마나 전해지는지' },
  drop: { path: 'dumbbell', gear: '덤벨', act: '책 든 가방을 들었다 내려놓기', say: '가방을 열 번 들었다 내려놓으세요.', lead: '덤벨을 사기 전에, 내려놓는 소리가 바닥을 얼마나 흔드는지' },
  jump: { path: 'mat', gear: '매트 운동', act: '점프 스쿼트', say: '점프 스쿼트를 열 번 하세요.', lead: '요가매트 한 장으로 점프가 얼마나 줄어드는지' },
};
const qs = week.questions;
const forMotion = (m) => qs.filter((q) => q.motion === m);
const general = qs.filter((q) => q.motion === 'any');
const all = qs.flatMap((q) => q.answers);
const floorN = all.filter((a) => a.floor).length;

const weekTag = `<span class="wk">${measured}</span>`;
const itemRow = (it) => `<li><a class="nm" href="${ROOT}e/${enc(it.slug)}/">${h(it.name)}</a><span class="by">${h(it.by.join(', '))}</span><q>${h(it.noise.text)}</q><a class="gr" href="${GR}/e/${enc(it.slug)}">GenRank.com에서 이 이름 보기</a></li>`;
const newIn = (q) => {
  const old = before?.questions.find((x) => x.slug === q.slug); if (!old) return [];
  const had = new Set(old.items.map((i) => i.id)); return q.items.filter((i) => !had.has(i.id));
};
function qBlock(q, n = 6) {
  const loud = q.answers.filter((a) => a.noise);
  const fresh = newIn(q);
  const told = q.items.filter((i) => i.noise), rest = q.items.filter((i) => !i.noise);
  return `<section class="ask"><h2><a href="${ROOT}q/${enc(q.slug)}/">“${h(q.text)}”</a></h2>
<p class="count">AI 답 ${q.answers.length}개 가운데 <b>${q.answers.filter((a) => a.floor).length}개</b>가 층간소음을 말했습니다. ${weekTag} <a href="${GR}/q/${enc(q.slug)}">GenRank.com에서 이 질문의 답 보기</a></p>
${loud.length ? `<ul class="said">${loud.slice(0, n > 6 ? 6 : 2).map((a) => `<li><q>${h(a.noise)}</q> <cite>${h(a.model)}</cite></li>`).join('')}</ul>` : ''}
${fresh.length ? `<p class="fresh">이번 주에 새로 나온 이름: ${fresh.slice(0, 4).map((i) => h(i.name)).join(', ')}</p>` : ''}
${told.length ? `<h3>소음 이야기와 함께 나온 이름</h3><ol class="items">${told.map((i) => itemRow(i)).join('')}</ol>` : ''}
${rest.length ? `<h3>소음 이야기 없이 나온 이름</h3><ul class="short">${rest.slice(0, n).map((i) => `<li><a href="${ROOT}e/${enc(i.slug)}/">${h(i.name)}</a> <a class="gr" href="${GR}/e/${enc(i.slug)}">GenRank.com</a></li>`).join('')}</ul>` : ''}</section>`;
}

const tool = (motion) => `<section class="tool" data-motion="${motion}" data-state="idle">
<div class="stage">${scene}<p id="live" class="live" aria-live="polite"></p></div>
<div class="panel">
<fieldset class="pick"><legend>들이려는 기구</legend>${Object.entries(MOTIONS).map(([k, m]) => `<label><input type="radio" name="m" value="${k}"${k === motion ? ' checked' : ''}><span>${m.gear}</span></label>`).join('')}</fieldset>
<p id="how" class="how"></p>
<button id="go" class="go" type="button">폰을 바닥에 놓고 재기</button>
<p id="note" class="note">마이크로는 크기만 잽니다. 녹음하거나 보내지 않습니다.</p>
<div id="desk" class="desk" hidden><div id="qr"></div><p>바닥에 놓을 수 있는 폰에서 잽니다. QR을 찍어 여세요. 어떤 식인지 먼저 보려면 <button id="try" type="button">연습으로 해 보기</button> 스페이스바나 화면 두드리기가 발구름을 대신합니다.</p></div>
<div id="out" class="out" hidden>
<p id="big" class="big"></p><p id="say" class="say"></p>
<div class="bar" aria-hidden="true"><i id="b0"></i><i id="b1"></i><i id="b2"></i></div>
<p id="legend" class="legend"></p>
<div class="acts"><button id="mat" type="button">매트 깔고 다시 재기</button><button id="send" type="button">식구에게 보내기</button><button id="ics" type="button">밤 10시 멈춤 알림 받기</button><button id="again" type="button">처음부터</button></div>
</div>
<p id="past" class="past" hidden></p>
</div></section>`;

const limits = `<section class="limits"><h2>이 숫자가 말하는 것과 말하지 않는 것</h2>
<p>폰 마이크로 바닥에서 울리는 낮은 소리(30~200Hz)를 듣고, 내 걸음과 견줍니다. 아랫집에서 들리는 소리(dB)를 재는 것은 아닙니다. 천장 구조, 바닥 두께, 폰을 놓은 자리에 따라 달라지니 같은 자리에서 잰 값끼리만 견주세요. 걸음의 1.4배까지를 밤, 3.2배까지를 저녁, 그보다 크면 낮으로 나눈 것은 이 사이트가 정한 눈금입니다.</p>
<p>법에서 정한 층간소음 기준은 뛰거나 걷는 소리일 때 1분 평균 낮 39dB, 밤 34dB입니다. 밤은 22시부터 6시까지입니다. 이 기준은 아랫집에서 소음계로 잽니다. <a href="https://www.easylaw.go.kr/CSA/template/hwp/csm/1890/2-1-1-5/parsed/content.view.html">생활법령정보에서 기준 보기</a></p>
<p>추천 이름은 AI가 답에 적은 것이고 품질이나 판매 순위가 아닙니다. 협찬과 광고는 없습니다.</p></section>`;

function page({ path, title, desc, h1, body, og }) {
  const url = `${ORIGIN}${ROOT}${path}`;
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${h(title)}</title><meta name="description" content="${h(desc)}"><link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:title" content="${h(title)}"><meta property="og:description" content="${h(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${ORIGIN}${ROOT}og/${og}.png"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#e2c48d"><link rel="icon" href="${ROOT}icon.svg">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Gowun+Dodum&display=swap">
<link rel="stylesheet" href="${ROOT}style.css?v=${stamp}"></head><body data-root="${ROOT}">
<header><a class="logo" href="${ROOT}">쿵</a><nav>${Object.values(MOTIONS).map((m) => `<a href="${ROOT}${m.path}/"${path === m.path + '/' ? ' aria-current="page"' : ''}>${m.gear}</a>`).join('')}</nav></header>
<main><h1>${h1}</h1>${body}</main>
<footer><p>데이터 출처: GenRank.com (<a href="${GR}/c/${week.category}">홈트레이닝 및 피트니스 기구</a>, ${measured})</p><p>매주 새 측정이 나오면 저절로 바뀝니다.</p></footer>
<script type="application/json" id="motions">${JSON.stringify(MOTIONS)}</script><script type="module" src="${ROOT}app.mjs?v=${stamp}"></script></body></html>`;
}

// 파일 내용이 바뀌면 주소도 바뀌게 해서, 폰에 남은 옛 파일과 섞이지 않게 한다
const js = await readFile('site/app.mjs', 'utf8'), stamp = createHash('sha1').update(js + await readFile('site/meter.mjs', 'utf8') + await readFile('site/style.css', 'utf8')).digest('hex').slice(0, 8);
const pages = [];
const top = Object.keys(MOTIONS);
pages.push(page({ path: '', og: 'home', title: '쿵: 홈트 기구 사기 전, 우리 집 바닥부터 재 보기', desc: `폰을 바닥에 놓고 열 번 뛰면 내 걸음의 몇 배로 울리는지 알려 줍니다. AI가 추천한 러닝머신, 실내 자전거, 덤벨, 매트를 밤에 써도 될지 사기 전에 봅니다.`,
  h1: '폰을 바닥에 놓고 뛰어 보면,<br>밤에 해도 될지 나옵니다',
  body: tool('run') + `<section class="found"><p>AI에게 홈트 기구를 추천해 달라고 한 답 <b>${all.length}개</b> 중 층간소음을 말한 답은 <b>${floorN}개</b>입니다. ${weekTag} 말한 답도 우리 집 바닥은 모릅니다. <a href="${GR}/c/${week.category}">GenRank.com에서 답 모두 보기</a></p></section><div id="lists">${top.map((m) => `<div data-for="${m}"${m === 'run' ? '' : ' hidden'}>${forMotion(m).map((q) => qBlock(q)).join('')}</div>`).join('')}${general.map((q) => qBlock(q, 4)).join('')}</div>` + limits }));
for (const [k, m] of Object.entries(MOTIONS)) pages.push(page({ path: `${m.path}/`, og: k, title: `${m.gear}, 밤에 써도 될까? 우리 집 바닥에서 재 보기 | 쿵`, desc: `${m.lead} 폰으로 잽니다. ${m.act} 열 번이면 됩니다. AI가 추천한 이름과 소음 이야기도 함께 봅니다.`,
  h1: `${m.lead}<br>폰으로 재 보세요`, body: tool(k) + forMotion(k).map((q) => qBlock(q, 12)).join('') + limits }));
for (const q of qs) { const k = q.motion === 'any' ? 'run' : q.motion; pages.push(page({ path: `q/${enc(q.slug)}/`, og: k, title: `“${q.text}” AI 답 ${q.answers.length}개와 층간소음 | 쿵`, desc: `이 질문에 AI가 추천한 이름 ${q.items.length}개와 답에 적힌 소음 이야기. 사기 전에 우리 집 바닥에서 그 운동을 흉내 내 재 봅니다.`,
  h1: `“${h(q.text)}”<br>사기 전에 바닥부터`, body: tool(k) + qBlock(q, 20) + limits })); }
const ents = new Map();
for (const q of qs) for (const i of q.items) { const e = ents.get(i.slug) ?? { ...i, in: [] }; e.in.push({ q, i }); ents.set(i.slug, e); }
for (const e of ents.values()) { const k = e.in.find((x) => x.q.motion !== 'any')?.q.motion ?? 'run'; const m = MOTIONS[k]; const nz = e.in.find((x) => x.i.noise)?.i.noise;
  pages.push(page({ path: `e/${enc(e.slug)}/`, og: k, title: `${e.name}, 밤에 써도 될까? | 쿵`, desc: nz ? `AI가 적은 말: ${nz.text}` : `AI가 추천한 ${e.name}. 답에 소음 이야기는 없었습니다. 우리 집 바닥에서 먼저 재 보세요.`,
    h1: `${h(e.name)},<br>사기 전에 바닥부터`, body: tool(k) + `<section class="ask"><h2>AI가 이 이름을 적은 답</h2><ul class="said">${e.in.map(({ q, i }) => `<li><a href="${ROOT}q/${enc(q.slug)}/">“${h(q.text)}”</a>에서 ${h(i.by.join(', '))}<br>${i.noise ? `<q>${h(i.noise.text)}</q> <cite>${h(i.noise.model)}</cite>` : '이 이름 곁에 소음 이야기는 없었습니다.'}</li>`).join('')}</ul><p class="count">${weekTag} <a href="${GR}/e/${enc(e.slug)}">GenRank.com에서 ${h(e.name)} 보기</a></p></section>` + limits })); }

await rm('dist', { recursive: true, force: true });
await cp('site', 'dist', { recursive: true });
await writeFile('dist/app.mjs', js.replace('./meter.mjs', `./meter.mjs?v=${stamp}`));
const paths = [];
for (const html of pages) { const p = html.match(/rel="canonical" href="([^"]+)"/)[1].slice((ORIGIN + ROOT).length); paths.push(p); const dir = 'dist/' + decodeURIComponent(p); await mkdir(dir, { recursive: true }); await writeFile(dir + 'index.html', html); }
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => `<url><loc>${ORIGIN}${ROOT}${p}</loc><lastmod>${week.week_start}</lastmod></url>`).join('')}</urlset>`);
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}${ROOT}sitemap.xml\n`);
await writeFile('dist/404.html', page({ path: '404.html', og: 'home', title: '없는 주소 | 쿵', desc: '찾는 쪽이 없습니다.', h1: '이 주소에는 아무것도 없습니다', body: `<p class="count">이번 주 추천에서 빠진 이름일 수 있습니다. <a href="${ROOT}">처음 화면에서 바닥을 재 보세요.</a></p>` }).replace('<head>', '<head><meta name="robots" content="noindex">'));
console.log(`${week.week_start} 주, ${pages.length}쪽`);

// 공유 그림
try {
  const { Resvg } = await import('@resvg/resvg-js');
  await mkdir('dist/og', { recursive: true });
  const css = await readFile('site/style.css', 'utf8');
  const pic = (l1, l2) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="315" fill="#e2c48d"/><rect y="300" width="1200" height="96" fill="#b4ab9b"/><rect y="396" width="1200" height="234" fill="#26231d"/><path d="M0 348H330l20-34 26 66 22-46 18 24 16-10H640l18-30 24 58 20-42 16 20 14-6H1200" fill="none" stroke="#c8321f" stroke-width="7"/><text x="64" y="138" font-family="Black Han Sans" font-size="84" fill="#26231d">${h(l1)}</text><text x="64" y="240" font-family="Black Han Sans" font-size="84" fill="#26231d">${h(l2)}</text><text x="64" y="560" font-family="Black Han Sans" font-size="110" fill="#ffd36b">쿵</text><text x="1136" y="556" text-anchor="end" font-family="Black Han Sans" font-size="40" fill="#cdbf9f">폰을 바닥에 놓고 재 보세요</text></svg>`;
  const jobs = [['home', '홈트 기구 사기 전,', '우리 집 바닥부터'], ...Object.entries(MOTIONS).map(([k, m]) => [k, `${m.gear},`, '밤에 써도 될까?'])];
  for (const [n, a, b] of jobs) await writeFile(`dist/og/${n}.png`, new Resvg(pic(a, b), { font: { fontFiles: ['fonts/BlackHanSans-Regular.ttf'], loadSystemFonts: false } }).render().asPng());
} catch (e) { if (process.env.CI) throw e; console.warn('공유 그림 건너뜀:', e.message); }
