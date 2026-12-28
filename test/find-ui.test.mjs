import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../site/find.mjs', import.meta.url), 'utf8');
async function setup(preview = false) {
  let done, delay;
  const pending = new Promise(resolve => { done = resolve; });
  function element() {
    return { value: '', innerHTML: '이름 안내', children: [], classList: { toggle() {}, remove() {} },
      addEventListener(k, fn) { this[k] = fn; }, append(...nodes) { this.children.push(...nodes); },
      replaceChildren(...nodes) { this.children = nodes; } };
  }
  const nodes = Object.fromEntries(['q','ff','fs','fr'].map(id => [id,element()]));
  const scope = {
    document: { body:{dataset:{root:'/'}}, getElementById:id => nodes[id], createElement:element },
    location: { search: preview ? '?state=slow' : '', hash:'#find' },
    URLSearchParams, clearTimeout, setTimeout,
    WAIT:{loading:'loading',slow:'slow'}, load(url, late) { delay = late; return pending; },
  };
  vm.runInNewContext(source.replace(/^import .*$/m, ''), scope);
  return { ...nodes, find:scope.find, late:()=>delay(), finish:()=>done({names:[{s:'es370',n:'ES370',a:'8dB'}]}) };
}
test('검색어 삭제 후 늦은 응답이 도착해도 목록은 비어 있다', async () => {
  const ui = await setup();
  ui.q.value = 'ES370';
  const result = ui.find();
  ui.q.value = '';
  ui.q.input();
  ui.late();
  ui.finish();
  await result;
  assert.equal(ui.fr.children.length, 0);
  assert.equal(ui.fs.innerHTML, '이름 안내');
});
test('지연 확인 링크에서는 대기 안내 뒤에 실제 검색 결과가 나온다', async () => {
  const ui = await setup(true);
  assert.equal(ui.q.value, 'ES370');
  ui.late();
  assert.equal(ui.fs.textContent, 'slow');
  ui.finish();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(ui.fr.children[0].children[0].href, '/e/es370/');
});
