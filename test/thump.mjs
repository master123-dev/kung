// 크기를 아는 쿵 소리를 진짜 브라우저의 마이크 자리에 넣고, 쿵이 화면에 적는 배수를 읽는다.
// 폰 마이크와 집 바닥에서 생기는 차이는 들어 있지 않다. 세는 법과 견주는 법이 맞는지만 본다.
// 쓰는 법: npm run sample 다음에 node test/thump.mjs (6분쯤 걸린다)
import { playwright, serve } from './browser.mjs';

const SEEDS = [111, 2037, 33327, 480011, 5550133], quiet = { noise: 0.0015, walk: 0.03 }, jobs = [];
for (const t of [1, 1.5, 2, 3, 5, 10]) for (const s of SEEDS) jobs.push({ name: `${t}배`, times: [t], seed: s + t * 10, ...quiet });
for (const [a, b] of [[4, 1.6], [6, 3]]) for (const s of SEEDS.slice(0, 3)) jobs.push({ name: `매트로 ${Math.round((1 - b / a) * 100)}% 줄임`, times: [a, b], seed: s + a, ...quiet });
for (const [t, noise, walk] of [[2, 0.006, 0.03], [5, 0.006, 0.03], [20, 0.002, 0.002]]) for (const s of SEEDS.slice(0, t === 20 ? 2 : 3)) jobs.push({ name: `${t}배, 걸음이 묻힐 만큼 시끄러운 방`, times: [t], seed: s + t, noise, walk });

// 페이지 안에서 돈다: 말하는 소리는 건너뛰고, 마이크 대신 만든 소리를 준다
function inside(cfg) {
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { cancel() {}, speak(u) { setTimeout(() => u.onend?.({}), 20); } } });
  let seed = cfg.seed, ac, dest; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; window.round = 0;
  navigator.mediaDevices.getUserMedia = async () => {
    ac = new AudioContext({ sampleRate: 48000 }); await ac.resume(); dest = ac.createMediaStreamDestination();
    const room = ac.createBuffer(1, 48000 * 5, 48000), d = room.getChannelData(0); let b = 0, e = 0; // 방 안의 낮은 소리
    for (let i = 0; i < d.length; i++) { b = (b + 0.02 * (rnd() * 2 - 1)) / 1.02; d[i] = b; e += b * b; }
    const k = cfg.noise / Math.sqrt(e / d.length); for (let i = 0; i < d.length; i++) d[i] *= k;
    const s = ac.createBufferSource(); s.buffer = room; s.loop = true; s.connect(dest); s.start(); return dest.stream;
  };
  // 발 한 번: 55, 80, 125Hz가 섞여 빠르게 줄어드는 소리. 사람 발처럼 번마다 세기를 ±15% 흔든다
  const thump = (amp) => {
    const buf = ac.createBuffer(1, 48000 * 0.32, 48000), d = buf.getChannelData(0), a = amp * (0.85 + rnd() * 0.3), f = (0.96 + rnd() * 0.08) * 2 * Math.PI;
    for (let i = 0; i < d.length; i++) { const t = i / 48000; d[i] = a * (0.5 * Math.sin(55 * f * t) + 0.35 * Math.sin(80 * f * t) + 0.15 * Math.sin(125 * f * t)) * Math.exp(-t / 0.09) * Math.min(1, t / 0.004) + a * 0.25 * (rnd() * 2 - 1) * Math.exp(-t / 0.004); }
    const s = ac.createBufferSource(); s.buffer = buf; s.connect(dest); s.start();
  };
  addEventListener('DOMContentLoaded', () => {
    const house = document.getElementById('house'); let last = '';
    new MutationObserver(() => {
      const now = house.dataset.state; if (now === last) return; last = now; if (now !== 'walk' && now !== 'move') return;
      for (let i = 0; i < 10; i++) setTimeout(() => thump(cfg.walk * (now === 'walk' ? 1 : cfg.times[window.round])), 900 + i * 560 + rnd() * 80);
    }).observe(house, { attributes: true, attributeFilter: ['data-state'] });
  });
}

async function once(browser, site, job) {
  const c = await browser.newContext({ ...playwright.devices['Pixel 7'], locale: 'ko-KR', permissions: ['microphone'] }), g = await c.newPage(); await g.addInitScript(inside, job);
  const read = async () => { await g.waitForFunction(() => document.getElementById('house').dataset.state === 'done' || document.getElementById('note').classList.contains('bad'), null, { timeout: 90000 }); return g.evaluate(() => (document.getElementById('note').classList.contains('bad') ? { bad: document.getElementById('note').textContent } : { edge: document.querySelector('#big small').textContent.match(/적어도|많아야/)?.[0] ?? '', v: document.querySelector('#big b').textContent, cut: document.getElementById('say').textContent.match(/(\d+)% 작아/)?.[1] })); };
  await g.goto(site, { waitUntil: 'load' }); await g.waitForTimeout(900); await g.locator('#go').click(); let r = await read();
  if (!r.bad && job.times[1]) { await g.evaluate(() => { window.round = 1; }); await g.locator('#mat').click(); await g.waitForFunction(() => document.getElementById('house').dataset.state !== 'done'); r = await read(); }
  await c.close(); return r;
}

const server = await serve(), browser = await playwright.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), out = new Map(jobs.map((j) => [j.name, []])), all = jobs.length;
await Promise.all([1, 2, 3].map(async () => { while (jobs.length) { const j = jobs.shift(), r = await once(browser, server.url, j).catch((e) => ({ bad: String(e).slice(0, 120) })); out.get(j.name).push(r.bad ? `못 잼(${r.bad})` : r.cut ? `${r.cut}%` : `${r.edge ? `${r.edge} ` : ''}${r.v}`); } }));
await browser.close(); server.close();
console.log(`| 넣은 소리 | 화면에 나온 값 (${all}번) |\n|---|---|`); for (const [k, l] of out) console.log(`| ${k} | ${l.sort((a, b) => parseFloat(a.replace(/\D*/, '')) - parseFloat(b.replace(/\D*/, ''))).join(', ')} |`);
