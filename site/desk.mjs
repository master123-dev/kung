// 컴퓨터가 아랫집 폰을 대신할 때. 컴퓨터에 QR을 띄우고, 그걸 찍은 폰이 윗집이 된다. 아랫집에 부탁하기 전에 집 안에서 혼자 해 볼 수 있다.
import { newRoom } from './line.mjs';

// 이 창이 쓰는 방 이름. 첫 화면에서 만든 것을 아랫집 폰 쪽에서도 쓴다
export function deskRoom() {
  try { const kept = sessionStorage.getItem('kung-desk') ?? newRoom(); sessionStorage.setItem('kung-desk', kept); return kept; } catch { return newRoom(); }
}
// 폰이 열 주소를 QR로 붙인다
export async function pin(box, url) {
  const { default: make } = await import('./qrcode.mjs'), q = make(0, 'M'); q.addData(url); q.make();
  box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 4, scalable: true, title: '폰으로 여는 QR' }); box.dataset.to = url;
}
