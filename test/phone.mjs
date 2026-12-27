// 폰과 넓은 화면에서 실제로 어디에 무엇이 놓이는지 잰다. README 의 '폭마다 잰 배치' 표가 여기서 나온다.
// 쓰는 법: npm run sample 다음에 node test/phone.mjs [주소]
import { playwright, serve } from './browser.mjs';

const server = process.argv[2] ? { url: process.argv[2].replace(/\/?$/, '/'), close() {} } : await serve(), site = server.url;
const browser = await playwright.chromium.launch();

const SCREENS = [['작은 폰', 320, 568], ['안드로이드 폰', 360, 800], ['아이폰', 390, 844], ['큰 폰', 430, 932], ['눕힌 폰', 844, 390], ['태블릿', 768, 1024], ['노트북', 1280, 800]];
const PAGES = ['', 'run/', 'bike/', 'dumbbell/', 'mat/', 'noise/', 'listen/', 'c/products-sports-fitness/'];
const look = () => {
  const box = (s) => document.querySelector(s)?.getBoundingClientRect(), px = (s) => Math.round(parseFloat(getComputedStyle(document.querySelector(s)).fontSize));
  const go = [...document.querySelectorAll('.deck .go')].find((b) => !b.hidden).getBoundingClientRect(), room = box('.room'), h1 = box('h1');
  return { h1: px('h1'), body: px('.tell'), visible: go.top >= 0 && go.bottom <= innerHeight && go.left >= 0 && go.right <= innerWidth && go.height >= 44 && go.width >= 44, go: Math.round(go.bottom), wide: Math.round(go.width), tall: Math.round(go.height), beside: room.left >= h1.right - 1, facts: Math.round(box('.pair').bottom) };
};
// 그림 속 글자(기구에 달린 표, 벽시계)는 빼고 읽는 글자 가운데 가장 작은 것과, 손가락으로 누르는 것 가운데 가장 낮은 것
const small = () => {
  const seen = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const text = [...document.querySelectorAll('body *')].filter((e) => !e.closest('svg') && seen(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize));
  const taps = [...document.querySelectorAll('button,.btn,.pick label,nav a,input[type=search]')].filter(seen).map((e) => e.getBoundingClientRect().height);
  return { text: Math.min(...text), tap: Math.floor(Math.min(...taps)), over: Math.max(0, document.documentElement.scrollWidth - innerWidth) };
};

const rows = [];
for (const [name, width, height] of SCREENS) {
  const c = await browser.newContext({ viewport: { width, height }, isMobile: width < 1000, hasTouch: width < 1000, locale: 'ko-KR', reducedMotion: 'reduce' }), g = await c.newPage(), all = []; let home;
  for (const p of PAGES) { await g.goto(site + p, { waitUntil: 'networkidle' }); await g.evaluate(() => document.fonts.ready); all.push(await g.evaluate(small)); if (!p) home = await g.evaluate(look); }
  await c.close();
  rows.push({ name, width, height, ...home, text: Math.min(...all.map((x) => x.text)), tap: Math.min(...all.map((x) => x.tap)), over: Math.max(...all.map((x) => x.over)) });
}
await browser.close(); server.close();
console.log('| 화면 | 제목 | 읽는 글 | 빨간 단추가 끝나는 곳 | 가장 작은 글자 | 가장 낮은 단추 | 옆으로 넘침 | 놓이는 모양 |\n|---|---|---|---|---|---|---|---|');
for (const r of rows) console.log(`| ${r.name} ${r.width}×${r.height} | ${r.h1}px | ${r.body}px | ${r.go}px${r.visible ? ', 첫 화면 안' : ''} | ${r.text}px | ${r.tap}px | ${r.over}px | ${r.beside ? '글 옆에 방 그림' : '한 줄로 쌓음'} |`);
for (const r of rows) {
  if (r.visible && r.over <= 0 && r.tap >= 44) continue;
  console.error(`${r.width}×${r.height}: 시작 단추 ${r.wide}×${r.tall}px, 하단 ${r.go}px, 첫 화면 안에 44×44px 이상 ${r.visible}, 최소 높이 ${r.tap}px, 가로 넘침 ${r.over}px`);
  process.exitCode = 1;
}
