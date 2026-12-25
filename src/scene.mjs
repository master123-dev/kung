// 아파트 두 층을 자른 그림을 이루는 조각. 사람 다리는 발이 갈 자리를 먼저 정하고 무릎 각도를 계산해 움직인다.
import { match, pretend, beat } from '../site/pair.mjs';
import { pins, say, legend } from '../site/through.mjs';

const A = 33, B = 32; // 허벅지, 종아리 길이
const deg = (r) => (r * 180) / Math.PI;
// 엉덩이를 (0,0)으로 놓고 발목이 (x,y)에 가려면 허벅지와 무릎을 몇 도 돌려야 하나. 오른쪽을 보고 서 있다
function bend(x, y) {
  const d = Math.min(Math.hypot(x, y), A + B - 0.2), to = Math.atan2(x, y);
  const hip = Math.acos((A * A + d * d - B * B) / (2 * A * d)), knee = Math.PI - Math.acos((A * A + B * B - d * d) / (2 * A * B));
  return [-deg(to + hip), deg(knee)];
}
const r1 = (n) => Math.round(n * 10) / 10;
function legs(name, path, shift = 0) {
  const n = path.length, at = (i) => bend(...path[(i + shift) % n]);
  const row = (k) => Array.from({ length: n + 1 }, (_, i) => `${r1((i / n) * 100)}%{transform:rotate(${r1(at(i % n)[k])}deg)}`).join('');
  return `@keyframes ${name}t{${row(0)}}@keyframes ${name}c{${row(1)}}`;
}
const still = (sel, p) => { const [t, c] = bend(...p); return `${sel} .t{transform:rotate(${r1(t)}deg)}${sel} .c{transform:rotate(${r1(c)}deg)}`; };

const RUN = [[23, 55], [9, 62], [-10, 62], [-27, 50], [-30, 30], [-12, 30], [12, 36], [24, 46]];
const WALK = [[17, 61], [6, 64], [-7, 64], [-18, 59], [-14, 52], [0, 53], [10, 56], [17, 59]];
const CRANK = [17, 46], TURN = Array.from({ length: 8 }, (_, i) => [CRANK[0] + 12 * Math.cos((i * Math.PI) / 4), CRANK[1] + 12 * Math.sin((i * Math.PI) / 4)]);
// 앉았다 일어날 때 발은 바닥에 붙어 있고 엉덩이가 내려간다. 뒤 숫자는 내려간 만큼
const SQUAT = [[2, 64], [2, 52], [2, 40], [2, 52]], HOP = [[2, 64], [2, 42], [2, 64], [2, 65]];
const drop = (p) => 64 - p[1];

export const motionCss = [
  legs('ra', RUN), legs('rb', RUN, 4), legs('wa', WALK), legs('wb', WALK, 4), legs('pa', TURN), legs('pb', TURN, 4), legs('sq', SQUAT), legs('hp', HOP),
  `@keyframes sqy{0%,100%{transform:translateY(0)}50%{transform:translateY(${drop(SQUAT[2])}px)}}`,
  `@keyframes hpy{0%{transform:translateY(0)}25%{transform:translateY(${drop(HOP[1])}px)}50%{transform:translateY(-2px)}72%{transform:translateY(-26px)}100%{transform:translateY(0)}}`,
  // 멈춰 있을 때의 자세
  still('.who .lf', RUN[0]), still('.who .lb', RUN[4]),
  still('[data-motion=pedal] .lf', TURN[7]), still('[data-motion=pedal] .lb', TURN[3]),
  still('[data-motion=drop] .leg', SQUAT[1]), still('[data-motion=jump] .leg', HOP[1]),
  still('.cut .leg', HOP[0]),
  '[data-motion=drop] .who{transform:translateY(12px)}[data-motion=jump] .who{transform:translateY(22px)}',
  ...[['ra', 'rb', '.52s', '[data-act=move][data-motion=run]'], ['pa', 'pb', '.8s', '[data-act=move][data-motion=pedal]'], ['wa', 'wb', '1s', '[data-act=walk]'], ['sq', 'sq', '1.5s', '[data-act=move][data-motion=drop]'], ['hp', 'hp', '1.05s', '[data-act=move][data-motion=jump]']]
    .map(([a, b, t, s]) => `${s} .lf .t{animation:${a}t ${t} linear infinite}${s} .lf .c{animation:${a}c ${t} linear infinite}${s} .lb .t{animation:${b}t ${t} linear infinite}${s} .lb .c{animation:${b}c ${t} linear infinite}`),
  '[data-act=move][data-motion=drop] .who{animation:sqy 1.5s linear infinite}[data-act=move][data-motion=jump] .who{animation:hpy 1.05s ease-in-out infinite}[data-act=walk] .who{transform:none}',
].join('\n');

const leg = (c) => `<g class="leg ${c}"><g class="t"><path class="thigh" d="M0 0V${A}"/><path class="short" d="M0 1V17"/><g transform="translate(0 ${A})"><g class="c"><path class="calf" d="M0 0V${B - 4}"/><path class="shoe" d="M-3 ${B - 2}H9"/></g></g></g></g>`;
const arm = (c) => `<g class="arm ${c}"><path d="M0 0L-9 17"/><path d="M-9 17L6 25"/></g>`;

const person = `<g class="who">${`<g class="lbw">${leg('lb')}</g>`}<g class="top"><g transform="translate(2 -40)">${arm('ab')}</g><path class="shirt" d="M0 -3L3 -38"/><path class="neck" d="M4 -44V-50"/><circle class="face" cx="6" cy="-57" r="10.500"/><path class="hair" d="M-4 -53q-5-17 9-19t13 9q-9 1-13-1-1 7-6 7z"/><g transform="translate(3 -39)">${arm('af')}</g></g>${`<g class="lfw">${leg('lf')}</g>`}</g>`;

export const room = `<svg id="room" class="room" viewBox="0 0 390 196" role="img" aria-label="폰을 바닥에 놓고 그 옆에서 운동하는 사람. 기구에는 AI가 적은 소음이 적힌 표가 달려 있다">
<g class="win"><rect class="sky" x="17" y="18" width="62" height="74"/><circle class="sun" cx="62" cy="38" r="8"/><path class="town" d="M17 92V74h11v-9h13v14h10V68h15v10h13v14z"/><path class="sash" d="M48 18V92M17 55H79M13 92H83"/><rect class="frame" x="17" y="18" width="62" height="74"/></g>
<g class="clock"><rect x="98" y="20" width="74" height="33" rx="4"/><text id="now" x="135" y="44.500" text-anchor="middle">--:--</text><path d="M98 36.500H172"/></g><text id="left" class="left" x="98" y="70">밤 10시부터 6시까지</text><text id="left2" class="left" x="98" y="85">운동기구는 쉬는 시간</text>
<path class="skirt" d="M0 191H390"/>
<g class="phone"><path class="hear" d="M112 180q8-9 16 0M106 174q14-16 28 0"/><rect x="98" y="183" width="44" height="7" rx="2.500"/><path class="lit" d="M105 186.500h22"/></g>
<g class="gear g-run"><path class="base" d="M170 187h122"/><path class="deck" d="M176 180h112"/><path class="tube" d="M284 180L302 92M302 92H280"/><path class="wheel" d="M182 187h.1M286 187h.1"/></g>
<g class="gear g-pedal"><path class="tube" d="M196 187H292M214 187L228 132M228 132L212 122M228 132L270 158M270 158L262 98M262 98l14-6"/><path class="seat" d="M200 121h24"/><circle class="fly" cx="272" cy="160" r="21"/><circle class="hub" cx="${212 + CRANK[0]}" cy="${115 + CRANK[1]}" r="4"/></g>
<g class="gear g-drop"><path class="rack" d="M262 187h44"/><path class="bell" d="M270 180h9M289 180h9"/><path class="grip" d="M279 180h10"/></g>
<g class="gear g-jump"><path class="mat" d="M168 187H292"/></g>
<g class="spot">${person}</g>
<g class="tag"><path class="string" d="M300 96Q318 92 313 107"/><path class="card" d="M306 113l8-8h68v44H306z"/><circle cx="315" cy="114" r="2.600"/><text x="349" y="122" text-anchor="middle" class="t1">AI가 적은 소음</text><text id="tag" x="345" y="142" text-anchor="middle" class="t2">?</text></g>
</svg>`;

export const trace = '<svg class="strip" viewBox="0 0 360 52" preserveAspectRatio="none" aria-hidden="true"><path class="zero" d="M0 26H360"/><polyline id="trace" class="trace" points="0,26 360,26"/></svg>';

const bed = `<g class="bed"><path class="post" d="M180 74v74M60 148v-20h122"/><path class="quilt" d="M64 128v-22q0-15 17-15h83q14 0 14 14v23z"/><path class="fold" d="M96 92v35M124 91v36"/><rect class="pillow" x="134" y="70" width="44" height="21" rx="9"/>
<circle class="face" cx="152" cy="70" r="14.500"/><path class="hair" d="M137 68q1-17 17-15t13 13q-13-7-30 2z"/>
<g class="shut"><path d="M143 74q3 3 6 0M155 74q3 3 6 0"/></g><g class="open"><circle cx="146" cy="72" r="2.500"/><circle cx="158" cy="72" r="2.500"/><path d="M142 66l7 1M162 66l-7 1M149 80h6"/></g>
<g class="zz"><text x="112" y="58">z</text><text x="122" y="44">z</text></g></g>`;

export const neighbour = `<svg id="below" class="below" viewBox="0 0 190 150" role="img" aria-label="아래층에서 자는 이웃">
<defs><linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd56a" stop-opacity=".42"/><stop offset="1" stop-color="#ffd56a" stop-opacity="0"/></linearGradient></defs><g id="lamp" class="lamp"><path class="cord" d="M34 0v24"/><path class="glow" d="M16 42h36l26 108H-10z"/><path class="shade" d="M16 42q2-18 18-18t18 18z"/></g>
${bed}</svg>`;

// 폰 두 대: 위층이 뛸 때마다 못이 하나씩 박히고, 바닥을 뚫은 것만 아래층 폰이 센다. 값은 보기로 든 것이고 화면에 그렇게 적는다
const own = { walk: beat(1.8e12, 560) }; own.move = beat(own.walk.at(-1) + 3600, 1050);
const pair = match(own, pretend(own, 0.7)), nails = pins(pair, '뛰기', { left: 26, wide: 208, gap: 22, head: 104, stop: 139, cross: 152, hit: 188, stray: 203 });
export const twinKey = legend(pair);
export const twin = `<svg class="cut thru awake" viewBox="0 0 390 284" role="img" aria-label="보기 그림. ${say(pair, '뛰기')}" data-heard="${pair.move.at.map((x, i) => (x.on ? i + 1 : 0)).filter(Boolean).join()}">
<path class="skirt" d="M0 125H390"/><path class="s1" d="M0 128H390V150H0z"/><path class="s2" d="M0 148H390V152H0z"/><path class="s3" d="M0 152H390V284H0z"/>
${nails.marks}${nails.bands.map((b, i) => `<text class="up" x="${b.x - 6}" y="78">${b.name} 10번</text><text class="lo" x="${b.x - 6}" y="250"${i ? ' id="got"' : ''}>${b.p.on}</text><text class="cry" x="${b.x - 6}" y="271">번 들림</text>`).join('')}
<path class="mat" d="M262 120H372"/><g transform="translate(314 74) scale(.72)">${person}</g>
<g class="boom"><path d="M286 158q30 20 60 0"/><path d="M272 164q44 32 88 0"/></g>
<g class="stand"><path d="M246 254h34M251 256v28M275 256v28"/><rect x="253" y="220" width="20" height="32" rx="3"/><text class="got" x="263" y="242" text-anchor="middle">7</text></g><g transform="translate(226 162) scale(.82)">${bed}</g></svg>`;
