// 첫 화면에서 일어나는 일: 기구를 고르고, 바닥을 재고, 결과를 보여 준다. 그다음 할 일은 after.mjs 에 있다.
import { Meter, compare } from './meter.mjs';
import { Ear, speak, wait, micHelp, openOutside } from './ear.mjs';
import { night, times, verdict, pack, unpack, reply, paired, much } from './words.mjs';
import { match, overlap, pretend, matExample } from './pair.mjs';
import { through } from './through.mjs';
import { Duo } from './duo.mjs';
import { pin, deskRoom } from './desk.mjs';
import { Stage } from './stage.mjs';
import { After } from './after.mjs';
import { Lie } from './lie.mjs';
import { Due } from './due.mjs';

const $ = (id) => document.getElementById(id), house = $('house');
// 첫 화면을 짧게 두려고 쪽 맨 끝에 접어 둔 것(다른 기구의 글, 재고 난 뒤 화면)을 제자리에 놓는다
for (const box of $('later').content.children) $(box.dataset.to).append(...box.children);
const kit = JSON.parse($('kit').textContent), root = document.body.dataset.root, M = kit.motions;
const touch = matchMedia('(pointer: coarse)').matches;
const WALK = 13000, MOVE = { run: 12000, pedal: 13000, drop: 20000, jump: 20000 }, LEAST = 4500; // 열 번을 들으면 이보다 일찍 끝난다
const stage = new Stage(house), after = new After({ kit, root, room: () => duo.room() });
const duo = new Duo({ relay: document.body.dataset.relay, start: () => measure(), draw: (own, low, desk) => { const r = paint(own, low, { loose: 100, desk }); $('pairs').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); told.then(() => { if (!job) speak($('p-say').querySelector('strong').textContent); }); return r; } }); // 두 폰 모두 중계의 시계에 맞췄다
const lie = new Lie({ kit, root, touch, send: (b, d) => after.send(b, d), next: () => $('after').scrollIntoView({ block: 'start', behavior: 'smooth' }), measure: () => { if (touch) return measure(); $('poster').scrollIntoView({ block: 'center', behavior: 'smooth' }); $('note').textContent = '옆의 QR을 폰으로 찍으면 폰에서 이 화면이 열립니다.'; } });
let told = Promise.resolve(), motion = house.dataset.motion, mine = null, job = null, first = null, practice = false, ear = null, meter = null, unit = 0, mat = false, bareOn = null, seen = null;

const state = (s) => { house.dataset.state = s; house.dataset.act = s === 'walk' || s === 'move' ? s : 'still'; if (!practice) duo.step(s, motion); };
const live = (s) => { $('live').textContent = s; };
const show = (id, on) => { $(id).hidden = !on; if (id === 'claims') house.toggleAttribute('data-told', on); }; // 아래층에 숫자가 놓인 동안에는 이웃이 그 옆에서 잔다
const stopped = (name) => Object.assign(new Error(name), { name });
const check = () => { if (!job) throw stopped('stopped'); if (job.away) throw Object.assign(stopped('away'), { say: '화면이 꺼지거나 다른 앱으로 넘어가서 멈췄습니다. 화면을 켜 둔 채 다시 눌러 주세요.' }); };
const pause = async (ms) => { await wait(ms); check(); };
const say = async (s) => { live(s); await (practice ? wait(1700) : speak(s)); check(); };

function take(v) {
  if (!meter) return;
  meter.push(performance.now(), v);
  if (meter.floor && v > meter.gate) stage.hit(v / (unit || meter.floor * 12));
}

// 화면에 센 수를 크게 보여 주며 듣는다. 열 번을 들으면 바로 끝낸다
async function hear(ms, count) {
  meter.begin(); ear?.fresh(); const from = performance.now(); let shown = -1;
  for (;;) {
    const now = performance.now(), n = Math.min(10, meter.hits.length);
    if (count && n !== shown) { shown = n; $('count').querySelector('b').textContent = n; }
    if (now - from >= ms || (count && now - from > LEAST && meter.enough(now))) break;
    await pause(80);
  }
  if (ear && !practice && ear.cut) throw stopped('cut');
}

async function measure({ on = false, play = false } = {}) {
  if (job) return; job = {}; practice = play; mat = on; if (!mat) first = bareOn = null;
  example = null; show('follow', false);
  stage.hush(); stage.stay = false; after.close(); show('lie', false); show('go', false); show('try', false); show('outside', false); show('stop', true); show('claims', false); show('reply', false); show('pairs', false); show('out', false); show('past', false);
  $('note').classList.remove('bad'); $('note').textContent = practice ? '실제 바닥이 아니라 어떻게 재는지 보는 연습입니다.' : '화면을 켜 두세요. 소리 크기만 재고 녹음하지 않습니다.'; delete house.dataset.band;
  try { await steps(); } catch (e) { const how = ear?.report(); ear?.close(); fail(e, how); } finally { clearInterval(meter?.drill); meter = null; ear?.close(); job = null; show('stop', false); }
}

async function steps() {
  ear = null;
  if (!practice) { state('mic'); live('마이크를 허용해 주세요'); ear = new Ear(take, live); try { await ear.open(); } catch (e) { throw Object.assign(stopped('mic'), { say: micHelp(e) }); } }
  house.scrollIntoView({ block: 'start' }); state('place');
  let { walk, heard = true, count = 0, wave } = first ?? {}, feet = [];
  const act = M[motion].say;
  await say(practice ? `연습입니다. ${touch ? '그림을 두드리면' : '스페이스바가'} 발소리를 대신합니다` : walk ? `매트를 깔고, 폰은 아까 그 자리 맨바닥에 두세요. 삐 하면 ${act} 삐삐삐 하면 끝입니다.` : `폰을 맨바닥에 놓고 한 걸음 옆에 서세요. 삐 하면 열 걸음 걷고, 삐삐 하면 멈추세요. 다시 삐 하면 ${act} 삐삐삐 하면 끝입니다.`);
  for (let i = practice ? 0 : 4; i > 0; i--) { live(`폰 옆에 서세요. ${i}`); await pause(1000); }
  // 아이폰은 말하는 동안 마이크를 멈추므로, 말이 끝난 여기서 소리를 잇는다
  state('quiet'); live('잠깐 그대로 서 계세요'); meter = new Meter(); unit = walk ?? 0;
  if (practice) { let thump = 0; meter.drill = setInterval(() => { thump = Math.max(thump * 0.8, pushed); pushed = 0; take(0.001 + Math.random() * 0.0004 + thump * 0.05); }, 20); }
  else if (!await ear.connect()) throw Object.assign(stopped('silent'), { say: `마이크에서 소리가 들어오지 않습니다. 다른 앱이 마이크를 쓰고 있는지 보고 다시 눌러 주세요. (${ear.report()})` });
  await hear(2000); meter.settle();

  if (!walk) {
    ear?.beep(1); state('walk'); show('count', true); live(practice ? '열 번 두드려 걸어 보세요' : '열 걸음 걸으세요'); await pause(450);
    await hear(WALK, true); walk = meter.level(); heard = meter.heard(); count = meter.hits.length; feet = meter.times(); wave = meter.strip(); ear?.beep(2, 660);
    if (practice && !heard) throw Object.assign(stopped('idle'), { say: '두드림이 없었습니다. 스페이스바를 누르거나 그림을 두드려 보세요.' });
    unit = walk; state('rest'); live('멈추세요'); await pause(2200);
  }
  ear?.beep(1); state('move'); show('count', true); live(practice ? `이번에는 ${M[motion].did}. 더 세게 열 번` : act.replace(/\.$/, '')); await pause(450);
  await hear(MOVE[motion], true); const lv = meter.level(), got = meter.heard(), facts = { count, moves: meter.hits.length, walk, lv, floor: meter.floor }, move = meter.strip(), own = { k: motion, mat, was: mat ? bareOn : null, walk: feet, move: meter.times() }; ear?.beep(3, 990);
  if (!got && (!heard || practice)) throw Object.assign(stopped('deaf'), { say: '걸음도 운동도 폰이 듣지 못했습니다. 폰을 발에서 한 뼘 거리에 두고, 충전구가 있는 아래쪽을 발 쪽으로 돌려 다시 해 보세요.' });
  await pause(500);
  const more = { clip: ear?.loud > 6, evened: Boolean(ear?.evened) }; ear?.close(); // 마이크를 닫아야 결과를 읽어 주는 소리가 제대로 난다
  done({ heard, got, ...more, facts, wave, move, own });
}

function done({ heard, got, clip, evened, facts, wave, move, own }) {
  const c = compare(facts.lv, facts.walk), again = mat && first, bare = again ? first.ratio : null;
  if (!again) first = { walk: facts.walk, heard, count: facts.count, ratio: c.ratio, wave, bare: move };
  seen = { ...c, bare, heard, got, clip, evened }; const v = verdict(seen);
  state('done'); live(''); house.dataset.band = c.band; stage.stay = c.band !== 'night'; stage.hit(0.01); show('count', false); show('out', true); show('go', touch); $('go').textContent = '다시 재기'; show('try', practice); show('lie', true); $('deck').prepend($('lie')); $('lie').textContent = `${practice ? '연습' : '우리 집'} 소리로 천장에서 듣기`; mine = { hops: own, ratio: c.ratio, bare, wakes: c.band !== 'night', play: practice, html: ownHtml(own, c.ratio, practice) };
  $('note').textContent = practice ? '연습 값입니다. 우리 집 바닥은 폰으로 재세요.' : '같은 자리에서 잰 값끼리만 견주세요.';
  $('big').innerHTML = `<small>${practice ? '연습 값, ' : ''}${again ? '매트를 깔면 ' : ''}내 걸음의 ${v.edge}</small><b>${times(c.ratio)}</b><i>배</i>`;
  $('say').innerHTML = `<strong>${v.head}</strong>${v.body}`; $('half').textContent = practice ? '' : much(own); $('said').replaceChildren(...saidBy());
  after.open({ motion, practice, ratio: c.ratio, bare, band: c.band, edge: v.edge, facts, waves: { walk: first.wave ?? wave, bare: again ? first.bare : move, mat: again ? move : null } });
  followUp();
  let both = false;
  if (practice) paint(own, pretend(own, Math.min(1, Math.max(0, (c.ratio - 0.9) / 2.6)), !again), { made: '아랫집 폰도 같이 켰다면 이렇게 나옵니다. 아래층 값은 보기로 넣은 것입니다. ' }); else { after.hops(own); both = duo.finish(own); }
  $('out').scrollIntoView({ block: 'center', behavior: 'smooth' });
  if (!practice) told = speak(`${again ? '매트를 깔면 ' : ''}내 걸음의 ${v.edge}${times(c.ratio)}배. ${both ? '두 폰을 맞춰 봅니다.' : v.head}`);
}

// 결과 바로 아래에 AI가 이 기구에 적은 말을 그대로 놓는다. 우리 집 값과 한 화면에서 견준다
function saidBy() {
  const w = kit.words[motion]?.[0]; if (!w) return [kit.said[motion]];
  const from = document.createElement('small'); from.append('AI가 적은 말. ', w.url ? Object.assign(document.createElement('a'), { textContent: w.who, href: w.url, rel: 'noopener' }) : w.who);
  return [from, Object.assign(document.createElement('q'), { textContent: w.text }), kit.said[motion]];
}
const ownHtml = (own, r, play) => `<p class="pair"><span class="spec"><small>내 걸음</small><b>1</b><i>배</i></span><span class="ai"><small>${own.mat ? '매트 위 ' : ''}${M[own.k].did}</small><b>${times(r)}</b><i>배</i></span></p><p class="tell"><strong>${play ? '연습한 박자와 크기였습니다.' : '방금 우리 집에서 잰 박자와 크기였습니다.'}</strong> ${play ? '우리 집 바닥은 폰으로 재세요.' : much(own)}</p>`;

// 두 폰이 적은 시각을 맞춘 그림과 말. 아랫집 값이 진짜가 아니면 made 에 그렇게 적는다. 집 안의 컴퓨터가 대신했으면(desk) 아랫집 값으로 남기지 않는다
function paint(own, low, { loose, made = '', desk = false } = {}) {
  const r = match(own, low, loose), did = M[own.k].did, v = paired(r, { did, mat: own.mat, was: own.was, desk }); if (!example && !own.mat) bareOn = r.sure ? r.move.on : null;
  $('pairs').querySelector('figure').innerHTML = through(r, { did: own.mat ? `매트 위 ${did}` : did, ...(desk ? { desk, who: '이 폰', low: '컴퓨터' } : {}) }); $('p-say').innerHTML = `${made}<strong>${v.head}</strong>`; $('p-more').textContent = v.body;
  if (!made && r.sure) $('half').textContent = much(own, r.move);
  if (seen) { const w = verdict({ ...seen, both: true }); $('say').innerHTML = `<strong>${w.head}</strong>${w.body}`; } // 무엇을 할지는 아랫집 결과가 말한다
  stage.stay = r.walk.on + r.move.on > 0; stage.hit(0.01); // 아랫집까지 간 쿵이 있을 때만 이웃이 깬다
  show('pairs', true); if (!made && !desk) after.heard(own, r); return r;
}

function fail(e, how) {
  const quit = e.name === 'stopped', msg = quit ? '' : e.say ?? (e.name === 'cut' ? `재는 도중 마이크 소리가 끊겼습니다. 전화나 다른 앱 소리가 없는지 보고 다시 눌러 주세요. (${how})` : `재다가 멈췄습니다. 다시 눌러 주세요. (${e.name}: ${e.message})`);
  state('idle'); live(''); show('count', false); show('claims', true); ready(); past();
  if (quit) return;
  $('note').textContent = msg; $('note').classList.add('bad'); $('note').scrollIntoView({ block: 'center' });
  if (e.name === 'mic') { show('try', true); show('outside', /KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|Line\//i.test(navigator.userAgent)); }
  if (!practice && e.name !== 'mic') speak(`멈췄습니다. ${msg.split('(')[0]}`);
}

// 연습할 때는 스페이스바나 두드림이 발소리를 대신한다
let pushed = 0; const SOFT = { run: 1, pedal: 0.35, drop: 1.4, jump: 1.8 };
function stomp(e) {
  if (!practice || !job) return; if (e.type === 'keydown') { if (e.code !== 'Space') return; e.preventDefault(); if (e.repeat) return; }
  const s = house.dataset.state; if (s === 'walk') pushed = 0.4; if (s === 'move') pushed = SOFT[motion] * (first ? 0.55 : 1);
}
addEventListener('keydown', stomp); house.querySelector('.up').addEventListener('pointerdown', stomp);
document.addEventListener('visibilitychange', () => { if (document.hidden && job && !practice) job.away = true; });

// 받는 날. 알림에 실린 주소로 열면 다른 브라우저에서도 같은 날이 나온다
const due = new Due({ gear: (k) => M[k].thing, now: () => motion, save: (b, n) => after.save(b, n), url: ({ d, k }) => new URL(`${root}#k=${k}&got=${d}`, location.href).href });
const hello = $('mine').innerHTML;
function past() { const mine = after.past(motion); $('mine').innerHTML = mine || hello; $('past').classList.toggle('told', /새로 나온/.test(mine)); show('past', true); }
function ready() {
  mine = null; show('lie', true); $('tip').before($('lie')); $('lie').textContent = '아랫집에 누워 들어 보기'; $('tip').textContent = `누르면 ${touch ? '폰이' : '이 화면이'} 아랫집 천장이 됩니다. 소리를 켜세요.`;
  show('go', touch); show('try', !touch); $('go').textContent = '폰을 바닥에 놓고 우리 집 재기'; $('try').textContent = touch ? '두드려서 연습해 보기' : '스페이스바로 연습해 보기';
  $('note').classList.remove('bad'); $('note').textContent = !touch ? '우리 집 바닥은 QR을 폰으로 찍어서 잽니다.' : night().quiet ? '밤에는 뛰지 말고, 재는 것은 낮에 하세요.' : '1분이면 됩니다. 녹음하지 않습니다.';
}
// 아랫집이 보낸 답장 주소로 열었을 때: 재던 창이면 두 폰의 시각을 맞추고, 아니면 아랫집이 센 횟수만 보여 준다
// 같은 동작에서 바닥만 바꾼 예시다. 훈련·실측 저장 경로를 타지 않는다.
let example = null;
function followUp() {
  const demo = Boolean(example), measured = Boolean(first && seen);
  show('follow', true); $('follow').toggleAttribute('data-example', demo);
  show('compare-mat', demo); show('compare-note', demo);
  $('measure-next').textContent = measured ? (practice ? '매트 위 동작 연습하기' : '매트 깔고 다시 재기') : touch ? '내 폰으로 직접 재기' : '폰으로 잴 QR 보기';
  $('pair-next').textContent = touch ? '아랫집에 연결 주소 보내기' : '컴퓨터를 아랫집 폰으로 쓰기';
}
function drawExample(soft) {
  const { own, before, after: low } = example;
  const r = paint({ ...own, mat: soft, was: soft ? before.on : null }, soft ? low : example.base,
    { made: soft ? '매트 위 예시입니다. ' : '맨바닥 예시입니다. ' });
  $('r-up').hidden = soft || example.ratio === null;
  $('r-down').querySelector('b').textContent = r.move.on;
  $('compare-note').textContent = soft
    ? `같은 동작 ${before.all}번 중 시각이 맞은 소리 · 맨바닥 ${before.on}번 → 매트 위 ${r.move.on}번. 비교용 예시이며 매트 성능을 예측한 값이 아닙니다.`
    : '맨바닥 예시입니다. 아래층에서 감지한 8번 중 1번은 시각이 달라 뺐습니다. 두 폰의 시각이 맞아도 소음원을 단정할 수 없습니다. 내 기록에 남지 않습니다.';
  $('compare-mat').textContent = soft ? '맨바닥으로 돌아가기 · 예시' : '매트 전후 비교하기 · 예시';
  example.soft = soft;
  return r;
}
$('compare-mat').addEventListener('click', () => { if (example && !job) drawExample(!example.soft); });
$('measure-next').addEventListener('click', () => {
  if (job) return;
  if (first && seen) return measure({ on: true, play: practice });
  if (touch) return measure();
  $('poster').scrollIntoView({ block: 'center' });
  $('note').textContent = '이 QR을 폰으로 찍고 같은 기구를 골라 주세요.';
});
$('pair-next').addEventListener('click', () => {
  if (!touch) { location.assign(new URL(root + 'listen/', location.href)); return; }
  invitePhone($('pair-next'));
});
function answered() {
  const got = unpack(location.hash, Object.keys(M)); if (got.room && !job) { duo.enter(got.room, true); history.replaceState(null, '', location.pathname + location.search); }
  if (got.lie && !job) { house.querySelector(`[name=m][value=${got.lie}]`).checked = true; pick(got.lie); return lie.ready(got.lie); }
  if (got.got) { due.set(got.got, got.k ?? motion); if (got.k) { house.querySelector(`[name=m][value=${got.k}]`).checked = true; pick(got.k); } history.replaceState(null, '', location.pathname + location.search); }
  if (got.heard === null || job) return; const key = got.k ?? motion;
  const own = !got.demo && got.down && after.kept().findLast((x) => (!got.k || x.k === got.k) && overlap(x, got.down)), k = own?.k ?? key;
  house.querySelector(`[name=m][value=${k}]`).checked = true; pick(k); show('claims', false); show('reply', true);
  if (got.demo) example = matExample(key, got.r);
  const r = example ? drawExample(false) : own && paint(own, got.down), v = reply(got.heard), [up, down] = [$('r-up'), $('r-down')];
  followUp();
  show('r-up', got.r !== null); up.querySelector('b').textContent = times(got.r ?? 0); down.querySelector('small').textContent = r ? `아랫집 폰에, ${r.move.all}번 가운데` : '아랫집 폰에'; down.querySelector('b').textContent = r ? r.move.on : got.heard;
  $('r-say').innerHTML = r ? '' : `<strong>${v.head}</strong> ${v.body}`;
  if (!r) after.counted(k, { n: got.heard }); if (!got.demo) past();
  // 카카오톡 안에서 답장을 열면 재던 창의 값이 없다. 재던 브라우저로 열면 하나씩 맞춰 볼 수 있다
  if (!r && got.down) { $('r-say').append(' 재던 크롬이나 사파리로 이 주소를 열면 쿵 하나하나를 맞춰 볼 수 있습니다.'); show('outside', true); }
  stage.stay = (r ? r.move.on : got.heard) > 0; stage.hit(0.01); $('reply').scrollIntoView({ block: 'start' });
}
function pick(k, showing) {
  example = null; show('follow', false);
  show('reply', false); show('pairs', false); if (house.dataset.state === 'idle') { stage.stay = false; show('claims', true); }
  $('see-demo').hash = 'k=' + k + '&r=4&heard=8&demo';
  motion = k; house.dataset.motion = k; first = seen = null; $('tag').textContent = kit.tags[k]; $('tagl').href = kit.tagged[k].url; $('tagl').setAttribute('aria-label', kit.tagged[k].say);
  if (house.dataset.state === 'done') { stage.stay = false; state('idle'); after.close(); show('out', false); show('claims', true); ready(); }
  for (const d of document.querySelectorAll('[data-for]')) d.hidden = d.dataset.for !== k;
  past(); if (showing) stage.show(k);
}
for (const r of house.querySelectorAll('[name=m]')) r.addEventListener('change', () => { if (!job) pick(r.value, true); });
$('lie').addEventListener('click', () => lie.play(motion, mine));
$('see-demo').addEventListener('click', (e) => {
  if (job) { e.preventDefault(); return; }
  if (location.hash === e.currentTarget.hash) { e.preventDefault(); answered(); }
});
$('go').addEventListener('click', () => measure());
$('try').addEventListener('click', () => measure({ play: true }));
$('mat').addEventListener('click', () => measure({ on: true, play: practice }));
$('again').addEventListener('click', () => { pick(motion); house.scrollIntoView({ block: 'start' }); });
$('stop').addEventListener('click', () => { job = null; speechSynthesis?.cancel?.(); });
$('outside').addEventListener('click', () => { $('note').textContent = openOutside(); });

// 컴퓨터 화면의 QR. 이 창에서 아랫집 폰 쪽을 열면 QR을 찍은 폰과 바로 이어지게 방 이름을 싣는다
async function poster() { await pin($('qr'), new URL(`${location.pathname}#${pack({ room: deskRoom() })}`, location.href).href); show('poster', true); }

function invitePhone(button) {
  const url = new URL(`${root}listen/#${pack({ k: motion, room: duo.room() })}`, location.href);
  return after.send(button, { text: `안녕하세요, 윗집입니다. 괜찮으실 때 운동 소리가 아래층에 들리는지 같이 재 보고 싶어요. 이 주소를 열고 듣기 시작을 눌러 주세요. ${url.href}` });
}
// 두 집 그림: 화면에 들어오면 열 번 뛴다. 뛸 때마다 못이 박히고, 바닥을 뚫은 것만 아래층 폰이 센다
function twin(box) {
  const svg = box.querySelector('svg'), nails = [...svg.querySelectorAll('.b1')], got = [$('got'), svg.querySelector('.got')], heard = svg.dataset.heard.split(',').map(Number);
  $('invite').addEventListener('click', () => invitePhone($('invite')));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return; io.disconnect(); svg.classList.add('on'); for (const x of nails) x.classList.add('wait'); for (const x of got) x.textContent = 0; let i = 0;
    const beat = setInterval(() => { nails[i++].classList.remove('wait'); for (const x of got) x.textContent = heard.filter((n) => n <= i).length; if (i === 10) { clearInterval(beat); svg.classList.remove('on'); } }, 1050);
  }, { threshold: 0.8 }).observe(svg);
}
if ($('twin')) twin($('twin'));

// 받는 날을 적어 둔 사람에게는 첫 화면을 그 기구로 연다
if (due.seen && location.pathname.replace('index.html', '') === root) house.querySelector(`[name=m][value=${due.seen.k}]`).checked = true;
stage.clock(); ready(); pick(house.querySelector('[name=m]:checked')?.value ?? motion); setTimeout(() => { if (!job) stage.show(motion); }, 700);
// 컴퓨터에서는 바닥을 재지 않으므로, 주소 보내기 대신 이 컴퓨터를 아랫집 폰으로 쓰는 길을 낸다
if (!touch) { poster(); if ($('peek')) { Object.assign($('peek'), { textContent: '이 컴퓨터는 아랫집 폰으로 쓰기', className: 'btn' }); show('invite', false); } }
answered(); addEventListener('hashchange', answered);
