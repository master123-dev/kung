// 결과를 한 장으로 그린다. 첫 화면과 같은 두 층 그림에 오늘 잰 값과 기록지를 넣는다.
import { times } from './words.mjs';
import { color as C } from './design.mjs'; // src/design.mjs 를 만들 때 옆에 복사한다

const W = 1080, H = 1350;
export async function card({ m, ratio, bare, edge, band, practice, waves, top, said, site }) {
  await document.fonts.ready; const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d');
  const box = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  const text = (s, x, y, size, f, font = '"Black Han Sans"') => { g.fillStyle = f; g.font = `${size}px ${font}, sans-serif`; g.fillText(s, x, y); return g.measureText(s).width; };
  const lines = (s, x, y, size, f, max) => { g.font = `${size}px "Gowun Dodum", sans-serif`; g.fillStyle = f; let row = ''; for (const w of s.split(' ')) { if (g.measureText(`${row} ${w}`).width > max) { g.fillText(row, x, y); y += size * 1.45; row = w; } else row = row ? `${row} ${w}` : w; } g.fillText(row, x, y); return y; };
  box(0, 0, W, 420, C.wall); box(0, 420, W, 420, C.slab); box(0, 840, W, 510, C.night);
  text(`${m.gear}, ${m.act}`, 70, 120, 46, C.ink, '"Gowun Dodum"');
  const small = `${practice ? '연습 값, ' : ''}${bare ? '매트를 깔면 ' : ''}내 걸음의 ${edge}`; text(small, 70, 200, 56, C.ink);
  const w = text(times(ratio), 60, 390, 210, { night: '#2f6b3a', evening: '#8a5200', day: C.red }[band]); text('배', 80 + w, 390, 90, C.ink);
  [[waves.walk, '내 걸음 1배', '#4d5a86'], [waves.bare, `${m.did} ${times(bare ?? ratio)}배`, C.red], ...(waves.mat ? [[waves.mat, `매트 위 ${times(ratio)}배`, '#3f6b49']] : [])].forEach(([list, name, color], i, all) => {
    const h = 380 / all.length, y = 440 + i * h; box(70, y + 40, W - 140, h - 56, C.paper); text(name, 70, y + 30, 32, C.ink);
    const half = (h - 56) / 2, mid = y + 40 + half; g.beginPath(); g.moveTo(70, mid); list.forEach((v, k) => g.lineTo(70 + ((k + 0.5) * (W - 140)) / list.length, mid - (k % 2 ? 1 : -1) * Math.min(1, v / top) * (half - 4))); g.lineTo(W - 70, mid); g.strokeStyle = color; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke();
  });
  const y = lines(said, 70, 930, 40, C.moon, W - 140); text('출처: GenRank.com', 70, y + 52, 32, '#a7afcb', '"Gowun Dodum"'); text('폰을 바닥에 놓고 1분', 70, 1190, 54, C.lamp); text(site.replace(/\/$/, ''), 70, 1260, 38, C.moon, '"Gowun Dodum"'); g.textAlign = 'right'; text('쿵', W - 70, 1262, 130, C.pink);
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')); return new File([blob], 'kung.png', { type: 'image/png' });
}
