# 쿵

**홈트 기구를 사기 전에, 폰을 바닥에 놓고 우리 집 바닥이 얼마나 울리는지 재 보는 웹입니다.**

- 열어 보기: https://master123-dev.github.io/kung/
- 시연 영상(86초): https://www.youtube.com/watch?v=t3Zw-bLojIE
- 출처: GenRank.com

![폰 화면 네 장: 기구를 고르는 첫 화면, 열 번 뛰는 중, 내 걸음의 4배라는 결과, 이제 할 일](docs/phone-measure.png)

아파트에 사는 사람이 러닝머신이나 덤벨을 결제하기 직전에 엽니다. AI에게 물으면 "저소음"이라는 답이 돌아오지만, 아랫집에 들리는 것은 기계 소리가 아니라 발이 바닥을 치는 소리입니다.

1. 첫 화면에서 기구를 고르면 AI 답이 그 기구의 소음을 어떻게 적었는지 바로 나옵니다. 앱도 가입도 마이크도 필요 없습니다.
2. 빨간 단추를 누르고 폰을 바닥에 놓습니다. 열 걸음 걷고, 그 기구로 할 동작을 열 번 하면 "내 걸음의 몇 배"인지 1분 안에 나옵니다. 컴퓨터에서는 스페이스바로 연습하거나 QR을 찍어 폰에서 엽니다.
3. 잰 값에 맞춰 매트를 깔고 다시 재거나, 덜 울릴 만한 이름을 보거나, 아랫집에 쪽지를 보냅니다.

## 답을 하나씩 읽어서는 보이지 않던 것

GenRank.com에 쌓인 10주(2026년 10월 18일 주부터 12월 20일 주까지) 홈트 기구 답 408개를 겹쳐 보고 찾았습니다. 모두 [`src/finding.mjs`](src/finding.mjs)가 자료에서 세고, 새 주가 들어오면 다시 셉니다. 답과 출처는 [AI가 적은 소음](https://master123-dev.github.io/kung/noise/)에서 하나씩 볼 수 있습니다.

1. **조용하다는 숫자는 글 한 편에서 나왔습니다.** 실내 자전거를 8~12dB라고 적은 답은 13개입니다. AI 4종이 8주에 걸쳐 따로 적었는데 출처를 모아 보니 13개 모두 같은 블로그 글을 달고 있었습니다. 그 글을 달지 않은 답 41개에는 이런 숫자가 한 번도 없었습니다.
2. **그 숫자는 판매 사양과 다릅니다.** 답 8개가 8dB라고 적은 엑사이더 ES370이 다나와에는 45dB입니다. 이름 붙은 숫자를 다나와와 맞춰 본 제품 10개 가운데 3개가 34~45dB 달랐고 7개는 같았습니다.
3. **잰 자리가 빠졌습니다.** 이고진 U3의 20.1dB는 AI가 인용한 글에서 아래층에 전해진 소리였는데, 답에는 제품 소음으로 적혔습니다.
4. **발 충격은 잘 말하지 않습니다.** 러닝머신 답 66개가 모두 소음을 말했지만, 모터가 조용해도 발 충격은 따로라고 알린 답은 20개입니다. 그래서 쿵은 기계가 아니라 바닥을 잽니다.

![폰 화면 네 장: AI 답과 다나와의 dB를 한 자에 놓은 그림, 답 13개가 글 한 편으로 모이는 그림, 두 집 폰 두 대, 아랫집 폰이 센 횟수](docs/phone-finding.png)

AI 답의 숫자와 출처는 모두 API 응답에서 옵니다. 견줄 다나와 사양만 2026년 12월 24일에 확인해 주소와 함께 [`src/checked.json`](src/checked.json)에 적어 두었습니다.

## 잰 값에 따라 달라지는 것

| 잰 값 | 화면이 먼저 권하는 일 | AI 답에서 골라 보여 주는 이름 |
|---|---|---|
| 내 걸음의 1.4배까지 | 아랫집에 쪽지 보내 확인하기 | 이번 주 답에 나온 이름 |
| 1.4배에서 3.2배 | 매트 깔고 다시 재기 | 걷기용, 고무 소재, 10mm 이상이라고 적힌 이름 |
| 3.2배 넘게 | 매트부터 깔고 다시 재기, 그래도 크면 다른 기구 | 위와 같음 |
| 매트를 깔고 40% 넘게 줄면 | 아랫집에 쪽지 보내 확인하기 | 이번 주 답에 나온 이름 |

- 쪽지에는 [아랫집 폰](https://master123-dev.github.io/kung/listen/) 주소가 붙습니다. 아랫집이 그 주소를 열어 두면 윗집이 열 번 뛰는 동안 쿵 소리가 몇 번 들리는지 셉니다. 두 집 폰 두 대로 재는 셈입니다.
- 결과는 그림 한 장으로 보내고, 밤 10시에 멈추라는 알림을 달력에 넣을 수 있습니다.

## 다시 여는 때

- **매트를 산 뒤.** 같은 자리에서 다시 재면 맨바닥보다 몇 % 줄었는지 나옵니다.
- **운동하려는 저녁.** 첫 화면에 우리 집 값과 밤 10시까지 남은 시간이 나옵니다. 서울시가 운동기구를 쓰지 말라고 안내하는 시간(밤 10시~아침 6시)에는 재기를 말립니다.
- **GenRank.com에 새 주가 들어왔을 때.** 지난번에 다녀간 뒤 AI 답에 새로 나온 이름을 첫 화면에서 알려 줍니다.
- **아랫집과 이야기할 때.** 두 집에서 같이 열고 뛴 횟수와 들린 횟수를 놓고 이야기합니다.

지난 값은 그 폰에만 남고, 가입은 없습니다.

## 폰에서

바닥에 놓인 폰을 서서 내려다보며 씁니다. 그래서 이렇게 만들었습니다.

- 재는 동안 화면에는 센 숫자 하나가 화면 폭의 절반 크기로 나옵니다. 할 일은 말과 삐 소리로도 알려 주어 화면을 보지 않아도 됩니다.
- 재는 동안 화면이 꺼지지 않게 붙잡습니다. 전화가 오거나 다른 앱으로 넘어가면 멈춘 까닭과 다시 재는 법이 나옵니다.
- 카카오톡이나 네이버 앱 안에서 열어 마이크가 막히면 크롬이나 사파리에서 여는 단추가 나옵니다.
- 본문은 17px, 누르는 단추는 높이 44px 이상입니다. 노치와 아래 막대 자리는 비웁니다.
- 폭 320, 360, 390, 430px과 가로로 눕힌 화면에서 쪽 열 가지를 열어 옆으로 넘치는 것이 없는지 확인했습니다(12월 25일). 움직임 줄이기를 켠 폰에서는 그림이 멈춥니다.

## 주소

| 주소 | 내용 |
|---|---|
| [`/`](https://master123-dev.github.io/kung/) | 재기, 찾아낸 사실, 이름 찾기 |
| [`/run/`](https://master123-dev.github.io/kung/run/) [`/bike/`](https://master123-dev.github.io/kung/bike/) [`/dumbbell/`](https://master123-dev.github.io/kung/dumbbell/) [`/mat/`](https://master123-dev.github.io/kung/mat/) | 기구마다 |
| [`/q/{질문}/`](https://master123-dev.github.io/kung/q/sports-fitness-best-general-2/) | 질문마다. 이번 주 답이 소음을 어떻게 말했는지 |
| [`/e/{이름}/`](https://master123-dev.github.io/kung/e/%EC%97%91%EC%82%AC%EC%9D%B4%EB%8D%94-es370/) | 제품과 상표마다. AI가 적은 말, 숫자, 그 답이 단 출처 |
| [`/c/products-sports-fitness/`](https://master123-dev.github.io/kung/c/products-sports-fitness/) | 카테고리의 이름 모두 |
| [`/noise/`](https://master123-dev.github.io/kung/noise/) | AI가 적은 소음 숫자의 출처 |
| [`/listen/`](https://master123-dev.github.io/kung/listen/) | 아랫집 폰 |

![폰 화면 네 장: 질문 쪽, 제품 쪽, 카테고리 쪽, AI가 적은 소음 쪽](docs/phone-pages.png)

질문 6개, 이름 547개, 카테고리 1개가 저마다 쪽을 가집니다. 모두 정적 HTML이라 본문이 첫 응답에 들어 있고 [sitemap.xml](https://master123-dev.github.io/kung/sitemap.xml)에 실려 있습니다. 제목, 설명, 공유 그림은 561쪽이 모두 다르고, 겹치면 시험([`test/site.test.mjs`](test/site.test.mjs))이 멈춥니다. 몇 쪽만 적으면 이렇습니다.

| 쪽 | 제목 | 공유 그림 |
|---|---|---|
| `/` | 쿵: AI는 조용하다는데, 우리 집 바닥도 그럴까 | [`og/home.png`](https://master123-dev.github.io/kung/og/home.png) |
| `/bike/` | 실내 자전거 소음 8dB, 정말일까? 우리 집 바닥에서 재 보기 | [`og/pedal.png`](https://master123-dev.github.io/kung/og/pedal.png) |
| `/e/엑사이더-es370/` | 엑사이더 ES370 소음, AI는 8dB라고 적었습니다 | [`og/e-엑사이더-es370.png`](https://master123-dev.github.io/kung/og/e-%EC%97%91%EC%82%AC%EC%9D%B4%EB%8D%94-es370.png) |
| `/noise/` | AI가 적은 소음 숫자, 어디서 왔을까 | [`og/noise.png`](https://master123-dev.github.io/kung/og/noise.png) |

Lighthouse(모바일)로 잰 값은 검색 100, 접근성 100, 성능 97입니다(12월 25일).

## 자료가 비거나 늦거나 오류일 때

![폰 화면 네 장: API 오류를 알리는 첫 화면, 느린 응답, 받지 못했을 때, 찾은 결과](docs/phone-states.png)

받아 오는 쪽이 결과를 `status.json`에 적고, 화면은 그걸 읽어 맨 위에 알립니다. 어느 때든 저장해 둔 답은 보이고 바닥 재기는 됩니다. 주소 끝에 붙이면 미리 볼 수 있습니다.

| 때 | 화면에 나오는 말 | 미리 보기 |
|---|---|---|
| API 오류 | 오늘 GenRank.com에서 새 답을 받지 못했습니다(503). 저장해 둔 … | [`?state=error`](https://master123-dev.github.io/kung/?state=error) |
| 답이 빈 주 | 12월 27일 주는 답이 비어 있었습니다. 대신 … | [`?state=empty`](https://master123-dev.github.io/kung/?state=empty) |
| 새 주를 재는 중 | GenRank.com이 12월 27일 주를 재는 중입니다. | [`?state=measuring`](https://master123-dev.github.io/kung/?state=measuring) |
| 이틀 넘게 확인 못 함 | 이틀 넘게 새 답을 확인하지 못했습니다. | [`?state=stale`](https://master123-dev.github.io/kung/?state=stale) |
| 느린 응답 | 인터넷이 느려 아직 불러오는 중입니다. | [`?state=slow`](https://master123-dev.github.io/kung/?state=slow#find) 이름 찾기 |
| 끊김, 요청 실패 | 까닭과 `다시 불러오기` 단추 | [`?state=offline`](https://master123-dev.github.io/kung/?state=offline#find) 이름 찾기 |
| 찾는 이름이 없음 | 10주 동안 AI 답에 나오지 않았습니다. 다나와에서 사양 찾기 | 이름 찾기 |
| 마이크가 막힘, 끊김, 무음 | 무엇을 하면 되는지와 다시 재기 | |

일부 답만 비면 몇 개 가운데 몇 개를 뺐는지 아래에 적습니다.

## 쓴 GenRank.com API

`https://www.genrank.com/api/v2` 아래 세 경로입니다 ([`src/fetch.mjs`](src/fetch.mjs)).

- `GET /runs?language=ko` 끝난 주와 재는 중인 주
- `GET /categories/products-sports-fitness/questions?language=ko` 질문 목록
- `GET /questions/{slug}/results?language=ko&week={주}` 답, 추천 이름, 출처

받은 자료 옆에는 그 답을 볼 수 있는 GenRank.com 쪽과 측정 주를 적습니다.

| 화면의 자료 | 바로 옆에 붙는 것 |
|---|---|
| 기구마다 AI가 적은 숫자 | 그 숫자가 나온 [질문 쪽](https://www.genrank.com/ko-kr/q/sports-fitness-best-general-2), 예: 11월 8일 주 측정 |
| 겹쳐 보고 찾은 사실 | 질문 쪽, 10월 18일 주부터 12월 20일 주까지 측정 |
| 이름 한 줄, 이름마다의 쪽 | 그 이름의 [GenRank.com 쪽](https://www.genrank.com/ko-kr/e/%EC%97%91%EC%82%AC%EC%9D%B4%EB%8D%94-es370), 마지막으로 나온 주 |
| 재고 나서 나오는 이름 | 질문 쪽, 측정 주 |
| 모든 쪽 맨 아래 | [카테고리 쪽](https://www.genrank.com/ko-kr/c/products-sports-fitness), 모은 기간 |

매일 오전 10시 20분에 GitHub Actions가 주 목록을 보고, 새 주가 끝났을 때만 답을 받아 `data/{주}.json`에 저장하고 쪽을 다시 만듭니다. 답 원문은 저장하지 않고 이름, 소음 문장, dB 숫자, 숫자를 적은 답의 출처 주소만 남깁니다 ([`src/distill.mjs`](src/distill.mjs)). 분당 한도 아래로 나눠 부르고, 429와 5xx는 기다렸다 다시 부릅니다.

## 돌리는 법

```
npm ci
npm test                              # 받기부터 쪽 만들기까지 가짜 API로 시험
GENRANK_API_KEY=... npm run fetch     # data/ 에 빠진 주를 채움
npm run build                         # dist/
npm run sample                        # 키 없이, 지어낸 답으로 dist/ 만들기
```

키는 저장소 비밀값 `GENRANK_API_KEY`에만 있고 브라우저로 보내지 않습니다.

## 무엇을 재나

- 폰 마이크로 들어온 소리에서 30~200Hz만 남겨 쿵 소리의 크기를 내 걸음과 견줍니다 ([`site/ear.mjs`](site/ear.mjs), [`site/meter.mjs`](site/meter.mjs)). 처음에는 움직임 센서로 쟀지만 실제 아이폰에서 걸음을 잡지 못해 바꿨습니다.
- 아래층에서 들리는 dB를 재는 것이 아닙니다. 같은 자리에서 잰 값끼리만 견줄 수 있습니다. 폰이 듣지 못하면 "적어도", "많아야"로 적습니다.
- 말을 바꾸는 3dB, 10dB 선은 쿵이 정한 눈금이고 법 기준이 아닙니다.
- 녹음하지 않고 아무것도 서버로 보내지 않습니다. 지난 값은 그 브라우저에만 남습니다.

## 파일

| | |
|---|---|
| `src/fetch.mjs` `src/distill.mjs` | 받아서 줄이기 |
| `src/finding.mjs` | 주를 겹쳐 사실 찾기 |
| `src/build.mjs` `src/pages.mjs` `src/parts.mjs` `src/scene.mjs` `src/og.mjs` | 쪽, 그림, 공유 그림 |
| `site/app.mjs` `site/after.mjs` `site/listen.mjs` `site/find.mjs` `site/fresh.mjs` | 재기, 그다음 할 일, 아랫집 폰, 이름 찾기, 자료 상태 |

코드와 문구, 코드로 그린 SVG 그림은 Claude Code의 도움으로 만들었습니다. 이미지 생성 도구는 쓰지 않았습니다. QR은 qrcode-generator(MIT), 공유 그림은 resvg-js(MPL-2.0), 글꼴은 Black Han Sans와 Gowun Dodum(OFL)입니다.

출처: GenRank.com
