// 잰 값을 말로 바꾼다. 화면과 떨어져 있어 node 로도 시험한다.
export const times = (r) => (r >= 9.95 ? String(Math.round(r)) : (Math.round(r * 10) / 10).toFixed(1).replace(/\.0$/, ''));
// 받침이 있으면 앞의 것, 없으면 뒤의 것을 붙인다. ES370(칠십을)이나 X3(삼을)처럼 숫자와 영어로 끝나면 읽는 소리를 따른다
export const josa = (word, a, b) => { const z = word.at(-1), c = z.charCodeAt(0) - 0xac00; return word + ((c >= 0 && c < 11172 ? c % 28 : /[013678LMNR]/i.test(z)) ? a : b); };
const HEAD = { night: '걷는 만큼 울립니다', evening: '걷기보다 또렷하게 울립니다', day: '걷기와는 다른 크기로 울립니다' };
const BODY = {
  night: '평소 집 안을 걸어 다닐 때와 비슷합니다. 그래도 밤 10시부터 아침 6시까지는 쉬세요. 서울시가 운동기구를 쓰지 말라고 안내하는 시간입니다.',
  evening: '매트를 깔고 다시 재서 얼마나 줄어드는지 보세요. 그래도 밤 10시 전에는 끝내야 합니다.',
  day: '사기 전에 매트부터 깔고 다시 재 보세요. 그래도 이만큼이면 더 조용한 기구를 고르는 편이 낫습니다.',
};
// ratio 내 걸음의 몇 배인지, bare 매트를 깔기 전 값, heard·got 걸음과 운동을 폰이 들었는지, clip 너무 커서 잘림, evened 폰이 크기를 고르게 맞춤
export function verdict({ ratio, band, bare = null, heard = true, got = true, clip = false, evened = false }) {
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
  return { edge, head: HEAD[band], body: [body, ...more].join(' ') };
}

// 밤 10시까지 얼마나 남았는지. 밤이면 quiet 가 참이다
export function night(d = new Date()) {
  const m = d.getHours() * 60 + d.getMinutes(), quiet = m >= 1320 || m < 360, left = 1320 - m;
  return { quiet, left: quiet ? 0 : left, text: quiet ? '' : `${left >= 60 ? `${Math.floor(left / 60)}시간 ` : ''}${left % 60 ? `${left % 60}분` : ''}`.trim(), sky: quiet || m >= 1140 || m < 390 ? 'night' : m >= 1020 || m < 450 ? 'dusk' : 'day' };
}

// 아랫집에 보낼 쪽지
export function letter({ before, ratio, mat, url }) {
  return `안녕하세요, 윗집입니다.\n${before} 바닥을 재 봤더니 제가 걸을 때보다 ${times(ratio)}배로 울렸습니다.${mat ? ` 매트를 깔면 ${times(mat)}배입니다.` : ''}\n밤 10시부터 아침 6시까지는 쓰지 않겠습니다.\n아래 주소를 열어 폰을 두시면 제가 뛰는 동안 몇 번 들리는지 세어 줍니다. 다 세면 나오는 단추로 답장을 보내 주세요.\n${url}`;
}

// 두 집 사이를 오가는 주소에 싣는 값: 기구, 내 걸음의 몇 배, 아랫집이 들은 횟수. 주소의 # 뒤에만 적으므로 서버로 가지 않는다
export const pack = ({ k, r, heard }) => [['k', k], ['r', r && times(r)], ['heard', heard]].filter(([, v]) => v !== undefined && v !== null && v !== '').map((x) => x.join('=')).join('&');
export function unpack(hash, gears) {
  const q = new URLSearchParams(String(hash).replace(/^#/, '')), k = q.get('k'), r = Number(q.get('r')), n = q.get('heard');
  return { k: gears.includes(k) ? k : null, r: r > 0 && r < 100 ? r : null, heard: /^\d{1,2}$/.test(n ?? '') ? Number(n) : null, demo: q.has('demo') };
}
// 아랫집 답장이 돌아왔을 때 하는 말
export function reply(n) {
  if (!n) return { head: '아랫집 폰에는 들리지 않았습니다.', body: '사기 전에 궁금하던 것이 풀렸습니다. 밤 10시 전에만 쓰면 됩니다. 아랫집 귀에도 안 들렸는지는 한 번 더 물어보세요.' };
  return n < 5 ? { head: '아랫집 폰에도 들립니다.', body: '매트를 깔고 한 번 더 뛰어서 이 횟수가 줄어드는지 아랫집과 같이 세어 보세요.' }
    : { head: '아랫집 폰에 그대로 들립니다.', body: '사기 전에 매트부터 깔고 다시 세어 보세요. 그래도 줄지 않으면 덜 울리는 기구를 고르는 편이 낫습니다.' };
}

export function calendar({ gear, url = '', now = new Date() }) {
  const p = (n) => String(n).padStart(2, '0'), day = `${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}`;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//kung//ko', 'BEGIN:VEVENT', `UID:kung-stop-${day}`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;TZID=Asia/Seoul:${day}T215000`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY', `SUMMARY:${gear} 멈출 시간`, ...(url ? [`DESCRIPTION:우리 집 바닥 값 보기 ${url}`, `URL:${url}`] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:10분 뒤 밤 10시', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
