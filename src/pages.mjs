// 주소마다 어떤 내용이 들어가는지. 첫 화면, 기구, 질문, 이름, 카테고리, 소음 숫자, 아랫집 폰.
import { MOTIONS, GR, h, enc, day, db, range, link, cites, quote, pair, lone, claim, saidText, tagText, suits, house, board, both, finder, nameRow, echo, limits } from './parts.mjs';
import { neighbour } from './scene.mjs';
import { josa } from './words.mjs';

export function pages(site) {
  const { root, week, facts, all, weeks } = site, CAT = week.category;
  const by = new Map(all.flatMap((n) => n.slugs.map((x) => [x, n]))); // 주소로 이름 찾기
  const out = [], add = (p) => out.push(p), qs = week.questions, find = finder(root, all.length, weeks.length);
  const now = all.filter((n) => n.last === week.week_start);
  const ofGear = (k) => now.filter((n) => n.motion === k);
  const loud = (n) => (n.db.length ? 2 : n.noise ? 1 : 0), sorted = (l) => [...l].sort((a, b) => loud(b) - loud(a));
  const short = (k, n) => ({ s: n.slug, n: n.name, q: n.db.length ? `AI ${n.db.map(db).join(', ')}` : (echo(n) ? null : n.noise?.text) ?? (n.mm && k === 'jump' ? `답에 적힌 두께 ${n.mm}mm` : n.kmh && k === 'run' ? `답에 적힌 최고 속도 시속 ${n.kmh}km` : '') });
  // 재고 나서 보여 줄 이름과, 지난번에 본 뒤로 새로 나온 이름
  const kit = {
    week: week.week_start, tags: Object.fromEntries(Object.keys(MOTIONS).map((k) => [k, tagText(k, facts)])), said: Object.fromEntries(Object.keys(MOTIONS).map((k) => [k, saidText(k, facts)])),
    motions: Object.fromEntries(Object.entries(MOTIONS).map(([k, m]) => [k, { path: m.path, gear: m.gear, thing: m.thing, before: m.before, act: m.act, did: m.did, say: m.say, why: m.why }])),
    asked: Object.fromEntries(Object.keys(MOTIONS).map((k) => [k, qs.find((q) => q.motion === k)?.slug ?? null])),
    fit: Object.fromEntries(Object.keys(MOTIONS).map((k) => [k, { low: ofGear(k).filter((n) => suits(k, n)).slice(0, 4).map((n) => short(k, n)), any: sorted(ofGear(k)).slice(0, 4).map((n) => short(k, n)) }])),
    news: Object.fromEntries(Object.keys(MOTIONS).map((k) => [k, all.filter((n) => n.motion === k && n.first >= (weeks.at(-3) ?? weeks[0]).week_start && n.first > weeks[0].week_start).slice(0, 8).map((n) => ({ s: n.slug, n: n.name, first: n.first }))])),
  };
  // 가장 새 주에 처음 나온 이름. 첫 화면이 주마다 바뀐다
  facts.news = Object.fromEntries(Object.keys(MOTIONS).map((k) => [k, all.filter((n) => n.motion === k && n.first === week.week_start && week.week_start !== weeks[0].week_start)]));
  const tool = (motion, h1, own) => house({ motion, facts, root, h1, own });

  // 이번 주 답 하나하나가 소음을 어떻게 말했는지
  const answer = (q, a) => `<li><h3>${h(a.model)}</h3>${a.noise ? quote(a.noise) : '<p class="none">소음 이야기가 없습니다.</p>'}${a.step && a.step !== a.noise ? quote(a.step) : ''}${a.db.map((d) => `<p class="num">${db(d)}${by.has(d.item) ? ` <a href="${root}e/${enc(by.get(d.item).slug)}/">${h(by.get(d.item).name)}</a>` : ''}</p>`).join('')}</li>`;
  const asked = (q, few) => {
    const l = [...new Set(q.items.map((i) => by.get(i.slug)).filter(Boolean))], told = sorted(l).filter((n) => loud(n)), rest = l.filter((n) => !loud(n)), f = q.answers.filter((a) => a.floor).length;
    return `<section class="ask"><div class="in"><h2>AI에게 물었습니다<br><a href="${root}q/${enc(q.slug)}/">“${h(q.text)}”</a></h2><p>${day(week.week_start)} 주에 받은 답 ${q.answers.length}개 가운데 ${f ? `${f}개가` : '하나도'} 층간소음을 ${f ? '말했습니다' : '말하지 않았습니다'}. ${link(`${GR}/q/${enc(q.slug)}`, 'GenRank.com에서 답 읽기')}</p>
${told.length ? `<ul class="names wide">${told.slice(0, few).map((n) => nameRow(n, root)).join('')}</ul>` : ''}${rest.length ? `<p class="quiet"><b>소음 이야기 없이 나온 이름</b> ${rest.slice(0, few * 2).map((n) => `<a href="${root}e/${enc(n.slug)}/">${h(n.name)}</a>`).join(', ')}</p>` : ''}</div></section>`;
  };

  add({ path: '', og: { k: 'home', a: 'AI는 조용하다는데,', b: '우리 집 바닥도 그럴까', c: facts.cmp.off[0] && [facts.cmp.off[0].said, facts.cmp.off[0].listed] }, title: '쿵: AI는 조용하다는데, 우리 집 바닥도 그럴까', desc: '홈트 기구를 사기 전에 폰을 바닥에 놓고 뛰어 보세요. 내 걸음의 몇 배로 울리는지, 아랫집 폰과 같이 켜면 열 번 가운데 몇 번이 아랫집까지 갔는지 나옵니다. AI가 적은 소음 숫자의 출처도 봅니다.',
    app: true, find: true, body: tool('run', 'AI는 조용하다는데,<br>우리 집 바닥도 그럴까') + both(root) + board(facts, root) + find + `<div id="lists">${Object.keys(MOTIONS).map((k) => `<div data-for="${k}"${k === 'run' ? '' : ' hidden'}>${qs.filter((q) => q.motion === k).map((q) => asked(q, 5)).join('')}</div>`).join('')}</div>` + limits });

  for (const [k, m] of Object.entries(MOTIONS)) add({ path: `${m.path}/`, og: { k, a: m.h1.split('<br>')[0], b: m.h1.split('<br>')[1], c: null }, title: `${m.title} | 쿵`, desc: `폰을 바닥에 놓고 ${josa(m.act, '을', '를')} 열 번 하면 내 걸음의 몇 배로 울리는지 나옵니다. AI가 추천한 ${m.thing} 이름과 답에 적힌 소음 이야기도 봅니다.`,
    app: true, find: true, body: tool(k, m.h1) + qs.filter((q) => q.motion === k).map((q) => asked(q, 24)).join('') + both(root) + find + limits });

  for (const q of qs) {
    const k = q.motion === 'any' ? 'run' : q.motion, past = weeks.flatMap((w) => w.questions.filter((x) => x.slug === q.slug).flatMap((x) => x.answers)), f = past.filter((a) => a.floor).length, n = past.filter((a) => a.db.length).length;
    add({ path: `q/${enc(q.slug)}/`, og: { k: `q-${q.slug}`, a: 'AI에게 물었습니다', b: `“${q.text}”`, c: null }, title: `“${q.text}” AI 답 ${q.answers.length}개에 적힌 소음 | 쿵`, desc: `AI에게 “${q.text}”라고 묻고 ${weeks.length}주 동안 받은 답 ${past.length}개 가운데 층간소음을 말한 답은 ${f}개, 소음을 숫자로 적은 답은 ${n}개입니다. 사기 전에 우리 집 바닥에서 재 보세요.`,
      app: true, find: true, body: tool(k, `“${h(q.text)}”`, lone(n, '개') + `<p class="tell"><strong>이 질문에 받은 답 ${past.length}개 가운데</strong> 소음을 숫자로 적은 답입니다. 층간소음이라는 말은 ${f}개에 있었습니다.</p>`)
        + `<section class="ask"><div class="in"><h2>${day(week.week_start)} 주 답 ${q.answers.length}개는 소음을 이렇게 말했습니다</h2><ul class="answers">${q.answers.map((a) => answer(q, a)).join('')}</ul></div></section>` + asked(q, 24) + find + limits });
  }

  for (const n of all) {
    const k = n.motion === 'any' ? 'run' : n.motion, d = n.db[0], s = n.spec, off = d && s && facts.cmp.off.find((o) => o.items.some((x) => n.slugs.includes(x))), low = off ? n.db.find((x) => x.v === off.said) : d;
    const own = off ? pair(off.said, off.listed) + `<p class="tell"><strong>같은 제품입니다.</strong> ${off.note ? h(off.note) : `AI 답 ${off.n}개가 ${off.said}dB라고 적었습니다. ${link(s.url, '다나와')}에는 ${off.listed}dB입니다.`}</p>`
      : d ? lone(`${d.v}${d.hi ? `~${d.hi}` : ''}`, 'dB') + `<p class="tell"><strong>AI 답 ${d.n}개가 이렇게 적었습니다.</strong> ${s ? `${link(s.url, '다나와')}도 같은 숫자입니다. 기계 소리라서 발이 바닥을 치는 소리는 들어 있지 않습니다.` : '다나와에서는 같은 제품을 찾지 못했습니다. 어디서 쟀는지도 적혀 있지 않습니다.'}</p>`
      : n.noise ? `<p class="tell quote"><strong>AI가 적은 말</strong> ${quote(n.noise.text)}</p>` : `<p class="tell"><strong>소음 이야기가 없습니다.</strong> ${weeks.length}주 동안 AI 답 어디에서도 이 이름 곁에 소음은 적혀 있지 않았습니다.</p>`;
    const kin = sorted(now.filter((x) => x.motion === n.motion && x.slug !== n.slug)).slice(0, 5);
    add({ path: `e/${enc(n.slug)}/`, og: { k: `e-${n.slug}`, a: n.name, b: '우리 집 바닥에서는?', c: off ? [off.said, off.listed] : null }, listed: Boolean(loud(n) || n.last === week.week_start), title: `${n.name} 소음, AI는 ${d ? `${db(d)}라고` : n.noise ? '이렇게' : '말하지'} ${d || n.noise ? '적었습니다' : '않았습니다'} | 쿵`,
      desc: off ? `AI 답은 ${off.said}dB, 다나와 사양은 ${off.listed}dB입니다. 사기 전에 우리 집 바닥이 얼마나 울리는지 폰으로 재 보세요.` : n.noise ? `AI가 ${n.name}에 적은 말: ${n.noise.text} 사기 전에 우리 집 바닥에서 재 보세요.` : `AI가 추천한 ${n.name}. 답에 소음 이야기는 없었습니다. 사기 전에 우리 집 바닥에서 재 보세요.`,
      app: true, find: true, body: tool(k, `${h(n.name)},<br>우리 집 바닥에서는`, own)
        + `<section class="ask"><div class="in"><h2>AI가 이 이름을 적은 답</h2><p>${weeks.length}주 가운데 ${n.weeks}주에 나왔습니다. 처음은 ${day(n.first)} 주, 가장 새로운 것은 ${day(n.last)} 주이고 그때 적은 AI는 ${h(n.by.join(', '))}입니다. ${link(`${GR}/e/${enc(n.slug)}`, 'GenRank.com에서 이 이름 보기')}</p><ul class="answers">${n.db.map((x) => `<li><h3>${db(x)}</h3>${quote(x.text)}<p class="small">${day(x.week)} 주, ${h(x.models.join(', '))}${x.cites?.length ? `. 이 답이 단 출처: ${cites(x.cites.map((c) => site.sources[c]).filter(Boolean).slice(0, 4))}` : ''}</p></li>`).join('')}${n.noise && !n.db.some((x) => x.text === n.noise.text) ? `<li><h3>소음 이야기</h3>${quote(n.noise.text)}<p class="small">${day(n.noise.week)} 주, ${h(n.noise.model)}</p></li>` : ''}${n.asks.map((q) => `<li><h3>나온 질문</h3><a href="${root}q/${enc(q.slug)}/">“${h(q.text)}”</a></li>`).join('')}</ul>${kin.length ? `<h3>같은 기구로 나온 다른 이름</h3><ul class="names wide">${kin.map((x) => nameRow(x, root)).join('')}</ul>` : ''}</div></section>` + find + limits });
  }

  const gears = [...Object.entries(MOTIONS).map(([k, m]) => [k, m.gear]), ['any', '상표와 그 밖의 이름']];
  add({ path: `c/${CAT}/`, og: { k: 'c', a: `AI가 ${weeks.length}주 동안 적은`, b: `홈트 기구 이름 ${all.length}개`, c: null }, title: `AI가 추천한 홈트 기구 이름과 소음 이야기 | 쿵`, desc: `러닝머신, 실내 자전거, 덤벨, 매트. AI가 답에 적은 이름마다 소음을 어떻게 말했는지 모았습니다.`, find: true,
    body: `<section class="plainhead"><div class="in"><h1>AI가 적은 홈트 기구 이름과<br>그 곁의 소음 이야기</h1><p>${link(`${GR}/c/${CAT}`, 'GenRank.com의 홈트레이닝 및 피트니스 기구')} 질문 ${qs.length}개에 ${weeks.length}주 동안 받은 답에서 모았습니다. 소음 이야기가 있는 이름이 먼저 나옵니다.</p><p class="jump">${gears.map(([k, g]) => `<a href="#${k}">${g}</a>`).join(' ')}</p></div></section>` + find
      + gears.map(([k, g]) => { const l = sorted(all.filter((n) => n.motion === k)), t = l.filter(loud), r = l.filter((n) => !loud(n)); return `<section class="ask" id="${k}"><div class="in"><h2>${g}</h2>${qs.filter((q) => q.motion === k).map((q) => `<p><a href="${root}q/${enc(q.slug)}/">“${h(q.text)}”</a>에 나온 답</p>`).join('')}${t.length ? `<ul class="names wide">${t.map((n) => nameRow(n, root)).join('')}</ul>` : ''}${r.length ? `<details><summary>소음 이야기 없이 나온 이름 ${r.length}개</summary><p class="quiet">${r.map((n) => `<a href="${root}e/${enc(n.slug)}/">${h(n.name)}</a>`).join(', ')}</p></details>` : ''}</div></section>`; }).join('') + limits });

  const { quiet: q, cmp } = facts;
  add({ path: 'noise/', og: { k: 'noise', a: 'AI가 적은 소음 숫자,', b: '어디서 왔을까', c: cmp.off[0] && [cmp.off[0].said, cmp.off[0].listed] }, title: 'AI가 적은 소음 숫자, 어디서 왔을까 | 쿵', desc: q?.source ? `실내 자전거를 ${range(q.lo, q.hi)}라고 적은 AI 답 ${q.n}개가 단 출처를 모아 보니 ${q.shared === q.n ? '모두 같은 글 한 편이었습니다' : `${q.shared}개가 같은 글이었습니다`}. 다나와 사양과 맞춰 본 기록입니다.` : 'AI 답에 적힌 소음 숫자의 출처를 모았습니다.', find: true,
    body: `<section class="plainhead"><div class="in"><h1>AI가 적은 소음 숫자,<br>어디서 왔을까</h1></div></section>` + board(facts, root, true)
      + `<section class="ask"><div class="in">${q?.source ? `<h2>${range(q.lo, q.hi)}라고 적은 답 ${q.n}개</h2><p>${link(`${GR}/q/${enc(q.slug)}`, `“${h(q.question)}”`)}에 받은 답입니다. 모두 ${link(q.source.url, h((q.source.title ?? '같은 글').slice(0, 50)))}을 출처로 달았습니다.</p><ul class="answers">${q.rows.map((r) => `<li><h3>${day(r.week)} 주, ${h(r.model)}</h3>${quote(r.text)}</li>`).join('')}</ul>` : ''}
${cmp.n ? `<h2>다나와 사양과 맞춰 본 제품 ${cmp.n}개</h2>` : ''}<ul class="names wide">${[...cmp.off, ...cmp.same].map((o) => `<li><a href="${root}e/${enc(o.slug)}/">${h(o.name)}</a><b class="num">AI&nbsp;${db({ v: o.said, hi: o.saidHi })}, 다나와&nbsp;${db({ v: o.listed, hi: o.hi })}</b>${link(o.url, '다나와에서 보기')}</li>`).join('')}</ul>
<h2>어떻게 셌나</h2><p>GenRank.com API로 ${day(weeks[0].week_start)} 주부터 ${day(week.week_start)} 주까지 ${weeks.length}주 치 답 ${facts.total}개를 받아, 답마다 dB 숫자와 그 숫자가 붙은 이름, 출처 주소를 뽑아 겹쳤습니다. 답을 하나씩 읽으면 그럴듯한 숫자인데, 겹쳐 보면 출처가 하나라는 것이 보입니다. 다나와 숫자는 ${day(facts.checked.on)}에 확인했고, 10dB 넘게 벌어지면 다르다고 셌습니다. 어느 쪽이 맞는지는 알 수 없습니다. 세는 방법은 ${link('https://github.com/master123-dev/kung/blob/main/src/finding.mjs', '코드')}에 있고, 새 주가 나오면 다시 셉니다.</p></div></section>` + find + limits });

  add({ path: 'listen/', og: { k: 'listen', a: '윗집이 뛰는 동안,', b: '여기서는 몇 번 들릴까', c: null }, title: '아랫집 폰으로 들어 보기 | 쿵', desc: '윗집이 걷고 뛰는 동안 아랫집 폰이 쿵 소리가 난 때를 적고, 두 폰의 시각을 맞춰 윗집이 낸 소리만 셉니다. 소리 크기만 재고 녹음하지 않습니다.', listen: true,
    body: `<section class="flat" id="flat" data-state="idle"><div class="in"><h1>윗집이 뛰는 동안,<br>여기서는 몇 번 들릴까</h1><div id="upstairs" class="upstairs" hidden>${Object.entries(MOTIONS).map(([k, m]) => `<p data-for="${k}" data-did="${m.did}">윗집이 ${m.before} 재 봤습니다. ${josa(m.act, '이', '가')} 걸음의 <b></b>로 울렸습니다.</p>`).join('')}</div><p id="linked" class="linked" role="status" hidden></p><div id="pair" class="poster" hidden><div id="qr"></div><p>폰으로 찍으면<br>둘이 이어집니다</p></div><p id="ask" class="lead">방바닥이나 침대맡에 폰을 두고 누르세요. 1분 30초 동안 쿵 소리가 난 때를 적습니다.</p><p id="heard" class="heard" hidden><b>0</b><span>번 들림</span></p><p id="told" class="told" aria-live="polite"></p><div id="pairs" class="pairs" hidden><p id="p-say" class="tell met"></p><figure class="fall"></figure><p id="p-more" class="tell"></p></div><svg class="strip" viewBox="0 0 360 52" preserveAspectRatio="none" aria-hidden="true"><path class="zero" d="M0 26H360"/><polyline id="trace" class="trace" points="0,26 360,26"/></svg>
<div class="deck"><button id="back" class="go" type="button" hidden>윗집에 답장 보내기</button><button id="start" class="go" type="button">듣기 시작</button><button id="done" class="go" type="button" hidden>그만 듣기</button><button id="outside" class="plain" type="button" hidden>크롬이나 사파리에서 열기</button></div><p id="note" class="note">소리 크기만 재고 녹음하지 않습니다. 윗집 화면으로 가는 것은 쿵 소리가 난 시각뿐입니다.</p></div>
${neighbour}</section><section class="ask"><div class="in"><h2>이렇게 씁니다</h2><ol class="how"><li>윗집이 보낸 주소를 열고 폰을 바닥이나 침대맡에 둡니다.</li><li>듣기 시작을 누르면 윗집 화면에 알려 줍니다. 윗집이 열 번 걷고 열 번 뜁니다.</li><li>두 폰이 적은 시각을 맞춰, 윗집이 낸 쿵이 여기서 몇 번 들렸는지 두 집 화면에 같이 나옵니다.</li><li>두 폰이 바로 이어지지 않으면 답장 단추가 나옵니다. 그 주소를 윗집이 열면 똑같이 맞춰 봅니다.</li></ol><h3>아랫집에 부탁하기 전에 혼자 해 보기</h3><p>컴퓨터에서 이 쪽을 열고 폰으로 QR을 찍으면 컴퓨터가 아랫집 폰을 대신합니다. 옆방에 두고 재면 소리가 어디까지 가는지 볼 수 있습니다. 옆방으로 가는 소리와 아래층으로 가는 소리는 다르니, 사기 전에는 아랫집 폰으로도 재 보세요.</p><p>윗집은 <a href="${root}">자기 바닥에서 걸음의 몇 배로 울리는지</a> 잴 수 있습니다. 문 닫는 소리나 다른 집 소리는 윗집이 움직인 때와 맞지 않아 빠지므로, “쿵쿵거린다, 안 그런다”로 다투지 않아도 됩니다.</p></div></section>` + limits });
  return { pages: out, kit };
}
