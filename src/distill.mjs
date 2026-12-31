// API 응답에서 이 서비스가 쓰는 것만 남긴다: 추천된 이름, 소음 이야기 한 문장, 답에 적힌 dB 숫자와 그 답이 단 출처.
// 답 원문은 저장하지 않는다. 출처도 숫자를 적은 답의 것만 주소로 남기고, 나머지는 서로 같은 글인지 견줄 수 있게 짧은 표식만 둔다.
import { createHash } from 'node:crypto';

export const NOISE = /층간\s*소음|아랫집|아래층|소음|진동|조용|정숙|저소음|무소음/;
export const FLOOR = /층간\s*소음|아랫집|아래층/;
// 발이 바닥을 치거나 뛰어서 울리는 소리를 알린 문장. '저소음이라도 진동이 있으니 매트를 까세요'처럼 발이나 뛰는 이야기가 없으면 세지 않는다
const FEET = String.raw`(?:발\s*구르|발소리|발\s*충격|발이\s*(?:바닥|닿|착지|구르)|발을\s*(?:딛|구르)|착지|뛸\s*때|달릴\s*때|러닝\s*시|달리기(?:를\s*하면|는)|달리면|뛰면|뛰는\s*(?:소리|충격|진동))`;
const STEP = new RegExp(String.raw`${FEET}[^.]{0,40}(?:충격|진동|울|별도|별개|따로)|충격음|(?:아래층|아랫집|바닥)[^.]{0,14}(?:전달|전해|울)[^.]{0,8}충격|모터[^.]{0,16}(?:보다|뿐만?\s*아니라)[^.]{0,24}(?:발|충격)`);

export function motionOf(text) {
  if (/러닝머신|트레드밀|워킹패드|러닝 머신/.test(text)) return 'run';
  if (/자전거|사이클|바이크/.test(text)) return 'pedal';
  if (/덤벨|아령|케틀벨|바벨/.test(text)) return 'drop';
  if (/매트/.test(text)) return 'jump';
  return 'any';
}

const clean = (s) => s
  .replace(/\[강조 표시 (시작|끝)\]/g, '').replace(/\s*\[\^?\d+\^?\]\([^)]*\)/g, '').replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '')
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\]\([^)]*\)?/g, '').replace(/https?:\/\/\S+/g, '')
  .replace(/\[\d+\]|\\n|[*_#`>]/g, ' ').replace(/\s*\|\s*/g, ' | ').replace(/\s+/g, ' ').replace(/\s+([,.:)])/g, '$1').replace(/^[\s|]*[-•·]?\s*/, '').replace(/[\s|]+$/, '').trim();
// 구글 AI 모드는 답 끝에 참고 문헌을 붙인다. 답이 한 말이 아니므로 뺀다
export const body = (raw) => raw.split(/\n#+\s*References\b/)[0].replace(/\\([()~\-[\].!*_+])/g, '$1');
const lines = (raw) => body(raw).split(/\n+/).map((l) => ({ head: /^\s*(#|\*\*|\d+[.)]|[-*]\s+\*\*)/.test(l), text: clean(l) })).filter((l) => l.text.length > 1);
const sentences = (raw) => body(raw).split(/\n+|(?<=[.!?。])\s+|(?<=[다요음함])\.\s*/).map(clean).filter((s) => s.length > 6);
const flat = (s) => s.toLowerCase().replace(/[\s()\-]/g, '');
export const plain = (name) => name.replace(/\s*\([^)]*브랜드\)$/, '');
const names = (line, name) => flat(line).includes(flat(plain(name)));

function cut(hit, re) {
  if (hit.length <= 110) return hit;
  const from = Math.max(0, hit.search(re) - 50);
  return (from ? '… ' : '') + hit.slice(from, from + 104).trim() + ' …';
}

export function noiseSentence(raw, re = NOISE) {
  if (!raw) return null;
  const parts = sentences(raw);
  const hit = parts.find((s) => FLOOR.test(s) && re.test(s)) ?? parts.find((s) => re.test(s));
  return hit ? cut(hit, re) : null;
}
export const stepSentence = (raw) => { const s = raw && sentences(raw).find((x) => STEP.test(x.replace(/충격\s*흡수\s*\S+/g, ''))); return s ? cut(s, /발|충격|진동/) : null; };

// 이름을 이루는 낱말 가운데 그 답에서 하나의 제품에만 나오는 것으로 어느 제품 이야기인지 가린다
const WORDS = /[a-z]+[\d]*[a-z\d-]*|\d+[a-z]+|[가-힣]+/gi;
// 추천에 섞여 나오는 운동 앱은 바닥에 놓는 물건이 아니다
const APP = /^(즈위프트|zwift|마이후쉬|mywhoosh|키놈파|kinomap|ks\s*fit)$/i;
const COMMON = /^(러닝머신|런닝머신|워킹패드|워킹머신|실내|자전거|실내자전거|바이크|스핀바이크|덤벨|아령|매트|요가매트|접이식|가정용|스마트|스포츠|시리즈|트레드밀|kg|pro|plus|프로)$/i;
function finder(entities) {
  const own = new Map();
  for (const e of entities) if (!APP.test(plain(e.name))) for (const w of new Set(plain(e.name).toLowerCase().match(WORDS) ?? [])) if (w.length > 1 && !COMMON.test(w)) own.set(w, own.has(w) ? null : e);
  const keys = [...own].filter(([, e]) => e).map(([w, e]) => [w, e]);
  return (text) => { const t = text.toLowerCase(), at = []; for (const [w, e] of keys) for (let i = t.indexOf(w); i >= 0; i = t.indexOf(w, i + w.length)) at.push([i, e]); return at.sort((a, b) => a[0] - b[0]); };
}

const DB = /(\d+(?:\.\d+)?)\s*(?:dB\s*)?(?:[~∼–-]\s*(\d+(?:\.\d+)?)\s*)?(?:dB|㏈|데시벨)/gi;
// 답에 적힌 소음 숫자. 이름이 같은 줄에 있으면 바로 앞 이름에, 없으면 그 줄을 이끄는 제목의 이름에 붙인다
export function decibels(raw, entities = []) {
  const out = [], find = finder(entities); let lead = null;
  for (const l of lines(raw)) {
    const at = find(l.text), here = [...new Set(at.map(([, e]) => e))];
    if (l.head) lead = here.length === 1 ? here[0] : null;
    const used = new Set();
    for (const m of l.text.matchAll(DB)) {
      const v = Number(m[1]), hi = m[2] && m[2] !== m[1] ? Number(m[2]) : null; if (v > 120) continue;
      // 같은 이름에 숫자를 두 번 붙이지 않는다. 뒤 숫자는 우리가 못 알아본 다른 제품의 것이다
      const near = at.filter(([i]) => i < m.index).at(-1), e = near ? (used.has(near) ? null : near[1]) : lead;
      if (near) used.add(near);
      const s = l.text.split(/(?<=[.!?。])\s+/).find((x) => x.includes(m[0])) ?? l.text;
      out.push({ v, ...(hi ? { hi } : {}), ...(e ? { item: e.slug } : {}), text: cut(s, /dB|㏈|데시벨/i) });
    }
  }
  const seen = new Set();
  return out.filter((n) => { const k = `${n.v}/${n.hi ?? ''}/${n.item ?? ''}`; if (seen.has(k)) return false; seen.add(k); return true; });
}
// 답에 적힌 최고 속도(km/h). 6 안팎이면 걷기만 되는 기계다
const KMH = /(\d+(?:\.\d+)?)\s*(?:km\/h|킬로미터|㎞)/gi;
const MM = /(\d+(?:\.\d+)?)\s*(?:mm|㎜|밀리)/gi;
// 바닥에 덜 울릴 만한 특징이 답에 적혀 있었는지. 걷기용, 고무나 우레탄으로 감쌈, 두께
function traits(name, own) {
  const all = [name, ...own], has = (re) => all.some((s) => re.test(s)), max = (re, lo, hi) => Math.max(0, ...all.flatMap((s) => [...s.matchAll(re)].map((m) => Number(m[1]))).filter((v) => v >= lo && v <= hi));
  const kmh = max(KMH, 1, 30), named = [...name.matchAll(MM)].map((m) => Number(m[1])), mm = named.length ? Math.max(...named) : max(MM, 3, 60);
  return {
    ...(/워킹\s*(패드|머신)/.test(name) || has(/걷기\s*(전용|용)/) || (kmh && kmh <= 6.5) ? { walk: true } : {}),
    ...(/고무|우레탄|네오프렌/.test(name) || has(/(고무|우레탄|네오프렌)\s*(코팅|소재|재질|헤드|마감|육각|덤벨|아령)/) ? { soft: true } : {}),
    ...(kmh ? { kmh } : {}), ...(mm ? { mm } : {}),
  };
}

// 같은 글의 언어별 주소(/en/pages/…)와 추적 꼬리표는 하나로 본다
const page = (u) => u.replace(/#.*$/, '').replace(/^(https?:\/\/[^/]+)\/(en|ko|kr|ja)(\/.+)/, '$1$3').replace(/([?&])utm_[^&]*/g, '$1').replace(/[?&]+$/, '').replace(/^http:/, 'https:');
export const mark = (u) => createHash('sha1').update(page(u)).digest('hex').slice(0, 8);
function pages(citations, keep) {
  const out = new Set();
  for (const c of citations ?? []) {
    if (!c.url || /google\.com\/(search|goto)|shopping\.naver|shopping\.google/.test(c.url)) continue;
    const k = mark(c.url); out.add(k);
    if (keep) { const old = keep[k]?.title; keep[k] = { url: page(c.url), title: old && old.length > (c.title ?? '').length ? old : c.title ?? c.domain }; }
  }
  return [...out];
}

export function distill(results, category) {
  const sources = {};
  const questions = results.map((r) => {
    const models = new Map((r.models ?? []).map((m) => [m.model_id, m.name]));
    // Copilot 은 줄 끝에 각주 번호를 맨숫자로 남긴다. 제품 숫자와 헷갈리지 않게 뺀다
    const responses = (r.responses ?? []).filter((x) => (x.status ?? 'ok') === 'ok' && x.response_text).map((x) => (/copilot/i.test(x.model_id) ? { ...x, response_text: x.response_text.replace(/(?<=[가-힣)”"])[ \t]+\d{1,2}(?=[ \t]*(\n|$))/g, '') } : x));
    const answers = responses.map((x) => {
      const db = decibels(x.response_text, x.entities ?? []);
      return {
        model: models.get(x.model_id) ?? x.model_id,
        floor: FLOOR.test(body(x.response_text)),
        noise: noiseSentence(x.response_text),
        step: stepSentence(x.response_text),
        thick: /\d\s*(mm|㎜|밀리)/i.test(body(x.response_text)), leap: /점프/.test(body(x.response_text)), // 매트 답이 두께만 적고 뛰어도 되는지는 말하지 않는지
        db,
        cites: pages(x.citations, db.length ? sources : null),
      };
    });
    const items = new Map();
    for (const x of responses) for (const e of x.entities ?? []) {
      if (APP.test(plain(e.name))) continue;
      const it = items.get(e.slug) ?? { slug: e.slug, name: plain(e.name), by: [], best: 99, noise: null };
      const m = models.get(x.model_id) ?? x.model_id;
      if (!it.by.includes(m)) it.by.push(m);
      it.best = Math.min(it.best, e.rank ?? 99);
      const own = sentences(x.response_text).filter((l) => names(l, e.name));
      // 이름과 소음이 한 문장에 같이 있을 때만 그 제품 이야기로 본다. 옆줄은 다른 제품일 수 있다
      if (!it.noise) { const s = own.find((l) => NOISE.test(l)); if (s) it.noise = { model: m, text: cut(s, NOISE) }; }
      Object.assign(it, traits(plain(e.name), own));
      items.set(e.slug, it);
    }
    return {
      slug: r.question.slug, text: r.question.text, motion: motionOf(r.question.text), asked: (r.responses ?? []).length, answers,
      items: [...items.values()].sort((a, b) => b.by.length - a.by.length || a.best - b.best).slice(0, 24),
    };
  });
  return { week_start: results[0]?.week_start ?? null, category, questions, sources };
}
