# 쿵

홈트 기구를 사기 전에, 폰을 바닥에 놓고 우리 집 바닥이 얼마나 울리는지 재 보는 웹입니다.

아파트에서 러닝머신이나 덤벨을 사려는 사람이 결제 직전에 씁니다. 폰 옆에서 열 걸음 걷고, 그 기구로 할 동작을 열 번 흉내 내면 "내 걸음의 몇 배"인지 나오고, 매트를 깔고 다시 재면 얼마나 줄었는지 나옵니다. 아래에는 AI가 그 기구로 추천한 이름과, 그 답에 소음 이야기가 있었는지가 붙습니다.

## 무엇을 재나
- 폰 마이크로 들어온 소리에서 30~200Hz만 남기고, 쿵 소리의 크기를 내 걸음과 견줍니다 (`site/meter.mjs`). 처음에는 움직임 센서로 쟀지만 실제 폰에서 걸음을 잡지 못해 바꿨습니다.
- 걸음이나 운동이 너무 조용해 들리지 않으면 "적어도", "많아야"로 적습니다.
- 아랫집에서 들리는 소리(dB)는 재지 않습니다. 같은 자리에서 잰 값끼리만 견줄 수 있습니다.
- 밤, 저녁, 낮을 나누는 3dB, 10dB 선은 이 사이트가 정한 눈금이고 법 기준이 아닙니다.
- 소리는 녹음하지 않고 서버로 보내지 않습니다. 지난 결과는 그 브라우저에만 남습니다.

## 쓴 GenRank.com API
- `GET /api/v2/categories/products-sports-fitness/questions`
- `GET /api/v2/questions/{slug}/results`

답변 원문에서 추천 이름과 소음 문장 하나만 뽑아 `data/<주>.json`에 저장합니다 (`src/distill.mjs`). 하루 한 번 새 주가 나왔는지 보고, 나왔으면 전체를 다시 받아 페이지를 만듭니다. API가 멈추면 저장해 둔 지난 자료로 만듭니다.

## 돌리는 법
```
npm ci
npm test
GENRANK_API_KEY=... npm run fetch
npm run build        # dist/
```
키는 저장소 비밀값 `GENRANK_API_KEY`에만 두고 브라우저로 보내지 않습니다. 화면만 보려면 `DATA_DIR=test/sample npm run build` (지어낸 예시 자료).

## 만든 도구
코드와 문구는 Claude Code의 도움으로 만들었습니다. 그림은 직접 쓴 SVG입니다. QR은 qrcode-generator(MIT), 글꼴은 Black Han Sans와 Gowun Dodum(OFL)입니다.

데이터 출처: GenRank.com
