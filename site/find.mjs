// 제품 이름으로 AI가 적은 소음을 찾는다. 이름 자료는 찾기 시작할 때 한 번만 받는다.
import { load, reason, weekName } from './fresh.mjs';

const $ = (id) => document.getElementById(id), root = document.body.dataset.root, say = $('fs'), list = $('fr'), box = $('q');
const el = (tag, text, more = {}) => Object.assign(document.createElement(tag), { textContent: text, ...more });
const flat = (s) => s.toLowerCase().replace(/[\s()\-·,]/g, '');
const intro = say.innerHTML; let data = null, coming = null;

const tell = (text, busy = false) => { say.classList.toggle('busy', busy); say.textContent = text; };
function get() {
  tell('이름을 불러오는 중입니다.', true);
  return (coming ??= load(`${root}names.json`, () => tell('인터넷이 느려 아직 불러오는 중입니다. 조금만 기다려 주세요.', true)).then((d) => { data = d; for (const n of d.names) n.f = flat(n.n); return d; }).finally(() => { coming = null; }));
}
function row(n) {
  const li = el('li', ''); li.append(el('a', n.n, { href: `${root}e/${encodeURIComponent(n.s)}/` }));
  if (n.a) li.append(el('b', `AI ${n.a}${n.d ? `, 다나와 ${n.d}` : ''}`, { className: 'num' })); else if (n.q) li.append(el('q', n.q.replace(/(\s*\|\s*-?\s*)+/g, ' / '))); else li.append(el('span', `소음 이야기 없음, ${weekName(n.l)}에 나온 이름`, { className: 'none' }));
  return li;
}
async function find() {
  const words = box.value.trim().split(/\s+/).filter(Boolean).map(flat); if (!words.length) { say.classList.remove('busy'); say.innerHTML = intro; list.replaceChildren(); return; }
  if (!data) try { await get(); } catch (e) {
    list.replaceChildren(); tell(reason(e)); const b = el('button', '다시 불러오기', { type: 'button' }); b.addEventListener('click', find); say.append(b); return;
  }
  const now = box.value.trim().split(/\s+/).filter(Boolean).map(flat), hit = data.names.filter((n) => now.every((w) => n.f.includes(w))).sort((a, b) => Boolean(b.a) - Boolean(a.a) || Boolean(b.q) - Boolean(a.q));
  list.replaceChildren(...hit.slice(0, 8).map(row));
  if (hit.length) return tell(hit.length > 8 ? `${hit.length}개 가운데 8개입니다. 이름을 더 적으면 좁혀집니다.` : `${hit.length}개 찾았습니다.`);
  tell(`‘${box.value.trim()}’ 이름은 ${data.weeks}주 동안 AI 답에 나오지 않았습니다. 상표만 적어 보거나, 이름 없이도 바닥은 잴 수 있습니다. `); say.append(el('a', '다나와에서 사양 찾기', { href: `https://search.danawa.com/dsearch.php?query=${encodeURIComponent(box.value.trim())}`, rel: 'noopener' }));
}
let later; box.addEventListener('input', () => { clearTimeout(later); later = setTimeout(find, 180); });
box.addEventListener('focus', () => { if (!data && !box.value) get().then(() => { if (!box.value) say.innerHTML = intro; say.classList.remove('busy'); }).catch(() => { say.innerHTML = intro; say.classList.remove('busy'); }); }, { once: true });
$('ff').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(later); find(); });
