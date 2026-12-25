// 아랫집 폰: 윗집이 걷고 뛰는 동안 쿵 소리가 난 때를 적고, 윗집이 적은 시각과 맞춰 윗집이 낸 소리만 센다.
import { Meter } from './meter.mjs';
import { Ear, wait, micHelp, openOutside } from './ear.mjs';
import { Stage } from './stage.mjs';
import { Line } from './line.mjs';
import { match, overlap, tidyUp } from './pair.mjs';
import { through } from './through.mjs';
import { pack, unpack, times, paired, above } from './words.mjs';

const $ = (id) => document.getElementById(id), flat = $('flat'), stage = new Stage(flat), LONG = 90000, LONGEST = 180000;
let ear = null, on = false, drawn = false, low = { from: 0, to: 0, at: [] };
const show = (id, v) => { $(id).hidden = !v; };
// 윗집이 보낸 주소에는 기구, 윗집이 잰 값, 두 폰을 이어 줄 방 이름이 실려 온다
const lines = [...document.querySelectorAll('#upstairs [data-for]')], up = unpack(location.hash, lines.map((x) => x.dataset.for)), did = (k) => lines.find((l) => l.dataset.for === k)?.dataset.did ?? '뛰기';
if (up.k && up.r) { show('upstairs', true); for (const l of lines) l.hidden = l.dataset.for !== up.k; for (const b of $('upstairs').querySelectorAll('b')) b.textContent = `${times(up.r)}배`; }
const bad = (msg) => { $('note').textContent = msg; $('note').classList.toggle('bad', Boolean(msg)); };

const line = up.room ? new Line({ relay: document.body.dataset.relay, room: up.room, side: 'down', change: () => look() }) : null;
const shared = () => ({ from: line.common(low.from), to: line.common(low.to), at: low.at.slice(-60).map((t) => line.common(t)) }); // 두 폰이 함께 쓰는 시각으로 바꾼 값
const tell = (s) => line?.tell({ s, ...shared() });
const doing = () => (line?.near ? line.other?.s : null);
const met = () => low.from > 0 && doing() === 'done' && tidyUp(line.other).move.at(-1) > line.common(low.from); // 이번에 듣는 동안 윗집이 다 쟀다
function look() {
  if (!line) return; const s = doing();
  show('linked', true); $('linked').textContent = !line.near ? (line.on ? '윗집 화면이 닫혀 있습니다. 듣기는 그대로 되고, 다 들으면 답장으로 보낼 수 있습니다.' : '윗집과 잇는 중입니다.') : on ? above(s === 'done' && !met() ? null : s, did(line.other?.k)) : drawn ? '윗집 화면에도 같은 결과가 나왔습니다. 윗집이 매트를 깔고 다시 재면 한 번 더 들어 주세요.' : '윗집과 이어졌습니다. 듣기 시작을 누르면 윗집 화면에 알려 줍니다.';
  // 윗집이 다 쟀으면 늦게 들어온 소리까지 조금 더 듣고 멈춘다
  if (on && met()) setTimeout(() => { on = false; }, 1200);
  if (!on && s === 'done' && low.from) paint();
}
// 두 폰이 적은 시각을 맞춘다. 윗집 화면에도 같은 계산으로 같은 그림이 나온다
function paint() {
  const own = tidyUp(line.other), mine = shared(); if (!overlap(own, mine)) return false;
  const r = match(own, mine, 100), v = paired(r, { did: did(own.k), up: false, mat: own.mat, was: own.was });
  $('pairs').querySelector('figure').innerHTML = through(r, { did: own.mat ? `매트 위 ${did(own.k)}` : did(own.k), who: '윗집', low: '우리 집' }); $('p-say').innerHTML = `<strong>${v.head}</strong>`; $('p-more').textContent = v.body;
  stage.stay = r.walk.on + r.move.on > 0; stage.hit(0.01); drawn = true; show('pairs', true); show('heard', false); $('pairs').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); $('told').textContent = ''; show('back', false); return true;
}

async function start() {
  if (on) return; on = true; drawn = false; low = { from: 0, to: 0, at: [] }; const meter = new Meter(); let away = false;
  $('note').classList.remove('bad'); $('note').textContent = '화면을 켜 두세요. 소리 크기만 재고 녹음하지 않습니다.'; show('ask', false); show('start', false); show('back', false); show('pairs', false); show('outside', false); show('done', true); $('told').textContent = '마이크를 허용해 주세요.';
  const hide = () => { away = document.hidden || away; }; document.addEventListener('visibilitychange', hide);
  ear = new Ear((v) => { meter.push(performance.now(), v); if (meter.floor && v > meter.gate) stage.hit(v / (meter.floor * 8)); }, (s) => { $('told').textContent = s; });
  try {
    try { await ear.open(); } catch (e) { throw Object.assign(e, { say: micHelp(e) }); }
    if (!await ear.connect()) throw Object.assign(new Error('silent'), { say: `마이크에서 소리가 들어오지 않습니다. 다시 눌러 주세요. (${ear.report()})` });
    $('told').textContent = '조용한 정도를 먼저 듣습니다. 폰을 내려놓고 가만히 있어 주세요.'; await wait(3000); meter.settle();
    show('heard', true); flat.dataset.state = 'listen'; meter.begin(); ear.fresh(); low.from = low.to = Date.now(); const begun = performance.now(); let sent = -1; tell('listen'); look();
    for (;;) {
      const gone = performance.now() - begun, busy = ['place', 'mic', 'quiet', 'walk', 'rest', 'move'].includes(doing()); // 윗집이 재는 중이면 끝날 때까지 더 듣는다
      if (!on || away || gone > (busy ? LONGEST : LONG)) break;
      low = { ...low, to: Date.now(), at: meter.times() }; if (low.at.length !== sent) { sent = low.at.length; $('heard').firstElementChild.textContent = sent; tell('listen'); }
      $('told').textContent = met() ? '' : busy ? '윗집이 끝내면 두 폰의 시각을 맞춥니다.' : `윗집에 지금 재 달라고 하세요. ${Math.ceil((LONG - gone) / 1000)}초 남았습니다.`; await wait(150);
    }
    low = { ...low, to: Date.now(), at: meter.times() }; if (ear.cut) throw Object.assign(new Error('cut'), { say: '듣는 도중 마이크 소리가 끊겼습니다. 다시 눌러 주세요.' });
    on = false; tell('done'); const n = low.at.length;
    if (!(doing() === 'done' && paint())) { $('told').textContent = `${away ? '화면이 꺼져서 여기까지만 들었습니다. ' : ''}${n ? `이 폰은 쿵 소리를 ${n}번 들었습니다. 답장을 보내면 윗집 화면에서 윗집이 낸 소리만 골라 셉니다.` : '이 폰에는 쿵 소리가 들리지 않았습니다. 귀로도 안 들렸는지 함께 알려 주세요.'}`; show('back', true); }
  } catch (e) { on = false; line?.tell({ s: 'open' }); $('told').textContent = ''; show('heard', false); bad(e.say ?? `듣다가 멈췄습니다. 다시 눌러 주세요. (${e.name})`); show('outside', /KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|Line\//i.test(navigator.userAgent)); }
  document.removeEventListener('visibilitychange', hide); ear.close(); on = false; flat.dataset.state = 'idle'; show('done', false); show('start', true); $('start').textContent = '다시 듣기'; look();
}
line?.tell({ s: 'open' }); look();
$('start').addEventListener('click', start);
$('done').addEventListener('click', () => { on = false; });
$('outside').addEventListener('click', () => { bad(openOutside()); });
$('back').addEventListener('click', async () => {
  const n = Math.min(low.at.length, 99), link = new URL(`${document.body.dataset.root}#${pack({ k: up.k, r: up.r, heard: n, down: low })}`, location.href).href;
  const text = `${n ? `아랫집입니다. 쿵 소리가 ${n}번 들렸어요.` : '아랫집입니다. 쿵 소리는 들리지 않았어요.'}\n재던 폰에서 이 주소를 열면 두 폰이 적은 시각을 맞춰 줘요.\n${link}`;
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); $('back').textContent = '복사했습니다'; } } catch { /* 닫음 */ }
});
