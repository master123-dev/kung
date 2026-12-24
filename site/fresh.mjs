// 지금 보는 답이 언제 것인지, 새 답을 받지 못했거나 비어 있으면 어떻게 된 일인지 화면에 알린다.
// describe()는 만들 때(node)와 볼 때(브라우저) 같이 쓴다.
export const weekName = (d) => { const [, m, day] = d.split('-').map(Number); return `${m}월 ${day}일 주`; };
const HOUR = 3600000;

export function describe(s, now = Date.now()) {
  const kept = `${weekName(s.week)} 답 ${s.answers}개를 보여 줍니다.`;
  if (s.state === 'error') return { level: 'warn', text: `오늘 GenRank.com에서 새 답을 받지 못했습니다${s.code ? `(${s.code})` : ''}. 저장해 둔 ${kept} 바닥 재기는 그대로 됩니다.` };
  if (now - Date.parse(s.checked_at) > 50 * HOUR) return { level: 'warn', text: `이틀 넘게 새 답을 확인하지 못했습니다. 저장해 둔 ${kept}` };
  if (s.state === 'empty') return { level: 'warn', text: `${weekName(s.empty_week)}는 답이 비어 있었습니다. 대신 ${kept}` };
  if (s.state === 'measuring') return { level: 'info', text: `GenRank.com이 ${weekName(s.next_week)}를 재는 중입니다. 끝나면 하루 안에 바뀝니다. 지금은 ${kept}` };
  const gone = s.asked - s.answers;
  return { level: 'ok', text: `${kept} ${gone ? `${s.asked}개 가운데 ${gone}개는 비어 있어 뺐습니다.` : '빠진 답은 없습니다.'} 매일 아침 새 답이 있는지 봅니다.` };
}

// 확인용 주소. 끝에 ?state=error 처럼 붙이면 그때 나오는 안내를 미리 볼 수 있다
const later = (d, n) => new Date(Date.parse(d) + n * 24 * HOUR).toISOString().slice(0, 10);
export const PREVIEW = {
  error: () => ({ state: 'error', code: 503 }), measuring: (s) => ({ state: 'measuring', next_week: later(s.week, 7) }),
  empty: (s) => ({ state: 'empty', empty_week: later(s.week, 7) }), stale: () => ({ state: 'ok', checked_at: new Date(Date.now() - 72 * HOUR).toISOString() }),
};
const preview = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('state');

// 자료를 불러온다. 오래 걸리면 slow()로 먼저 알리고, 끝내 안 오면 까닭을 붙여 던진다
export async function load(url, slow = () => {}, ms = 12000) {
  if (navigator.onLine === false || preview === 'offline') throw Object.assign(new Error('offline'), { why: 'offline' });
  const late = setTimeout(slow, 2500);
  try {
    if (preview === 'slow') await new Promise((r) => setTimeout(r, 6000));
    const r = await fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout(ms) });
    if (!r.ok) throw Object.assign(new Error(String(r.status)), { why: r.status });
    return await r.json();
  } catch (e) { throw Object.assign(e, { why: e.why ?? (e.name === 'TimeoutError' ? 'slow' : navigator.onLine === false ? 'offline' : 'network') }); } finally { clearTimeout(late); }
}
export const reason = (e) => ({ offline: '인터넷이 끊겨 있습니다.', slow: '12초를 기다려도 자료가 오지 않았습니다.', network: '자료를 받지 못했습니다.' })[e.why] ?? `자료를 받지 못했습니다(오류 ${e.why}).`;

if (typeof document !== 'undefined') {
  const box = document.getElementById('notice'), line = document.getElementById('fresh'), root = document.body.dataset.root;
  const show = ({ level, text }) => { line.textContent = text; box.hidden = level === 'ok'; box.dataset.level = level; box.textContent = text; };
  const look = () => load(`${root}status.json`).then((s) => { const p = PREVIEW[preview]?.(s), d = describe({ ...s, ...p }); show(p ? { ...d, text: `[확인용 화면] ${d.text}` } : d); })
    .catch((e) => show({ level: 'warn', text: e.why === 'offline' ? '인터넷이 끊겨 있습니다. 바닥 재기는 그대로 되고, 이름 찾기는 연결되면 됩니다.' : '새 답이 있는지 확인하지 못했습니다. 저장해 둔 답을 보여 줍니다. 바닥 재기는 그대로 됩니다.' }));
  look(); addEventListener('online', look); addEventListener('offline', look);
}
