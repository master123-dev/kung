// 쿵의 생김새를 정하는 곳. 화면(src/style.css), 공유 그림(src/og.mjs), 결과 그림(site/card.mjs)이 모두 여기 값을 쓴다.
//
// 화면은 아파트를 세로로 자른 그림 한 장이다. 내리면 위층에서 아래로 내려간다.
//   위층 벽지(기구 고르기) > 콘크리트 바닥(빨간 단추와 파형) > 아래층의 밤(잰 값) > 1층 게시판(찾아낸 사실) > 우편함(이름 찾기)
// 그래서 색은 그 자리에 있는 재료에서 가져왔다. 색이 번지는 배경, 둥근 카드를 늘어놓은 격자, 이모지 아이콘은 없다.
// 번지는 빛은 아래층 스탠드 불빛 하나뿐이고, 그림은 모두 코드로 그린 SVG다.

export const color = {
  wall: '#e2bd78', // 오래된 아파트의 누런 벽지
  'wall-d': '#d6ab5f', // 벽지 무늬
  wood: '#8b6235', // 걸레받이와 창틀
  slab: '#b9b2a6', // 위층과 아래층 사이 콘크리트
  'slab-d': '#8d8679', // 콘크리트의 자갈과 모서리
  night: '#1b2340', // 불 꺼진 아래층
  'night-2': '#2b3560', // 지난번 값이 놓이는 자리
  lamp: '#ffd56a', // 아래층 스탠드 불빛. 지금 볼 숫자
  moon: '#e8e5f2', // 밤에 놓인 글자
  felt: '#2e4a3d', // 1층 게시판
  paper: '#fbf4e2', // 기록지와 쪽지
  ink: '#241f18', // 글자
  red: '#cf2e1c', // 쿵 소리와 누를 단추에만 쓴다
  pink: '#ff8a73', // 밤에 놓인 빨강
};

// 글꼴은 둘이다. 숫자와 제목은 관리사무소 안내문처럼 굵은 Black Han Sans, 읽는 글은 Gowun Dodum
export const font = {
  num: '"Black Han Sans","Apple SD Gothic Neo","Malgun Gothic",sans-serif',
  read: '"Gowun Dodum","Apple SD Gothic Neo","Malgun Gothic",sans-serif',
};

// 폰은 바닥에 있고 사람은 서서 내려다본다. 그래서 재는 동안에는 센 숫자 하나가 화면 폭의 절반을 쓴다
export const size = {
  body: '17px', // 읽는 글
  h1: 'clamp(27px,7.9vw,33px)', // 폭 320px에서도 두 줄에 들어간다
  h2: 'clamp(24px,6.4vw,30px)',
  count: 'clamp(170px,52vw,230px)', // 지금까지 센 횟수
  ratio: 'clamp(110px,33vw,150px)', // 내 걸음의 몇 배
  tap: '48px', // 단추 높이. 글 속 링크와 기구 고르는 칸은 44px
  edge: 'max(env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))',
  side: 'max(20px,var(--edge))', // 옆 여백. 눕히면 노치를 비운다
};

// 좁은 폰을 먼저 만들었다. 320px부터 한 줄로 쌓고, 넓어지거나 폰을 눕히면 바뀐다. 폭마다 잰 값은 test/phone.mjs 가 적는다
const flat = '(min-width:560px) and (max-height:500px)';
export const at = {
  two: '(min-width:700px)', // 게시판 종이가 두 장씩 나란히 붙는다
  wide: `(min-width:900px),${flat}`, // 방 그림이 글 오른쪽으로 가고, 재는 단추 옆에 설명이 붙는다
  flat, // 눕힌 폰. 낮은 화면에서도 기구 고르기부터 빨간 단추까지 한 번에 보인다
};

const vars = (o) => Object.entries(o).map(([k, v]) => `--${k}:${v}`).join(';');
export const rootCss = `:root{${vars(color)};${vars(font)};${vars(size)}}`;
// first.css, style.css 의 @media(--two), @media(--wide), @media(--flat) 을 위의 조건으로 바꾼다
export const withWidths = (css) => css.replace(/\(--(two|wide|flat)\)/g, (_, k) => at[k]);
