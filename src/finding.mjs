// 모아 둔 모든 주를 겹쳐 보고, 답 하나만 읽어서는 알 수 없는 사실을 찾는다.
// 화면 문장은 여기서 센 값으로만 만든다. 새 주가 들어오면 다시 센다.

// 견줄 소리. 서울시 층간소음 상담실이 낸 비교소음 표에서 옮겼다.
export const KNOWN = { url: 'https://mediahub.seoul.go.kr/archives/2001983', by: '서울시 층간소음 상담실', sounds: [['숲속', 10], ['침실', 20], ['도서관', 30], ['피아노', 44], ['어른이 뛰는 소리', 55]] };
export const FOREST = 10, BEDROOM = 20;

export function flat(weeks) {
  return weeks.flatMap((w) => w.questions.flatMap((q) => q.answers.map((a) => ({ ...a, week: w.week_start, slug: q.slug, question: q.text, motion: q.motion }))));
}

const count = (list, by) => { const m = new Map(); for (const x of list) m.set(by(x), (m.get(by(x)) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };

// 침실(20dB)보다 작은 숫자를 적은 답들과, 그 답들이 함께 단 출처
// 같은 글을 여러 번 인용해도 한 답에서 한 번만 센다.
// 출처의 중복을 보는 민감도 분석이다. 문장의 원출처를 추정하지 않는다.
export function leaveOneOut(answers, sources) {
  const rows = answers.map(a => ({
    cites: new Set(a.cites),
    model: a.model, week: a.week,
    low: a.db.some(d => (d.hi ?? d.v) < BEDROOM),
  }));
  const hits = rows.filter(a => a.low);
  const marks = count(rows.flatMap(a => [...a.cites]), x => x);
  const choices = marks.map(([key, excluded]) => {
    const left = hits.filter(a => !a.cites.has(key));
    return {
      key, excluded, remaining: rows.length - excluded, low: left.length,
      models: new Set(left.map(a => a.model)).size, weeks: new Set(left.map(a => a.week)).size,
      title: sources[key]?.title, url: sources[key]?.url,
    };
  });
  return {
    distinct: choices.length,
    common: hits.length ? choices.filter(c => !c.low).length : 0,
    choices: choices.filter(c => /^https?:\/\//i.test(c.url || '') && c.remaining).slice(0, 3),
  };
}

export function quiet(weeks) {
  const all = flat(weeks), sources = Object.assign({}, ...weeks.map((w) => w.sources));
  const low = (a) => a.db.filter((d) => (d.hi ?? d.v) < BEDROOM);
  const told = all.filter((a) => low(a).length);
  if (!told.length) return null;
  const [slug] = count(told, (a) => a.slug)[0], same = all.filter((a) => a.slug === slug), hit = told.filter((a) => a.slug === slug);
  const [mark, shared] = count(hit.flatMap((a) => [...new Set(a.cites)]), (c) => c)[0] ?? [null, 0];
  const nums = hit.flatMap((a) => low(a).flatMap((d) => [d.v, d.hi ?? d.v]));
  return {
    slug, question: hit[0].question, motion: hit[0].motion, n: hit.length, of: same.length, lo: Math.min(...nums), hi: Math.max(...nums),
    models: [...new Set(hit.map((a) => a.model))], weeks: [...new Set(hit.map((a) => a.week))],
    source: mark && { mark, ...sources[mark] }, shared, omit: leaveOneOut(same, sources),
    without: { n: same.filter((a) => !a.cites.includes(mark)).length, told: hit.filter((a) => !a.cites.includes(mark)).length },
    rows: hit.map((a) => ({ week: a.week, model: a.model, text: low(a).sort((x, y) => (y.item ? 1 : 0) - (x.item ? 1 : 0) || x.v - y.v)[0].text, nums: [...new Set(low(a).map((d) => (d.hi ? `${d.v}~${d.hi}` : `${d.v}`)))] })),
  };
}

// 같은 주, 같은 질문에서 같은 제품에 붙은 숫자가 가장 크게 벌어진 경우
export function split(weeks) {
  let best = null;
  for (const w of weeks) for (const q of w.questions) {
    const by = new Map();
    for (const a of q.answers) for (const d of a.db) if (d.item) by.set(d.item, [...(by.get(d.item) ?? []), { ...d, model: a.model }]);
    for (const [slug, l] of by) for (const x of l) for (const y of l) {
      if (x.model === y.model) continue;
      const gap = y.v - (x.hi ?? x.v);
      if (gap > 0 && (!best || gap > best.gap || (gap === best.gap && w.week_start > best.week))) best = { gap, slug, name: q.items.find((i) => i.slug === slug)?.name ?? slug, week: w.week_start, question: q.text, qslug: q.slug, motion: q.motion, low: x, high: y };
    }
  }
  return best;
}

// AI가 숫자를 적은 제품을 다나와 사양과 맞춰 본다. 사양은 src/checked.json 에 확인한 날짜와 주소를 함께 적어 두었다
const OFF = 10; // 이만큼 넘게 벌어지면 다른 숫자로 친다. 10dB는 소리 세기로 열 배다
export function compare(weeks, checked) {
  const all = flat(weeks), off = [], same = [];
  for (const s of checked.specs) {
    const said = all.flatMap((a) => a.db.filter((d) => s.items.includes(d.item)).slice(0, 1).map((d) => ({ v: d.v, hi: d.hi ?? null, model: a.model, week: a.week, text: d.text, cites: a.cites, motion: a.motion, slug: a.slug })));
    if (!said.length) continue;
    const far = said.filter((d) => Math.abs(d.v - s.listed) >= OFF), near = said.filter((d) => !far.includes(d));
    const row = { ...s, slug: s.items[0], motion: said[0].motion, qslug: said[0].slug };
    if (far.length) { const [v] = count(far, (d) => d.v)[0]; off.push({ ...row, said: v, n: far.length, gap: Math.abs(v - s.listed), rows: far, right: near.length }); } else same.push({ ...row, said: said[0].v, saidHi: said[0].hi, n: near.length });
  }
  return { on: checked.on, by: checked.by, off: off.sort((a, b) => b.n - a.n), same, n: off.length + same.length, gaps: off.length ? [Math.min(...off.map((o) => o.gap)), Math.max(...off.map((o) => o.gap))] : [0, 0] };
}

// 기구마다: 답 수, 소음을 말한 답, 층간소음을 말한 답, 발 충격은 따로라고 알린 답, 적힌 숫자의 범위
export function byMotion(weeks) {
  const out = {};
  for (const a of flat(weeks)) {
    const o = (out[a.motion] ??= { n: 0, noise: 0, floor: 0, step: 0, thick: 0, leap: 0, nums: [], told: 0 });
    o.n++; if (a.noise) o.noise++; if (a.floor) o.floor++; if (a.step) o.step++; if (a.thick) o.thick++; if (a.leap) o.leap++;
    if (a.db.length) { o.told++; o.nums.push(...a.db.flatMap((d) => [d.v, d.hi ?? d.v])); }
  }
  for (const w of weeks) for (const q of w.questions) if (out[q.motion]) { const o = out[q.motion]; o.slug ??= q.slug; if (q.answers.length && !(o.weeks ??= []).includes(w.week_start)) o.weeks.push(w.week_start); }
  for (const o of Object.values(out)) { o.lo = o.nums.length ? Math.min(...o.nums) : null; o.hi = o.nums.length ? Math.max(...o.nums) : null; delete o.nums; }
  return out;
}

// 같은 AI에게 같은 질문을 다음 주에 다시 했을 때 발소리 이야기가 남아 있는지 따라가 본다.
// 답 하나를 받은 사람은 알 수 없고, 지난주 답까지 쌓여 있어야 보인다
const apart = (a, b) => (Date.parse(b.week) - Date.parse(a.week)) / 864e5;
export function fade(weeks, motion = 'run') {
  const [slug] = count(flat(weeks).filter((a) => a.motion === motion), (a) => a.slug)[0] ?? []; if (!slug) return null;
  const cols = weeks.flatMap((w) => w.questions.filter((q) => q.slug === slug && q.answers.length).map((q) => ({ week: w.week_start, said: new Map(q.answers.map((a) => [a.model, a.step ?? null])), noise: new Map(q.answers.map((a) => [a.model, a.noise])) })));
  const told = (c) => [...c.said].filter(([, s]) => s).map(([m]) => m), all = [...new Set(cols.flatMap((c) => [...c.said.keys()]))];
  let asked = 0, lost = 0, gone = null;
  for (const [i, b] of cols.entries()) {
    const a = cols[i - 1]; if (!a || apart(a, b) !== 7) continue;
    const had = told(a).filter((m) => b.said.has(m)), kept = had.filter((m) => b.said.get(m)); asked += had.length; lost += had.length - kept.length;
    // 두 곳 이상이 알렸는데 한 주 뒤에는 아무도 말하지 않은 때. 여러 번이면 가장 많이 알렸던 때, 그다음 최근
    if (had.length > 1 && !told(b).length && a.said.size === b.said.size && [...a.said.keys()].every((m) => b.said.has(m)) && (!gone || had.length >= gone.n)) gone = { from: a.week, to: b.week, n: had.length, of: b.said.size };
  }
  const often = (m) => cols.filter((c) => c.said.get(m)).length;
  return {
    slug, asked, lost, gone, n: cols.reduce((n, c) => n + told(c).length, 0), of: cols.reduce((n, c) => n + c.said.size, 0),
    // 묻는 동안 한 주도 빼놓지 않고 알린 AI
    always: all.filter((m) => cols.every((c) => !c.said.has(m) || c.said.get(m))).length, models: all.length,
    weeks: cols.map((c) => ({ week: c.week, n: told(c).length, of: c.said.size })),
    // 줄 하나가 같은 AI. 자주 알린 순서로 놓고, 묻지 않은 주는 비워 둔다
    rows: all.sort((a, b) => often(b) - often(a) || a.localeCompare(b)).map((m) => cols.map((c) => (c.said.has(m) ? Boolean(c.said.get(m)) : null))),
    // 알린 문장과, 같은 AI가 한 주 뒤 소음을 두고 적은 문장
    said: cols.flatMap((c, i) => { const b = cols[i + 1], near = b && apart(c, b) === 7; return told(c).map((m) => ({ week: c.week, model: m, text: c.said.get(m), next: near && b.said.has(m) ? { week: b.week, told: Boolean(b.said.get(m)), text: b.said.get(m) ?? b.noise.get(m) } : null })); }),
  };
}

// 모든 주에 나온 이름을 한데 모은다. 소음 문장과 숫자는 가장 새 주의 것을 앞에 둔다.
// 같은 상표가 주소 두 개로 갈라져 있으면(바이줌, 바이줌-운동기구-브랜드) 하나로 합치고 slugs 에 모두 남긴다
export function names(weeks, checked) {
  const all = new Map(), main = new Map(), key = (n) => n.toLowerCase().replace(/\s+/g, ''), spec = new Map(checked.specs.flatMap((s) => s.items.map((i) => [i, s])));
  for (const w of weeks) for (const q of w.questions) for (const i of q.items) {
    if (!main.has(key(i.name))) main.set(key(i.name), i.slug);
    const o = all.get(main.get(key(i.name))) ?? { slug: i.slug, slugs: [], first: w.week_start, weeks: new Set(), asks: new Map(), db: [], noise: null };
    Object.assign(o, { name: i.name, last: w.week_start, by: i.by }, Object.fromEntries(['walk', 'soft', 'kmh', 'mm'].filter((k) => i[k]).map((k) => [k, i[k]])));
    o.weeks.add(w.week_start); o.asks.set(q.slug, { slug: q.slug, text: q.text, motion: q.motion });
    if (i.noise) o.noise = { ...i.noise, week: w.week_start };
    if (!o.slugs.includes(i.slug)) o.slugs.push(i.slug);
    all.set(o.slug, o);
  }
  const of = new Map([...all.values()].flatMap((o) => o.slugs.map((x) => [x, o])));
  for (const a of flat(weeks)) for (const d of a.db) if (of.has(d.item)) {
    const l = of.get(d.item).db, same = l.find((x) => x.v === d.v && x.hi === d.hi);
    if (same) { same.n++; same.week = a.week; same.models.add(a.model); same.text = d.text; same.cites = a.cites; } else l.push({ v: d.v, hi: d.hi, n: 1, week: a.week, models: new Set([a.model]), text: d.text, cites: a.cites });
  }
  return [...all.values()].map((o) => ({
    ...o, weeks: o.weeks.size, asks: [...o.asks.values()], motion: [...o.asks.values()].find((q) => q.motion !== 'any')?.motion ?? 'any',
    db: o.db.map((d) => ({ ...d, models: [...d.models] })).sort((a, b) => b.n - a.n), spec: o.slugs.map((x) => spec.get(x)).find(Boolean) ?? null,
  })).sort((a, b) => b.last.localeCompare(a.last) || b.weeks - a.weeks || a.name.localeCompare(b.name, 'ko'));
}

// 자 그림에 찍을 점: 한 답이 같은 값을 여러 번 적어도 한 번으로 센다
export function dots(weeks) {
  const m = new Map();
  for (const a of flat(weeks)) for (const v of new Set(a.db.flatMap((d) => (d.hi ? [d.v, d.hi] : [d.v])))) { const k = `${a.motion}/${v}`; m.set(k, (m.get(k) ?? 0) + 1); }
  return [...m].map(([k, n]) => { const [motion, v] = k.split('/'); return { motion, v: Number(v), n }; }).sort((a, b) => a.v - b.v);
}

// AI가 그 기구의 소음을 안심시킨 문장. 천장 화면(src/ceiling.mjs)이 소리 내어 읽는다.
// 발 충격은 따로라고 알린 답과, 매트를 깔거나 확인하라고 덧붙인 문장은 고르지 않는다. 세게 말한 것, 짧은 것부터
const SOOTHE = [/(소음|흔들림|진동)[^.,|]{0,10}(걱정|부담)[^.,|]{0,4}(없이|없는)|(?<!보)조용[^.,|]{0,20}부담\s*없이|소음이\s*전혀\s*없음/, /(매우|밤에도)\s*조용|탁월|강함|초저소음/, /(걱정|부담)을?\s*(덜|줄)|적합|유리|방지해|완화|줄여/];
const WARN = /매트[^.]{0,20}(깔|권장|함께|필수|필요)|확인|고려|권장|고르|필요|중요|필수|선택|걱정될|걱정되|우려|[|…]/;
export function soothing(weeks, n = 3) {
  const out = {};
  for (const a of flat(weeks)) if (!a.step && a.motion !== 'any') for (const raw of new Set([a.noise, ...a.db.map((d) => d.text)])) {
    const text = raw?.replace(/^[:\s]+|\s+\d\.$/g, ''), level = text && /소음|(?<!보)조용|dB/.test(text) && text.length <= 95 && !WARN.test(text) ? SOOTHE.findIndex((re) => re.test(text)) : -1; if (level < 0) continue;
    const l = (out[a.motion] ??= []), same = l.find((x) => x.text === text); if (same) same.week = a.week; else l.push({ text, model: a.model, week: a.week, slug: a.slug, level });
  }
  for (const k of Object.keys(out)) out[k] = out[k].sort((x, y) => x.level - y.level || x.text.length - y.text.length || y.week.localeCompare(x.week)).slice(0, n);
  return out;
}
