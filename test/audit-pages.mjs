// node test/audit-pages.mjs [dist] — 실제 빌드 결과를 읽는다. OG=0이면 이미지 파일만 생략한다.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2] || 'dist';
const read = f => readFileSync(join(dir, f), 'utf8');
const list = readdirSync(dir, {recursive:true}).filter(f => /(^|[\\/])index\.html$/.test(f));
const base = new URL(read('index.html').match(/rel="canonical" href="([^"]+)"/)[1]);
const values = new Map();
const counts = { e:0, q:0, c:0, other:0 };
const local = u => {
  assert.ok(u.href.startsWith(base.href), u.href);
  return decodeURIComponent(u.pathname.slice(base.pathname.length));
};
for (const file of list) {
  const html = read(file);
  const path = file.replaceAll('\\','/').slice(0,-10);
  const kind = path.split('/')[0];
  counts[['e','q','c'].includes(kind) ? kind : 'other']++;
  const value = (name, re) => {
    const v = html.match(re)?.[1]?.trim();
    assert.ok(v, file + ' ' + name);
    const key = name + ':' + v;
    assert.ok(!values.has(key), file + ' ' + name + ' 중복 ' + values.get(key));
    values.set(key, file);
    return v;
  };
  const title = value('title', /<title>([^<]+)<\/title>/);
  const desc = value('desc', /name="description" content="([^"]+)"/);
  const url = value('canonical', /rel="canonical" href="([^"]+)"/);
  const img = value('image', /property="og:image" content="([^"]+)"/);
  assert.equal(local(new URL(url)), path, file);
  for (const [prop,v] of Object.entries({title, description:desc, url}))
    assert.ok(html.includes('property="og:' + prop + '" content="' + v + '"'), file + ' ' + prop);
  assert.match(html, /<h1[ >]/);
  assert.match(html, /출처: GenRank\.com/);
  assert.doesNotMatch(html,/noindex/i);
  const image = local(new URL(img));
  if (process.env.OG !== '0') assert.ok(statSync(join(dir,image)).size > 0, image);
  for (const [,href] of html.matchAll(/<a [^>]*?href="([^"]+)"/g)) {
    const target = new URL(href,url);
    if (target.href.startsWith(base.href) && target.pathname.endsWith('/'))
      assert.ok(statSync(join(dir,local(target),'index.html')).isFile(), file + ' → ' + href);
  }
}
for (const k of ['e','q','c']) assert.ok(counts[k] > 0, k);
console.log(list.length, counts, '페이지별 제목·설명·대표 주소·공유 이미지 주소 고유, 내부 페이지 연결 확인');
if (process.env.OG === '0') console.log('이미지 파일 검사 생략');
