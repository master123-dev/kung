// 두 집에서 맞춘 쿵을 그린다. 위는 윗집, 가운데는 콘크리트 바닥, 아래는 아랫집이다.
// 쿵마다 못이 하나씩 박힌다. 아랫집 폰도 들었으면 바닥을 뚫고 내려가고, 아니면 바닥에서 멎는다. 동그라미는 윗집이 쿵 한 때와 맞지 않는 다른 소리다.
const n1 = (n) => Math.round(n * 10) / 10;

// g: 왼쪽 끝, 폭, 두 묶음 사이, 그리고 위에서부터 못 머리, 멎는 곳, 바닥 아래, 아래층 끝, 다른 소리가 놓이는 높이
export function pins(r, did, g) {
  const rows = [['걷기', r.walk], [did, r.move]].filter(([, p]) => p.all), len = rows.map(([, p]) => Math.max(1500, p.at.at(-1).t - p.at[0].t)), sum = len.reduce((a, b) => a + b, 0), wide = g.wide - g.gap * (rows.length - 1);
  // 두 묶음은 걸린 시간만큼 폭을 나눠 갖되, 글자가 들어갈 만큼은 준다
  const part = len.map((l) => Math.max(0.42, Math.min(0.58, l / sum))), full = part.reduce((a, b) => a + b, 0); let left = g.left;
  const bands = rows.map(([name, p], i) => { const b = { name, p, x: left, w: (part[i] / full) * wide, from: p.at[0].t, len: len[i] }; left += b.w + g.gap; return b; });
  const at = (b, t) => n1(b.x + ((t - b.from) / b.len) * b.w);
  const marks = bands.map((b, k) => b.p.at.map(({ t, on }, i) => { const x = at(b, t); return `<g class="pin ${on ? 'on' : 'off'} b${bands.length - k}" style="--i:${i + k * 10}"><circle cx="${x}" cy="${g.head}" r="4"/>${on ? `<path class="a" d="M${x} ${g.head}V${g.cross}"/><path class="b" d="M${x} ${g.cross}V${g.hit}"/><circle class="hit" cx="${x}" cy="${g.hit}" r="4.500"/>` : `<path class="a" d="M${x} ${g.head}V${g.stop}"/><path class="cap" d="M${x - 4} ${g.stop}h8"/>`}</g>`; }).join('')).join('');
  // 다른 소리: 묶음 안이면 그 시각에, 묶음 앞뒤면 양쪽 끝에 몰아 그린다
  const end = bands.length ? bands.at(-1).from + bands.at(-1).len : 0, rest = bands.length ? r.other.map((t, i) => { const b = bands.find((v) => t >= v.from - 300 && t <= v.from + v.len + 300), x = b ? at(b, t) : t < bands[0].from ? g.left - 30 + (i % 3) * 9 : t > end ? g.left + g.wide + 24 - (i % 3) * 9 : n1(bands[1].x - g.gap / 2); return `<circle class="else" cx="${Math.max(6, x)}" cy="${g.stray}" r="4"/>`; }).join('') : '';
  return { bands, marks: marks + rest };
}
// desk 는 집 안의 컴퓨터가 아랫집 폰을 대신했는지
export const say = (r, did, desk = false) => `${[['걷기', r.walk], [did, r.move]].filter(([, p]) => p.all).map(([name, p]) => `${name} ${p.all}번 가운데 ${p.on}번이 ${desk ? '컴퓨터' : '아랫집 폰'}에 들렸다`).join('. ')}${r.other.length ? `. 때가 맞지 않는 소리 ${r.other.length}번은 뺐다` : ''}`;
export const legend = (r, desk = false) => `<span class="k4">${desk ? '컴퓨터' : '아래층'}까지 간 쿵</span> <span class="k5">${desk ? '가다가' : '바닥에서'} 멎은 쿵</span>${r.other.length ? ' <span class="k6">때가 맞지 않아 뺀 소리</span>' : ''}`;

export function through(r, { did, who = '우리 집', low = '아랫집', desk = false }) {
  const { bands, marks } = pins(r, did, { left: 30, wide: 300, gap: 26, head: 46, stop: 75, cross: 94, hit: 132, stray: 148 });
  const words = bands.map((b) => `<text class="up" x="${n1(b.x - 5)}" y="24">${b.name} ${b.p.all}번</text><text class="lo" x="${n1(b.x - 5)}" y="190">${b.p.on}<tspan>번 들림</tspan></text>`).join('');
  return `<svg class="thru" viewBox="0 0 360 202" role="img" aria-label="${say(r, did, desk)}"><path class="w" d="M0 0H360V64H0z"/><path class="s" d="M0 64H360V92H0z"/><path class="e" d="M0 90H360V94H0z"/>${marks}${words}<text class="up end" x="352" y="24">${who}</text><text class="end" x="352" y="190">${low}</text></svg><figcaption>${legend(r, desk)}</figcaption>`;
}
