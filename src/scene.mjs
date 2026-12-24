// 아파트 두 층을 자른 그림. 위층은 나, 가운데 바닥이 떨림 기록지, 아래층은 잠든 이웃.
export const scene = `<svg id="scene" class="scene" viewBox="0 0 360 372" role="img" aria-label="위층에서 운동하면 바닥이 떨리고 아래층 등이 흔들리는 단면 그림">
<rect class="wall" x="0" y="0" width="360" height="172"/>
<path class="paper" d="M30 0V172M60 0V172M90 0V172M120 0V172M150 0V172M180 0V172M210 0V172M240 0V172M270 0V172M300 0V172M330 0V172"/>
<g class="win"><rect x="26" y="30" width="74" height="72"/><circle cx="80" cy="50" r="8"/><path d="M63 30V102M26 66H100"/></g>
<path class="skirt" d="M0 166H360"/>
<g id="gear-run" class="gear"><path d="M208 164h104l6-8H214zM304 156l8-78h-26"/></g>
<g id="gear-pedal" class="gear"><circle cx="292" cy="142" r="21"/><path d="M232 166h74M250 166l12-58m-14 0h30M262 124l30 18l-6-56h18"/></g>
<g id="gear-drop" class="gear"><path d="M250 162h34"/><rect x="238" y="150" width="14" height="17" rx="2"/><rect x="282" y="150" width="14" height="17" rx="2"/></g>
<g id="gear-jump" class="gear"><path class="thick" d="M204 167h112"/></g>
<g id="me" class="me"><circle cx="258" cy="72" r="13"/><path class="body" d="M258 86v38"/><path class="arm a1" d="M258 94l-19 17"/><path class="arm a2" d="M258 94l19 15"/><path class="leg l1" d="M258 122l-11 36"/><path class="leg l2" d="M258 122l12 36"/></g>
<g id="phone" class="phone"><rect x="150" y="160" width="40" height="6" rx="2"/><path d="M156 163h20"/></g>
<rect class="slab" x="0" y="172" width="360" height="58"/>
<path class="grit" d="M14 182h5M52 220h7M96 181h4M133 222h6M171 180h5M224 221h5M266 183h7M311 219h4M340 181h6M30 201h3M205 201h3M330 203h4"/>
<path class="zero" d="M0 201H360"/>
<polyline id="trace" class="trace" points="0,201 360,201"/>
<rect class="below" x="0" y="230" width="360" height="142"/>
<g id="lamp" class="lamp"><path d="M120 230v36"/><path class="shade" d="M102 284q2-18 18-18t18 18z"/><path class="glow" d="M102 284h36l34 88H68z"/></g>
<g class="bed"><path class="quilt" d="M196 352v-20q0-14 16-14h110q14 0 14 14v20z"/><path class="frame" d="M188 372v-24h156v24M344 372v-58"/><rect class="pillow" x="292" y="300" width="44" height="18" rx="8"/>
<circle class="head" cx="312" cy="300" r="14"/><path class="hair" d="M298 298q2-15 16-13t12 12q-12-7-28 1z"/>
<g class="shut"><path d="M303 304q3 3 6 0M315 304q3 3 6 0"/></g><g class="open"><circle cx="306" cy="303" r="2.4"/><circle cx="318" cy="303" r="2.4"/><path d="M302 297l6 1M322 297l-6 1"/></g></g>
</svg>`;
