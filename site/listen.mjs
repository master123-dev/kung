// 아랫집 폰: 윗집이 뛰는 1분 동안 쿵 소리를 몇 번 듣는지 센다.
import { Meter } from './meter.mjs';
import { Ear, wait, micHelp, openOutside } from './ear.mjs';
import { Stage } from './stage.mjs';
import { pack, unpack, times } from './words.mjs';

const $ = (id) => document.getElementById(id), flat = $('flat'), stage = new Stage(flat);
let ear = null, on = false, heard = 0;
const show = (id, v) => { $(id).hidden = !v; };
// 윗집 쪽지로 열었으면 윗집이 잰 값이 주소에 실려 온다. 답장에는 그 값과 여기서 센 횟수를 함께 싣는다
const lines = [...document.querySelectorAll('#upstairs [data-for]')], up = unpack(location.hash, lines.map((x) => x.dataset.for));
if (up.k && up.r) { $('upstairs').hidden = false; for (const l of lines) l.hidden = l.dataset.for !== up.k; for (const b of $('upstairs').querySelectorAll('b')) b.textContent = `${times(up.r)}배`; }
const bad = (msg) => { $('note').textContent = msg; $('note').classList.toggle('bad', Boolean(msg)); };

async function start() {
  if (on) return; on = true; heard = 0; const meter = new Meter(); let away = false;
  $('note').classList.remove('bad'); $('note').textContent = '화면을 켜 두세요. 소리 크기만 재고 녹음하지 않습니다.'; show('start', false); show('back', false); show('outside', false); show('done', true); $('told').textContent = '마이크를 허용해 주세요.';
  const hide = () => { away = document.hidden || away; }; document.addEventListener('visibilitychange', hide);
  ear = new Ear((v) => { meter.push(performance.now(), v); if (meter.floor && v > meter.gate) stage.hit(v / (meter.floor * 8)); }, (s) => { $('told').textContent = s; });
  try {
    try { await ear.open(); } catch (e) { throw Object.assign(e, { say: micHelp(e) }); }
    if (!await ear.connect()) throw Object.assign(new Error('silent'), { say: `마이크에서 소리가 들어오지 않습니다. 다시 눌러 주세요. (${ear.report()})` });
    $('told').textContent = '조용한 정도를 먼저 듣습니다. 폰을 내려놓고 가만히 있어 주세요.'; await wait(3000); meter.settle();
    show('heard', true); flat.dataset.state = 'listen'; meter.begin(); ear.fresh(); const end = performance.now() + 60000;
    while (on && performance.now() < end && !away) { heard = meter.hits.length; $('heard').firstElementChild.textContent = heard; $('told').textContent = `윗집에 지금 열 번 뛰어 달라고 하세요. ${Math.ceil((end - performance.now()) / 1000)}초 남았습니다.`; await wait(200); }
    if (ear.cut) throw Object.assign(new Error('cut'), { say: '듣는 도중 마이크 소리가 끊겼습니다. 다시 눌러 주세요.' });
    $('told').textContent = `${away ? '화면이 꺼져서 여기까지만 들었습니다. ' : ''}${heard ? `이 폰은 쿵 소리를 ${heard}번 들었습니다. 윗집이 뛴 횟수와 견줘 보세요.` : '이 폰에는 쿵 소리가 들리지 않았습니다. 귀로도 안 들렸는지 함께 알려 주세요.'}`; show('back', true);
  } catch (e) { $('told').textContent = ''; show('heard', false); bad(e.say ?? `듣다가 멈췄습니다. 다시 눌러 주세요. (${e.name})`); show('outside', /KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|Line\//i.test(navigator.userAgent)); }
  document.removeEventListener('visibilitychange', hide); ear.close(); on = false; flat.dataset.state = 'idle'; show('done', false); show('start', true); $('start').textContent = '다시 듣기';
}
$('start').addEventListener('click', start);
$('done').addEventListener('click', () => { on = false; });
$('outside').addEventListener('click', () => { bad(openOutside()); });
$('back').addEventListener('click', async () => {
  const link = new URL(`${document.body.dataset.root}#${pack({ k: up.k, r: up.r, heard: Math.min(heard, 99) })}`, location.href).href;
  const text = `${heard ? `아랫집입니다. 1분 동안 쿵 소리가 ${heard}번 들렸어요.` : '아랫집입니다. 1분 동안 쿵 소리는 들리지 않았어요.'}\n이 주소를 열면 두 집에서 잰 값이 나란히 나와요.\n${link}`;
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); $('back').textContent = '복사했습니다'; } } catch { /* 닫음 */ }
});
