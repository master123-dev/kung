// 쪽마다 다른 공유 그림(1200×630)과 홈 화면 아이콘을 그린다. 두 층을 자른 첫 화면과 같은 구도다.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { h } from './parts.mjs';
import { color as C } from './design.mjs';
import { SOLE } from './ceiling.mjs';

const FONT = { fontFiles: ['fonts/BlackHanSans-Regular.ttf'], loadSystemFonts: false };
const wide = (s) => [...s].reduce((n, c) => n + (/[ -~]/.test(c) ? (c === ' ' ? 0.28 : 0.55) : 0.92), 0);
// 폭에 맞춰 줄이고, 너무 작아지면 뒤를 자른다
function line(s, x, y, max, size) {
  const least = size * 0.6; let t = s; while (wide(t) * least > max) t = `${t.replace(/…$/, '').slice(0, -1).trim()}…`;
  return `<text x="${x}" y="${y}" font-family="Black Han Sans" font-size="${Math.min(size, max / wide(t)).toFixed(1)}" fill="${C.ink}">${h(t)}</text>`;
}
const quake = 'M0 352H300l22-30 26 62 24-44 20 26 18-14H640l20-36 28 74 24-58 18 34 16-16H930l12-14 14 26 12-12H1200';

function card({ a, b, c }) {
  const pair = c && `<text x="64" y="470" font-family="Black Han Sans" font-size="30" fill="${C.moon}">AI 답</text><text x="60" y="580" font-family="Black Han Sans" font-size="118" fill="${C.pink}">${c[0]}<tspan font-size="54">dB</tspan></text><text x="470" y="470" font-family="Black Han Sans" font-size="30" fill="${C.moon}">다나와</text><text x="466" y="580" font-family="Black Han Sans" font-size="118" fill="${C.lamp}">${c[1]}<tspan font-size="54">dB</tspan></text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="304" fill="${C.wall}"/><rect y="296" width="1200" height="108" fill="${C.slab}"/><rect y="404" width="1200" height="226" fill="${C.night}"/><path d="M1016 404v40" stroke="#8a83a0" stroke-width="4"/><path d="M966 500q4-56 50-56t50 56z" fill="${C.lamp}"/><path d="M966 500h100l74 130H892z" fill="${C.lamp}" opacity=".16"/><path d="${quake}" fill="none" stroke="${C.red}" stroke-width="7" stroke-linejoin="round"/>
${line(a, 60, 134, 1080, 88)}${line(b, 60, 240, 1080, 88)}${pair || `<text x="60" y="556" font-family="Black Han Sans" font-size="58" fill="${C.lamp}">폰을 바닥에 놓고 재 보세요</text>`}<text x="1140" y="586" text-anchor="end" font-family="Black Han Sans" font-size="84" fill="${C.paper}">쿵</text></svg>`;
}
// 첫 화면과 '친구에게 들려주기' 주소에 붙는 그림: 아랫집 침대에서 올려다본 천장
const foot = (x, y, turn, on) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(1.45)">${on ? `<g fill="none" stroke="${C.pink}" stroke-opacity=".55" stroke-width="22" stroke-linejoin="round"><path d="${SOLE[0]}"/><path d="${SOLE[1]}"/></g>` : ''}<g fill="${on ? C.red : '#3a467a'}"><path d="${SOLE[0]}"/><path d="${SOLE[1]}"/></g><path d="${SOLE[2]}" fill="none" stroke="${on ? '#8f1d10' : '#2a3460'}" stroke-width="3"/></g>`;
const big = (x, y, size, fill, text) => `<text x="${x}" y="${y}" font-family="Black Han Sans" font-size="${size}" fill="${fill}">${text}</text>`;
function roof({ a, b, roof: [all, told] }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><radialGradient id="g"><stop offset="0" stop-color="${C.lamp}" stop-opacity=".6"/><stop offset="1" stop-color="${C.lamp}" stop-opacity="0"/></radialGradient><clipPath id="c"><path d="M742 44h404v542H742z"/></clipPath></defs><rect width="1200" height="630" fill="#121830"/><path d="M0 0h1200v44H742z" fill="#161d37"/><path d="M1200 0v630l-54-44V44z" fill="#202a4d"/><path d="M735 37h418v556H735z" fill="#35406f"/><path d="M742 44h404v542H742z" fill="#2a3460"/>
<g clip-path="url(#c)"><circle cx="944" cy="452" r="300" fill="url(#g)"/>${foot(850, 180, -7, true)}${foot(1040, 180, 7, false)}<circle cx="944" cy="452" r="74" fill="${C.lamp}"/><circle cx="944" cy="452" r="53" fill="#ffe59a"/><circle cx="944" cy="452" r="19" fill="#fffdf0"/><g transform="rotate(8 850 350)">${big(790, 372, 120, C.paper, '쿵')}</g></g>
${big(56, 150, 80, C.paper, h(a))}${big(56, 246, 80, C.paper, h(b))}${big(60, 330, 37, C.lamp, '누르면 폰이 아랫집 천장이 됩니다')}
${big(62, 442, 27, C.moon, '소음을 말한 AI 답')}${big(56, 554, 118, C.lamp, `${all}<tspan font-size="54">개</tspan>`)}${big(392, 442, 27, C.moon, '발소리도 알린 답')}${big(386, 554, 118, C.pink, `${told}<tspan font-size="54">개</tspan>`)}</svg>`;
}
const icon = (s) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${s}" height="${s}"><rect width="100" height="100" fill="${C.wall}"/><rect y="58" width="100" height="14" fill="${C.slab}"/><rect y="72" width="100" height="28" fill="${C.night}"/><path d="M0 65h30l6-9 8 19 8-15 6 8 6-3h36" fill="none" stroke="${C.red}" stroke-width="3.500" stroke-linejoin="round"/><text x="50" y="50" text-anchor="middle" font-family="Black Han Sans" font-size="46" fill="${C.ink}">쿵</text></svg>`;

export async function draw(list, out) {
  if (process.env.OG === '0') return 0;
  let Resvg; try { ({ Resvg } = await import('@resvg/resvg-js')); } catch (e) { if (process.env.CI) throw e; console.warn('공유 그림 건너뜀:', e.message); return 0; }
  await mkdir(`${out}/og`, { recursive: true }); await readFile(FONT.fontFiles[0]);
  const png = (svg) => new Resvg(svg, { font: FONT }).render().asPng(), done = new Set();
  for (const o of list) if (o.a && !done.has(o.k)) { done.add(o.k); await writeFile(`${out}/og/${o.k}.png`, png(o.roof ? roof(o) : card(o))); }
  for (const s of [180, 192, 512]) await writeFile(`${out}/icon-${s}.png`, png(icon(s)));
  return done.size;
}
