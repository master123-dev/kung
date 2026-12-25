// 첫 화면에서 일어나는 일: 기구를 고르고, 바닥을 재고, 결과를 보여 준다. 그다음 할 일은 after.mjs 에 있다.
import { Meter, compare } from './meter.mjs';
import { Ear, speak, wait, micHelp, openOutside } from './ear.mjs';
import { night, times, verdict, unpack, reply } from './words.mjs';
import { Stage } from './stage.mjs';
import { After } from './after.mjs';

const $ = (id) => document.getElementById(id), house = $('house');
const kit = JSON.parse($('kit').textContent), root = document.body.dataset.root, M = kit.motions;
const touch = matchMedia('(pointer: coarse)').matches;
const WALK = 13000, MOVE = { run: 12000, pedal: 13000, drop: 20000, jump: 20000 }, LEAST = 4500; // 열 번을 들으면 이보다 일찍 끝난다
const stage = new Stage(house), after = new After({ kit, root });
let motion = house.dataset.motion, job = null, first = null, practice = false, ear = null, meter = null, unit = 0;

const state = (s) => { house.dataset.state = s; house.dataset.act = s === 'walk' || s === 'move' ? s : 'still'; };
const live = (s) => { $('live').textContent = s; };
const show = (id, on) => { $(id).hidden = !on; };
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
    if (count && n !== shown) { shown = n; $('count').firstElementChild.textContent = n; }
    if (now - from >= ms || (count && now - from > LEAST && meter.enough(now))) break;
    await pause(80);
  }
  if (ear && !practice && ear.cut) throw stopped('cut');
}

async function measure({ mat = false, play = false } = {}) {
  if (job) return; job = {}; practice = play; if (!mat) first = null;
  stage.hush(); stage.stay = false; after.close(); show('go', false); show('try', false); show('outside', false); show('stop', true); show('claims', false); show('reply', false); show('out', false); show('past', false);
  $('note').classList.remove('bad'); $('note').textContent = practice ? '실제 바닥이 아니라 어떻게 재는지 보는 연습입니다.' : '화면을 켜 두세요. 소리 크기만 재고 녹음하지 않습니다.'; delete house.dataset.band;
  try { await steps(mat); } catch (e) { const how = ear?.report(); ear?.close(); fail(e, how); } finally { clearInterval(meter?.fake); meter = null; ear?.close(); job = null; show('stop', false); }
}

async function steps(mat) {
  ear = null;
  if (!practice) { state('mic'); live('마이크를 허용해 주세요'); ear = new Ear(take, live); try { await ear.open(); } catch (e) { throw Object.assign(stopped('mic'), { say: micHelp(e) }); } }
  house.scrollIntoView({ block: 'start' }); state('place');
  let { walk, heard = true, count = 0, wave } = first ?? {};
  const act = M[motion].say;
  await say(practice ? `연습입니다. ${touch ? '그림을 두드리면' : '스페이스바가'} 발소리를 대신합니다` : walk ? `매트를 깔고, 폰은 아까 그 자리 맨바닥에 두세요. 삐 하면 ${act} 삐삐삐 하면 끝입니다.` : `폰을 맨바닥에 놓고 한 걸음 옆에 서세요. 삐 하면 열 걸음 걷고, 삐삐 하면 멈추세요. 다시 삐 하면 ${act} 삐삐삐 하면 끝입니다.`);
  for (let i = practice ? 0 : 4; i > 0; i--) { live(`폰 옆에 서세요. ${i}`); await pause(1000); }
  // 아이폰은 말하는 동안 마이크를 멈추므로, 말이 끝난 여기서 소리를 잇는다
  state('quiet'); live('잠깐 그대로 서 계세요'); meter = new Meter(); unit = walk ?? 0;
  if (practice) { let thump = 0; meter.fake = setInterval(() => { thump = Math.max(thump * 0.8, pushed); pushed = 0; take(0.001 + Math.random() * 0.0004 + thump * 0.05); }, 20); }
  else if (!await ear.connect()) throw Object.assign(stopped('silent'), { say: `마이크에서 소리가 들어오지 않습니다. 다른 앱이 마이크를 쓰고 있는지 보고 다시 눌러 주세요. (${ear.report()})` });
  await hear(2000); meter.settle();

  if (!walk) {
    ear?.beep(1); state('walk'); show('count', true); live(practice ? '열 번 두드려 걸어 보세요' : '열 걸음 걸으세요'); await pause(450);
    await hear(WALK, true); walk = meter.level(); heard = meter.heard(); count = meter.hits.length; wave = meter.strip(); ear?.beep(2, 660);
    if (practice && !heard) throw Object.assign(stopped('idle'), { say: '두드림이 없었습니다. 스페이스바를 누르거나 그림을 두드려 보세요.' });
    unit = walk; state('rest'); live('멈추세요'); await pause(2200);
  }
  ear?.beep(1); state('move'); show('count', true); live(practice ? `이번에는 ${M[motion].did}. 더 세게 열 번` : act.replace(/\.$/, '')); await pause(450);
  await hear(MOVE[motion], true); const lv = meter.level(), got = meter.heard(), facts = { count, moves: meter.hits.length, walk, lv, floor: meter.floor }, move = meter.strip(); ear?.beep(3, 990);
  if (!got && (!heard || practice)) throw Object.assign(stopped('deaf'), { say: '걸음도 운동도 폰이 듣지 못했습니다. 폰을 발에서 한 뼘 거리에 두고, 충전구가 있는 아래쪽을 발 쪽으로 돌려 다시 해 보세요.' });
  await pause(500);
  const more = { clip: ear?.loud > 6, evened: Boolean(ear?.evened) }; ear?.close(); // 마이크를 닫아야 결과를 읽어 주는 소리가 제대로 난다
  done({ mat, heard, got, ...more, facts, wave, move });
}

function done({ mat, heard, got, clip, evened, facts, wave, move }) {
  const c = compare(facts.lv, facts.walk), again = mat && first, bare = again ? first.ratio : null;
  if (!again) first = { walk: facts.walk, heard, count: facts.count, ratio: c.ratio, wave, bare: move };
  const v = verdict({ ...c, bare, heard, got, clip, evened });
  state('done'); live(''); house.dataset.band = c.band; stage.stay = c.band !== 'night'; stage.hit(0.01); show('count', false); show('out', true); show('go', touch); $('go').textContent = '다시 재기'; show('try', practice);
  $('note').textContent = practice ? '연습 값입니다. 우리 집 바닥은 폰으로 재세요.' : '같은 자리에서 잰 값끼리만 견주세요.';
  $('big').innerHTML = `<small>${practice ? '연습 값, ' : ''}${again ? '매트를 깔면 ' : ''}내 걸음의 ${v.edge}</small><b>${times(c.ratio)}</b><i>배</i>`;
  $('say').innerHTML = `<strong>${v.head}</strong>${v.body}`; $('said').textContent = kit.said[motion];
  after.open({ motion, practice, ratio: c.ratio, bare, band: c.band, edge: v.edge, facts, waves: { walk: first.wave ?? wave, bare: again ? first.bare : move, mat: again ? move : null } });
  $('out').scrollIntoView({ block: 'center', behavior: 'smooth' });
  if (!practice) speak(`${again ? '매트를 깔면 ' : ''}내 걸음의 ${v.edge}${times(c.ratio)}배. ${v.head}`);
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

const hello = $('mine').innerHTML;
function past() { const mine = after.past(motion); $('mine').innerHTML = mine || hello; $('past').classList.toggle('told', /새로 나온/.test(mine)); show('past', true); }
function ready() {
  show('go', touch); show('try', !touch); $('go').textContent = '폰을 바닥에 놓고 재기'; $('try').textContent = touch ? '두드려서 연습해 보기' : '스페이스바로 연습해 보기';
  $('note').classList.remove('bad'); $('note').textContent = touch ? (night().quiet ? '지금은 밤이라 뛰면 아랫집에 들립니다. 낮에 재세요. 녹음하지 않습니다.' : '1분 안에 끝납니다. 소리 크기만 재고 녹음하지 않습니다.') : '바닥은 폰으로 잽니다. 벽에 붙은 QR을 찍으면 폰에서 이 화면이 열립니다.';
}
// 아랫집이 보낸 답장 주소로 열었을 때: 두 집에서 잰 값을 나란히 놓고 다음 할 일을 말한다
function answered() {
  const got = unpack(location.hash, Object.keys(M)); if (got.heard === null || job) return;
  if (got.k) { house.querySelector(`[name=m][value=${got.k}]`).checked = true; pick(got.k); }
  const { head, body } = reply(got.heard); show('r-up', got.r !== null); $('r-up').querySelector('b').textContent = times(got.r ?? 0); $('r-down').querySelector('b').textContent = got.heard;
  $('r-say').innerHTML = `${got.demo ? '보기로 든 답장입니다. ' : ''}<strong>${head}</strong> ${body}`; show('claims', false); show('reply', true); if (!got.demo) { after.heard(motion, got.heard); past(); }
  stage.stay = got.heard > 0; stage.hit(0.01); $('reply').scrollIntoView({ block: 'center' });
}
function pick(k, showing) {
  show('reply', false); if (house.dataset.state === 'idle') { stage.stay = false; show('claims', true); }
  motion = k; house.dataset.motion = k; first = null; $('tag').textContent = kit.tags[k];
  if (house.dataset.state === 'done') { stage.stay = false; state('idle'); after.close(); show('out', false); show('claims', true); ready(); }
  for (const d of document.querySelectorAll('[data-for]')) d.hidden = d.dataset.for !== k;
  past(); if (showing) stage.show(k);
}
for (const r of house.querySelectorAll('[name=m]')) r.addEventListener('change', () => { if (!job) pick(r.value, true); });
$('go').addEventListener('click', () => measure());
$('try').addEventListener('click', () => measure({ play: true }));
$('mat').addEventListener('click', () => measure({ mat: true, play: practice }));
$('again').addEventListener('click', () => { pick(motion); house.scrollIntoView({ block: 'start' }); });
$('stop').addEventListener('click', () => { job = null; speechSynthesis?.cancel?.(); });
$('outside').addEventListener('click', () => { $('note').textContent = openOutside(); });

async function poster() {
  const { default: make } = await import('./qrcode.mjs'), q = make(0, 'M'); q.addData(location.href.split('#')[0]); q.make();
  $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 4, scalable: true, title: '폰으로 여는 QR' }); show('poster', true);
}

// 두 집 그림: 화면에 들어오면 열 번 뛰고, 아래층 폰이 센다
function twin(box) {
  const hop = box.querySelector('.hop'), got = box.querySelectorAll('.got'), heard = [1, 2, 4, 5, 7, 8, 10];
  $('invite').addEventListener('click', () => after.send($('invite'), { text: `윗집이 열 번 뛰는 동안 이 주소를 열어 두면 쿵 소리가 몇 번 들리는지 셉니다. ${new URL(`${root}listen/`, location.href).href}` }));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return; io.disconnect(); box.classList.add('on'); let i = 0; const put = (up, low) => { hop.textContent = up; for (const x of got) x.textContent = low; }; put(0, 0);
    const beat = setInterval(() => { i++; put(i, heard.filter((x) => x <= i).length); if (i === 10) { clearInterval(beat); box.classList.remove('on'); } }, 1050);
  }, { threshold: 0.8 }).observe(box.querySelector('svg'));
}
if ($('twin')) twin($('twin'));

stage.clock(); ready(); pick(house.querySelector('[name=m]:checked')?.value ?? motion); setTimeout(() => { if (!job) stage.show(motion); }, 700);
if (!touch) poster();
answered(); addEventListener('hashchange', answered);
