// 결과를 한 장으로 그린다. 첫 화면과 같은 두 층 그림에 오늘 잰 값과 기록지를 넣는다.
import { times } from './words.mjs';
import { color as C } from './design.mjs'; // src/ 의 파일은 만들 때 옆에 복사한다

const W = 1080, H = 1350;
export async function card({ m, ratio, bare, edge, band, practice, waves, top, said, site, met }) {
  await document.fonts.ready; const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d');
  const box = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  const text = (s, x, y, size, f, font = '"Black Han Sans"') => { g.fillStyle = f; g.font = `${size}px ${font}, sans-serif`; g.fillText(s, x, y); return g.measureText(s).width; };
  const lines = (s, x, y, size, f, max) => { g.font = `${size}px "Gowun Dodum", sans-serif`; g.fillStyle = f; let row = ''; for (const w of s.split(' ')) { if (g.measureText(`${row} ${w}`).width > max) { g.fillText(row, x, y); y += size * 1.45; row = w; } else row = row ? `${row} ${w}` : w; } g.fillText(row, x, y); return y; };
  const bed = met ? 640 : 840; // 콘크리트가 끝나고 아래층이 시작하는 높이
  box(0, 0, W, 420, C.wall); box(0, 420, W, bed - 420, C.slab); box(0, bed, W, H - bed, C.night);
  text(`${m.gear}, ${m.act}`, 70, 120, 46, C.ink, '"Gowun Dodum"');
  const small = `${practice ? '연습 값, ' : ''}${bare ? '매트를 깔면 ' : ''}내 걸음의 ${edge}`; text(small, 70, 200, 56, C.ink);
  const w = text(times(ratio), 60, 390, 210, { night: '#2f6b3a', evening: '#8a5200', day: C.red }[band]); text('배', 80 + w, 390, 90, C.ink);
  if (met) nails(g, met.at, bed); else [[waves.walk, '내 걸음 1배', '#4d5a86'], [waves.bare, `${m.did} ${times(bare ?? ratio)}배`, C.red], ...(waves.mat ? [[waves.mat, `매트 위 ${times(ratio)}배`, '#3f6b49']] : [])].forEach(([list, name, color], i, all) => {
    const h = 380 / all.length, y = 440 + i * h; box(70, y + 40, W - 140, h - 56, C.paper); text(name, 70, y + 30, 32, C.ink);
    const half = (h - 56) / 2, mid = y + 40 + half; g.beginPath(); g.moveTo(70, mid); list.forEach((v, k) => g.lineTo(70 + ((k + 0.5) * (W - 140)) / list.length, mid - (k % 2 ? 1 : -1) * Math.min(1, v / top) * (half - 4))); g.lineTo(W - 70, mid); g.strokeStyle = color; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke();
  });
  if (met) { text(`${met.mat ? '매트 위 ' : ''}${m.did} ${met.all}번 가운데 아랫집에`, 70, 850, 48, C.moon); const x = 78 + text(String(met.on), 62, 1010, 180, C.lamp); text('번 들렸습니다', x, 1010, 64, C.moon); if (met.was !== null) text(`매트를 깔기 전에는 ${met.was}번`, x + 6, 920, 38, C.pink); }
  const y = lines(said, 70, met ? 1080 : 930, met ? 34 : 40, C.moon, W - 140); text('출처: GenRank.com', 70, y + (met ? 42 : 52), met ? 28 : 32, '#a7afcb', '"Gowun Dodum"');
  text(met ? '폰 두 대로 1분' : '폰을 바닥에 놓고 1분', 70, met ? 1245 : 1190, met ? 48 : 54, C.lamp); text(site.replace(/\/$/, ''), 70, met ? 1300 : 1260, met ? 34 : 38, C.moon, '"Gowun Dodum"'); g.textAlign = 'right'; text('쿵', W - 70, met ? 1300 : 1262, 130, C.pink);
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')); return new File([blob], 'kung.png', { type: 'image/png' });
}
// 쿵마다 못 하나. 아랫집까지 간 것은 바닥을 뚫고 내려간다. 화면의 그림(src/through.mjs)과 같은 뜻이다
function nails(g, at, bed) {
  const dot = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, bar = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  bar(0, 420, W, 14, C.wood);
  at.forEach(({ on }, i) => { const x = 110 + (i * (W - 220)) / Math.max(1, at.length - 1); bar(x - 5, 440, 10, (on ? bed : 560) - 440, on ? C.red : C.ink); dot(x, 440, 17, on ? C.red : C.ink); if (on) { bar(x - 5, bed, 10, 100, C.pink); dot(x, bed + 100, 19, C.pink); } else bar(x - 19, 554, 38, 10, C.ink); });
}
