// 물건을 받는 날을 적어 두면, 반품할 수 있는 동안 같은 자리에서 다시 재도록 날짜를 챙긴다.
// 온라인으로 산 물건은 받은 날부터 7일 안에 반품할 수 있다(전자상거래법 17조). 첫날은 세지 않으므로 5일에 받으면 12일까지다.
export const LAW = { days: 7, url: 'https://www.easylaw.go.kr/CSA/template/hwp/csm/2985/2-3-1-1/parsed/content.view.html' };
const DAY = 86400000, at = (d) => { const [y, m, x] = d.split('-').map(Number); return Date.UTC(y, m - 1, x); };
export const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const plus = (d, n) => new Date(at(d) + n * DAY).toISOString().slice(0, 10), say = (d) => { const [, m, x] = d.split('-').map(Number); return `${m}월 ${x}일`; };
export const fine = (d) => /^\d{4}-\d\d-\d\d$/.test(d ?? '') && plus(d, 0) === d;

// 받는 날(got)과 오늘을 견준다. mark 는 벽의 달력에 적을 짧은 말, text 는 첫 화면에 띄울 한 줄
export function due(got, gear, today = iso()) {
  const since = Math.round((at(today) - at(got)) / DAY), left = LAW.days - since, last = say(plus(got, LAW.days));
  if (since < 0) return { state: 'before', left, last, mark: `D-${-since}`, text: `${gear} 받는 날까지 ${-since}일 남았습니다. 오늘 맨바닥을 재 두면 받은 날과 견줄 수 있습니다.` };
  if (left < 0) return { state: 'over', left, last, mark: '지남', text: `${gear} 받은 지 ${since}일이 지나 반품 기한이 끝났습니다. 매트를 깔고 다시 재서 얼마나 줄어드는지 보세요.` };
  return { state: 'open', left, last, mark: left ? `반품 ${left}일` : '오늘까지', text: `${since ? `${gear} 받은 지 ${since}일째입니다.` : `오늘 ${gear} 받는 날입니다.`} ${left ? `반품할 수 있는 날이 ${left}일 남았습니다(${last}까지).` : '반품할 수 있는 마지막 날입니다.'} 아랫집까지 들리는지 다시 재 보세요.` };
}

// 달력 앱에 넣을 알림 둘. 받은 날 저녁 7시와, 반품 마지막 날 하루 전 저녁 7시
export function reminders({ got, gear, url, now = new Date() }) {
  const flat = (d) => d.replaceAll('-', ''), stamp = now.toISOString().replace(/[-:]|\.\d+/g, ''), last = plus(got, LAW.days);
  const one = (id, d, title, note) => ['BEGIN:VEVENT', `UID:kung-${id}-${flat(got)}`, `DTSTAMP:${stamp}`, `DTSTART:${flat(d)}T100000Z`, 'DURATION:PT10M', `SUMMARY:${title}`, `DESCRIPTION:${note} ${url}`, `URL:${url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//kung//ko', ...one('got', got, `${gear} 놓을 자리에서 다시 재기`, '조립하기 전에 같은 자리에서 재 보세요.'), ...one('last', plus(got, LAW.days - 1), `${gear} 반품은 내일까지`, `${say(last)}까지 반품할 수 있습니다. 아랫집에 몇 번 들리는지 보고 정하세요.`), 'END:VCALENDAR'].join('\r\n');
}
