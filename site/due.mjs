// 벽에 걸린 일력. 받는 날을 적으면 반품할 수 있는 동안 첫 화면이 남은 날을 세어 주고, 달력 앱에 알림을 넣는다. 적은 날은 이 폰에만 남는다.
import { due, reminders, iso, fine } from './plan.mjs';
import { read, keep } from './after.mjs';

const $ = (id) => document.getElementById(id);
export class Due {
  constructor({ gear, now, save, url }) {
    Object.assign(this, { gear, now, url }); this.seen = read('kung-due', null); const box = $('plan'), when = $('when');
    for (const b of [$('cal'), ...document.querySelectorAll('[data-cal]')]) b.addEventListener('click', () => { when.value = this.seen?.d ?? ''; this.say(); box.showModal(); });
    when.addEventListener('input', () => this.say());
    $('plan-ok').addEventListener('click', () => { if (!fine(when.value)) { this.say('받는 날을 골라 주세요.'); return when.focus(); } this.set(when.value, this.now()); box.close(); });
    $('plan-ics').addEventListener('click', () => { if (!fine(when.value)) { this.say('받는 날을 먼저 골라 주세요.'); return when.focus(); } this.set(when.value, this.now()); save(new Blob([reminders({ got: when.value, gear: gear(this.seen.k), url: url(this.seen) })], { type: 'text/calendar' }), 'kung-return.ics'); this.say('받은 날과 반품 마지막 날 하루 전, 저녁 7시에 알려 줍니다.'); });
    $('plan-no').addEventListener('click', () => { this.set(null); box.close(); }); $('plan-x').addEventListener('click', () => box.close());
    this.draw();
  }
  set(d, k) { this.seen = d ? { d, k } : null; keep('kung-due', this.seen); this.draw(); }
  say(text) { const v = $('when').value; $('plan-say').textContent = text ?? (fine(v) ? due(v, this.gear(this.now())).text : ''); }
  // 적은 날이 없으면 오늘 날짜를, 있으면 받는 날과 남은 날을 보여 준다
  draw() {
    const today = iso(), s = this.seen && due(this.seen.d, this.gear(this.seen.k), today), [, m, d] = (this.seen?.d ?? today).split('-').map(Number);
    $('cal-m').textContent = `${m}월`; $('cal-d').textContent = d; $('cal-s').textContent = s ? s.mark : '받는 날?'; $('cal').dataset.state = s?.state ?? 'none';
    $('cal').setAttribute('aria-label', `${m}월 ${d} ${s ? `${s.mark}. ${s.text} 받는 날 고치기` : '받는 날? 물건 받는 날 적어 두기'}`); $('due').hidden = !s; $('due').textContent = s?.text ?? '';
  }
}
