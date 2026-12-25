// 진짜 브라우저로 재는 시험(phone.mjs, thump.mjs)이 함께 쓴다: dist/ 를 띄우고 크로미움을 연다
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
