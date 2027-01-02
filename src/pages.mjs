// 주소마다 어떤 내용이 들어가는지. 첫 화면, 기구, 질문, 이름, 카테고리, 소음 숫자, 아랫집 폰.
import { calm } from './ceiling.mjs';
import { MOTIONS, GR, h, enc, day, db, range, link, cites, quote, pair, lone, claim, saidText, tagText, tagUrl, tagSay, steps, suits, house, overhead, planner, later, board, both, finder, nameRow, echo, limits, silence } from './parts.mjs';
import { BEDROOM, soothing } from './finding.mjs';
import { neighbour } from './scene.mjs';
import { josa } from './words.mjs';
import { describe, WAIT, CUT } from './state.mjs';

export function pages(site) {
  const { root, week, facts, all, weeks, voice } = site, CAT = week.category;
  const by = new Map(all.flatMap((n) => n.slugs.map((x) => [x, n]))); // 주소로 이름 찾기
  const out = [], add = (p) => out.push(p), qs = week.questions, find = finder(root, all.length, weeks.length);
  const now = all.filter((n) => n.last === week.week_start);
  const ofGear = (k) => now.filter((n) => n.motion === k);
  const loud = (n) => (n.db.length ? 2 : n.noise ? 1 : 0), sorted = (l) => [...l].sort((a, b) => loud(b) - loud(a));
  const short = (k, n) => ({ s: n.slug, n: n.name, q: n.db.length ? `AI ${n.db.map(db).join(', ')}` : (echo(n) ? null : n.noise?.text) ?? (n.mm && k === 'jump' ? `답에 적힌 두께 ${n.mm}mm` : n.kmh && k === 'run' ? `답에 적힌 최고 속도 시속 ${n.kmh}km` : '') });
  facts.words = soothing(weeks);
  // 천장 화면이 읽을 문장과, 재고 나서 보여 줄 이름, 지난번에 본 뒤로 새로 나온 이름
  const kit = {
    words: Object.fromEntries(Object.keys(MOTIONS).map((k) => [k, (facts.words[k] ?? []).map((x) => ({ text: x.text, who: `${x.model}, ${day(x.week)} 주 답`, url: `${GR}/q/${enc(x.slug)}`, v: voice(x.text) }))])),
    week: week.week_start, tagged: Object.fromEntries(Object.keys(MOTIONS).map((k) => [k, { url: tagUrl(k, facts), say: tagSay(k, facts) }])), tags: Object.fromEntries(Object.keys(MOTIONS).map((k) => [k, tagText(k, facts)])), said: Object.fromEntries(Object.keys(MOTIONS).map((k) => [k, saidText(k, facts)])),
    motions: Object.fromEntries(Object.entries(MOTIONS).map(([k, m]) => [k, { path: m.path, gear: m.gear, thing: m.thing, before: m.before, act: m.act, did: m.did, say: m.say, why: m.why }])),
    asked: Object.fromEntries(Object.keys(MOTIONS).map((k) => [k, qs.find((q) => q.motion === k)?.slug ?? null])),
    fit: Object.fromEntries(Object.keys(MOTIONS).map((k) => [k, { low: ofGear(k).filter((n) => suits(k, n)).slice(0, 4).map((n) => short(k, n)), any: sorted(ofGear(k)).slice(0, 4).map((n) => short(k, n)) }])),
    news: Object.fromEntries(Object.keys(MOTIONS).map((k) => [k, all.filter((n) => n.motion === k && n.first >= (weeks.at(-3) ?? weeks[0]).week_start && n.first > weeks[0].week_start).slice(0, 8).map((n) => ({ s: n.slug, n: n.name, first: n.first }))])),
  };
  // 답을 못 받은 날, 빈 주, 느린 날에 나오는 말. 화면이 실제로 띄우는 문장(state.mjs)을 그대로 가져온다
  const kept = { week: week.week_start, answers: qs.reduce((n, q) => n + q.answers.length, 0), asked: 0 }, soon = new Date(Date.parse(week.week_start) + 7 * 864e5).toISOString().slice(0, 10);
  const broken = silence([['API 오류', `${root}?state=error`, describe({ ...kept, state: 'error', code: 503 }).text], ['답이 빈 주', `${root}?state=empty`, describe({ ...kept, state: 'empty', empty_week: soon, checked_at: new Date().toISOString() }).text], ['느린 응답', `${root}?state=slow#find`, WAIT.slow], ['끊긴 인터넷', `${root}?state=offline`, CUT.offline]]);
  // 가장 새 주에 처음 나온 이름. 첫 화면이 주마다 바뀐다
  facts.news = Object.fromEntries(Object.keys(MOTIONS).map((k) => [k, all.filter((n) => n.motion === k && n.first === week.week_start && week.week_start !== weeks[0].week_start)]));
  // 첫 화면은 body 맨 앞에, 눌러야 나오는 천장과 달력 종이와 접어 둔 글은 쪽 맨 끝(tail)에 둔다
  const tool = (motion, h1, own) => house({ motion, facts, root, h1, own }), folded = (motion, mine, more) => overhead({ motion, facts, mine }) + planner() + later({ motion, facts, root, more });

  // 한 질문의 같은 기간에 한정해, 출처를 인용한 답과 나머지 답을 나눠 센다.
  const evidence = () => {
    const x = facts.quiet;
    if (!x?.source?.url || !x.source.mark) return '';
    const records = [];
    const rows = weeks.map(w => {
      const answers = w.questions.find(v => v.slug === x.slug)?.answers ?? [];
      const counts = [0, 0, 0, 0];
      for (const a of answers) {
        const i = a.cites.includes(x.source.mark) ? 0 : 2;
        counts[i + 1]++;
        const low = a.db.some(d => (d.hi ?? d.v) < BEDROOM);
        if (low) counts[i]++;
        records.push({ cited: i === 0, low, date: w.week_start, model: a.model, values: a.db.map(db) });
      }
      return { date: w.week_start, counts };
    }).filter(r => r.counts[1] + r.counts[3]);
    const total = rows.reduce((sum, r) => sum.map((n, i) => n + r.counts[i]), [0, 0, 0, 0]);
    const part = (a, b) => b ? `${a}/${b}개` : '답 없음';
    const line = (label, [a, b, c, d]) => `<tr${label === '전체' ? ' style="background:var(--ink);color:var(--paper);font-weight:bold;line-height:2.4"' : ''}><th scope="row">${label}</th><td>${part(a,b)}</td><td>${part(c,d)}</td></tr>`;
    const product = by.get(facts.cmp.off.find(o => o.motion === x.motion)?.slug) ?? all.find(n => n.motion === x.motion && n.db.length);
    const brand = all.find(n => n.name === '이고진');
    const links = [
      product && [`e/${enc(product.slug)}/`, '제품 · ' + product.name],
      brand && [`e/${enc(brand.slug)}/`, '브랜드 · ' + brand.name],
      qs.some(v => v.slug === x.slug) && [`q/${enc(x.slug)}/`, '질문 · ' + x.question],
      [`c/${CAT}/`, '카테고리 · 홈트 기구 전체'],
    ].filter(Boolean);
    const [hits, cited, rest, others] = total;
    const audit = (label, items) => `<details class="trace-list"><summary>${label} · ${items.length}개</summary><ul>${items.map(r =>
      `<li>${r.date} 주 · ${h(r.model)} · ${r.cited ? '인용' : '미인용'} · ${r.values.length ? h(r.values.join(', ')) : 'dB 표기 없음'}</li>`).join('')}</ul></details>`;
    const challenge = x.omit.choices.length < 2 ? '' : `<article class="trace-box" id="one-link">
      <h3>출처를 하나씩 빼면</h3>
      <p>이 질문의 답 ${records.length}개에 달린 출처는 ${x.omit.distinct}개입니다. 하나씩 골라 그 출처를 단 답을 빼고 다시 세었습니다. ${x.omit.common ? `${BEDROOM}dB 미만이라는 숫자가 모두 사라지는 출처는 <strong>${x.omit.common}개뿐</strong>입니다.` : `하나를 뺀다고 ${BEDROOM}dB 미만이라는 숫자가 모두 사라지지는 않았습니다.`}</p>
      <p class="small">가장 많이 인용된 세 글입니다. 눌러서 빼 보세요.</p>
      ${x.omit.choices.map(c => `<details class="trace-list" name="omit-source">
        <summary>${h(c.title || new URL(c.url).hostname)}</summary>
        <p>이 글을 단 답 ${c.excluded}개를 뺍니다. 남은 답 ${c.remaining}개 가운데 ${BEDROOM}dB 미만이라고 적은 답은 <strong>${x.n}개에서 ${c.low}개로</strong> 줄었습니다.${c.low ? ` AI ${c.models}곳이 ${c.weeks}주에 걸쳐 적은 답입니다.` : ''} ${link(c.url, '이 글 열기')}</p>
      </details>`).join('')}
      <p class="small">답 하나에 출처가 여럿 달립니다. 같은 글을 인용했다고 그 글에서 숫자를 가져왔다고 단정할 수는 없습니다.</p>
      <p class="src">출처: ${link(`${GR}/q/${enc(x.slug)}`, 'GenRank.com 질문과 답')}</p>
    </article>`;
    const walkthrough = `<div class="trace-box" id="compare">
      <p class="small">GenRank.com API · 같은 질문에 대한 ${records.length}개 답</p>
      <h3>이 글을 인용한 답을 빼면?</h3>
      <p>전체에서 ${BEDROOM}dB 미만을 언급한 답은 <strong>${part(hits + rest, records.length)}</strong>입니다.</p>
      <details class="trace-list" id="omit"><summary>인용한 답 ${cited}개를 빼고 보기</summary>
      <p>남은 답 중 ${BEDROOM}dB 미만 언급은 <strong>${part(rest, others)}</strong>입니다.</p>
      ${audit('남은 답의 모델과 수치', records.filter(r => !r.cited))}</details>
      ${audit('제외한 답의 모델과 수치', records.filter(r => r.cited))}
      <p class="small">낮은 수치를 언급한 답에서 가장 자주 인용된 글을 골랐습니다. 이 표본에서 숫자가 얼마나 한 출처에 몰렸는지 보는 비교입니다.</p>
      ${product ? `<a href="${root}e/${enc(product.slug)}/">다음 · ${h(product.name)}의 사양과 대조하기 →</a>` : ''}
    </div>`;
    return `<section class="ask" id="sources"><div class="in">
    <h2>같은 질문, 다른 출처<br>낮은 소음 수치는 어디에 많을까?</h2>
    <p>“${h(x.question)}”에 달린 답 ${x.of}개를 ${link(x.source.url,'이 글')}의 인용 여부로 나눴습니다. 그중 ${BEDROOM}dB 미만을 언급한 답을 셌습니다.</p>
    ${challenge}
    ${walkthrough}
    <table style="width:100%;max-width:34em;text-align:center;font-variant-numeric:tabular-nums"><caption class="src">${day(rows[0].date)} 주부터 ${day(rows.at(-1).date)} 주까지 · 해당 답 / 전체 답</caption>
    <thead><tr><th scope="col">측정 주</th><th scope="col">인용함</th><th scope="col">인용 안 함</th></tr></thead>
    <tbody>${rows.map(r => line(day(r.date), r.counts)).join('')}${line('전체', total)}</tbody></table>
    <p class="small">숫자가 작을수록 조용하다는 뜻이지만, 측정 거리와 장소가 다르면 직접 비교하기 어렵습니다. 범위는 상한까지 ${BEDROOM}dB 미만일 때만 세고, 한 답은 한 번만 셉니다. 인용 여부만으로 수치의 출처나 정확성을 단정할 수 없습니다.</p>
    <p class="src">출처: ${link(`${GR}/q/${enc(x.slug)}`, 'GenRank.com 질문과 답')}</p>
    <ul class="names">${links.map(([path,label]) => `<li><a href="${root}${path}">${h(label)}</a></li>`).join('')}</ul>
    </div></section>`;
  };

  // 이번 주 답 하나하나가 소음을 어떻게 말했는지
  const answer = (q, a) => `<li><h3>${h(a.model)}</h3>${a.noise ? quote(a.noise) : '<p class="none">소음 이야기가 없습니다.</p>'}${a.step && a.step !== a.noise ? quote(a.step) : ''}${a.db.map((d) => `<p class="num">${db(d)}${by.has(d.item) ? ` <a href="${root}e/${enc(by.get(d.item).slug)}/">${h(by.get(d.item).name)}</a>` : ''}</p>`).join('')}</li>`;
  const asked = (q, few) => {
    const l = [...new Set(q.items.map((i) => by.get(i.slug)).filter(Boolean))], told = sorted(l).filter((n) => loud(n)), rest = l.filter((n) => !loud(n)), f = q.answers.filter((a) => a.floor).length;
    return `<section class="ask"><div class="in"><h2>AI에게 물었습니다<br><a href="${root}q/${enc(q.slug)}/">“${h(q.text)}”</a></h2><p>${day(week.week_start)} 주에 받은 답 ${q.answers.length}개 가운데 ${f ? `${f}개가` : '하나도'} 층간소음을 ${f ? '말했습니다' : '말하지 않았습니다'}. ${link(`${GR}/q/${enc(q.slug)}`, 'GenRank.com에서 답 읽기')}</p>
${told.length ? `<ul class="names wide">${told.slice(0, few).map((n) => nameRow(n, root)).join('')}</ul>` : ''}${rest.length ? `<p class="quiet"><b>소음 이야기 없이 나온 이름</b> ${rest.slice(0, few * 2).map((n) => `<a href="${root}e/${enc(n.slug)}/">${h(n.name)}</a>`).join(', ')}</p>` : ''}</div></section>`;
  };

  const listed = (k, on) => `<div data-for="${k}"${on ? '' : ' hidden'}>${qs.filter((q) => q.motion === k).map((q) => asked(q, 5)).join('')}</div>`;
  const featured = all.find(n => n.slugs.includes('엑사이더-es370'));
  const maker = all.find(n => n.name === '이고진') ?? all[0];
  const topic = qs.find(v => v.slug === facts.quiet?.slug) ?? qs[0];
  const routes = [
    maker && [`e/${enc(maker.slug)}/`, '브랜드', maker.name],
    topic && [`q/${enc(topic.slug)}/`, '질문', topic.text],
    [`c/${CAT}/`, '카테고리', '홈트 기구'],
  ].filter(Boolean);
  // 소리를 켜거나 검색어를 넣지 않아도 각 자료의 첫 HTML로 바로 간다.
  const browse = `<nav class="browse" aria-label="쿵에서 찾아보기">${routes.map(([path, label, name]) =>
    `<a href="${root}${path}" aria-label="${label} · ${h(name)}">${label}</a>`).join('')}</nav>`;
  const entry = `<div class="routes"><div class="in">
    <a href="${root}noise/${facts.quiet?.source?.url ? '#sources' : ''}">AI 답 ${facts.total}개 분석 · 소음 수치의 근거 보기 →</a>
    <div>${[
      featured && [`e/${enc(featured.slug)}/`, '제품', featured.name],
      ...routes,
    ].filter(Boolean).map(([path,label,name]) => `<a href="${root}${path}" aria-label="${label} · ${h(name)}"><small>${label}</small>${h(name)}</a>`).join('')}</div>
  </div></div>`;
  add({ path: '', og: { k: 'home', a: 'AI는 조용하다는데,', b: '아랫집도 그럴까', roof: facts.by.run && [facts.by.run.noise, facts.by.run.step] }, title: '쿵: AI는 조용하다는데, 아랫집도 그럴까', desc: '누르면 폰이 아랫집 천장이 됩니다. AI가 층간소음 걱정 없다고 적은 러닝머신을 아래층 침대에서 먼저 들어 보세요. 우리 집 바닥이 얼마나 울리는지, 뛴 열 번 가운데 몇 번이 아랫집에 들리는지도 폰으로 잽니다.',
    app: true, browse, find: true, tail: folded('run', null, `<div data-to="lists">${Object.keys(MOTIONS).filter((k) => k !== 'run').map((k) => listed(k)).join('')}</div>`), body: tool('run', 'AI는 조용하다는데,<br>아랫집도 그럴까') + entry + both(root) + board(facts, root) + find + `<div id="lists">${listed('run', true)}</div>` + limits + broken });

  for (const [k, m] of Object.entries(MOTIONS)) add({ path: `${m.path}/`, og: { k, a: m.h1.split('<br>')[0], b: m.h1.split('<br>')[1], c: null }, title: `${m.title} | 쿵`, desc: `폰을 바닥에 놓고 ${josa(m.act, '을', '를')} 열 번 하면 내 걸음의 몇 배로 울리는지 나옵니다. AI가 추천한 ${m.thing} 이름과 답에 적힌 소음 이야기도 봅니다.`,
    app: true, find: true, tail: folded(k), body: tool(k, m.h1) + qs.filter((q) => q.motion === k).map((q) => asked(q, 24)).join('') + both(root) + find + limits });

  for (const q of qs) {
    const k = q.motion === 'any' ? 'run' : q.motion, past = weeks.flatMap((w) => w.questions.filter((x) => x.slug === q.slug).flatMap((x) => x.answers)), f = past.filter((a) => a.floor).length, n = past.filter((a) => a.db.length).length;
    add({ path: `q/${enc(q.slug)}/`, og: { k: `q-${q.slug}`, a: 'AI에게 물었습니다', b: `“${q.text}”`, c: null }, title: `“${q.text}” AI 답 ${q.answers.length}개에 적힌 소음 | 쿵`, desc: `AI에게 “${q.text}”라고 묻고 ${weeks.length}주 동안 받은 답 ${past.length}개 가운데 층간소음을 말한 답은 ${f}개, 소음을 숫자로 적은 답은 ${n}개입니다. 사기 전에 우리 집 바닥에서 재 보세요.`,
      app: true, find: true, tail: folded(k), body: tool(k, `“${h(q.text)}”`, lone(n, '개') + `<p class="tell"><strong>이 질문에 받은 답 ${past.length}개 가운데</strong> 소음을 숫자로 적은 답입니다. 층간소음이라는 말은 ${f}개에 있었습니다.</p>`)
        + `<section class="ask"><div class="in"><h2>${day(week.week_start)} 주 답 ${q.answers.length}개는 소음을 이렇게 말했습니다</h2><ul class="answers">${q.answers.map((a) => answer(q, a)).join('')}</ul></div></section>` + asked(q, 24) + find + limits });
  }

  for (const n of all) {
    const k = n.motion === 'any' ? 'run' : n.motion, d = n.db[0], s = n.spec, off = d && s && facts.cmp.off.find((o) => o.items.some((x) => n.slugs.includes(x))), low = off ? n.db.find((x) => x.v === off.said) : d;
    const own = off ? pair(off.said, off.listed) + `<p class="tell"><strong>같은 제품입니다.</strong> ${off.note ? h(off.note) : `AI 답에는 ${off.said}dB라는 수치가 나옵니다. ${link(s.url, '다나와')}에는 ${off.listed}dB입니다. 측정 조건이 같다는 근거가 없어 수치만으로 성능을 판단할 수 없습니다.`}</p>`
      : d ? lone(`${d.v}${d.hi ? `~${d.hi}` : ''}`, 'dB') + `<p class="tell"><strong>AI 답 ${d.n}개가 이렇게 적었습니다.</strong> ${s ? `${link(s.url, '다나와')} 사양은 ${s.listed}dB입니다. 이 수치로 우리 집 바닥의 충격음을 알 수는 없습니다.` : '비교할 사양이 등록되지 않았습니다. 구매 전 측정 조건을 확인하세요.'}</p>`
      : n.noise ? `<p class="tell quote"><strong>AI가 적은 말</strong> ${quote(n.noise.text)}</p>` : `<p class="tell"><strong>소음 이야기가 없습니다.</strong> ${weeks.length}주 동안 AI 답 어디에서도 이 이름 곁에 소음은 적혀 있지 않았습니다.</p>`;
    const kin = sorted(now.filter((x) => x.motion === n.motion && x.slug !== n.slug)).slice(0, 5);
    add({ path: `e/${enc(n.slug)}/`, og: { k: `e-${n.slug}`, a: n.name, b: '우리 집 바닥에서는?', c: off ? [off.said, off.listed] : null }, listed: Boolean(loud(n) || n.last === week.week_start), title: `${n.name} 소음, AI는 ${d ? `${db(d)}라고` : n.noise ? '이렇게' : '말하지'} ${d || n.noise ? '적었습니다' : '않았습니다'} | 쿵`,
      desc: off ? `${n.name}의 AI 답은 ${off.said}dB, 다나와 사양은 ${off.listed}dB입니다. 사기 전에 우리 집 바닥이 얼마나 울리는지 폰으로 재 보세요.` : d ? `${n.name}에 대해 AI 답에 나온 수치는 ${db(d)}입니다. 답과 출처를 살펴보고 바닥 울림을 따로 확인하세요.` : n.noise ? `AI가 ${n.name}에 적은 말: ${n.noise.text} 사기 전에 우리 집 바닥에서 재 보세요.` : `AI가 추천한 ${n.name}. 답에 소음 이야기는 없었습니다. 사기 전에 우리 집 바닥에서 재 보세요.`,
      app: true, find: true, tail: folded(k, n.noise && calm(n.noise.text)[1] ? { text: n.noise.text, who: `${n.noise.model}, ${day(n.noise.week)} 주 답`, url: `${GR}/e/${enc(n.slug)}` } : null), body: tool(k, `${h(n.name)},<br>우리 집 바닥에서는`, own)
        + `<section class="ask"><div class="in"><h2>AI가 이 이름을 적은 답</h2><p>${weeks.length}주 가운데 ${n.weeks}주에 나왔습니다. 처음은 ${day(n.first)} 주, 가장 새로운 것은 ${day(n.last)} 주이고 그때 적은 AI는 ${h(n.by.join(', '))}입니다. ${link(`${GR}/e/${enc(n.slug)}`, 'GenRank.com에서 이 이름 보기')}</p><ul class="answers">${n.db.map((x) => `<li><h3>${db(x)}</h3>${quote(x.text)}<p class="small">${day(x.week)} 주, ${h(x.models.join(', '))}${x.cites?.length ? `. 이 답이 단 출처: ${cites(x.cites.map((c) => site.sources[c]).filter(Boolean).slice(0, 4))}` : ''}</p></li>`).join('')}${n.noise && !n.db.some((x) => x.text === n.noise.text) ? `<li><h3>소음 이야기</h3>${quote(n.noise.text)}<p class="small">${day(n.noise.week)} 주, ${h(n.noise.model)}</p></li>` : ''}${n.asks.map((q) => `<li><h3>나온 질문</h3><a href="${root}q/${enc(q.slug)}/">“${h(q.text)}”</a></li>`).join('')}</ul>${kin.length ? `<h3>같은 기구로 나온 다른 이름</h3><ul class="names wide">${kin.map((x) => nameRow(x, root)).join('')}</ul>` : ''}</div></section>` + find + limits });
  }

  const gears = [...Object.entries(MOTIONS).map(([k, m]) => [k, m.gear]), ['any', '상표와 그 밖의 이름']];
  add({ path: `c/${CAT}/`, og: { k: 'c', a: `AI가 ${weeks.length}주 동안 적은`, b: `홈트 기구 이름 ${all.length}개`, c: null }, title: `AI가 추천한 홈트 기구 이름과 소음 이야기 | 쿵`, desc: `러닝머신, 실내 자전거, 덤벨, 매트. AI가 답에 적은 이름마다 소음을 어떻게 말했는지 모았습니다.`, find: true,
    body: `<section class="plainhead"><div class="in"><h1>AI가 적은 홈트 기구 이름과<br>그 곁의 소음 이야기</h1><p>${link(`${GR}/c/${CAT}`, 'GenRank.com의 홈트레이닝 및 피트니스 기구')} 질문 ${qs.length}개에 ${weeks.length}주 동안 받은 답에서 모았습니다. 소음 이야기가 있는 이름이 먼저 나옵니다.</p><p class="jump">${gears.map(([k, g]) => `<a href="#${k}">${g}</a>`).join(' ')}</p></div></section>` + find
      + gears.map(([k, g]) => { const l = sorted(all.filter((n) => n.motion === k)), t = l.filter(loud), r = l.filter((n) => !loud(n)); return `<section class="ask" id="${k}"><div class="in"><h2>${g}</h2>${qs.filter((q) => q.motion === k).map((q) => `<p><a href="${root}q/${enc(q.slug)}/">“${h(q.text)}”</a>에 나온 답</p>`).join('')}${t.length ? `<ul class="names wide">${t.map((n) => nameRow(n, root)).join('')}</ul>` : ''}${r.length ? `<details><summary>소음 이야기 없이 나온 이름 ${r.length}개</summary><p class="quiet">${r.map((n) => `<a href="${root}e/${enc(n.slug)}/">${h(n.name)}</a>`).join(', ')}</p></details>` : ''}</div></section>`; }).join('') + limits });

  const { quiet: q, cmp } = facts;
  // 발소리를 알린 문장을 하나씩, 같은 AI가 한 주 뒤에 적은 문장과 나란히
  const feet = (f) => `<section class="ask" id="feet"><div class="in"><h2>발소리를 알린 문장 ${f.n}개,<br>한 주 뒤 같은 AI는</h2><p>${link(`${GR}/q/${enc(f.slug)}`, `“${h(qs.find((x) => x.slug === f.slug)?.text ?? '러닝머신 질문')}”`)}에 ${f.weeks.length}주 동안 받은 답 ${f.of}개를 읽고, 발이 바닥을 치거나 뛰어서 울린다고 적은 문장이 있으면 알린 답으로 셌습니다. 저소음 모터, 매트, 진동만 말한 답은 세지 않았습니다. 규칙은 ${link('https://github.com/master123-dev/kung/blob/main/src/distill.mjs', '코드의 STEP')}에 있습니다.</p>${steps(f)}<ul class="answers">${f.said.map((x) => `<li><h3>${day(x.week)} 주, ${h(x.model)}</h3>${quote(x.text)}${x.next ? `<p class="small">${x.next.told ? `한 주 뒤에도 알렸습니다.` : `한 주 뒤에는 이 말이 없었습니다. 소음은 이렇게 적었습니다. ${x.next.text ? quote(x.next.text) : '소음 이야기 없음'}`}</p>` : ''}</li>`).reverse().join('')}</ul></div></section>`;
  add({ path: 'noise/', og: { k: 'noise', a: 'AI가 적은 소음 숫자,', b: '어디서 왔을까', c: cmp.off[0] && [cmp.off[0].said, cmp.off[0].listed] }, title: 'AI가 적은 소음 숫자, 어디서 왔을까 | 쿵', desc: q?.source ? `실내 자전거를 ${range(q.lo, q.hi)}라고 적은 AI 답 ${q.n}개가 단 출처를 모아 보니 ${q.shared === q.n ? '모두 같은 글 한 편이었습니다' : `${q.shared}개가 같은 글이었습니다`}. 다나와 사양과 맞춰 본 기록입니다.` : 'AI 답에 적힌 소음 숫자의 출처를 모았습니다.', find: true,
    body: `<section class="plainhead"><div class="in"><h1>AI가 적은 소음 숫자,<br>어디서 왔을까</h1></div></section>` + evidence() + board(facts, root, true) + (facts.fade?.n ? feet(facts.fade) : '')
      + `<section class="ask"><div class="in">${q?.source ? `<h2>${range(q.lo, q.hi)}라고 적은 답 ${q.n}개</h2><p>${link(`${GR}/q/${enc(q.slug)}`, `“${h(q.question)}”`)}에 받은 답입니다. 그중 ${q.n - q.without.told}개가 ${link(q.source.url, h((q.source.title ?? '같은 글').slice(0, 50)))}을 출처로 달았습니다.</p><ul class="answers">${q.rows.map((r) => `<li><h3>${day(r.week)} 주, ${h(r.model)}</h3>${quote(r.text)}</li>`).join('')}</ul>` : ''}
${cmp.n ? `<h2>다나와 사양과 맞춰 본 제품 ${cmp.n}개</h2>` : ''}<ul class="names wide">${[...cmp.off, ...cmp.same].map((o) => `<li><a href="${root}e/${enc(o.slug)}/">${h(o.name)}</a><b class="num">AI&nbsp;${db({ v: o.said, hi: o.saidHi })}, 다나와&nbsp;${db({ v: o.listed, hi: o.hi })}</b>${link(`${GR}/e/${enc(o.items[0])}`, 'GenRank.com에서 보기')} ${link(o.url, '다나와에서 보기')}</li>`).join('')}</ul>
<h2>어떻게 셌나</h2><p>GenRank.com API로 ${day(weeks[0].week_start)} 주부터 ${day(week.week_start)} 주까지 ${weeks.length}주 치 답 ${facts.total}개를 받아, 답마다 dB 숫자와 그 숫자가 붙은 이름, 출처 주소를 뽑아 겹쳤습니다. 답을 하나씩 읽으면 그럴듯한 숫자인데, 겹쳐 보면 출처가 하나라는 것이 보입니다. 다나와 숫자는 ${day(facts.checked.on)}에 확인했고, 10dB 넘게 벌어지면 다르다고 셌습니다. 어느 쪽이 맞는지는 알 수 없습니다. 세는 방법은 ${link('https://github.com/master123-dev/kung/blob/main/src/finding.mjs', '코드')}에 있고, 새 주가 나오면 다시 셉니다.</p></div></section>` + find + limits + broken });

  add({ path: 'listen/', og: { k: 'listen', a: '윗집이 뛰는 동안,', b: '여기서는 몇 번 들릴까', c: null }, title: '아랫집 폰으로 들어 보기 | 쿵', desc: '윗집이 걷고 뛰는 동안 아랫집 폰이 쿵 소리가 난 때를 적고, 두 폰의 시각을 맞춰 윗집이 낸 소리만 셉니다. 소리 크기만 재고 녹음하지 않습니다.', listen: true,
    body: `<section class="flat" id="flat" data-state="idle"><div class="in"><h1>윗집이 뛰는 동안,<br>여기서는 몇 번 들릴까</h1><div id="upstairs" class="upstairs" hidden>${Object.entries(MOTIONS).map(([k, m]) => `<p data-for="${k}" data-did="${m.did}">윗집이 ${m.before} 재 봤습니다. ${josa(m.act, '이', '가')} 걸음의 <b></b>로 울렸습니다.</p>`).join('')}</div><p id="linked" class="linked" role="status" hidden></p><div id="pair" class="poster" hidden><div id="qr"></div><p>폰으로 찍으면<br>둘이 이어집니다</p></div><p id="ask" class="lead">방바닥이나 침대맡에 폰을 두고 누르세요. 1분 30초 동안 쿵 소리가 난 때를 적습니다.</p><p id="heard" class="heard" hidden><b>0</b><span>번 들림</span></p><p id="told" class="told" aria-live="polite"></p><div id="pairs" class="pairs" hidden><p id="p-say" class="tell met"></p><figure class="fall"></figure><p id="p-more" class="tell"></p></div><svg class="strip" viewBox="0 0 360 52" preserveAspectRatio="none" aria-hidden="true"><path class="zero" d="M0 26H360"/><polyline id="trace" class="trace" points="0,26 360,26"/></svg>
<div class="deck"><button id="back" class="go" type="button" hidden>윗집에 답장 보내기</button><button id="start" class="go" type="button">듣기 시작</button><button id="done" class="go" type="button" hidden>그만 듣기</button><button id="outside" class="plain" type="button" hidden>크롬이나 사파리에서 열기</button></div><p id="note" class="note">소리 크기만 재고 녹음하지 않습니다. 윗집 화면으로 가는 것은 쿵 소리가 난 시각뿐입니다.</p></div>
${neighbour}</section><section class="ask"><div class="in"><h2>이렇게 씁니다</h2><ol class="how"><li>윗집이 보낸 주소를 열고 폰을 바닥이나 침대맡에 둡니다.</li><li>듣기 시작을 누르면 윗집 화면에 알려 줍니다. 윗집이 열 번 걷고 열 번 뜁니다.</li><li>두 폰이 적은 시각을 맞춰, 윗집이 낸 쿵이 여기서 몇 번 들렸는지 두 집 화면에 같이 나옵니다.</li><li>두 폰이 바로 이어지지 않으면 답장 단추가 나옵니다. 그 주소를 윗집이 열면 똑같이 맞춰 봅니다.</li></ol><h3>아랫집에 부탁하기 전에 혼자 해 보기</h3><p>컴퓨터에서 이 쪽을 열고 폰으로 QR을 찍으면 컴퓨터가 아랫집 폰을 대신합니다. 옆방에 두고 재면 소리가 어디까지 가는지 볼 수 있습니다. 옆방으로 가는 소리와 아래층으로 가는 소리는 다르니, 사기 전에는 아랫집 폰으로도 재 보세요.</p><p>윗집은 <a href="${root}">자기 바닥에서 걸음의 몇 배로 울리는지</a> 잴 수 있습니다. 문 닫는 소리나 다른 집 소리는 윗집이 움직인 때와 맞지 않아 빠지므로, “쿵쿵거린다, 안 그런다”로 다투지 않아도 됩니다.</p></div></section>` + limits });
  return { pages: out, kit };
}
