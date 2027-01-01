// 제품 이름으로 AI가 적은 소음을 찾는다. 이름 자료는 찾기 시작할 때 한 번만 받는다.
import { load, failed, none, WAIT, weekName } from './state.mjs';

const $ = (id) => document.getElementById(id), root = document.body.dataset.root, say = $('fs'), list = $('fr'), box = $('q');
const el = (tag, text, more = {}) => Object.assign(document.createElement(tag), { textContent: text, ...more });
const flat = (s) => s.toLowerCase().replace(/[\s()\-·,]/g, '');
const intro = say.innerHTML; let data = null, coming = null;

const tell = (text, busy = false) => { say.classList.toggle('busy', busy); say.textContent = text; };
let slow = false;
const more = el('button', '', { type: 'button', className: 'plain', hidden: true });
more.style.minHeight = '44px';
more.setAttribute('aria-controls', 'fr');
list.after(more);
let matches = [], shown = 0;
function nextPage() {
  const added = matches.slice(shown, shown + 8).map(row);
  list.append(...added);
  shown += added.length;
  more.hidden = shown >= matches.length;
  more.textContent = more.hidden ? '' : '다음 ' + Math.min(8, matches.length - shown) + '개 더 보기';
  tell(more.hidden ? shown + '개 찾았습니다.' : matches.length + '개 중 ' + shown + '개를 표시합니다.');
  if (shown > 8) added[0]?.querySelector('a')?.focus();
}
more.addEventListener('click', nextPage);
const terms = () => box.value.trim().split(/\s+/).map(flat).filter(Boolean);
function get() {
  tell(slow ? WAIT.slow : WAIT.loading, true);
  return (coming ??= load(`${root}names.json`, () => { slow = true; if (terms().length) tell(WAIT.slow, true); }).then((d) => { 
    if (Array.isArray(d?.names) && !d.names.length) throw Object.assign(new Error('빈 이름 목록'), { why: 'empty' });
    if (!Array.isArray(d?.names) || !d.names.every(n => typeof n?.n === 'string' && typeof n.s === 'string' && n.s.length && typeof n.l === 'string')) {
      throw Object.assign(new Error('이름 자료 형식 오류'), { why: 'network' });
    }
    for (const n of d.names) n.f = flat(n.n);
    data = d;
    return d; }).finally(() => { coming = null; slow = false; }));
}
function row(n) {
  const li = el('li', ''); li.append(el('a', n.n, { href: `${root}e/${encodeURIComponent(n.s)}/` }));
  if (n.a) li.append(el('b', `AI ${n.a}${n.d ? `, 다나와 ${n.d}` : ''}`, { className: 'num' })); else if (n.q) li.append(el('q', n.q.replace(/(\s*\|\s*-?\s*)+/g, ' / '))); else li.append(el('span', `소음 이야기 없음, ${weekName(n.l)}에 나온 이름`, { className: 'none' }));
  li.append(' ', el('a', `GenRank.com, ${weekName(n.l)}`, { className: 'gr', href: `https://www.genrank.com/ko-kr/e/${encodeURIComponent(n.s)}`, rel: 'noopener' }));
  return li;
}
let revision = 0;
async function find() {
  const ticket = ++revision;
  more.hidden = true; matches = []; shown = 0;
  const words = terms(); if (!words.length) { say.classList.remove('busy'); say.innerHTML = intro; list.replaceChildren(); return; }
  if (!data) try { await get(); } catch (e) { if (ticket !== revision || !terms().length) return; list.replaceChildren(); return failed(say, e, find); }
  if (ticket !== revision) return;
  const now = terms();
  if (!now.length) return;
  matches = data.names.filter((n) => now.every((w) => n.f.includes(w))).sort((a, b) => Boolean(b.a) - Boolean(a.a) || Boolean(b.q) - Boolean(a.q));
  list.replaceChildren();
  if (matches.length) return nextPage();
  tell(none(box.value.trim(), data.weeks)); say.append(el('a', '다나와에서 사양 찾기', { href: `https://search.danawa.com/dsearch.php?query=${encodeURIComponent(box.value.trim())}`, rel: 'noopener' }));
}
let later; box.addEventListener('input', () => { clearTimeout(later); if (terms().length) { more.hidden = true; later = setTimeout(find, 180); } else find(); });
$('ff').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(later); find(); });

// 느린 응답 확인 링크에서만 예시 검색을 시작한다. 결과는 배포된 이름 자료를 쓴다.
if (new URLSearchParams(location.search).get('state') === 'slow' && location.hash === '#find' && !box.value) {
  box.value = 'ES370';
  find();
}
