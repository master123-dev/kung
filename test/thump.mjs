// 크기를 아는 쿵 소리를 진짜 브라우저의 마이크 자리에 넣고, 쿵이 화면에 적는 배수를 읽는다.
// 폰 마이크와 집 바닥에서 생기는 차이는 들어 있지 않다. 세는 법과 견주는 법이 맞는지만 본다.
// 쓰는 법: npm run sample 다음에 node test/thump.mjs (6분쯤 걸린다)
import { playwright, serve, fakeMic } from './browser.mjs';

const SEEDS = [111, 2037, 33327, 480011, 5550133], quiet = { noise: 0.0015, walk: 0.03 }, jobs = [];
for (const t of [1, 1.5, 2, 3, 5, 10]) for (const s of SEEDS) jobs.push({ name: `${t}배`, times: [t], seed: s + t * 10, ...quiet });
for (const [a, b] of [[4, 1.6], [6, 3]]) for (const s of SEEDS.slice(0, 3)) jobs.push({ name: `매트로 ${Math.round((1 - b / a) * 100)}% 줄임`, times: [a, b], seed: s + a, ...quiet });
for (const [t, noise, walk] of [[2, 0.006, 0.03], [5, 0.006, 0.03], [20, 0.002, 0.002]]) for (const s of SEEDS.slice(0, t === 20 ? 2 : 3)) jobs.push({ name: `${t}배, 걸음이 묻힐 만큼 시끄러운 방`, times: [t], seed: s + t, noise, walk });

// 페이지 안에서 돈다: 화면이 걸으라고 하면 열 번 걷고, 움직이라고 하면 정한 크기로 열 번 구른다
function feet(cfg) {
  window.round = 0; addEventListener('DOMContentLoaded', () => {
    const house = document.getElementById('house'); let last = '';
    new MutationObserver(() => {
      const now = house.dataset.state; if (now === last) return; last = now; if (now !== 'walk' && now !== 'move') return;
      for (let i = 0; i < 10; i++) setTimeout(() => thump(cfg.walk * (now === 'walk' ? 1 : cfg.times[window.round])), 900 + i * 560 + rnd() * 80);
    }).observe(house, { attributes: true, attributeFilter: ['data-state'] });
  });
}

async function once(browser, site, job) {
  const c = await browser.newContext({ ...playwright.devices['Pixel 7'], locale: 'ko-KR', permissions: ['microphone'] }), g = await c.newPage(); await g.addInitScript(fakeMic, job); await g.addInitScript(feet, job);
  const read = async () => { await g.waitForFunction(() => document.getElementById('house').dataset.state === 'done' || document.getElementById('note').classList.contains('bad'), null, { timeout: 90000 }); return g.evaluate(() => (document.getElementById('note').classList.contains('bad') ? { bad: document.getElementById('note').textContent } : { edge: document.querySelector('#big small').textContent.match(/적어도|많아야/)?.[0] ?? '', v: document.querySelector('#big b').textContent, cut: document.getElementById('say').textContent.match(/(\d+)% 작아/)?.[1] })); };
  await g.goto(site, { waitUntil: 'load' }); await g.waitForTimeout(900); await g.locator('#go').click(); let r = await read();
  if (!r.bad && job.times[1]) { await g.evaluate(() => { window.round = 1; }); await g.locator('#mat').click(); await g.waitForFunction(() => document.getElementById('house').dataset.state !== 'done'); r = await read(); }
  await c.close(); return r;
}

const server = await serve(), browser = await playwright.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), out = new Map(jobs.map((j) => [j.name, []])), all = jobs.length;
await Promise.all([1, 2, 3].map(async () => { while (jobs.length) { const j = jobs.shift(), r = await once(browser, server.url, j).catch((e) => ({ bad: String(e).slice(0, 120) })); out.get(j.name).push(r.bad ? `못 잼(${r.bad})` : r.cut ? `${r.cut}%` : `${r.edge ? `${r.edge} ` : ''}${r.v}`); } }));
await browser.close(); server.close();
console.log(`| 넣은 소리 | 화면에 나온 값 (${all}번) |\n|---|---|`); for (const [k, l] of out) console.log(`| ${k} | ${l.sort((a, b) => parseFloat(a.replace(/\D*/, '')) - parseFloat(b.replace(/\D*/, ''))).join(', ')} |`);
