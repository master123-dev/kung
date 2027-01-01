import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../site/find.mjs', import.meta.url), 'utf8');
async function setup(preview = false) {
  let done, delay;
  const pending = new Promise(resolve => { done = resolve; });
  function element() {
    return { style: {}, after(node) { this.more = node; }, setAttribute() {}, focus() {}, querySelector() { return this.children[0]; }, value: '', innerHTML: '이름 안내', children: [], classList: { toggle() {}, remove() {} },
      addEventListener(k, fn) { this[k] = fn; }, append(...nodes) { this.children.push(...nodes); },
      replaceChildren(...nodes) { this.children = nodes; } };
  }
  const nodes = Object.fromEntries(['q','ff','fs','fr'].map(id => [id,element()]));
  const scope = {
    document: { body:{dataset:{root:'/'}}, getElementById:id => nodes[id], createElement:element },
    location: { search: preview ? '?state=slow' : '', hash:'#find' },
    failed(node, e) { node.textContent = 'retry'; node.why = e.why; }, URLSearchParams, clearTimeout, setTimeout,
    WAIT:{loading:'loading',slow:'slow'}, weekName: (d) => d, load(url, late) { delay = late; return pending; },
  };
  vm.runInNewContext(source.replace(/^import .*$/m, ''), scope);
  return { ...nodes, find:scope.find, late:()=>delay(), finish:(names=[{s:'es370',n:'ES370',a:'8dB',l:'2026-12-27'}])=>done({names}) };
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
  assert.equal(ui.fr.children[0].children.at(-1).href, 'https://www.genrank.com/ko-kr/e/es370', '찾은 이름마다 GenRank.com 쪽으로 가는 길이 있다');
});

test('긴 결과 목록을 끝까지 열고 검색을 바꾸면 첫 묶음으로 돌아간다', async () => {
  const ui = await setup();
  ui.q.value = '이고진';
  const result = ui.find();
  ui.finish(Array.from({length:63}, (_,i)=>({n:'이고진 '+i,s:String(i),l:'2026-12-27',a:'8dB'})));
  await result;
  assert.equal(ui.fr.children.length,8);
  for (let i=0;i<7;i++) ui.fr.more.click();
  assert.equal(new Set(ui.fr.children.map(li=>li.children[0].href)).size,63);
  assert.equal(ui.fr.more.hidden,true);
  ui.q.value = '이고진 6';
  await ui.find();
  assert.equal(ui.fr.children.length,8);
  assert.equal(ui.fr.more.hidden,false);
  ui.q.value = '';
  ui.q.input();
  assert.equal(ui.fr.more.hidden,true);
  assert.equal(ui.fr.children.length,0);
});
test('형식이 깨진 자료는 검색 캐시에 넣지 않고 다시 받도록 한다',async()=>{
  const ui = await setup();
  ui.q.value='ES370';
  const result=ui.find();
  ui.finish([null]);
  await result;
  await ui.find();
  assert.equal(ui.fs.textContent,'retry');
  assert.equal(ui.fr.children.length,0);
});

test('첫 응답을 기다리며 검색을 바꿔도 최신 검색의 첫 8개가 보인다', async () => {
  const ui = await setup();
  ui.q.value = 'AAA';
  const first = ui.find();
  ui.q.value = 'BBB';
  const second = ui.find();
  ui.finish(Array.from({ length: 12 }, (_,i) => ({ n:'BBB '+i, s:String(i), l:'2026-12-27' })));
  await Promise.all([first, second]);
  assert.equal(ui.fr.children.length, 8);
  assert.equal(ui.fr.children[0].children[0].href, '/e/0/');
  ui.fr.more.click();
  assert.equal(ui.fr.children.length, 12);
});

test('빈 목록은 미등재라고 단정하지 않고 재시도를 제공한다', async () => {
  const ui = await setup();
  ui.q.value = 'ES370';
  const result = ui.find();
  ui.finish([]);
  await result;
  assert.equal(ui.fs.why, 'empty');
  assert.equal(ui.fs.textContent, 'retry');
  assert.equal(ui.fr.children.length, 0);
});
