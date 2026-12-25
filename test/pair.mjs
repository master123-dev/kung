// 윗집 폰과 아랫집 폰을 브라우저 두 개로 띄우고, 가짜 마이크로 위층의 쿵과 아래층까지 간 쿵을 넣어 처음부터 끝까지 재 본다.
// 중계는 src/relay.mjs 를 그대로 돌린다. 진짜 바닥과 진짜 마이크에서 생기는 차이는 들어 있지 않다.
// 쓰는 법: npm run sample 다음에 node test/pair.mjs [이름 일부]. SHOTS=폴더 를 주면 도중의 두 화면을 그림으로 남긴다
import { playwright, serve, fakeMic } from './browser.mjs';
import { rooms } from './fake-room.mjs';

const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], SEVEN = [1, 2, 4, 5, 7, 9, 10];
// walk·move 아래층까지 간 쿵의 차례, stray 문 닫는 소리(걷기나 뛰기를 시작하고 몇 ms 뒤), clock 아랫집 폰 시계가 빠른 만큼(ms), link 두 폰이 이어지는 길
const JOBS = [
  { name: '바로 이어서, 7번 들림', move: SEVEN, stray: [['walk', 2400], ['walk', 7700], ['move', 6300]], clock: 40000, link: 'live', want: [0, 7, 2] },
  { name: '바로 이어서, 매트를 깔고 다시', move: SEVEN, mat: [3, 8], clock: -900, link: 'live', want: [0, 7, 0], then: [0, 2, 0] },
  { name: '바로 이어서, 걷는 소리까지 들림', walk: [2, 3, 5, 6, 9], move: ALL, clock: 0, link: 'live', want: [5, 10, 0] },
  { name: '바로 이어서, 도중에 줄이 끊겼다 이어짐', move: SEVEN, clock: 300, link: 'drop', want: [0, 7, 0] },
  { name: '바로 이어서, 아무것도 안 들림', move: [], clock: 0, link: 'live', want: [0, 0, 0] },
  { name: '바로 이어서, 다른 집 소리만 들림', move: [], stray: [['walk', 700], ['walk', 3900], ['move', 5100]], clock: 0, link: 'live', want: [0, 0, 3] },
  { name: '컴퓨터가 아랫집 폰을 대신, QR을 찍어 이음', move: SEVEN, stray: [['walk', 2400]], clock: 1500, link: 'desk', want: [0, 7, 1] },
  { name: '중계가 꺼짐, 답장 주소로', move: SEVEN, stray: [['walk', 2300], ['walk', 7700]], clock: 250, link: 'reply', want: [0, 7, 2] },
];

// 윗집 페이지: 걷거나 뛰라고 하면 열 번씩 쿵 하고, 그 시각을 시험하는 쪽에 알린다
function above() {
  navigator.share = async (d) => { window.shared = d.text ?? ''; };
  addEventListener('DOMContentLoaded', () => {
    const house = document.getElementById('house'); let last = ''; if (!house) return;
    new MutationObserver(() => {
      const now = house.dataset.state; if (now === last) return; last = now; if (now !== 'walk' && now !== 'move') return; const gap = now === 'walk' ? 560 : 430;
      const start = Date.now(), at = Array.from({ length: 10 }, (_, i) => start + 900 + i * gap + Math.round(rnd() * 60)); at.forEach((t) => setTimeout(() => thump(now === 'walk' ? 0.03 : 0.12), t - Date.now())); window.fell(now, start, at);
    }).observe(house, { attributes: true, attributeFilter: ['data-state'] });
  });
}
// 아랫집 페이지: 시계를 cfg.clock 만큼 틀어 놓고, 바닥을 지나온 쿵을 0.06초 늦게 작게 낸다
function below(cfg) {
  const real = Date.now.bind(Date); Date.now = () => real() + cfg.clock; navigator.share = async (d) => { window.shared = d.text ?? ''; };
  window.soon = (list) => { for (const { t, amp } of list) setTimeout(() => thump(amp), t + 60 - real()); };
}

const shot = async (g, name, part) => { if (process.env.SHOTS) await (part ? g.locator(part) : g).screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
const server = await serve(), site = server.url, home = new URL(site).origin, browser = await playwright.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
async function once(job, seed) {
  const enter = rooms(home), lines = { up: [], down: [] }, errors = []; let round = 0, alone = false;
  const open = async (side, device, init) => {
    const c = await browser.newContext({ ...playwright.devices[device], locale: 'ko-KR', permissions: ['microphone'] }), g = await c.newPage(); g.on('pageerror', (e) => errors.push(`${side}: ${e.message}`));
    await c.routeWebSocket(/\/[a-z2-9]{10}\/(up|down)$/, async (ws) => {
      if (job.link === 'reply') return ws.close({ code: 1011 }); const p = await enter(new URL(ws.url()).pathname.slice(1)); if (p.status !== 101) return ws.close({ code: 1011 });
      lines[side].push(ws); for (const t of p.got) ws.send(t); p.line.onmessage = (t) => ws.send(t); p.line.onclose = (code, reason) => ws.close({ code, reason }); ws.onMessage((t) => p.say(t)); ws.onClose(() => p.leave()); ws.cut = () => { p.leave(); ws.close({ code: 1012 }); };
    });
    await g.addInitScript(fakeMic, { seed, noise: 0.0012 }); await g.addInitScript(init, job); return g;
  };
  const up = await open('up', 'Pixel 7', above), down = await open('down', job.link === 'desk' ? 'Desktop Chrome' : 'iPhone 15', below);
  await up.exposeFunction('fell', async (now, start, at) => {
    if (alone) return;
    const pass = (now === 'walk' ? job.walk ?? [] : round ? job.mat : job.move).map((n) => ({ t: at[n - 1], amp: 0.012 + (n % 3) * 0.004 })), stray = round ? [] : (job.stray ?? []).filter((x) => x[0] === now).map((x) => ({ t: start + x[1], amp: 0.05 }));
    await down.evaluate((l) => soon(l), [...pass, ...stray]); if (job.link === 'drop' && now === 'move') { lines.up.at(-1).cut(); lines.down.at(-1).cut(); }
  });
  const read = (g) => g.evaluate(() => { const f = document.querySelector('#pairs svg'), n = (s) => f.querySelectorAll(s).length; return document.getElementById('pairs').hidden ? null : { on: [...f.querySelectorAll('.lo')].map((t) => parseInt(t.textContent, 10)), other: n('.else'), say: `${document.getElementById('p-say').textContent} ${document.getElementById('p-more').textContent}` }; });
  const settle = async (g) => { await g.waitForFunction(() => !document.getElementById('pairs').hidden, null, { timeout: 60000 }); await g.waitForTimeout(1800); return read(g); };
  try {
    if (job.link === 'desk') {
      // 컴퓨터 첫 화면의 QR을 폰으로 찍고 먼저 혼자 잰다. 그제야 폰에 컴퓨터와 같이 재는 길이 뜬다. 그다음 컴퓨터에서 아랫집 폰 쪽으로 넘어간다
      await down.goto(site, { waitUntil: 'load' }); await down.waitForSelector('#qr[data-to]'); await up.goto(await down.getAttribute('#qr', 'data-to'), { waitUntil: 'load' }); await up.waitForTimeout(800);
      if (await up.locator('#duo').isVisible() || new URL(up.url()).hash) errors.push('QR을 찍자마자 폰에 말이 떴거나 방 이름이 주소에 남았다'); await shot(down, 'desk1-home');
      alone = true; await up.locator('#go').click(); await up.waitForFunction(() => document.getElementById('house').dataset.state === 'done', null, { timeout: 60000 }); await up.waitForTimeout(700); await shot(up, 'desk2-alone'); alone = false;
      if (!await up.locator('#duo').isVisible() || !/컴퓨터에서/.test(await up.locator('#duo-say').textContent())) errors.push('혼자 재고 나서 컴퓨터와 같이 재는 길이 뜨지 않았다');
      await down.locator('#peek').click(); await down.waitForSelector('#start');
    } else { await up.goto(site, { waitUntil: 'load' }); await up.waitForTimeout(800); await up.locator('#invite').click(); await up.waitForTimeout(400); await shot(up, 'up1-sent'); await down.goto((await up.evaluate(() => window.shared)).match(/http\S+/)[0], { waitUntil: 'load' }); }
     await down.waitForTimeout(600); await shot(down, 'down1-open'); await up.evaluate(() => scrollTo(0, 0)); await shot(up, 'up2-opened'); await down.locator('#start').click(); await down.waitForFunction(() => document.getElementById('flat').dataset.state === 'listen'); let both;
    if (job.link === 'reply') {
      await up.locator('#go').click(); await up.waitForFunction(() => document.getElementById('house').dataset.state === 'done', null, { timeout: 60000 });
      await down.locator('#done').click(); await down.locator('#back').click(); const back = (await down.evaluate(() => window.shared)).match(/http\S+/)[0], tab = await up.context().newPage(); await tab.goto(back, { waitUntil: 'load' }); both = [await settle(tab)];
    } else {
      await up.waitForTimeout(500); await shot(up, 'up3-listening'); await shot(down, 'down3-listening'); await up.locator('#duo-go').click(); await up.waitForFunction(() => document.getElementById('house').dataset.state === 'move', null, { timeout: 60000 }); await up.waitForTimeout(4000); await shot(up, 'up4-move'); await shot(down, 'down4-move'); both = [await settle(up), await settle(down)]; await shot(up, 'up5-done', '#house'); await shot(down, 'down5-done', '#flat');
      if (job.mat) { round = 1; await down.locator('#start').click(); await down.waitForFunction(() => document.getElementById('flat').dataset.state === 'listen'); await up.locator('#mat').click(); await up.waitForFunction(() => document.getElementById('house').dataset.state === 'done' && !document.getElementById('pairs').hidden, null, { timeout: 60000 }); both.push(await settle(up), await settle(down)); await shot(up, 'up6-mat', '#house'); await shot(down, 'down6-mat', '#flat'); }
    }
    return { both, errors };
  } catch (e) { return { both: [], errors: [...errors, String(e).split('\n')[0], `윗집 ${await up.evaluate(() => `${document.getElementById('house').dataset.state} / ${document.getElementById('note').textContent} / ${document.getElementById('duo-say')?.textContent}`).catch(() => '')}`, `아랫집 ${await down.evaluate(() => `${document.getElementById('told').textContent} / ${document.getElementById('linked')?.textContent}`).catch(() => '')}`] }; }
  finally { await up.context().close(); await down.context().close(); }
}
let wrong = 0; const jobs = JOBS.filter((j) => j.name.includes(process.argv[2] ?? '')), rows = new Map();
await Promise.all([1, 2].map(async () => {
  while (jobs.length) {
    const j = jobs.shift(), { both, errors } = await once(j, 4321 + jobs.length), wants = both.length > 2 ? [j.want, j.want, [j.then[1], 0], [j.then[1], 0]] : both.map(() => j.want);
    const got = both.map((r) => (r ? [...r.on, r.other] : null)), ok = both.length && !errors.length && got.every((g, i) => g && g.length === wants[i].length && g.every((n, k) => n === wants[i][k])); if (!ok) wrong++;
    rows.set(j.name, [ok ? '맞음' : '틀림', JSON.stringify(got), ...errors, ...both.map((r) => r?.say)]);
  }
}));
await browser.close(); server.close();
for (const j of JOBS) if (rows.has(j.name)) console.log(`${rows.get(j.name)[0]}  ${j.name}  ${rows.get(j.name).slice(1).join('\n      ')}`); if (wrong) process.exitCode = 1;
