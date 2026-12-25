# 쿵

**홈트 기구를 사기 전에, 폰을 바닥에 놓고 우리 집 바닥이 얼마나 울리는지 재 보는 웹입니다.** 아파트에 사는 사람이 러닝머신이나 실내 자전거를 결제하기 직전에 엽니다. 폰 마이크로 내 걸음과 운동 동작의 쿵 소리를 견주고, 아랫집 폰이 그 소리를 몇 번 들었는지 세어 두 집에서 잰 값을 한 화면에 나란히 놓습니다.

[열어 보기](https://master123-dev.github.io/kung/) | [두 집에서 잰 값이 나온 화면](https://master123-dev.github.io/kung/#k=run&r=4&heard=7&demo) | [시연 영상 86초](https://www.youtube.com/watch?v=t3Zw-bLojIE) | 출처: GenRank.com

1. 기구를 고르면 GenRank.com이 모은 AI 답이 그 소음을 어떻게 적었는지 바로 나옵니다. 가입도 마이크도 필요 없습니다.
2. 빨간 단추를 누르고 폰을 바닥에 놓습니다. 열 걸음 걷고, 그 기구로 할 동작을 맨몸으로 열 번 하면 "내 걸음의 몇 배"인지 1분 안에 나옵니다. 컴퓨터에서는 스페이스바로 연습합니다.
3. 아랫집에 쪽지를 보냅니다. 아랫집이 그 주소를 열면 폰이 쿵 소리를 세고, 답장을 누르면 그 횟수가 윗집 화면으로 돌아옵니다.

## 돌리는 법

```
npm ci
npm test              # 받기부터 쪽 만들기까지 가짜 API로 시험
npm run sample        # 키 없이, 지어낸 답으로 dist/ 만들기
GENRANK_API_KEY=... npm run fetch && npm run build    # 진짜 답으로 dist/ 만들기
```

## 쓴 GenRank.com API

[`src/fetch.mjs`](src/fetch.mjs)가 `https://www.genrank.com/api/v2` 아래 세 경로를 부릅니다. 화면의 AI 숫자, 이름, 출처는 모두 여기서 받은 답으로 만듭니다.

- `GET /runs?language=ko` 끝난 주와 재는 중인 주
- `GET /categories/products-sports-fitness/questions?language=ko` 질문 목록
- `GET /questions/{slug}/results?language=ko&week={주}` 답, 추천 이름, 출처

GitHub Actions([`site.yml`](.github/workflows/site.yml), `cron: '20 1 * * *'`)가 매일 오전 10시 20분에 보고, 새 주가 끝났으면 받아서 `data/{주}.json`에 저장하고 쪽을 다시 만듭니다. 키는 저장소 비밀값에만 있습니다.

## 비거나 늦거나 오류일 때

까닭을 화면에 적습니다([`src/state.mjs`](src/state.mjs)). 저장해 둔 답과 바닥 재기는 그대로 됩니다.

- API 오류: "오늘 GenRank.com에서 새 답을 받지 못했습니다(503)." [미리 보기](https://master123-dev.github.io/kung/?state=error)
- 답이 빈 주: "12월 27일 주는 답이 비어 있었습니다. 대신…" [미리 보기](https://master123-dev.github.io/kung/?state=empty)
- 느린 응답: "인터넷이 느려 아직 불러오는 중입니다." 끊기면 까닭과 `다시 불러오기` 단추

## 생김새

아파트를 세로로 자른 그림 한 장입니다. 정보도 그 순서로 놓았습니다. 위층에서 기구를 고르고, 콘크리트 바닥에서 재고, 아래층에서 결과를 읽습니다. 색은 벽지, 콘크리트, 밤, 스탠드 불빛처럼 그 자리의 재료에서 가져왔고 빨강은 쿵 소리와 누를 단추에만 씁니다. 색이 번지는 배경, 이모지 아이콘, 카드 격자는 없습니다. 색, 글꼴, 크기와 정한 까닭은 [`src/design.mjs`](src/design.mjs), 폭마다 놓는 자리는 [`src/first.css`](src/first.css)에 있고 둘 다 첫 HTML의 `<style>`에 들어갑니다.

폰은 바닥에 있고 사람은 서서 내려다봅니다. 그래서 단추는 화면 폭 전체, 재는 동안 센 숫자는 화면 폭의 절반이고, 할 일은 말과 삐 소리로도 알려 줍니다. 쪽 8가지를 열어 잰 값입니다([`test/phone.mjs`](test/phone.mjs), 12월 25일).

| 화면 | 제목 | 빨간 단추가 끝나는 곳 | 놓이는 모양 |
|---|---|---|---|
| 작은 폰 320×568 | 27px | 484px | 위에서 아래로 |
| 360×800, 390×844, 430×932 | 28, 31, 33px | 508, 529, 554px | 위에서 아래로 |
| 눕힌 폰 844×390 | 30px | 316px | 글 옆에 방 그림 |
| 태블릿 768×1024 | 33px | 701px | 위에서 아래로 |
| 노트북 1280×800 | 47px | 572px | 글 옆에 방 그림 |

모든 화면에서 빨간 단추가 첫 화면 안에 있고 옆으로 넘침은 0px입니다. 읽는 글은 17px, 가장 작은 글자는 13px, 누르는 것은 높이 44px 이상입니다.

![폰 화면 네 장: 기구를 고르는 첫 화면, 열 번 뛰는 중, 내 걸음의 4배라는 결과, 아랫집 답장이 돌아와 두 집에서 잰 값이 나란히 놓인 화면](docs/phone-measure.png)

## 답을 하나씩 읽어서는 보이지 않던 것

10주 치 홈트 기구 답 408개에서 소음 숫자와 그 답이 단 출처를 짝지어 찾았습니다([`src/finding.mjs`](src/finding.mjs)). 답과 출처는 [AI가 적은 소음](https://master123-dev.github.io/kung/noise/)에서 하나씩 볼 수 있습니다.

- 실내 자전거를 8~12dB라고 적은 답 13개가 모두 같은 블로그 글 한 편을 출처로 달았습니다. 그 글을 달지 않은 답 41개에는 그런 숫자가 없었습니다.
- 러닝머신 답 66개가 모두 소음을 말했지만, 모터가 조용해도 발 충격은 따로라고 알린 답은 20개입니다. 그래서 쿵은 기계가 아니라 바닥을 잽니다.
- 답 8개가 8dB라고 적은 엑사이더 ES370은 다나와에 45dB로 올라와 있습니다. 이고진 U3의 20.1dB는 AI가 인용한 글에서 아래층에 전해진 소리였는데, 답에는 어디서 쟀는지가 빠졌습니다.

![폰 화면 네 장: 답 13개가 블로그 글 한 편으로 모이는 그림, AI 답과 다나와의 dB를 한 자에 놓은 그림, 쪽지를 연 아랫집 폰, 아랫집 폰이 센 횟수](docs/phone-finding.png)

## 소음 숫자를 맞춰 보는 서비스와 다른 점

| | 제품 소음을 맞춰 보는 서비스 | 쿵 |
|---|---|---|
| 넣는 것 | 제품 이름 | 내 발소리 열 번 |
| 나오는 것 | 그 제품이 몇 dB인지 | 내 걸음의 몇 배인지, 아랫집 폰에 몇 번 들렸는지 |
| 같은 제품이면 | 누가 봐도 같은 값 | 집과 사람마다 다른 값 |
| 그다음 | 살지 말지 | 매트 깔고 다시 재기, 아랫집과 쪽지와 답장 주고받기 |

## 재는 값이 맞는지

크기를 아는 쿵 소리를 진짜 브라우저의 마이크 자리에 넣고 화면에 나온 배수를 읽었습니다([`test/thump.mjs`](test/thump.mjs), 12월 25일, 44번).

| 넣은 소리 | 화면에 나온 값 |
|---|---|
| 걸음과 같은 크기 | 1, 1, 1, 1.1, 1.1배 |
| 1.5배 | 1.4, 1.5, 1.5, 1.6, 1.6배 |
| 2배 | 1.9, 2, 2.1, 2.1, 2.2배 |
| 3배 | 2.8, 2.9, 2.9, 3.2, 3.3배 |
| 5배 | 4.5, 4.5, 4.6, 4.8, 5.2배 |
| 10배 | 8.9, 9.3, 9.9, 10, 11배 |
| 매트로 60% 줄임 | 60, 62, 64% 줄었다고 나옴 |
| 매트로 50% 줄임 | 45, 48, 55% 줄었다고 나옴 |
| 걸음이 묻힐 만큼 시끄러운 방에서 2배, 5배, 20배 | 적어도 1.4~1.5배, 3.4~3.9배, 3.1배 |

방이 시끄러워 걸음을 못 들으면 "적어도"를 붙였고, 그 값이 넣은 배수를 넘은 적은 없습니다. **폰 마이크와 집 바닥에서 생기는 차이는 이 시험에 들어 있지 않습니다.** 그래서 같은 자리에서 잰 값끼리만 견줍니다.

## 잰 값에 따라 달라지는 것

| 잰 값 | 화면이 먼저 권하는 일 | AI 답에서 골라 보여 주는 이름 |
|---|---|---|
| 내 걸음의 1.4배까지 | 아랫집에 쪽지 보내 확인하기 | 이번 주 답에 나온 이름 |
| 1.4배에서 3.2배 | 매트 깔고 다시 재기 | 걷기용, 고무 소재, 10mm 이상이라고 적힌 이름 |
| 3.2배 넘게 | 매트부터 깔고 다시 재기, 그래도 크면 다른 기구 | 위와 같음 |
| 매트를 깔고 40% 넘게 줄면 | 아랫집에 쪽지 보내 확인하기 | 이번 주 답에 나온 이름 |

아랫집 답장에 적힌 횟수에 따라서도 할 일이 바뀝니다. 0번이면 밤 10시 전에만 쓰라고, 1~4번이면 매트를 깔고 아랫집과 같이 다시 세어 보라고, 5번 이상이면 줄지 않을 때 덜 울리는 기구를 고르라고 합니다.

- 두 집 사이를 오가는 것은 주소 하나입니다. 쪽지 주소에는 윗집이 잰 배수가, 답장 주소에는 아랫집이 센 횟수가 `#` 뒤에 적힙니다. `#` 뒤는 서버로 가지 않습니다([`site/words.mjs`](site/words.mjs)의 `pack`, `unpack`, `reply`).
- 결과는 그림 한 장으로 보내고, 밤 10시에 멈추라는 알림을 달력에 넣을 수 있습니다.

## 다시 여는 때

- **매트를 산 뒤.** 같은 자리에서 다시 재면 맨바닥보다 몇 % 줄었는지 나옵니다.
- **운동하려는 저녁.** 첫 화면에 우리 집 값과 밤 10시까지 남은 시간이 나옵니다. 서울시가 운동기구를 쓰지 말라고 안내하는 시간(밤 10시~아침 6시)에는 재기를 말립니다.
- **아랫집 답장이 왔을 때.** 답장 주소를 열면 두 집에서 잰 값이 나란히 나오고, 그 횟수가 우리 집 값 옆에 남습니다.
- **GenRank.com에 새 주가 들어왔을 때.** 그 주 AI 답에 처음 나온 이름이 첫 화면에서 바뀝니다. 다녀간 적이 있으면 그 사이 새로 나온 이름을 알려 줍니다.

지난 값은 그 폰에만 남고, 가입은 없습니다.

## 폰에서

- 재는 동안 화면이 꺼지지 않게 붙잡습니다. 전화가 오거나 다른 앱으로 넘어가면 멈춘 까닭과 다시 재는 법이 나옵니다.
- 카카오톡이나 네이버 앱 안에서 열어 마이크가 막히면 크롬이나 사파리에서 여는 단추가 나옵니다.
- 노치와 아래 막대 자리는 비웁니다. 폰을 눕히면 방 그림이 글 옆으로 가서 높이 390px에서도 빨간 단추까지 보입니다.
- 움직임 줄이기를 켠 폰에서는 그림이 멈춥니다.
- 만든 파일을 컴퓨터에 띄워 Lighthouse(모바일)로 잰 값은 검색 100, 접근성 100, 성능 98입니다. axe로 쪽 열 가지를 폭 390px과 1280px에서 검사해 위반은 0건이었습니다(12월 25일).

## 미리 볼 수 있는 상태

받아 오는 쪽이 결과를 `status.json`에 적고 화면은 그걸 읽습니다. 주소 끝에 붙이면 그때 나오는 화면을 미리 봅니다.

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

일부 답만 비면 몇 개 가운데 몇 개를 뺐는지 맨 아래에 적습니다.

![폰 화면 네 장: API 오류를 알리는 첫 화면, 느린 응답, 받지 못했을 때, 찾은 결과](docs/phone-states.png)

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

## 자료 옆에 붙는 링크

받은 자료 옆에는 그 답을 볼 수 있는 GenRank.com 쪽과 측정 주를 적습니다.

| 화면의 자료 | 바로 옆에 붙는 것 |
|---|---|
| 기구마다 AI가 적은 숫자 | 그 숫자가 나온 [질문 쪽](https://www.genrank.com/ko-kr/q/sports-fitness-best-general-2), 예: 11월 8일 주 측정 |
| 겹쳐 보고 찾은 사실 | 질문 쪽, 10월 18일 주부터 12월 20일 주까지 측정 |
| 이름 한 줄, 이름마다의 쪽 | 그 이름의 [GenRank.com 쪽](https://www.genrank.com/ko-kr/e/%EC%97%91%EC%82%AC%EC%9D%B4%EB%8D%94-es370), 마지막으로 나온 주 |
| 재고 나서 나오는 이름 | 질문 쪽, 측정 주 |
| 모든 쪽 맨 아래 | [카테고리 쪽](https://www.genrank.com/ko-kr/c/products-sports-fitness), 모은 기간 |

답 원문은 저장하지 않고 이름, 소음 문장, dB 숫자, 숫자를 적은 답의 출처 주소만 남깁니다([`src/distill.mjs`](src/distill.mjs)). 분당 한도 아래로 나눠 부르고, 429와 5xx는 기다렸다 다시 부릅니다. 견줄 다나와 사양만 2026년 12월 24일에 확인해 주소와 함께 [`src/checked.json`](src/checked.json)에 적어 두었습니다.

## 무엇을 재나

- 폰 마이크로 들어온 소리에서 30~200Hz만 남겨 쿵 소리의 크기를 내 걸음과 견줍니다 ([`site/ear.mjs`](site/ear.mjs), [`site/meter.mjs`](site/meter.mjs)). 처음에는 움직임 센서로 쟀지만 실제 아이폰에서 걸음을 잡지 못해 바꿨습니다.
- 아래층에서 들리는 dB를 재는 것이 아닙니다. 같은 자리에서 잰 값끼리만 견줄 수 있습니다.
- 걸음 소리를 못 들으면 들을 수 있는 가장 작은 소리와 견줘 "적어도 3배"로, 운동 소리를 못 들으면 "많아야 1.5배"로 적습니다. 소리가 너무 커서 폰이 다 담지 못했거나, 폰이 크기를 스스로 고르게 맞추는 기종이면 그것도 결과 아래에 적습니다.
- 말을 바꾸는 1.4배(3dB)와 3.2배(10dB) 선은 쿵이 정한 눈금이고 법 기준이 아닙니다.
- 녹음하지 않고 소리도 잰 값도 서버로 보내지 않습니다. 지난 값은 그 브라우저에만 남습니다.

## 파일

| | |
|---|---|
| `src/fetch.mjs` `src/distill.mjs` | 받아서 줄이기 |
| `src/finding.mjs` | 주를 겹쳐 사실 찾기 |
| `src/state.mjs` | 비거나 늦거나 오류일 때 화면에 나오는 말과 단추 |
| `src/design.mjs` `src/first.css` | 색과 글꼴과 크기, 폭마다 놓는 자리. 첫 HTML의 `<style>`에 들어갑니다 |
| `src/style.css` `src/scene.mjs` `src/og.mjs` | 나머지 화면 양식, 움직이는 그림, 공유 그림 |
| `src/build.mjs` `src/pages.mjs` `src/parts.mjs` | 쪽 만들기 |
| `site/app.mjs` `site/ear.mjs` `site/meter.mjs` `site/after.mjs` | 재기, 듣기, 견주기, 그다음 할 일 |
| `site/words.mjs` | 잰 값을 말로 바꾸기, 쪽지와 답장 |
| `site/listen.mjs` `site/find.mjs` `site/card.mjs` | 아랫집 폰, 이름 찾기, 결과 그림 |
| `test/*.test.mjs` | `npm test` 47가지. 받기, 줄이기, 세기, 재기, 쪽마다 다른 제목과 링크 |
| `test/phone.mjs` `test/thump.mjs` | 진짜 브라우저로 배치와 재는 값 재기(playwright 필요) |

코드와 문구, 코드로 그린 SVG 그림은 Claude Code의 도움으로 만들었습니다. 이미지 생성 도구는 쓰지 않았습니다. QR은 qrcode-generator(MIT), 공유 그림은 resvg-js(MPL-2.0), 글꼴은 Black Han Sans와 Gowun Dodum(OFL)입니다.

출처: GenRank.com
