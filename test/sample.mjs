// 키 없이 화면을 보고 싶을 때: 지어낸 답을 주는 가짜 API 를 켜고, 진짜와 같은 순서로 받아 dist/ 를 만든다
import { spawnSync, spawn } from 'node:child_process';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { serve } from './fake-api.mjs';

const root = resolve(import.meta.dirname, '..'), dir = await mkdtemp(join(tmpdir(), 'kung-')), api = await serve('ok');
await new Promise((ok) => spawn(process.execPath, [join(root, 'src/fetch.mjs')], { cwd: dir, stdio: 'inherit', env: { ...process.env, GENRANK_API: api.url, GENRANK_API_KEY: 'test-key', FETCH_GAP: '0' } }).on('exit', ok));
await api.close();
spawnSync(process.execPath, [join(root, 'src/build.mjs')], { cwd: root, stdio: 'inherit', env: { ...process.env, DATA_DIR: join(dir, 'data'), STATUS_FILE: join(dir, '.status.json') } });
console.log('dist/ 를 열어 보세요. 예: npx http-server dist -p 8000');
