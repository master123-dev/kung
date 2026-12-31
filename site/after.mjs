// 재고 난 다음: 기록지, 매트를 깐 뒤와 견주기, 아랫집 쪽지, 그림으로 보내기, 밤 10시 알림, 어울리는 이름, 다시 왔을 때 보여 줄 우리 집 값.
import { times, night, letter, calendar, josa, pack } from './words.mjs';

const $ = (id) => document.getElementById(id);
const el = (tag, text, more = {}) => Object.assign(document.createElement(tag), { textContent: text, ...more });
const today = (t) => { const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
export const read = (k, none) => { try { return JSON.parse(localStorage.getItem(k)) ?? none; } catch { return none; } };
export const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장이 막힌 창 */ } };
// 녹음된 크기를 위아래로 흔들리는 선으로 바꾼다. 세 줄 모두 같은 눈금이라 높이를 그대로 견줄 수 있다
const wavePath = (list, top, w = 600, half = 30) => `M0 ${half}${list.map((v, i) => `L${((i + 0.5) * (w / list.length)).toFixed(1)} ${(half - (i % 2 ? 1 : -1) * Math.min(1, v / top) * (half - 2)).toFixed(1)}`).join('')}L${w} ${half}`;

export class After {
  constructor({ kit, root, room }) {
    this.kit = kit; this.root = root; this.room = room; this.seen = read('kung-week', null);
    // 지난번에 본 주를 기억해 두고, 새 주가 들어오면 그 사이 새로 나온 이름을 알려 준다
    this.fresh = this.seen && this.seen < kit.week; keep('kung-week', kit.week);
    $('memo').addEventListener('click', () => this.write());
    $('send').addEventListener('click', () => this.send($('send'), { text: $('words').value }));
    $('keep').addEventListener('click', () => this.picture());
    $('ics').addEventListener('click', () => this.save(new Blob([calendar({ gear: this.gear, url: new URL(this.root, location.href).href })], { type: 'text/calendar' }), 'kung-10pm.ics'));
  }
  get gear() { return this.kit.motions[this.r.motion].gear; }

  open(r) {
    this.r = r; const { waves, facts, motion } = r, m = this.kit.motions[motion], all = Object.values(waves).filter(Boolean), top = Math.max(...all.flat());
    const line = (cls, name, value, list) => { const f = el('figure', '', { className: cls }); f.innerHTML = `<figcaption><span>${name}</span><b>${value}</b></figcaption><svg viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true"><path d="${wavePath(list, top)}"/></svg>`; return f; };
    $('paper').replaceChildren(line('walk', '내 걸음', '1배', waves.walk), line('bare', `${m.did}${waves.mat ? ', 맨바닥' : ''}`, `${times(r.bare ?? r.ratio)}배`, waves.bare), ...(waves.mat ? [line('soft', `${m.did}, 매트 위`, `${times(r.ratio)}배`, waves.mat)] : []));
    $('facts').textContent = `걸음 ${facts.count}번, ${m.did} ${facts.moves}번을 들었습니다. 조용할 때보다 걸음은 ${times(facts.walk / facts.floor)}배, ${josa(m.did, '은', '는')} ${times(facts.lv / facts.floor)}배 컸습니다. ${waves.mat ? '세' : '두'} 줄은 같은 눈금입니다.`;
    $('mat').textContent = r.bare ? '다른 매트로 다시 재기' : '매트 깔고 다시 재기';
    this.plan(r); $('after').hidden = false; $('slip').hidden = true;
    if (!r.practice) {
      const l = read('kung', []); if (r.bare && l.at(-1)?.k === motion) l.at(-1).mat = r.ratio; else l.push({ k: motion, t: Date.now(), r: r.ratio }); keep('kung', l.slice(-12));
    }
    this.top = top; this.draw();
  }
  // 보내기를 누르는 순간 바로 공유 창을 열 수 있게 결과 그림을 미리 그려 둔다
  draw(met = null) { const { motion } = this.r; this.file = import('./card.mjs').then(({ card }) => card({ ...this.r, met, m: this.kit.motions[motion], top: this.top, said: this.kit.said[motion], site: `${location.host}${this.root}` })).catch(() => null); }
  close() { $('after').hidden = true; }

  // 잰 값에 따라 먼저 할 일이 달라진다. 크면 매트와 덜 울릴 만한 이름, 작으면 아랫집 확인과 이번 주에 나온 이름. 아랫집 폰과 맞춰 봤으면(met) 아랫집까지 간 횟수가 정한다
  plan({ motion, band, bare, ratio }, met = null) {
    const m = this.kit.motions[motion], timid = !met && !bare && ratio < 1 && (motion === 'run' || motion === 'jump'), fine = met ? !met.n : !timid && (band === 'night' || (bare && ratio / bare < 0.6)), l = this.kit.fit[motion], low = !fine && !timid && l.low.length, box = $('fit');
    $('next').textContent = met ? (fine ? '아랫집까지 가지 않았습니다. 밤 10시 멈춤 알림을 걸어 두고 마음에 드는 기구를 고르세요.' : !met.mat ? '매트를 깔고 아랫집 폰과 한 번 더 같이 재 보세요. 그래도 그대로면 아래 이름처럼 덜 울릴 만한 기구를 보세요.' : met.was !== null && met.n >= met.was ? '매트로는 모자랍니다. 아래 이름처럼 덜 울릴 만한 기구를 보거나 더 두꺼운 매트를 재 보세요.' : '이만하면 괜찮은지 아랫집에 물어보세요. 모자라면 더 두꺼운 매트를 깔고 한 번 더 같이 재 보세요.') : timid ? '걸음보다 작으면 살살 움직인 것일 수 있습니다. 실제로 운동할 세기로 한 번 더 재 보세요.' : fine ? '바닥은 괜찮은 편입니다. 아랫집에 쪽지를 보내 실제로 몇 번 들리는지 확인하고 사세요.' : bare ? '매트로는 모자랍니다. 아래 이름처럼 덜 울릴 만한 기구를 보거나 더 두꺼운 매트를 재 보세요.' : '매트를 깔고 같은 자리에서 다시 재 보세요. 그래도 크면 아래 이름처럼 덜 울릴 만한 기구를 보세요.';
    $('after').dataset.first = timid ? 'again' : fine ? (met ? 'ics' : 'memo') : 'mat';
    const ul = el('ul', '', { className: 'names' });
    for (const i of low ? l.low : l.any) { const li = el('li', ''); li.append(el('a', i.n, { href: `${this.root}e/${encodeURIComponent(i.s)}/` })); if (i.q) li.append(i.q.startsWith('AI ') || i.q.startsWith('답에') ? el('b', i.q, { className: 'num' }) : el('q', i.q.replace(/(\s*\|\s*-?\s*)+/g, ' / '))); li.append(' ', el('a', 'GenRank.com에서 보기', { className: 'gr', href: `https://www.genrank.com/ko-kr/e/${encodeURIComponent(i.s)}`, rel: 'noopener' })); ul.append(li); }
    const [, mm, dd] = this.kit.week.split('-').map(Number);
    box.replaceChildren(el('h3', low ? `덜 울릴 만한 이름: ${m.why}` : `이번 주 AI 답에 나온 ${m.thing}`), ul, el('p', '', { className: 'src', innerHTML: `출처: GenRank.com ${this.kit.asked[motion] ? `<a href="https://www.genrank.com/ko-kr/q/${encodeURIComponent(this.kit.asked[motion])}" rel="noopener">이 질문의 답</a>` : ''}, ${mm}월 ${dd}일 주 측정` }));
  }

  write() {
    const slip = $('slip'); slip.hidden = !slip.hidden; if (slip.hidden) return;
    const words = $('words'); words.value = letter({ before: this.kit.motions[this.r.motion].before, ratio: this.r.bare ?? this.r.ratio, mat: this.r.bare ? this.r.ratio : null, url: new URL(`${this.root}listen/#${pack({ k: this.r.motion, r: this.r.ratio, room: this.room() })}`, location.href).href });
    words.style.height = 'auto'; words.style.height = `${words.scrollHeight + 4}px`; // 쪽지가 잘리지 않고 다 보이게
    slip.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  async send(button, data) {
    const back = button.textContent;
    try { if (navigator.share) return await navigator.share(data); await navigator.clipboard.writeText(data.text); button.textContent = '복사했습니다. 붙여 넣어 보내세요'; } catch (e) { if (e.name === 'AbortError') return; button.textContent = '보내지 못했습니다. 글을 길게 눌러 복사하세요'; }
    setTimeout(() => { button.textContent = back; }, 3500);
  }
  async picture() {
    const file = await this.file; if (!file) { $('keep').textContent = '그림을 만들지 못했습니다'; return; }
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch { /* 닫음 */ } } else this.save(file, file.name);
  }
  save(blob, name) { const a = el('a', '', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }

  // 쿵마다의 시각을 남겨 둔다. 아랫집 답장이 나중에 와도 맞춰 볼 수 있다
  hops(own) { keep('kung-hops', [...this.kept().slice(-5), own]); }
  kept() { return read('kung-hops', []); }
  // 아랫집 폰과 맞춘 결과. 횟수를 남기고, 할 일과 결과 그림을 거기에 맞춘다
  heard(own, r) {
    if (!r.sure) return; const { k, mat, was } = own, { on: n, all: of } = r.move; this.counted(k, mat ? { mat: n } : { n, of });
    if (this.r?.motion === k) { this.plan(this.r, { n, mat, was }); this.draw({ ...r.move, mat, was: mat ? was : null }); }
  }
  // 아랫집에 들린 횟수를 남긴다. 다음에 열어도 우리 집 값 옆에 나온다
  counted(k, v) { const l = read('kung-down', {}); l[k] = { ...('mat' in v ? l[k] : {}), ...v, t: Date.now() }; keep('kung-down', l); }

  // 다시 왔을 때: 우리 집에서 잰 값, 아랫집이 들은 횟수, 오늘 남은 시간, 그 사이 새로 나온 이름
  past(motion) {
    const r = read('kung', []).filter((x) => x.k === motion).at(-1), d = read('kung-down', {})[motion], n = night(), m = this.kit.motions[motion], out = [];
    if (r) out.push(`<p>우리 집 ${m.gear} <b>${times(r.r)}배</b>${r.mat ? `, 매트를 깔면 <b>${times(r.mat)}배</b>` : ''} (${today(r.t)})</p><p>${n.quiet ? '지금은 운동기구를 쉬는 시간입니다.' : `오늘은 밤 10시까지 ${n.text} 남았습니다.`}</p>`);
    if (d) { const l = [d.of ? `${m.did} ${d.of}번 가운데 <b>${d.n}번</b>` : d.n !== undefined && `<b>${d.n}번</b>`, d.mat !== undefined && `매트를 깔면 <b>${d.mat}번</b>`].filter(Boolean); out.push(`<p>아랫집에는 ${l.join(', ')} 들렸습니다. (${today(d.t)})</p>`); }
    const news = this.fresh ? this.kit.news[motion].filter((x) => x.first > this.seen) : [];
    if (news.length) out.push(`<p>지난번에 다녀간 뒤 AI 답에 새로 나온 이름: ${news.slice(0, 3).map((x) => { const a = el('a', x.n, { href: `${this.root}e/${encodeURIComponent(x.s)}/` }); return a.outerHTML; }).join(', ')}</p>`);
    return out.join('');
  }
}
