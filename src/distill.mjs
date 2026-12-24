// API 응답에서 이 서비스가 쓰는 것만 남긴다: 추천된 이름, 추천한 AI, 소음 이야기가 적힌 한 문장.
export const NOISE = /층간\s*소음|아랫집|아래층|소음|진동|조용|정숙|저소음|무소음/;
export const FLOOR = /층간\s*소음|아랫집|아래층/;

export function motionOf(text) {
  if (/러닝머신|트레드밀|워킹패드|러닝 머신/.test(text)) return 'run';
  if (/자전거|사이클|바이크/.test(text)) return 'pedal';
  if (/덤벨|아령|케틀벨|바벨/.test(text)) return 'drop';
  if (/매트/.test(text)) return 'jump';
  return 'any';
}

const clean = (s) => s
  .replace(/\[강조 표시 (시작|끝)\]/g, '')
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, '')
  .replace(/\[\d+\]|\\n|[*_#`>|]/g, ' ').replace(/\s+/g, ' ').replace(/\s+([,.:)])/g, '$1').replace(/^\s*[-•·]\s*/, '').trim();

const sentences = (raw) => raw.split(/\n+|(?<=[.!?。])\s+|(?<=[다요음함])\.\s*/).map(clean).filter((s) => s.length > 6);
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

export function distill(results, category) {
  const questions = results.map((r) => {
    const models = new Map((r.models ?? []).map((m) => [m.model_id, m.name]));
    const responses = (r.responses ?? []).filter((x) => (x.status ?? 'ok') === 'ok' && x.response_text);
    const answers = responses.map((x) => ({
      model_id: x.model_id,
      model: models.get(x.model_id) ?? x.model_id,
      noise: noiseSentence(x.response_text),
      floor: FLOOR.test(x.response_text),
      names: (x.entities ?? []).map((e) => e.id),
    }));
    const items = new Map();
    for (const x of responses) for (const e of x.entities ?? []) {
      const it = items.get(e.id) ?? { id: e.id, slug: e.slug, name: plain(e.name), by: [], best: 99, noise: null };
      const m = models.get(x.model_id) ?? x.model_id;
      if (!it.by.includes(m)) it.by.push(m);
      it.best = Math.min(it.best, e.rank ?? 99);
      // 이름과 소음이 한 문장에 같이 있을 때만 그 제품 이야기로 본다. 옆줄은 다른 제품일 수 있다
      if (!it.noise) {
        const s = sentences(x.response_text).find((l) => NOISE.test(l) && names(l, e.name));
        if (s) it.noise = { model: m, text: cut(s, NOISE) };
      }
      items.set(e.id, it);
    }
    return {
      slug: r.question.slug, text: r.question.text, motion: motionOf(r.question.text),
      answers: answers.map(({ names, ...a }) => a),
      items: [...items.values()].sort((a, b) => b.by.length - a.by.length || a.best - b.best).slice(0, 20),
    };
  });
  return { week_start: results[0].week_start, category, questions };
}
