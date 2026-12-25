// 진짜 브라우저로 재는 시험(phone.mjs, thump.mjs, pair.mjs)이 함께 쓴다: dist/ 를 띄우고 크로미움을 연다
// npm test 에는 들어가지 않는다. 먼저 npm i --no-save playwright && npx playwright install chromium
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, resolve } from 'node:path';
import { createRequire } from 'node:module';

export const playwright = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)('playwright');
const TYPE = { '.html': 'text/html', '.css': 'text/css', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
export async function serve(dist = resolve(import.meta.dirname, '../dist')) {
  const server = http.createServer(async (q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    try { const b = await readFile(join(dist, p)); r.writeHead(200, { 'content-type': TYPE[extname(p)] ?? 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

// 페이지 안에서 먼저 돈다: 말하는 소리는 건너뛰고, 마이크 대신 만든 소리를 준다. window.thump(크기)를 부르면 쿵이 한 번 난다
export function fakeMic(cfg) {
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { cancel() {}, speak(u) { setTimeout(() => u.onend?.({}), 20); } } });
  let seed = cfg.seed, ac, dest; const rnd = window.rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  navigator.mediaDevices.getUserMedia = async () => {
    ac = new AudioContext({ sampleRate: 48000 }); await ac.resume(); dest = ac.createMediaStreamDestination();
    const room = ac.createBuffer(1, 48000 * 5, 48000), d = room.getChannelData(0); let b = 0, e = 0; // 방 안의 낮은 소리
    for (let i = 0; i < d.length; i++) { b = (b + 0.02 * (rnd() * 2 - 1)) / 1.02; d[i] = b; e += b * b; }
    const k = cfg.noise / Math.sqrt(e / d.length); for (let i = 0; i < d.length; i++) d[i] *= k;
    const s = ac.createBufferSource(); s.buffer = room; s.loop = true; s.connect(dest); s.start(); return dest.stream;
  };
  // 발 한 번: 55, 80, 125Hz가 섞여 빠르게 줄어드는 소리. 사람 발처럼 번마다 세기를 ±15% 흔든다
  window.thump = (amp) => {
    if (!ac) return; const buf = ac.createBuffer(1, 48000 * 0.32, 48000), d = buf.getChannelData(0), a = amp * (0.85 + rnd() * 0.3), f = (0.96 + rnd() * 0.08) * 2 * Math.PI;
    for (let i = 0; i < d.length; i++) { const t = i / 48000; d[i] = a * (0.5 * Math.sin(55 * f * t) + 0.35 * Math.sin(80 * f * t) + 0.15 * Math.sin(125 * f * t)) * Math.exp(-t / 0.09) * Math.min(1, t / 0.004) + a * 0.25 * (rnd() * 2 - 1) * Math.exp(-t / 0.004); }
    const s = ac.createBufferSource(); s.buffer = buf; s.connect(dest); s.start();
  };
}
