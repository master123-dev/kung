// 답이 비었거나, 늦거나, 받지 못했을 때 화면에 무엇이 나오는지 모두 여기에 있다.
// 만들 때는 src/build.mjs 가 describe()로 첫 HTML 맨 위의 안내를 쓰고, 볼 때는 브라우저가 이 파일로 안내를 고치고 '다시 불러오기' 단추를 단다.
// 어느 때든 저장해 둔 답은 보이고 바닥 재기는 된다.
export const weekName = (d) => { const [, m, day] = d.split('-').map(Number); return `${m}월 ${day}일 주`; };
const HOUR = 3600000;

// 1. API 오류, 이틀 넘게 확인 못 함, 답이 빈 주, 새 주를 재는 중. src/fetch.mjs 가 적어 둔 결과를 사람 말로 바꾼다
export function describe(s, now = Date.now()) {
  const kept = `${weekName(s.week)} 답 ${s.answers}개를 보여 줍니다.`;
  if (s.state === 'error') return { level: 'warn', text: `오늘 GenRank.com에서 새 답을 받지 못했습니다${s.code ? `(${s.code})` : ''}. 저장해 둔 ${kept} 듣기와 재기는 그대로 됩니다.` };
  if (now - Date.parse(s.checked_at) > 50 * HOUR) return { level: 'warn', text: `이틀 넘게 새 답을 확인하지 못했습니다. 저장해 둔 ${kept}` };
  if (s.state === 'empty') return { level: 'warn', text: `${weekName(s.empty_week)}는 답이 비어 있었습니다. 대신 ${kept}` };
  if (s.state === 'measuring') return { level: 'info', text: `GenRank.com이 ${weekName(s.next_week)}를 재는 중입니다. 끝나면 하루 안에 바뀝니다. 지금은 ${kept}` };
  const gone = s.asked - s.answers;
  return { level: 'ok', text: `${kept} ${gone ? `${s.asked}개 가운데 ${gone}개는 비어 있어 뺐습니다.` : '빠진 답은 없습니다.'} 매일 아침 새 답이 있는지 봅니다.` };
}

// 인터넷이 끊겼거나, 새 답이 있는지 묻지 못했을 때
export const CUT = { offline: '인터넷이 끊겨 있습니다. 듣기와 재기는 그대로 되고, 이름 찾기는 연결되면 됩니다.', lost: '새 답이 있는지 확인하지 못했습니다. 저장해 둔 답을 보여 줍니다. 듣기와 재기는 그대로 됩니다.' };

// 2. 이름을 찾는 동안. 2.5초가 지나면 느리다고 알리고, 끝내 안 오면 까닭과 단추를, 찾는 이름이 없으면 그다음 할 일을 보여 준다
export const WAIT = { loading: '이름을 불러오는 중입니다.', slow: '인터넷이 느려 아직 불러오는 중입니다. 조금만 기다려 주세요.' };
export const reason = (e) => ({ empty: '제품 목록이 비어 있습니다. 잠시 뒤 다시 불러와 주세요.', offline: '인터넷이 끊겨 있습니다.', slow: '12초를 기다려도 자료가 오지 않았습니다.', network: '자료를 받지 못했습니다.' })[e.why] ?? `자료를 받지 못했습니다(오류 ${e.why}).`;
export const none = (name, weeks) => `‘${name}’ 이름은 ${weeks}주 동안 AI 답에 나오지 않았습니다. 상표만 적어 보거나, 이름 없이도 바닥은 잴 수 있습니다. `;
export function failed(box, e, again) {
  const b = Object.assign(document.createElement('button'), { type: 'button', textContent: '다시 불러오기' });
  b.addEventListener('click', again); box.classList.remove('busy'); box.replaceChildren(reason(e), b);
}

// 확인용 주소. 끝에 ?state=error 처럼 붙이면 그때 나오는 화면을 미리 볼 수 있다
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

// 3. 화면 맨 위 안내. 열 때마다, 그리고 인터넷이 끊기거나 돌아올 때마다 다시 본다
if (typeof document !== 'undefined') {
  const box = document.getElementById('notice'), line = document.getElementById('fresh'), root = document.body.dataset.root;
  const show = ({ level, text }) => { line.textContent = text; box.hidden = level === 'ok'; box.dataset.level = level; box.textContent = text; };
  const look = () => load(`${root}status.json`).then((s) => { const p = PREVIEW[preview]?.(s), d = describe({ ...s, ...p }); show(p ? { ...d, text: `[확인용 화면] ${d.text}` } : d); })
    .catch((e) => show({ level: 'warn', text: e.why === 'offline' ? CUT.offline : CUT.lost }));
  look(); addEventListener('online', look); addEventListener('offline', look);
}
