// 제품 이름으로 AI가 적은 소음을 찾는다. 이름 자료는 찾기 시작할 때 한 번만 받는다.
import { load, failed, none, WAIT, weekName } from './state.mjs';

const $ = (id) => document.getElementById(id), root = document.body.dataset.root, say = $('fs'), list = $('fr'), box = $('q');
const el = (tag, text, more = {}) => Object.assign(document.createElement(tag), { textContent: text, ...more });
const flat = (s) => s.toLowerCase().replace(/[\s()\-·,]/g, '');
const intro = say.innerHTML; let data = null, coming = null;

const tell = (text, busy = false) => { say.classList.toggle('busy', busy); say.textContent = text; };
let slow = false;
const terms = () => box.value.trim().split(/\s+/).map(flat).filter(Boolean);
function get() {
  tell(slow ? WAIT.slow : WAIT.loading, true);
  return (coming ??= load(`${root}names.json`, () => { slow = true; if (terms().length) tell(WAIT.slow, true); }).then((d) => { data = d; for (const n of d.names) n.f = flat(n.n); return d; }).finally(() => { coming = null; slow = false; }));
}
function row(n) {
  const li = el('li', ''); li.append(el('a', n.n, { href: `${root}e/${encodeURIComponent(n.s)}/` }));
  if (n.a) li.append(el('b', `AI ${n.a}${n.d ? `, 다나와 ${n.d}` : ''}`, { className: 'num' })); else if (n.q) li.append(el('q', n.q.replace(/(\s*\|\s*-?\s*)+/g, ' / '))); else li.append(el('span', `소음 이야기 없음, ${weekName(n.l)}에 나온 이름`, { className: 'none' }));
  return li;
}
async function find() {
  const words = terms(); if (!words.length) { say.classList.remove('busy'); say.innerHTML = intro; list.replaceChildren(); return; }
  if (!data) try { await get(); } catch (e) { if (!terms().length) return; list.replaceChildren(); return failed(say, e, find); }
  const now = terms();
  if (!now.length) return;
  const hit = data.names.filter((n) => now.every((w) => n.f.includes(w))).sort((a, b) => Boolean(b.a) - Boolean(a.a) || Boolean(b.q) - Boolean(a.q));
  list.replaceChildren(...hit.slice(0, 8).map(row));
  if (hit.length) return tell(hit.length > 8 ? `${hit.length}개 가운데 8개입니다. 이름을 더 적으면 좁혀집니다.` : `${hit.length}개 찾았습니다.`);
  tell(none(box.value.trim(), data.weeks)); say.append(el('a', '다나와에서 사양 찾기', { href: `https://search.danawa.com/dsearch.php?query=${encodeURIComponent(box.value.trim())}`, rel: 'noopener' }));
}
let later; box.addEventListener('input', () => { clearTimeout(later); if (terms().length) later = setTimeout(find, 180); else find(); });
$('ff').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(later); find(); });

// 느린 응답 확인 링크에서만 예시 검색을 시작한다. 결과는 배포된 이름 자료를 쓴다.
if (new URLSearchParams(location.search).get('state') === 'slow' && location.hash === '#find' && !box.value) {
  box.value = 'ES370';
  find();
}
