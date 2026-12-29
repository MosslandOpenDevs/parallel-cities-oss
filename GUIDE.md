# Experiment guide · 실험 안내

[Quick start · 시작하기](README.md) · [Data and licenses · 출처](NOTICE.md)

### 여섯 도시 미니어처 / Six city miniatures

#### 도시의 하루 / Daily life

**도시의 하루**에서 노란 표시로 같은 가상 시민을 따라간다. 가로 화면에서는 왼쪽이 A, 세로 화면에서는 위쪽이 A다. **B도 A와 같은 조건으로**를 켜면 두 장면이 같아지고, 끄면 B만 바뀐다. 6초 장면을 멈추거나 되감아 살펴보고 **도시의 하루**를 다시 누르면 이전 시점으로 돌아간다. 움직임 줄이기 설정에서는 중간에 멈춘 채 시작한다.

In **One day**, follow the yellow marker in both worlds. A is on the left in landscape and on top in portrait. Turn on **Give B the same conditions as A** to mirror A, and off again to change B at the same point in the scene. Scrub or replay the six-second scene. **One day** returns to the previous comparison time. Reduced motion opens a paused midpoint.

| 도시 / City | A | B |
|---|---|---|
| [서울 / Seoul](http://127.0.0.1:8743/earth.html#daily-seoul) | 한강 유람 / River cruise | 잠실대교 폐쇄와 통근선 운항 / Bridge closure and commuter ferry |
| [런던 / London](http://127.0.0.1:8743/earth.html#daily-london) | 강변 산책 / Riverside walk | 웨스트민스터교 폐쇄와 우회 대기 / Bridge closure and detour queue |
| [도쿄 / Tokyo](http://127.0.0.1:8743/earth.html#daily-tokyo) | 시부야 횡단 / Crossing Shibuya | 보행 전용 광장에서 공연 관람 / Pedestrian plaza and concert |
| [파리 / Paris](http://127.0.0.1:8743/earth.html#daily-paris) | 광장 산책 / Walking across the square | 퐁루아얄 폐쇄와 자전거 우회 / Bridge closure and cycle detour |
| [뉴욕 / New York](http://127.0.0.1:8743/earth.html#daily-newyork) | 옥상 주차장 / Rooftop parking | 차 없는 거리와 옥상 스케이트장 / Car-free street and rooftop rink |
| [두바이 / Dubai](http://127.0.0.1:8743/earth.html#daily-dubai) | 높은 전망대 / Raised viewing platform | 24 m 높이 상한과 수변 데크 / Height cap and lakeside deck |

B는 도시 조건과 그에 대한 한 가지 가상 대응을 함께 보여준다. 시설, 이동 방식, 위치, 인원 및 노란 표시의 주인공은 모두 연출이며 실제 효과를 추정하지 않는다. 시부야 양쪽의 240명은 교통 실험의 합성 통행 240건과 별개다.

B pairs a policy change with one imagined response. Facilities, behaviour, placement, counts and the marked protagonist are illustrative. They do not feed into the transport model or predict policy effects. The 240 people in each Shibuya scene are independent of the 240 synthetic trips.

로컬 서버 실행 후 / With the local server running, use `node scripts/daily-capture.js` for playback and mobile checks, and `node scripts/seasons-film.js --daily` for the 18-second vertical reel in `output/daily.mp4`.

미니어처의 상단 시각 버튼으로 가상 날씨를 끄거나 켠다. 서울은 초가을 노을, 런던은 늦가을 소나기, 도쿄는 봄 꽃비, 파리는 초겨울 안개, 뉴욕은 겨울밤 눈, 두바이는 한여름 모래바람으로 연출했다. 시각과 날씨는 창작 설정이다. 양쪽에 같은 효과를 적용하며 통행량과 속도 계산에는 영향을 주지 않는다.

Use the clock button in miniature mode to toggle the fictional lighting and weather. Seoul has an early autumn sunset, London a late autumn shower, Tokyo spring petals, Paris early winter mist, New York a snowy winter night and Dubai summer dust. Effects follow the playback clock on both sides. The scenes use no live weather or astronomical data and do not change the transport model.

Playwright Chromium과 FFmpeg로 세로 영상 만들기 / Render the 12-second portrait reel with Playwright Chromium and FFmpeg while the local server is running.

```sh
node scripts/seasons-film.js
```

로컬 영상 / Local video · `output/seasons.mp4`

재생 막대에서 3초에 지구본 표식, 8초에 대표 건축물이나 교차로, 19초에 거리를 볼 수 있다. 항공 장면은 지도 위에 단순화한 건축 모형을 배치한다. 거리에서는 현재 진행 방향을 기준으로 길을 곧게 펴고 가상의 상점, 차량과 보행자를 배치한다. 도쿄와 런던은 좌측통행을 표현한다. 두바이는 두 세계에 같은 가상 전망 도로를 사용하며 마지막에 카메라가 다시 상승한다.

Scrub to 3 seconds for the globe emblem, 8 for the architectural study and 19 for the street. The flyover adds stylized landmarks to the map. The street unfolds along the current heading, with fictional shops, vehicles and pedestrians. Tokyo and London show left-hand traffic. Dubai uses a shared fictional viewing street and pulls back to compare skylines. The scenery does not enter the experiment or represent surveyed street conditions.

로컬 서버와 Playwright Chromium이 준비되면 `node scripts/diorama-capture.js`로 여섯 도시의 데스크톱과 모바일 화면을 순서대로 검사한다. With the local server and Playwright Chromium available, run `node scripts/diorama-capture.js` for desktop and mobile checks and an unlabelled contact sheet in `output/miniature-cities.png`.

[서울 미니어처 / Seoul traffic](http://127.0.0.1:8743/earth.html#mini-seoul) · [런던 미니어처 / London traffic](http://127.0.0.1:8743/earth.html#mini-london)

‘거리에서’를 눌러 거리로 내려간다. ‘가상 정체’를 끄면 같은 시점의 정속 주행을 볼 수 있다. ‘240건과 비교’는 같은 통행을 정책 효과 화면에서 연다. 구간 이용 건수는 240건 중 같은 방향의 도로를 이용한 통행 수다. 정지는 현재 대기열의 차량 수를 뜻한다. [모형과 가정](ATLAS.md)

Jump to **Street level** and toggle **Synthetic queue** to compare a queue with constant speed. **Compare all 240 trips** opens the same trip on the policy effects page. The last ten seconds use local demand from the selected trips. See [assumptions](ATLAS.md).

[정책 효과 / Policy effects](http://127.0.0.1:8743/effects.html)

정책 하나를 고르고 자동차 속도, 출발·도착 구역, 통행 표본을 바꾼다. 막대와 문장이 바로 다시 계산되고, 아래 표는 어떤 가정에서 결론이 달라지는지와 어느 다리를 닫을 때 더 늦어지는지를 보여 준다. 주소에는 고른 가정과 통행이 남고, ‘이 통행을 도시에서 보기’가 같은 조건으로 도시 여행을 연다. 예: [#london-0&car=20&draw=5](http://127.0.0.1:8743/effects.html#london-0&car=20&draw=5). [방법과 결과](ATLAS.md)

Pick a policy, then move the car speed, the start and end areas or the sample of trips. The sentence and the bar are recomputed at once. The tables below show which assumptions change the conclusion and which closure delays more. The address keeps the chosen assumptions and the trip. The city ride opens the same trip with them. See the [method and results](ATLAS.md).

[런던 템스강 / London](http://127.0.0.1:8743/atlas.html#london) · [서울 한강 / Seoul](http://127.0.0.1:8743/atlas.html#seoul) · [지도 출처와 가정 / Atlas notes](ATLAS.md)

각 도시의 교량 하나를 선택해 같은 240건의 합성 통행을 개방·차단 상태에서 비교한다. ‘먼저 도착한 순간’으로 두 경로의 차이를 확인한다.

Select a crossing and compare 240 synthetic trips within either city. The arrival button freezes both views when the selected baseline trip ends. London uses © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.

[한강에서 내 차까지 / Fly to a driver](http://127.0.0.1:8743/street.html#fly) · [운전자 비교 / Compare drivers](http://127.0.0.1:8743/street.html#me)

기본 조건에서 두 세계 모두 이 구간을 이용한 승용차 운전자 114명의 출구 도착 지연 중앙값은 450.6초다. 첫 화면은 가장 지연이 큰 #1276을 보여준다. #1055는 두 세계에서 동시에 도착한다.

With two lanes and 38 seconds of green, the median exit delay among 114 drivers using this approach in both worlds is 450.6 seconds. The first selection (#1276) has the largest delay. Try #1055 for a simultaneous arrival.

[거리의 신호와 대기열 / Street experiment](http://127.0.0.1:8743/street.html) · [실험 조건 / Model](SEOUL.md)

[교량 하나를 닫으면? · 2,040대 / Rush hour](http://127.0.0.1:8743/rush.html) · [모형과 한계 / Model](SEOUL.md)

[한강 다리가 사라진다면? / What if the bridges vanished?](http://127.0.0.1:8743/portal.html) · [20초 체험 / 20 s tour](http://127.0.0.1:8743/portal.html?demo)

[서울 교통 흐름 · 680명 / Seoul flow](http://127.0.0.1:8743/flow.html) · [지역별 단축 / Time saved by area](http://127.0.0.1:8743/flow.html?layer=gain)

[잠실 규모와 출근 수요 / Synthetic demand](http://127.0.0.1:8743/seoul.html#demand) · [잠실 스카이라인 비교 / Skyline slider](http://127.0.0.1:8743/seoul.html#compare) · [잠실 건물 비교 / Inspect Jamsil buildings](http://127.0.0.1:8743/seoul.html#jamsil) · [서울 한강 3D](http://127.0.0.1:8743/seoul.html) · [서울 실험 출처와 실행법 / Seoul guide](SEOUL.md) · [가상 도시](http://127.0.0.1:8743/)

서울에서는 OpenStreetMap 지도를 사용한다. 서울 화면은 npm ci와 WebGL 2가 필요하다. 아래의 수치와 실행법은 기존 가상 도시 기준이다.

Seoul uses © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Install dependencies with npm ci and use a WebGL 2 browser. Trips and proposals are synthetic. The rest of this page describes the independent fictional city.

## 실험 결과 / Results

모든 수치는 직접 구성한 합성 시나리오에서 계산했다. 실제 교통 관측이나 정책 효과 추정에 사용할 수 없다.

All figures come from a hand-built synthetic example. They provide no empirical estimate of policy impact.

| 방식 / Rule | 표 / Votes | 다리 / Bridge | 지출 / Spend (120) | #01 (min) | 북부·남부 합산 절약 / Savings by bank (min) |
|---|---|---|---:|---:|---|
| 최다 득표 / Plurality | A4 B3 C2 | A | 90 | 28 | 50 · 30 |
| 결선 / Runoff | A4 B3 C2 → A4 B5 | B | 105 | 13 | 97 · 46 |

기본 순위는 ABC 4명, BCA 3명, CBA 2명이다. 과반이 없으면 상위 두 후보 중 선호하는 쪽으로 다시 집계한다. 동률은 알파벳 순이다. 대조군에서 BCA 한 명을 ABC로 바꾸면 두 방식 모두 A가 이기고 모든 통행 시간이 일치한다.

Four voters rank ABC, three BCA and two CBA. Without a majority the top two face a second ballot using the original rankings. Alphabetical order breaks ties. Switching one BCA ballot to ABC produces identical A wins and trips in the control.

## 실행 / Run

Node.js 22+. 저장소 루트에서 실행하고 [로컬 데모](http://127.0.0.1:8743)를 연다. 가상 도시 데모와 모델 테스트는 패키지 설치 없이 실행된다.

Run from the repository root and open the local link above. No package installation is needed for the fictional city demo or model tests.

```sh
npm test
node run.js city.json plurality.json
node run.js city.json runoff.json
npm start
```

주민을 고르고 시간 막대를 움직인다. 흰 점은 주민, 주황과 민트 선은 경로다. 투표 방식과 도로 시간은 ‘도시와 투표 바꾸기’에, 도시와 좌우 투표 파일은 ‘조건과 자료’에 접혀 있다. 결과 JSON에는 두 도시의 투표, 지출, 잔액, 개별 통행, 거주지별 절약 시간이 들어간다.

Choose a resident, then scrub the clock. White dots track commuters on orange and mint routes. **Change the city and the vote** holds the rules and road times, **Assumptions and data** the city and election files. Export JSON for both elections, costs, balances, trips and district savings.

## 교환 규격 / Interface

```json
{"rule":"plurality","winner":"A","rounds":[{"A":4,"B":3,"C":2}]}
```
```json
{"rule":"runoff","winner":"B","rounds":[{"A":4,"B":3,"C":2},{"A":4,"B":5}]}
```

별도 집계기는 위 구조의 파일을 생성하거나 model.js의 simulate(city, election)에 같은 객체를 전달한다. 외부 당선자는 그대로 신뢰하며 투표를 재검산하지 않는다. 예산 초과는 거부한다.

A custom tally plugin can emit either structure with its own rule identifier or pass the result directly to simulate(city, election) in model.js. External winners are trusted without auditing the tally. Over-budget choices are rejected.

city.json의 주민 행은 [선호 순위, 거주 강변, 집 위치, 맞은편 상점 위치]다. 두 평행 도로에서 1~9 위치를 쓰며 서쪽 기존 다리는 0이다. 북부는 칸당 2분, 남부는 3분, 횡단은 4분이다. 기존 다리와 신설 다리 중 빠른 경로를 택하며 절약 시간의 기준은 기존 다리만 있는 경우다. 시드 37은 배경 장식에만 쓰인다. 혼잡, 유발 수요, 토지 가치, 선호 변화는 제외했다.

Each city.json resident row holds [ranking, home bank, home position, opposite-bank shop position]. Two parallel roads use positions 1–9 plus the existing crossing at 0. Each step takes 2 minutes north or 3 south. Crossing takes 4 minutes. Trips minimize time over the old and winning bridges. Savings use the old bridge alone as baseline. Seed 37 controls scenery only. Demand stays fixed. The model omits congestion, induced demand, land values and preference changes.

## 미디어 / Media

서버 실행 중 다른 터미널에서 실행한다. 한국어 글꼴과 libx264 지원 FFmpeg가 필요하다. 렌더링 중 브라우저에서 대조군 선택과 결과 가져오기도 검사한다.

With the server running, use a second terminal. Install a Korean font and FFmpeg with libx264. Rendering also exercises control selection and election import in Chromium.

```sh
npm ci
npx playwright install chromium --only-shell
npm run render
```

Local output only · 로컬 전용

- output/cover.png (1240×970)
- output/short.mp4 (720×1280, 20 s, silent)
- output/preview.gif (324×576, 5 s)

## 비교 분석 / Impact explorer

기본 실험에서 오른쪽 결선 도시의 총 통행시간은 왼쪽보다 63분 짧다. 평균 7분 단축이지만 2·3·4번 주민은 각각 4·9·6분 더 걸린다. 건설비는 15단위 높다. 지역별 절약은 기존 다리 기준이며 변화량은 오른쪽에서 왼쪽을 뺀 값이다. 주민을 정렬하거나 지역으로 필터링하고 행을 눌러 경로를 확인한다. CSV와 요약은 전체 주민을 포함한다. 직접 배치에서는 투표를 생략하며 기존 선거 교환 형식과 별도로 rule 값 scenario와 빈 rounds 배열을 기록한다.

The right city saves 63 total minutes, averaging 7 minutes per resident. Residents 2, 3 and 4 incur 4, 9 and 6 extra minutes respectively. Construction costs 15 more units. District savings use the existing bridge as baseline. Comparison deltas use right minus left. Sort or filter the list and select a trip to replay it. CSV and summary metrics always cover all residents. Manual placement bypasses voting using a separate scenario rule with empty rounds. Standard election fixtures are unchanged.

The renderer also writes output/analysis.png and checks manual placement, filtering, CSV download and mobile width. Playback at 1× represents two simulated minutes per second.

## 한 장면으로 비교하기 / Shared panorama

상단 지도는 두 도시의 출근 경로를 겹쳐 보여 준다. 색이 다른 두 다리는 각각 별도의 시나리오에 속하며 한 도시에서 동시에 건설되지 않는다. 맨 왼쪽은 기존 다리다. ‘먼저 도착한 순간’을 누르면 기본 주민의 B 경로가 끝나는 13분에 멈춘다. A 경로는 15분이 남는다. 질문 아래의 버튼으로 주민 8의 순위를 C>B>A에서 C>A>B로 바꾸면 1차 득표는 그대로지만 결선은 A 5표, B 4표가 되어 두 도시의 통행시간이 일치한다. 배경 건물과 강의 폭은 설명용이며 실제 축척과 무관하다.

The panorama overlays alternative routes. Each colored bridge belongs to its own scenario. The far-left crossing is the original bridge. Jump to first arrival to see 15 minutes remaining on A when resident 1 reaches the shop via B at minute 13. The button under the question changes resident 8 from C>B>A to C>A>B. It preserves all first choices but flips the runoff to A 5–4. Both cities then have identical trips. The skyline and river are schematic and not to scale.

## 도시 설계와 입체 지도 / City studio

기기의 밝은·어두운 화면 설정으로 시작하며 직접 고른 테마를 이 브라우저에 기억한다. 지도를 드래그하면 각도와 기울기가 바뀐다. 항공뷰는 위에서 내려다보고 노을은 고정된 파노라마로 전환한다. 모든 주민은 선택한 주민 외의 경로에도 작은 점을 표시한다. 움직임은 선택한 주민의 비교가 끝날 때 멈춘다. 확대하거나 회전하면 일부 지점이 화면 밖에 있을 수 있다. 초기화로 복귀한다.

The theme follows the device until you choose one, which persists locally. Drag the orthographic map to rotate and tilt, switch to overhead or sunset view, zoom, or reset the camera. The crowd overlay adds other commuters as small dots until the selected comparison ends. Sunset uses a fixed panorama. Camera changes may move endpoints out of frame. Buildings, shadows and street details are illustrative. Only the two modeled roads and crossings enter the routing calculation.

후보지 버튼은 오른쪽 다리만 바꾼다. 왼쪽 도시에는 투표 결과가 남는다. 기본 도시에서 A, B, C의 절약 시간은 각각 80, 143, 144분이다. 도시 설계에서 선택 주민 선호, 구간별 소요 시간, 예산과 수요를 바꾼 후 재투표한다. 동쪽·서쪽 집중은 모든 주민의 직장을 맞은편 끝 상점으로 바꾼다. 예산 초과 시 기존 결과를 유지한다. 저장은 브라우저 로컬 저장소 한 칸을 덮어쓰며 현재 적용된 도시, 표결, 주민과 시각을 보존한다. 민감한 데이터를 입력하지 않는다.

Candidate selection changes the right bridge only. The left city keeps its vote. Default aggregate savings for A/B/C are 80/143/144 minutes. Edit the selected resident's ranking, segment times, budget or destinations and rerun both votes. East/west demand assigns all workplaces to the extreme shop on the opposite bank. Over-budget winners leave prior results intact. Save overwrites one local browser slot with applied inputs, elections, resident and simulation time. Avoid sensitive inputs.

Run node scripts/tour.js alongside the local server after installing the rendering dependencies to create output/tour.gif. The standard renderer also captures output/dark.png and output/top.png. The map PNG export includes the synthetic-data label.

## 수요별 후보지 분석 / Sensitivity explorer

[로컬 분석 화면](http://127.0.0.1:8743/#insight)에서 그래프나 슬라이더로 직장 이동 폭을 고른다. 각 주민의 목적지를 정렬된 상점 목록에서 같은 칸 수만큼 옮기고 양 끝에서 멈춘다. 집, 선호, 예산과 도로 시간은 그대로 둔다. 각 조건에서 기존 다리만 쓸 때와 비교해 후보지별 절약 시간을 다시 계산한다. 순위는 예산 내 총 절약 시간 기준이며 비용과 분배 효과는 별개로 표시한다. 분석 CSV에는 모든 조건과 후보지별 합계, 공동 1위 여부가 들어간다. 행을 누르면 해당 조건이 수동 비교로 재생되며 분석 그래프의 기준점은 유지된다.

Use the chart or slider to move every destination by the same number of positions in the sorted shop list, clamping at the endpoints. Each scenario uses its own old-bridge baseline. Rankings maximize total minutes saved among affordable bridges, without weighting costs or distribution. The CSV includes all feasible combinations and tied leaders. Click a resident to replay a manual comparison. The chart retains its original reference during replay.

기본 데이터의 17개 조건 / Default 17 scenarios

| 이동 / Shift | 총 절약 시간 1위 / Most minutes saved |
|---|---|
| −8 … −5 | A |
| −4 … −1 | B |
| 0 … +8 | C |

기본 B → C 비교는 단축 3명, 증가 4명, 동일 2명이다. 전체 합계만으로 주민별 영향을 판단할 수 없다. 합성 민감도 분석이며 실제 수요 예측은 아니다.

At zero shift, switching from B to C saves one minute overall. Three residents gain time, four lose time and two see no change. This synthetic exercise does not forecast real demand. The renderer captures output/impact.png.

### 한 운전자 비교 / Compare one driver

[같은 운전자의 두 출근길 비교 / Follow the same driver](http://127.0.0.1:8743/street.html#me)

두 세계에서 잠실철교 북행을 이용하는 합성 승용차 운전자 114명을 출구 도착 지연순으로 비교합니다. 기본 선택은 지연이 가장 큰 사례입니다. ‘진입로 달리기’는 기존 도시의 구간 진입 시점부터 시작합니다.

Compare 114 synthetic car drivers using this approach in both worlds. The largest exit delay appears first. Arrival means leaving the simulated street. Outside the street, the camera shows the entrance or exit while the card reports the driver's state. See [model notes](SEOUL.md).

---

작성 방식: **AI 보조 · 사람 검토 예정** · [AI 생성 콘텐츠 표시 정책 v1.0](https://github.com/mossland/Disclosure-and-Materials/blob/main/disclosures/2026/2026-09-16_ai-content-labelling-policy.md)

Authoring: **AI-assisted · human review pending** · [AI-Generated Content Labelling Policy v1.0](https://github.com/mossland/Disclosure-and-Materials/blob/main/disclosures/2026/2026-09-16_ai-content-labelling-policy.md)
