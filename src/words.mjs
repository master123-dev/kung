// 잰 값을 말로 바꾼다. 화면과 떨어져 있어 node 로도 시험한다.
import { packTimes, unpackTimes } from './pair.mjs';
import { fine } from './plan.mjs';
import { tempo, session, count } from './ceiling.mjs';

export const times = (r) => (r >= 9.95 ? String(Math.round(r)) : (Math.round(r * 10) / 10).toFixed(1).replace(/\.0$/, ''));
// 받침이 있으면 앞의 것, 없으면 뒤의 것을 붙인다. ES370(칠십을)이나 X3(삼을)처럼 숫자와 영어로 끝나면 읽는 소리를 따른다
export const josa = (word, a, b) => { const z = word.at(-1), c = z.charCodeAt(0) - 0xac00; return word + ((c >= 0 && c < 11172 ? c % 28 : /[013678LMNR]/i.test(z)) ? a : b); };
const HEAD = { night: '걷는 만큼 울립니다', evening: '걷기보다 또렷하게 울립니다', day: '걷기와는 다른 크기로 울립니다' };
const BODY = {
  night: '평소 집 안을 걸어 다닐 때와 비슷합니다. 그래도 밤 10시부터 아침 6시까지는 쉬세요. 서울시가 운동기구를 쓰지 말라고 안내하는 시간입니다.',
  evening: '매트를 깔고 다시 재서 얼마나 줄어드는지 보세요. 그래도 밤 10시 전에는 끝내야 합니다.',
  day: '사기 전에 매트부터 깔고 다시 재 보세요. 그래도 이만큼이면 더 조용한 기구를 고르는 편이 낫습니다.',
};
// ratio 내 걸음의 몇 배인지, bare 매트를 깔기 전 값, heard·got 걸음과 운동을 폰이 들었는지, clip 너무 커서 잘림, evened 폰이 크기를 고르게 맞춤, both 아랫집 폰과도 맞춰 봤는지(그때는 무엇을 할지를 paired 가 말한다)
export function verdict({ ratio, band, bare = null, heard = true, got = true, clip = false, evened = false, both = false }) {
  const edge = !got ? '많아야 ' : !heard ? '적어도 ' : '', more = [];
  let body = BODY[band];
  if (bare) {
    const cut = Math.round((1 - ratio / bare) * 100);
    body = cut >= 5 ? `매트를 깔자 맨바닥보다 ${cut}% 작아졌습니다.${band === 'night' ? ' 밤 10시 전에 쓰면 됩니다.' : ' 매트를 더 두껍게 하거나 시간을 낮으로 옮기세요.'}` : '매트를 깔아도 거의 그대로입니다. 더 두꺼운 매트를 재 보거나 더 조용한 기구를 고르세요.';
  }
  if (!heard) more.push('걸음은 폰이 듣지 못할 만큼 조용해서, 들을 수 있는 가장 작은 소리와 견줬습니다.');
  if (!got) more.push('운동 소리는 폰이 듣지 못할 만큼 작았습니다.');
  if (clip) more.push('소리가 너무 커서 폰이 다 담지 못했습니다. 실제 차이는 더 큽니다. 한 걸음 더 떨어져서 다시 재 보세요.');
  if (evened) more.push('이 폰은 소리 크기를 스스로 고르게 맞춰서 차이가 실제보다 작게 나올 수 있습니다.');
  return { edge, head: HEAD[band], body: [both ? '' : body, ...more].filter(Boolean).join(' ') };
}

// 잰 박자로 운동을 다 하면 몇 번인지. 아랫집 폰과 맞췄으면(met) 그 가운데 아랫집까지 가는 몫만 센다
export function much({ k, move }, met = null) {
  const s = session(k, tempo(move) ?? undefined); if (!s || (met && !met.on)) return '';
  return `${tempo(move) && s.text.includes('분을') ? '이 박자로 ' : ''}${s.text} ${met ? `아랫집에 ${count(Math.round((s.n * met.on) / met.all / 10) * 10 || Math.round((s.n * met.on) / met.all))}번쯤 들립니다.` : `바닥을 ${count(s.n)}번 칩니다.`}`;
}

// 밤 10시까지 얼마나 남았는지. 밤이면 quiet 가 참이다
export function night(d = new Date()) {
  const m = d.getHours() * 60 + d.getMinutes(), quiet = m >= 1320 || m < 360, left = 1320 - m;
  return { quiet, left: quiet ? 0 : left, text: quiet ? '' : `${left >= 60 ? `${Math.floor(left / 60)}시간 ` : ''}${left % 60 ? `${left % 60}분` : ''}`.trim(), sky: quiet || m >= 1140 || m < 390 ? 'night' : m >= 1020 || m < 450 ? 'dusk' : 'day' };
}

// 아랫집에 보낼 쪽지. 주소를 열면 두 폰이 이어지고, 이어지지 않으면 아랫집이 답장으로 돌려준다
export function letter({ before, ratio, mat, url }) {
  return `안녕하세요, 윗집입니다.\n${before} 바닥을 재 봤더니 제가 걸을 때보다 ${times(ratio)}배로 울렸습니다.${mat ? ` 매트를 깔면 ${times(mat)}배입니다.` : ''}\n아랫집에 정말 들리는지 같이 재 보고 싶습니다. 아래 주소를 열어 폰을 두고 '듣기 시작'을 눌러 주시면 제가 열 번 걷고 열 번 움직이겠습니다. 몇 번 들렸는지 두 집 화면에 같이 나옵니다.\n밤 10시부터 아침 6시까지는 쓰지 않겠습니다.\n${url}`;
}

// 두 집 사이를 오가는 주소에 싣는 값: 기구, 내 걸음의 몇 배, 이어 줄 방 이름, 아랫집이 들은 횟수와 시각. 주소의 # 뒤에만 적으므로 쪽을 여는 서버로 가지 않는다
export const pack = ({ k, r, room, heard, down }) => [['k', k], ['r', r && times(r)], ['room', room], ['heard', heard], ['s', down && packTimes(down)]].filter(([, v]) => v !== undefined && v !== null && v !== '').map((x) => x.join('=')).join('&');
export function unpack(hash, gears) {
  const q = new URLSearchParams(String(hash).replace(/^#/, '')), k = q.get('k'), r = Number(q.get('r')), n = q.get('heard'), room = q.get('room');
  return { k: gears.includes(k) ? k : null, r: r > 0 && r < 100 ? r : null, room: /^[a-z2-9]{10}$/.test(room ?? '') ? room : null, heard: /^\d{1,2}$/.test(n ?? '') ? Number(n) : null, down: unpackTimes(q.get('s')), demo: q.has('demo'), lie: gears.includes(q.get('lie')) ? q.get('lie') : null, got: fine(q.get('got')) ? q.get('got') : null };
}
// 아랫집이 센 횟수만 돌아왔을 때 하는 말
export function reply(n) {
  if (!n) return { head: '아랫집 폰에는 들리지 않았습니다.', body: '사기 전에 궁금하던 것이 풀렸습니다. 밤 10시 전에만 쓰면 됩니다. 아랫집 귀에도 안 들렸는지는 한 번 더 물어보세요.' };
  return n < 5 ? { head: '아랫집 폰에도 들립니다.', body: '매트를 깔고 한 번 더 뛰어서 이 횟수가 줄어드는지 아랫집과 같이 세어 보세요.' }
    : { head: '아랫집 폰에 그대로 들립니다.', body: '사기 전에 매트부터 깔고 다시 세어 보세요. 그래도 줄지 않으면 덜 울리는 기구를 고르는 편이 낫습니다.' };
}
// 아랫집 폰과 이어진 상태를 윗집 화면에 한 줄로. on 중계에 닿았는지, near 아랫집이 열어 두었는지, s 아랫집 폰이 하는 일, desk 집 안의 컴퓨터가 아랫집 폰을 대신하는지, qr 컴퓨터의 QR을 찍고 들어왔는지
export function linked({ on, near, s, done = false, wait = false, desk = false, qr = false }) {
  if (wait) return '두 폰의 시각을 맞추는 중입니다.';
  if (!near && qr) return '컴퓨터에서 ‘이 컴퓨터는 아랫집 폰으로 쓰기’를 누르면 둘이 같이 잴 수 있습니다.';
  if (!near) return on ? '아랫집이 주소를 열면 여기에 나옵니다.' : '아직 바로 잇지 못했습니다. 아랫집이 보내는 답장 주소로도 맞춰 볼 수 있습니다.';
  if (desk) return s === 'quiet' || s === 'listen' ? '컴퓨터가 듣고 있습니다.' : s !== 'done' ? '컴퓨터와 이어졌습니다. 컴퓨터에서 듣기 시작을 누르면 알려 드립니다.' : done ? '컴퓨터에도 같은 결과가 나왔습니다.' : '컴퓨터가 듣기를 마쳤습니다. 다시 누르면 알려 드립니다.';
  if (s === 'quiet' || s === 'listen') return '아랫집 폰이 듣고 있습니다.';
  return s === 'done' ? (done ? '아랫집 화면에도 같은 결과가 나왔습니다.' : '아랫집이 듣기를 마쳤습니다. 다시 누르면 알려 드립니다.') : '아랫집이 주소를 열었습니다. 듣기 시작을 누르면 알려 드립니다.';
}
// 윗집이 하는 일을 아랫집 화면에 한 줄로
export const above = (s, did) => ({ mic: '윗집이 폰을 바닥에 놓고 있습니다.', place: '윗집이 폰을 바닥에 놓고 있습니다.', quiet: '윗집이 곧 걷습니다.', walk: '윗집이 열 걸음 걷고 있습니다.', rest: '윗집이 잠깐 멈췄습니다.', move: `윗집이 ${did} 열 번을 하고 있습니다.`, done: '윗집이 다 쟀습니다. 두 폰의 시각을 맞추는 중입니다.' })[s] ?? '윗집이 재기 시작하면 여기에 나옵니다.';
// 두 폰이 적은 시각을 맞춘 뒤(pair.mjs) 하는 말. 윗집 화면과 아랫집 화면이 같이 쓴다. was 는 매트를 깔기 전에 아랫집까지 간 횟수, desk 는 집 안의 컴퓨터가 아랫집 폰을 대신했는지
export function paired({ walk, move, other, total, near, sure }, { did, up = true, mat = false, was = null, desk = false }) {
  const who = up ? '우리 집' : '윗집', whose = desk ? '내' : who, me = desk ? '내가' : `${who}이`, ear = desk ? (up ? '컴퓨터' : '이 컴퓨터') : up ? '아랫집 폰' : '이 폰', at = desk || !up ? ear : '아랫집', n = move.on, really = '아래층으로 가는 소리는 다를 수 있으니 사기 전에 아랫집 폰으로도 재 보세요.', act = mat ? `매트 위 ${did}` : did, stray = '문 닫는 소리나 다른 집 소리일 수 있습니다.', before = mat && was !== null ? `매트를 깔기 전에는 ${was}번 들렸습니다.` : '', join = (...l) => l.filter(Boolean).join(' ');
  if (!total) return { head: `${ear}에는 한 번도 들리지 않았습니다.`, body: join(`${walk.all ? `걷기도 ${act}도` : josa(act, '은', '는')} ${desk ? `${ear}까지 가지 않았습니다` : '바닥에서 멎었습니다'}.`, before, up && (desk ? really : '밤 10시 전에만 쓰면 됩니다.')) };
  if (!sure) return { head: `${whose} 소리가 들렸다고 보기 어렵습니다.`, body: join(near ? `${josa(ear, '이', '가')} 들은 ${total}번${near < total ? ` 가운데 ${near}번` : ''}이 ${me} 쿵 한 때와 겹쳤지만, 우연히도 그만큼은 겹칩니다. 한 번 더 같이 재면 분명해집니다.` : `${josa(ear, '이', '가')} ${total}번 들었지만 ${me} 쿵 한 때와 맞지 않습니다. ${stray}`, before) };
  const change = !before ? '' : was > n ? `매트를 깔자 ${was}번에서 ${n}번으로 줄었습니다.` : `매트를 깔아도 줄지 않았습니다.${up ? ' 덜 울리는 기구를 고르는 편이 낫습니다.' : ''}`;
  const next = change || (!up ? '' : desk ? really : n >= 5 ? '사기 전에 매트부터 깔고 다시 같이 재 보세요.' : n ? '매트를 깔면 줄어드는지 한 번 더 같이 재 보세요.' : '밤 10시 전에만 쓰면 됩니다.');
  return { head: n ? `${act} ${move.all}번 가운데 ${n}번이 ${at}에 들렸습니다.` : `${josa(act, '은', '는')} ${at}에 들리지 않았습니다.`,
    body: join(walk.all && (walk.on ? `걷는 소리도 ${walk.on}번 들렸습니다.` : '걷는 소리는 들리지 않았습니다.'), next, other.length && `재는 동안 ${josa(ear, '이', '가')} 들은 다른 소리 ${other.length}번은 ${me} 쿵 한 때와 맞지 않아 뺐습니다. ${stray}`) };
}

export function calendar({ gear, url = '', now = new Date() }) {
  const p = (n) => String(n).padStart(2, '0'), day = `${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}`;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//kung//ko', 'BEGIN:VEVENT', `UID:kung-stop-${day}`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;TZID=Asia/Seoul:${day}T215000`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY', `SUMMARY:${gear} 멈출 시간`, ...(url ? [`DESCRIPTION:우리 집 바닥 값 보기 ${url}`, `URL:${url}`] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:10분 뒤 밤 10시', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
