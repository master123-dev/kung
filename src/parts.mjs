// 화면 조각. 문장에 들어가는 숫자는 모두 finding.mjs 가 센 값이거나 checked.json 에 확인한 날짜와 함께 적어 둔 값이다.
import { room, trace, neighbour, twin, twinKey } from './scene.mjs';
import { KNOWN } from './finding.mjs';
import { josa } from './words.mjs';
import { ceiling, calm, session, count } from './ceiling.mjs';
import { LAW } from './plan.mjs';

export const h = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const enc = encodeURIComponent;
export const GR = 'https://www.genrank.com/ko-kr';
export const link = (url, text) => `<a href="${h(url)}" rel="noopener">${text}</a>`;
// 답이 단 출처. 같은 곳의 글이 여러 편이면 곳 이름은 한 번만 적고 글마다 번호를 붙인다
export function cites(list) {
  const by = new Map(); for (const c of list) { const host = new URL(c.url).hostname.replace(/^www\./, ''); by.set(host, [...(by.get(host) ?? []), c.url]); }
  return [...by].map(([host, urls]) => (urls.length > 1 ? `${h(host)} ${urls.map((u, i) => link(u, `글 ${i + 1}`)).join(', ')}` : link(urls[0], h(host)))).join(', ');
}
export const day = (d) => { const [, m, x] = d.split('-').map(Number); return `${m}월 ${x}일`; };
// AI가 적은 말 그대로. 표에서 온 줄은 칸 사이를 빗금으로 잇는다
export const quote = (t) => `<q>${h(t.replace(/(\s*\|\s*-?\s*)+/g, ' / '))}</q>`;
export const db = (d) => `${d.v}${d.hi ? `~${d.hi}` : ''}dB`;
export const range = (a, b) => db({ v: a, hi: a === b ? null : b });

export const MOTIONS = {
  run: { path: 'run', gear: '러닝머신', thing: '러닝머신', before: '집에서 쓸 러닝머신을 사기 전에', act: '제자리에서 뛰기', did: '뛰기', say: '제자리에서 열 번 뛰세요.', h1: '러닝머신에서 뛰면<br>아래층엔 어떻게 들릴까', title: '러닝머신 층간소음, 사기 전에 우리 집 바닥에서 재 보기', trait: 'walk', why: '걷기용이라고 적힌 이름' },
  pedal: { path: 'bike', gear: '실내 자전거', thing: '실내 자전거', before: '집에서 쓸 실내 자전거를 사기 전에', act: '발뒤꿈치 들고 제자리 페달질', did: '페달질', say: '발뒤꿈치를 들고 페달을 밟듯 열 번 움직이세요.', h1: '실내 자전거, 정말<br>숲속보다 조용할까', title: '실내 자전거 소음 8dB, 정말일까? 우리 집 바닥에서 재 보기', trait: 'noise', why: '소음 이야기가 함께 적힌 이름' },
  drop: { path: 'dumbbell', gear: '덤벨', thing: '덤벨', before: '집에서 쓸 덤벨을 사기 전에', act: '책 든 가방을 들었다 내려놓기', did: '내려놓기', say: '가방을 열 번 들었다 내려놓으세요.', h1: '덤벨 내려놓는 소리,<br>아래층엔 어떻게 들릴까', title: '덤벨 층간소음, 내려놓는 소리를 폰으로 재 보기', trait: 'soft', why: '고무나 네오프렌으로 감쌌다고 적힌 이름' },
  jump: { path: 'mat', gear: '매트 운동', thing: '매트', before: '집에서 매트 운동을 시작하기 전에', act: '점프 스쿼트', did: '점프', say: '점프 스쿼트를 열 번 하세요.', h1: '요가매트 한 장이면<br>집에서 뛰어도 될까', title: '요가매트로 층간소음이 얼마나 줄까? 폰으로 재 보기', trait: 'thick', why: '두께가 10mm 이상이라고 적힌 이름' },
};
export const suits = (k, i) => (MOTIONS[k].trait === 'thick' ? i.mm >= 10 : Boolean(i[MOTIONS[k].trait]));

// 숫자 옆에 붙이는 출처: 어느 질문의 답인지와 측정 주
export const span = (l) => { const s = [...new Set(l)].sort(); return s.length > 1 ? `${day(s[0])} 주부터 ${day(s.at(-1))} 주까지 측정` : `${day(s[0])} 주 측정`; };
export const from = (slug, weeks) => `출처: GenRank.com ${link(`${GR}/q/${enc(slug)}`, '이 질문의 답')}, ${span(weeks)}`;

// 아래층 첫 줄: 고른 기구에 대해 AI 답에서 새로 알게 된 것
export const pair = (a, b) => `<p class="pair"><span class="ai"><small>AI 답</small><b>${a}</b><i>dB</i></span><span class="spec"><small>다나와</small><b>${b}</b><i>dB</i></span></p>`;
// 두 수를 나란히. 왼쪽은 밤의 노란빛, 오른쪽은 쿵의 빨강
export const two = (a, n, u, b, m, v) => `<p class="pair"><span class="spec"><small>${a}</small><b>${n}</b><i>${u}</i></span><span class="ai"><small>${b}</small><b>${m}</b><i>${v}</i></span></p>`;
export const lone = (n, unit) => `<p class="pair"><span class="ai"><small>AI 답</small><b>${n}</b><i>${unit}</i></span></p>`;
// 발이 바닥을 치는 소리를 알린 AI가 주마다 몇 곳이었는지. 말이 사라진 주에는 발자국이 끊긴다
const FOOT = 'M5 0q5 0 5 7 0 5-2 9H2Q0 12 0 7q0-7 5-7zM2 18.500h6q0 5-3 5t-3-5z', md = (d) => d.slice(5).split('-').map(Number).join('/');
export function trail({ weeks }) {
  const W = 330 / weeks.length, most = Math.max(3, ...weeks.map((w) => w.n)), each = Math.min(11, (W - 1) / most);
  return `<figure class="trail"><svg viewBox="0 0 330 62" role="img" aria-label="${h(`발소리를 알린 AI 수. ${weeks.map((w) => `${day(w.week)} 주 ${w.of}곳 가운데 ${w.n}곳`).join(', ')}`)}">${weeks.map((w, i) => {
    const x = i * W, left = x + (W - w.n * each) / 2; return `${w.n ? Array.from({ length: w.n }, (_, j) => `<path d="${FOOT}" transform="translate(${(left + j * each + each / 2).toFixed(1)} ${j % 2 ? 24 : 9}) scale(.8) translate(-5 0)"/>`).join('') : `<text class="none" x="${(x + W / 2).toFixed(1)}" y="33" text-anchor="middle">0</text>`}<text x="${(x + W / 2).toFixed(1)}" y="58" text-anchor="middle">${md(w.week)}</text>`; }).join('')}</svg></figure>`;
}
// 알려 준 AI에게 한 주 뒤 같은 질문을 다시 했을 때
const share = (f) => { const r = f.lost / f.asked; return r > 0.55 ? '절반 넘게' : r >= 0.45 ? '절반이' : r > 0.35 ? '절반 가까이' : '몇 곳이'; };
export const gap = (f) => (f?.gone ? `${day(f.gone.from)} 주에는 AI ${f.gone.of}곳 가운데 ${f.gone.n}곳이 알렸는데, 한 주 뒤 같은 곳에 다시 묻자 한 곳도 말하지 않았습니다. 한 번 물어본 사람은 모르는 일입니다.` : f?.lost ? `같은 AI에 한 주 뒤 다시 물으면 ${f.asked}번 가운데 ${f.lost}번은 그 말이 빠졌습니다.` : '');
export function claim(k, { cmp, by, dates, quiet: q, fade: f }) {
  const o = cmp.off.find((x) => x.motion === k), n = by[k] ?? { n: 0, noise: 0, floor: 0, step: 0, told: 0, thick: 0, leap: 0 };
  const one = q?.source && q.motion === k && q.shared === q.n && !q.without.told, foot = k === 'run' && n.step > 0 && n.step < n.noise; // 글 한 편에서 온 숫자, 발소리가 빠진 답
  const src = o && !one && !foot ? from(o.qslug, o.rows.map((r) => r.week)) : n.slug ? from(n.slug, n.weeks ?? dates) : '';
  const say = foot ? two('소음을 말한 AI 답', n.noise, '개', '발소리도 알린 답', n.step, '개') + (f?.lost ? `<p class="tell"><strong>알려 준 AI도 한 주 뒤엔 ${share(f)} 그 말을 뺐습니다.</strong> ${gap(f)}</p>${trail(f)}<p class="tell">모터가 조용해도 발이 바닥을 치는 소리는 따로입니다. 그래서 쿵은 기계가 아니라 우리 집 바닥을 잽니다.</p>` : `<p class="tell"><strong>${n.noise - n.step}개에는 발소리가 빠져 있었습니다.</strong> 모터가 조용해도 발이 바닥을 치는 소리는 따로입니다. 그래서 쿵은 기계가 아니라 우리 집 바닥을 잽니다.</p>`)
    : one ? two('조용하다는 AI 답', q.n, '개', '그 답들이 단 출처', 1, '편') + `<p class="tell"><strong>모두 같은 글을 출처로 달았습니다.</strong> 실내 자전거를 ${range(q.lo, q.hi)}라고 적은 답입니다. 그 글을 달지 않은 답 ${q.without.n}개에는 이런 숫자가 없었습니다.</p>`
    : o ? pair(o.said, o.listed) + `<p class="tell"><strong>같은 ${MOTIONS[k].gear}입니다.</strong> ${o.note ? h(o.note) : `${h(josa(o.name, '을', '를'))} ${o.said}dB라고 적은 답이 ${o.n}개입니다.${o.said < 10 ? ' 숲속보다 조용하다는 숫자입니다.' : ''}`}</p>`
    : k === 'drop' ? lone(n.told, '개') + `<p class="tell"><strong>덤벨 답 ${n.n}개 가운데</strong> 내려놓는 소리가 몇 dB인지 적은 답입니다. 층간소음이라는 말은 ${n.floor}개에 있었습니다.</p>`
    : k === 'jump' ? lone(n.leap, '번') + `<p class="tell"><strong>요가매트 답 ${n.n}개에 ‘점프’가 나온 횟수입니다.</strong> 두께는 ${n.thick}개가 적었습니다.</p>`
    : lone(n.noise, '개') + `<p class="tell"><strong>${MOTIONS[k].gear} 답 ${n.n}개 가운데</strong> 소음을 말한 답입니다. 발 충격이 따로라고 알린 답은 ${n.step}개입니다.</p>`;
  return `${say}<p class="src">${src}</p>`;
}
// 기구에 달린 표가 어느 답에서 왔는지. 숫자가 있으면 그 제품, 없으면 그 질문의 GenRank.com 쪽으로 간다
const tagged = (k, { cmp }) => cmp.off.find((x) => x.motion === k);
export const tagUrl = (k, f) => { const o = tagged(k, f); return o ? `${GR}/e/${enc(o.items[0])}` : f.by[k]?.slug ? `${GR}/q/${enc(f.by[k].slug)}` : `${GR}/c/${f.cat}`; };
export const tagSay = (k, f) => { const o = tagged(k, f); return `${o ? `AI가 ${o.name}에 적은 소음 ${o.said}dB` : `${MOTIONS[k].gear} 답에 소음 숫자 없음`}. GenRank.com에서 답 보기`; };
export const tagText = (k, { cmp }) => { const o = cmp.off.find((x) => x.motion === k); return o ? `${o.said}dB` : '안 적힘'; };
// 결과 옆에 다시 보여 줄, AI가 이 기구에 적은 말
export function saidText(k, { cmp, by }) {
  const o = cmp.off.find((x) => x.motion === k), n = by[k];
  if (o) return `AI가 ${o.name}에 적은 소음은 ${o.said}dB였습니다. 우리 집 바닥이 얼마나 울리는지는 적혀 있지 않았습니다.`;
  if (k === 'drop') return `AI 답 ${n?.n ?? 0}개 가운데 내려놓는 소리를 숫자로 적은 답은 ${n?.told ?? 0}개였습니다.`;
  if (k === 'jump') return `AI 답 ${n?.n ?? 0}개 가운데 ${n?.thick ?? 0}개가 매트 두께를 말했습니다. 그 위에서 뛰면 어떤지 말한 답은 ${n?.leap ? `${n.leap}개뿐입니다` : '없었습니다'}.`;
  return `AI 답 ${n?.n ?? 0}개 가운데 발 충격이 따로라고 알린 답은 ${n?.step ?? 0}개였습니다.`;
}

// 첫 화면의 숫자마다, 그 숫자를 이루는 답을 하나씩 볼 수 있는 자리로 보낸다
const proof = (k, { fade: f, quiet: q }) => (k === 'run' && f?.n ? ['#feet', `알린 답 ${f.n}개와 한 주 뒤 답 하나씩 보기`] : q?.source && q.motion === k ? ['#sources', `이 답 ${q.n}개와 출처 하나씩 보기`] : ['', '이 숫자가 어디서 왔는지 보기']);
const claims = (motion, facts, root, own) => Object.keys(MOTIONS).map((k) => { const [at, say] = k === motion && own ? ['', '이 숫자가 어디서 왔는지 보기'] : proof(k, facts); return `<div class="claim" data-for="${k}"${k === motion ? '' : ' hidden'}>${k === motion && own ? own : claim(k, facts)}<p class="more"><a href="${root}noise/${at}">${say}</a></p></div>`; }).join('');

// 벽에 걸린 일력. 받는 날을 적어 두면 반품할 수 있는 날이 며칠 남았는지 여기에 나온다
const sheet = '<svg viewBox="0 0 60 70" aria-hidden="true"><path class="nail" d="M30 0v9"/><path class="leaf" d="M2 8h56v60H2z"/><path class="band" d="M2 8h56v17H2z"/><text id="cal-m" x="30" y="21" text-anchor="middle">달력</text> <text id="cal-d" class="num" x="30" y="50" text-anchor="middle">7</text> <text id="cal-s" class="sub" x="30" y="63" text-anchor="middle">받는 날?</text></svg>';

// 다시 오면 달라지는 것. 매주 새 답, 날마다 줄어드는 반품 날짜, 재 둔 우리 집 값
const TELLS = { run: ['발소리를 알렸습니다', '발소리를 알리지 않았습니다'], pedal: ['20dB보다 조용하다고 적었습니다', '20dB보다 조용하다고 적지 않았습니다'], drop: ['층간소음을 말했습니다', '층간소음을 말하지 않았습니다'], jump: ['층간소음을 말했습니다', '층간소음을 말하지 않았습니다'] };
export function lately(k, { weekly: w }) {
  const x = w?.[k]; if (!x) return ''; const few = x.n * 2 <= x.of;
  return `${day(x.week)} 주에는 AI ${x.of}곳 가운데 ${x.n ? `<b>${x.n}곳</b>${few ? '만' : '이'} ${TELLS[k][0]}` : `<b>한 곳도</b> ${TELLS[k][1]}`}.${x.was ? ` 한 주 전에${x.was.n === x.n ? '도' : '는'} ${x.was.n ? `${x.was.n}곳이었습니다` : '한 곳도 없었습니다'}.` : ''}`;
}
const again = (motion, facts, root) => `<div id="past" class="past"><h2>다시 오면 달라지는 것</h2><div class="turns">
${Object.keys(MOTIONS).map((k) => { const l = facts.news?.[k] ?? [], q = facts.by[k]?.slug; return `<p class="news" data-for="${k}"${k === motion ? '' : ' hidden'}><em>매주</em><span>${lately(k, facts)}<span class="newer"> ${l.length ? `처음 나온 ${MOTIONS[k].thing} 이름은 ${l.slice(0, 3).map((x) => `<a href="${root}e/${enc(x.slug)}/">${h(x.name)}</a>`).join(', ')}${l.length > 3 ? ` 밖에 ${l.length - 3}개` : ''}입니다.` : '새로 나온 이름은 없었습니다.'}</span>${q ? ` ${link(`${GR}/q/${enc(q)}`, 'GenRank.com에서 이 답 보기')}` : ''}</span></p>`; }).join('')}
<p><em>날마다</em><span>받는 날을 적어 두면 반품할 수 있는 날이 며칠 남았는지 맨 위에 나옵니다.</span><button class="plain" type="button" data-cal>받는 날 적어 두기</button></p>
<div id="mine"><p><em>재고 나면</em><span>우리 집 값이 여기에 남습니다. 아랫집 답장이 오면 몇 번 들렸는지도 여기에 나옵니다.</span></p></div></div></div>`;

// 두 층을 자른 첫 화면. 위층에서 고르고, 바닥에서 재고, 아래층에서 결과를 읽는다
export const house = ({ motion, facts, root, h1, own, sub = '아파트에서 홈트 기구 사기 전, 아래층 침대에서 먼저 들어 보고 우리 집 바닥을 재 보세요' }) => `<section class="house" id="house" data-motion="${motion}" data-state="idle" data-act="still"><p id="due" class="due" hidden></p>
<div class="up"><div class="wall"><h1${h1.replace(/<br>/g, '').length > 28 ? ' class="long"' : ''}>${h1}</h1><p class="sub">${sub}</p>
<fieldset class="pick"><legend>사려는 기구</legend>${Object.entries(MOTIONS).map(([k, m]) => `<label><input type="radio" name="m" value="${k}"${k === motion ? ' checked' : ''}><span>${m.gear}</span></label>`).join('')}</fieldset>
<div id="poster" class="poster" hidden><div id="qr"></div><p>폰으로 찍으면<br>바로 잴 수 있습니다</p><a href="${root}listen/">이 컴퓨터는 아랫집 폰으로 쓰기</a></div></div>
<p id="live" class="live" aria-live="polite"></p><div class="room">${room.replace('id="tag" x="345" y="142" text-anchor="middle" class="t2">?', `id="tag" x="345" y="142" text-anchor="middle" class="t2">${tagText(motion, facts)}`)}<a id="tagl" class="tagl" href="${h(tagUrl(motion, facts))}" rel="noopener" aria-label="${h(tagSay(motion, facts))}"></a><button id="cal" class="cal" type="button" aria-haspopup="dialog" aria-label="물건 받는 날 적어 두기. 반품 마지막 날까지 남은 날을 날마다 보여 줍니다">${sheet}</button></div></div>
<div class="slab">${trace}<div class="deck"><button id="lie" class="go" type="button">아랫집에 누워 들어 보기</button><button id="go" class="go two" type="button">폰을 바닥에 놓고 우리 집 재기</button><button id="try" class="go two" type="button" hidden>스페이스바로 연습해 보기</button><button id="stop" class="stop" type="button" hidden>그만두기</button><p id="note" class="note">누르면 폰이 아랫집 천장이 됩니다. 소리를 켜 주세요.</p><button id="outside" class="plain" type="button" hidden>크롬이나 사파리에서 열기</button></div></div>
<div class="down"><div class="talk">
<div id="claims">${claims(motion, facts, root, own)}</div>
<div id="reply" hidden><p class="pair"><span id="r-up" class="spec"><small>우리 집, 내 걸음의</small><b></b><i>배</i></span><span id="r-down" class="ai"><small>아랫집 폰에, 1분 동안</small><b></b><i>번 들림</i></span></p><p id="r-say" class="tell"></p></div>
<p id="count" class="count" hidden><span><b>0</b>번째 쿵</span><span id="lower" class="lower" hidden>아랫집 폰<i>0</i>번 들음</span></p>
<div id="out" class="out" hidden><p id="big" class="big"></p><p id="say" class="say"></p><p id="half" class="half"></p><p id="said" class="saidby"></p></div>
<div id="pairs" class="pairs" hidden><p id="p-say" class="tell met"></p><figure class="fall"></figure><p id="p-more" class="tell"></p></div>
</div>${neighbour}${again(motion, facts, root)}</section>
<div id="duo" class="duo" role="status" hidden><p id="duo-say"></p><button id="duo-go" type="button" hidden>지금 재기</button><button id="duo-off" class="plain" type="button">그만 잇기</button></div>
<section id="after" class="after" hidden><h2>이제 할 일</h2><p id="next" class="next"></p>
<div class="acts"><button id="mat" type="button">매트 깔고 다시 재기</button><button id="memo" type="button">아랫집 폰과 같이 재기</button><button id="keep" type="button">기록지 그림으로 보내기</button><button id="ics" type="button">밤 10시 멈춤 알림</button><button id="again" class="plain" type="button">처음부터 다시 재기</button></div>
<div id="slip" class="slip" hidden><label for="words">아랫집에 보낼 쪽지. 고쳐 써도 됩니다</label><textarea id="words" rows="8"></textarea><p>아랫집이 쪽지에 적힌 주소를 열면 이 화면 아래에 알려 드립니다. 그때 다시 재면 두 폰이 적은 시각을 맞춰, 우리 집이 낸 쿵이 아래층에 몇 번 들렸는지 나옵니다.</p><button id="send" type="button">쪽지 보내기</button></div>
<div id="fit" class="fit"></div><h2>오늘 잰 기록지</h2><div id="paper" class="paper"></div><p id="facts" class="facts"></p></section>
<noscript><p class="notice" data-level="warn">자바스크립트가 꺼져 있어 바닥 재기와 이름 찾기가 되지 않습니다. AI가 적은 소음은 아래에서 읽을 수 있습니다.</p></noscript>`;

// 아랫집 천장. 첫 단추를 누르면 화면을 다 덮고, 다 듣고 나면 AI 답이 이 소리를 얼마나 말했는지 센 값이 나온다
const CADENCE = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7607923';
function heard(k, { by, quiet: q, dates, fade: f }) {
  const n = by[k], s = session(k); if (!n) return '';
  const say = k === 'run' ? two('소음을 말한 AI 답', n.noise, '개', '이 소리도 알린 답', n.step, '개') + `<p class="tell"><strong>${n.noise - n.step}개에는 방금 들은 소리가 빠져 있었습니다.</strong> ${f?.lost ? `알려 준 AI도 한 주 뒤엔 ${share(f)} 그 말을 뺐습니다. ` : ''}${s.text} 천장이 ${count(s.n)}번 울립니다.</p>`
    : k === 'pedal' && q?.source ? two('조용하다는 AI 답', q.n, '개', '그 답들이 단 출처', q.shared === q.n ? 1 : q.shared, q.shared === q.n ? '편' : '개가 같음') + `<p class="tell"><strong>자전거는 웅 하는 떨림만 전해집니다.</strong> 발이 바닥을 치지 않아 러닝머신보다 작습니다. 그래도 ${range(q.lo, q.hi)}라는 숫자는 ${q.shared === q.n ? '모두' : `${q.shared}개가`} 같은 글에서 왔습니다.</p>`
    : k === 'drop' ? two('덤벨 답', n.n, '개', '내려놓는 소리를 잰 답', n.told, '개') + `<p class="tell"><strong>${n.told ? `내려놓는 소리를 숫자로 적은 답은 ${n.told}개입니다.` : '몇 dB인지 적은 답은 하나도 없었습니다.'}</strong> ${s.text} ${s.n}번 내려놓습니다.</p>`
    : two('답', n.n, '개', '뛰어도 되는지 말한 답', n.leap, '개') + `<p class="tell"><strong>${n.leap ? `매트 위에서 뛰면 어떤지 말한 답은 ${n.leap}개입니다.` : '매트 위에서 뛰면 어떤지 말한 답은 없었습니다.'}</strong> ${s.text} 천장이 ${count(s.n)}번 울립니다.</p>`;
  return `${say}<p class="src">${from(n.slug, n.weeks ?? dates)}${k === 'run' ? `. 박자는 ${link(CADENCE, '초보 러너 평균, 1분 162걸음')}` : ''}</p>`;
}
export const mark = (t) => { const [a, b, c] = calm(t).map(h); return `${a}<mark>${b}</mark>${c}`; };
export const overhead = ({ motion, facts, mine }) => { const x = facts.words[motion]?.[0], w = mine ?? (x ? { text: x.text, who: `${x.model}, ${day(x.week)} 주 답`, url: `${GR}/q/${enc(x.slug)}` } : { text: saidText(motion, facts), who: 'GenRank.com에 쌓인 답', url: tagUrl(motion, facts) }); return `<dialog id="ceil" class="ceil" data-state="ready" data-motion="${motion}" aria-labelledby="ceil-at"${mine ? ` data-mine="${h(JSON.stringify(mine))}"` : ''}>
<div class="view"><i></i><i></i><i></i><i></i><div class="plate">${ceiling}<div id="kungs" class="kungs" aria-hidden="true"></div></div></div>
<div class="roof"><p id="ceil-at">밤 11시, 아랫집 침대</p><button id="ceil-off" type="button">일어나기</button></div>
<div class="words"><div id="ceil-ready"><p class="lie">폰을 들고 누우세요.<br>이 화면이 아랫집 천장입니다.</p><button id="ceil-on" class="go" type="button">소리 켜고 듣기</button></div>
<div id="ceil-said" hidden><p class="model"><a id="ceil-who" href="${h(w.url)}" target="_blank" rel="noopener">${h(w.who)}</a><span id="ceil-n" class="tally"></span></p><blockquote id="ceil-q">${mark(w.text)}</blockquote></div>
<div id="ceil-end" hidden><div id="ceil-own" hidden></div>${Object.keys(MOTIONS).map((k) => `<div class="fact" data-heard="${k}"${k === motion ? '' : ' hidden'}>${heard(k, facts)}</div>`).join('')}
<button id="ceil-go" class="go" type="button">우리 집 바닥은 얼마나 울릴까</button><div class="hears"><button id="ceil-more" type="button">다시 듣기</button>${Object.entries(MOTIONS).map(([k, m]) => `<button type="button" data-hear="${k}">${m.gear}</button>`).join('')}<button id="ceil-send" type="button">친구에게 들려주기</button></div><p class="small">어느 제품을 녹음한 소리가 아니라 계산해 만든 소리입니다. 크기는 폰 음량에 따라 다릅니다.</p></div></div></dialog>`; };

// 받는 날을 적는 종이. 벽의 일력을 누르면 나온다
export const planner = () => `<dialog id="plan" class="plan" aria-labelledby="plan-h"><h2 id="plan-h">물건 받는 날을 적어 두세요</h2><p>온라인으로 산 물건은 받은 날부터 ${LAW.days}일 안에 반품할 수 있습니다. 그동안 다시 재 보도록 첫 화면에 남은 날을 보여 줍니다.</p><label for="when">받는 날</label><input id="when" type="date"><p id="plan-say" class="tell" role="status"></p>
<div class="acts"><button id="plan-ok" class="btn" type="button">적어 두기</button><button id="plan-ics" type="button">달력에 알림 넣기</button><button id="plan-no" class="plain" type="button">지우기</button><button id="plan-x" class="plain" type="button">닫기</button></div><p class="small">포장을 뜯어 확인하는 것은 괜찮지만, 써서 값이 크게 떨어지면 반품이 안 될 수 있고 배송비는 사는 사람이 냅니다. ${link(LAW.url, '생활법령정보, 전자상거래법 17조')}. 적은 날은 이 폰에만 남습니다.</p></dialog>`;

// dB 자. 위 두 줄은 자전거 하나에 네모 하나, 그 아래는 같은 제품에 붙은 두 숫자
const TOP = 70, X = (v) => `${((Math.min(v, TOP) / TOP) * 100).toFixed(2)}%`;
const pile = (list, cls) => { const m = new Map(); for (const v of list) { const k = Math.floor(v); m.set(k, [...(m.get(k) ?? []), v]); } return [...m].sort((a, b) => a[0] - b[0]).map(([k, l]) => `<span class="pile ${cls}" style="left:${X(k)}">${l.map((v) => `<i title="${v}dB"></i>`).join('')}</span>`).join(''); };
const ticks = `<ul class="known" aria-label="견줄 소리">${KNOWN.sounds.map(([n, v]) => `<li style="left:${X(v)}"><b>${v}</b><span>${n.replace(' 뛰는 ', '<br>뛰는 ')}</span></li>`).join('')}</ul>`;
export function ruler({ cmp, dots, checked }, root) {
  const bikes = dots.filter((d) => d.motion === 'pedal').flatMap((d) => Array(d.n).fill(d.v));
  const row = (o) => `<li><p><a href="${root}e/${enc(o.slug)}/">${h(o.name)}</a> <span>${link(`${GR}/e/${enc(o.items[0])}`, `AI ${o.said}dB`)}, ${link(o.url, `다나와 ${o.listed}dB`)}</span></p><div class="track"><i class="gap" style="left:${X(Math.min(o.said, o.listed))};right:calc(100% - ${X(Math.max(o.said, o.listed))})"></i><b class="dot" style="left:${X(o.said)}"></b><b class="box" style="left:${X(o.listed)}"></b></div></li>`;
  return `<figure class="ruler"><ol>
${bikes.length ? `<li><p>AI 답에 적힌 실내 자전거 소음 <span>${bikes.length}번</span></p><div class="track piles">${pile(bikes, 'red')}</div></li>` : ''}
<li><p>${link(checked.shelf.url, '다나와에 적힌 실내 자전거 소음')} <span>${checked.shelf.values.length}개 제품</span></p><div class="track piles">${pile(checked.shelf.values, 'white')}</div></li>
${cmp.off.map(row).join('')}</ol>${ticks}
<figcaption><span class="k1">AI 답</span> <span class="k2">다나와 사양</span> 눈금 아래 이름은 ${link(KNOWN.url, `${KNOWN.by}이 낸 비교 소음`)}입니다. 단위 dB.</figcaption></figure>`;
}

// 답 하나가 동그라미 하나. 같은 글을 출처로 단 답은 줄이 그 글로 모인다
function threads(q) {
  const cite = q.of - q.without.n, plain = cite - q.shared, step = 236 / Math.max(cite - 1, 1), rows = Array.from({ length: cite }, (_, i) => ({ y: 12 + i * step, red: i % 2 === 0 ? i / 2 < q.shared : false }));
  const red = new Set(Array.from({ length: q.shared }, (_, i) => Math.round((i * (cite - 1)) / Math.max(q.shared - 1, 1)))); rows.forEach((r, i) => { r.red = red.has(i); });
  const line = (r) => `<path class="${r.red ? 'on' : ''}" d="M14 ${r.y.toFixed(1)}C130 ${r.y.toFixed(1)} 120 130 232 130"/>`, dot = (x, y, on) => `<circle class="${on ? 'on' : ''}" cx="${x}" cy="${y.toFixed(1)}" r="4.200"/>`;
  const rest = Array.from({ length: q.without.n }, (_, i) => dot(14 + (i % 21) * 15.4, 284 + Math.floor(i / 21) * 15, i < q.without.told));
  return `<figure class="threads"><svg viewBox="0 0 340 306" role="img" aria-label="${h(`실내 자전거 답 ${q.of}개. 같은 글을 단 ${cite}개에서만 ${q.shared}번 ${range(q.lo, q.hi)}가 나왔다`)}">${[...rows].sort((a, b) => a.red - b.red).map(line).join('')}<g class="post"><path d="M232 82h64l20 20v78h-84z"/><path d="M296 82v20h20M244 116h58M244 130h58M244 144h58M244 158h34"/></g><text x="274" y="204" text-anchor="middle">블로그 글 한 편</text>${rows.map((r) => dot(14, r.y, r.red)).join('')}${rest.join('')}</svg>
<figcaption><span class="k1">${range(q.lo, q.hi)}라고 적은 답 ${q.n}개</span><br><span class="k3">같은 글을 달았지만 이 숫자는 없는 답 ${plain}개</span><br><span class="k3">줄이 없는 것은 그 글을 달지 않은 답 ${q.without.n}개, 이 숫자는 ${q.without.told}번</span></figcaption></figure>`;
}
// 같은 기계의 두 숫자를 어디서 쟀는지
const floors = (o) => `<svg class="floors" viewBox="0 0 320 156" role="img" aria-label="기계 옆에서는 ${o.listed}dB, 아래층에서는 ${o.said}dB"><path class="f1" d="M0 0h320v74H0z"/><path class="f2" d="M0 74h320v14H0z"/><path class="f3" d="M0 88h320v68H0z"/><path class="mill" d="M22 68h70M84 66l12-44h-14"/><path class="ring" d="M106 58q9-14 0-28M116 64q14-20 0-40"/><rect x="136" y="31" width="14" height="14"/><text x="158" y="45">기계 소리 ${o.listed}dB</text><circle cx="143" cy="122" r="8"/><text class="lo" x="158" y="129">아래층에서 ${o.said}dB</text><path class="cord" d="M46 88v14"/><path class="shade" d="M34 114q1-12 12-12t12 12z"/></svg>`;
// 줄 하나가 같은 AI, 칸 하나가 한 주. 발소리를 알린 답만 빨갛게 찍힌다. 말이 사라진 두 주는 뒤에 띠를 깐다
export function steps({ rows, weeks, gone }) {
  const W = 330 / weeks.length, H = 25, tall = rows.length * H, at = gone ? weeks.findIndex((w) => w.week === gone.from) : -1;
  return `<svg class="feet" viewBox="0 0 330 ${tall + 24}" role="img" aria-label="${h(`같은 AI에 같은 질문을 ${weeks.length}주 동안 물은 답. ${weeks.map((w) => `${day(w.week)} 주 ${w.of}곳 가운데 ${w.n}곳`).join(', ')}이 발소리를 알렸다`)}">${at >= 0 ? `<path class="band" d="M${(at * W).toFixed(1)} 0h${(W * 2).toFixed(1)}v${tall + 24}h-${(W * 2).toFixed(1)}z"/>` : ''}${rows.map((r, y) => r.map((on, x) => (on === null ? '' : `<path class="${on ? 'on' : ''}" d="${FOOT}" transform="translate(${((x + 0.5) * W).toFixed(1)} ${y * H + 3}) rotate(${x % 2 ? 6 : -6}) scale(.82) translate(-5 0)"/>`)).join('')).join('')}${weeks.map((w, x) => `<text x="${((x + 0.5) * W).toFixed(1)}" y="${tall + 17}" text-anchor="middle">${md(w.week)}</text>`).join('')}</svg>`;
}

// 1층 게시판: 찾아낸 사실. 첫 화면에는 출처가 한 곳으로 모이는 그림을, /noise/ 에는 다나와 사양과 맞춰 본 자까지 붙인다
export function board({ cmp, quiet: q, by, total, told, weeks, dates, checked, dots, fade: f, cat }, root, full = false) {
  const [first] = cmp.off, H = full ? 'h2' : 'h3', shelf = checked.shelf.values, low = shelf.filter((v) => v < 20), rest = shelf.filter((v) => v >= 20), noted = cmp.off.find((o) => o.note);
  const stamp = `<span class="stamp">${day(checked.on)}<br>확인</span>`, piled = `${link(`${GR}/c/${cat}`, 'GenRank.com에 쌓인')} ${weeks}주 치(${span(dates)}) 홈트 기구 답 ${total}개를 겹쳐 봤습니다.`;
  const same = q?.source && `${q.shared === q.n ? `조용하다는 답 ${q.n}개가 모두` : `조용하다는 답 ${q.n}개 중 ${q.shared}개가`}`, read = q?.source && checked.read[q.source.url];
  const found = q?.source && `실내 자전거를 ${range(q.lo, q.hi)}라고 적은 답은 ${q.n}개입니다. AI ${q.models.length}종이 ${q.weeks.length}주에 걸쳐 따로 적었는데, 출처를 모아 보니 ${q.shared === q.n ? '하나도 빠짐없이' : `${q.shared}개가`} ${link(q.source.url, '블로그 글 한 편')}을 달고 있었습니다. 그 글을 달지 않은 답 ${q.without.n}개에는 이런 숫자가 ${q.without.told ? `${q.without.told}번 나왔습니다` : '한 번도 없었습니다'}.`;
  const post = q?.source && `<article class="sheet wide${full ? '' : ' pic'}"><div>${full ? `<${H}>${same} 같은 글을 가리켰습니다</${H}><p>${found}</p>${read ? `<p class="small">${h(read)}</p>` : ''}` : `<${H}>그 글에는 어떻게 쟀는지가 없습니다</${H}>${read ? `<p>${h(read)}</p>` : ''}${first?.motion === q.motion ? `<p class="small">답 ${first.n}개가 ${first.said}dB라고 적은 ${h(josa(first.name, '은', '는'))} ${link(first.url, '다나와')}에 ${first.listed}dB로 올라와 있습니다.</p>` : ''}`}<p class="src">${from(q.slug, by[q.motion]?.weeks ?? dates)}</p>${stamp}</div>${threads(q)}</article>`;
  const then = f?.gone && f.said.find((x) => x.week === f.gone.from && x.next && !x.next.told);
  const foot = f && by.run && `<article class="sheet"><${H}>${f.gone ? `${f.gone.n}곳이 알린 발소리, 한 주 뒤에는 한 곳도 말하지 않았습니다` : `발소리를 알린 답은 ${by.run.n}개 중 ${by.run.step}개였습니다`}</${H}>${steps(f)}<p class="marks"><span class="k7">발소리를 알린 답</span> <span class="k8">말하지 않은 답</span> 한 줄이 같은 AI입니다. 빈칸은 묻지 않은 주입니다.</p>
${then ? `<dl class="then"><dt>${day(then.week)} 주</dt><dd>${quote(then.text)}</dd><dt>한 주 뒤, 같은 AI</dt><dd>${quote(then.next.text)}</dd></dl>` : ''}<p>모터가 조용해도 발이 바닥을 치는 소리는 따로입니다. 이 말을 해 준 답은 러닝머신 답 ${by.run.n}개 가운데 ${by.run.step}개였습니다. ${f.lost ? `같은 AI에 한 주 뒤 다시 물으면 ${f.asked}번 가운데 ${f.lost}번은 빠졌고${f.always ? '' : `, ${f.weeks.length}주 내내 알린 AI는 없었습니다`}. 언제 물었느냐에 따라 듣기도, 못 듣기도 하는 말입니다.` : ''}</p><p class="src">${from(f.slug, f.weeks.map((w) => w.week))}. <a href="${root}noise/#feet">알린 문장 ${f.n}개와 한 주 뒤 보기</a></p></article>`;
  const spot = noted && `<article class="sheet"><${H}>숫자마다 잰 자리가 다릅니다</${H}>${floors(noted)}<p>${h(noted.name)}의 ${noted.said}dB는 ${link(noted.from, 'AI가 인용한 글')}에서 아래층에 전해진 소리였고, ${link(noted.url, '다나와')}의 ${noted.listed}dB는 기계 소리입니다. 답에서는 어디서 쟀는지가 빠졌습니다.</p><p class="src">${from(noted.qslug, noted.rows.map((r) => r.week))}</p></article>`;
  const head = !full && same ? `자전거가 조용하다는 답 ${q.n}개,<br>${q.shared === q.n ? '모두' : `${q.shared}개가`} 같은 글을 가리켰습니다` : first ? `AI 답 ${first.n}개가 ${first.said}dB라고 적은 자전거,<br>다나와에는 ${first.listed}dB입니다` : 'AI가 적은 소음 숫자, 어디서 왔을까';
  return `<section class="board" id="why"><div class="in"><${full ? 'p' : 'h2'} class="head">${head}</${full ? 'p' : 'h2'}>
${full ? `<p class="lead">${piled} 소음을 숫자로 적은 답은 ${told}개뿐이었습니다.${cmp.off.length ? ` 그 제품들을 다나와 사양과 맞춰 보니 ${cmp.n}개 가운데 ${cmp.off.length}개가 ${Math.floor(cmp.gaps[0])}~${Math.ceil(cmp.gaps[1])}dB 달랐습니다. 나머지 ${cmp.same.length}개는 같았습니다.` : ''}</p>
${ruler({ cmp, dots, checked }, root)}<p class="lead after-ruler">다나와에서 소음을 적은 실내 자전거 ${shelf.length}개 가운데 20dB 아래는 ${low.length}개였고 모두 멜킨스포츠 제품이었습니다. 나머지 ${rest.length}개는 ${Math.min(...rest)}~${Math.max(...rest)}dB입니다. 어떻게 쟀는지 적힌 곳은 없었습니다.</p>` : `<p class="lead">${piled} ${found || `소음을 숫자로 적은 답은 ${told}개뿐이었습니다.`}</p>`}
<div class="sheets">${[post, foot, spot].filter(Boolean).join('')}</div>${full ? '' : `<p class="all"><a href="${root}noise/">답과 출처, 다나와 사양 하나씩 보기</a></p>`}</div></section>`;
}

// 폰 두 대로 재기
export const both = (root) => `<section class="twin" id="twin"><figure>${twin}<figcaption class="key">${twinKey}</figcaption></figure><div class="in"><h2>아랫집 폰도 같이 켜 보세요</h2><p>주소를 보내면 두 집 폰이 바로 이어집니다. 윗집이 걷고 뛰는 동안 아랫집 폰이 쿵 소리가 난 때를 적고, 다 재면 두 폰의 시각을 하나씩 맞춥니다. 그래서 문 닫는 소리나 다른 집 소리는 빼고, <strong>우리 집이 낸 쿵이 몇 번 바닥을 지나갔는지</strong>만 셉니다. 앱도 가입도 없습니다.</p><p class="small">그림 속 값은 보기입니다. <a href="${root}#k=run&amp;r=4&amp;heard=8&amp;demo">결과 화면으로 보기</a></p><div class="acts"><button id="invite" class="btn" type="button">아랫집에 주소 보내기</button><a id="peek" class="plain" href="${root}listen/">아랫집 폰 화면 보기</a></div></div></section>`;

export const finder = (root, n, weeks) => `<section class="find" id="find"><div class="in"><h2>사려는 제품이 정해졌다면</h2><form id="ff" role="search"><label for="q">AI가 그 제품에 적은 소음 찾기</label><div class="line"><input id="q" type="search" placeholder="예: 이고진 U3" autocomplete="off" enterkeyhint="search"><button type="submit">찾기</button></div></form><p id="fs" class="fs" role="status">${weeks}주 동안 ${link(`${GR}/c/products-sports-fitness`, 'GenRank.com의 AI 답')}에 나온 이름 ${n}개에서 찾습니다. <a href="${root}c/products-sports-fitness/">이름 모두 보기</a></p><ul id="fr" class="names"></ul></div></section>`;

// 답이 상품 이름만 옮겨 적었으면 소음 이야기가 이름과 똑같다. 그때는 같은 말을 두 번 보여 주지 않는다
const bare = (t) => t.replace(/[\s/|-]+/g, '').toLowerCase();
export const echo = (n) => Boolean(n.noise) && bare(n.noise.text) === bare(n.name);

// 이름 한 줄. AI가 적은 소음이 있으면 그 말을, 없으면 없다고 적는다
export function nameRow(n, root) {
  const s = n.spec, said = n.db.length ? `<b class="num">AI&nbsp;${n.db.map(db).join(', ')}${s ? `, 다나와&nbsp;${db({ v: s.listed, hi: s.hi })}` : ''}</b>` : echo(n) ? '<span class="none">상품 이름에 적힌 말뿐</span>' : n.noise ? quote(n.noise.text) : '<span class="none">소음 이야기 없음</span>';
  return `<li><a href="${root}e/${enc(n.slug)}/">${h(n.name)}</a>${said} <a class="gr" href="${GR}/e/${enc(n.slug)}" rel="noopener">GenRank.com, ${day(n.last)} 주</a></li>`;
}

export const limits = `<section class="limits"><div class="in"><h2>쿵이 재는 것과 재지 않는 것</h2>
<p>폰 마이크로 바닥에서 울리는 낮은 소리(30~200Hz)를 듣고 내 걸음과 견줍니다. 아래층에서 들리는 dB를 재는 것은 아닙니다. 바닥 두께와 폰을 놓은 자리에 따라 달라지니 같은 자리에서 잰 값끼리만 견주세요. 말을 바꾸는 1.4배(3dB)와 3.2배(10dB)는 쿵이 정한 눈금입니다.</p>
<p>크기를 아는 쿵 소리를 브라우저의 마이크 자리에 넣어 44번 재 봤습니다. 3배로 넣은 소리는 2.8~3.3배로, 절반으로 줄인 소리는 48~50% 준 것으로 나왔습니다. 폰 마이크와 집 바닥에서 생기는 차이는 여기에 들어 있지 않습니다.</p>
<p>아랫집과 맞춘 횟수는 아랫집 폰이 들은 횟수입니다. 폰을 어디에 두었는지에 따라 달라지고, 사람 귀에 얼마나 거슬리는지는 알려 주지 않습니다. 두 폰 사이를 지나가는 것은 지금 하는 일과 쿵 소리가 난 시각뿐이고 어디에도 저장하지 않습니다.</p>
<p>서울시는 밤 10시부터 아침 6시까지 헬스기구 같은 운동기구를 쓰는 것을 ${link(KNOWN.url, '하지 말아야 할 일')}로 안내합니다. 법에서 정한 층간소음 기준은 뛰거나 걷는 소리일 때 1분 평균 낮 39dB, 밤 34dB이고 아래층에서 소음계로 잽니다(${link('https://www.easylaw.go.kr/CSA/template/hwp/csm/1890/2-1-1-5/parsed/content.view.html', '생활법령정보')}).</p>
<p>이름은 AI가 답에 적은 것이고 품질이나 판매 순위가 아닙니다. 협찬과 광고는 없습니다.</p></div></section>`;
