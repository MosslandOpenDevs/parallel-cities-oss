# Parallel Cities

## [▶ Launch the live demo · 설치 없이 바로 체험하기](https://mosslandopendevs.github.io/parallel-cities-oss/)

[New York · 풍속과 보행 시간](https://mosslandopendevs.github.io/parallel-cities-oss/atlas.html#newyork)　·　[Seoul · 한강 다리 우회](https://mosslandopendevs.github.io/parallel-cities-oss/earth.html#mini-seoul)　·　[Tokyo · 시부야의 두 세계](https://mosslandopendevs.github.io/parallel-cities-oss/earth.html#daily-tokyo)　·　[Bridge vote · 교량 투표](https://mosslandopendevs.github.io/parallel-cities-oss/ballot.html)

The 3D scenes require WebGL 2. If playback is paused, select **▶ 재생**. 3D 화면은 WebGL 2를 지원하는 브라우저에서 열어 주세요.

**What changes when the same city makes a different choice?**

Follow one commuter across two versions of Seoul, or watch a Shibuya crossing turn into a pedestrian plaza. Parallel Cities is a Mossland project for exploring urban decisions in a browser. It pairs local maps with reproducible simulations and illustrated scenes.

[한국어 안내](#한국어) · [Animated comparison](docs/crossing.gif) · [Experiment guide](GUIDE.md) · [Contributing](CONTRIBUTING.md)

[![Shibuya in two scenarios. Pedestrians cross at a signal on the left and gather around a concert on the right.](docs/shibuya.jpg)](https://mosslandopendevs.github.io/parallel-cities-oss/earth.html#daily-tokyo)

*An imagined use of the same intersection. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The preview uses English captions. The interactive controls are in Korean.*

## Run locally

Use Node.js 22 or newer, npm and a WebGL 2 browser. From the repository root, run the following commands. The demos use bundled snapshots and require no API keys.

```sh
npm ci
npm test
npm start
```

Open [Parallel Earth](http://127.0.0.1:8743/earth.html) after the local server starts. Stop it with Ctrl+C. If your system uses reduced motion, press **재생** to play.

| Try locally | What to look for |
| --- | --- |
| [Seoul · close a bridge](http://127.0.0.1:8743/earth.html#mini-seoul) | Select **Another Me** to follow the same synthetic trip on two road networks. |
| [Tokyo · reclaim a crossing](http://127.0.0.1:8743/earth.html#daily-tokyo) | Follow the yellow marker. Select **같은 조건 보기** to match both views and **다른 선택 적용** to change B. |
| [Jamsil · compare building layers](http://127.0.0.1:8743/seoul.html#jamsil) | Load an authorized local layer or use the bundled example. |
| [Fictional city · change a vote](http://127.0.0.1:8743/index.html) | Compare plurality and runoff elections using the same nine ballots. |

## [New York wind replay · 뉴욕 풍속 실험](https://mosslandopendevs.github.io/parallel-cities-oss/atlas.html#newyork)

Choose **실측 저장본** for ten Central Park wind reports, then **다음 급변** to compare walking times before and after a change. Diamonds mark differences of at least 7 km/h within 90 minutes. Dashed lines separate longer gaps. Reports are equally spaced on screen. These thresholds are illustrative.

**실측 저장본**에서 **이전 급변**과 **다음 급변**을 눌러 같은 240개 가상 통행의 평균 보행 시간을 비교하세요. 감속 계수를 0으로 바꾸면 모두 기본 속도인 5 km/h로 돌아갑니다. **최신 관측 조회**를 누르면 미국 기상청에 직접 요청하며, 연결 실패나 유효한 관측값이 없을 때는 저장본으로 전환합니다.

[![Central Park wind reports and simulated walking times before and after a wind change](docs/newyork-wind.png)](https://mosslandopendevs.github.io/parallel-cities-oss/atlas.html#newyork)

Only **최신 관측 조회** contacts the NWS. Failed or empty queries fall back to the snapshot. Only wind is observed. The scenario treats it as a headwind on every trip and uses `max(3, 5 − wind × coefficient)` km/h. 실제 보행 시간과 풍향은 반영하지 않습니다. [Source and terms · 관측 자료와 이용 조건](NOTICE.md#wind-observations)

With the local server running, use `node tests/ny-wind-test.js` for offline checks. Add `--live` to test the public API.

## What is measured?

The routing experiment computes distances for synthetic trips on simplified networks. A separate queue model illustrates local congestion. The day-in-the-city scenes are authored possibilities. For example, a bridge closure and a new commuter ferry are **two assumptions** in one story. The model does not predict ferry demand.

[Seoul methods](SEOUL.md) · [Six-city coverage](ATLAS.md) · [Data and license notices](NOTICE.md)

## 한국어

**같은 도시가 다른 선택을 했다면 한 사람의 하루는 어떻게 달라질까요?**

모스랜드의 Parallel Cities는 도시의 선택을 두 화면에서 비교하는 브라우저 실험입니다. 서울·런던·도쿄·파리·뉴욕·두바이의 일부 지역을 탐색하거나 가상 도시에서 투표 방식에 따라 달라지는 통근 경로를 비교할 수 있습니다.

Node.js 22 이상, npm, WebGL 2 지원 브라우저가 필요합니다. 저장소 루트에서 위 명령을 순서대로 실행한 뒤 [지구본](http://127.0.0.1:8743/earth.html)을 여세요. 별도 지도 키나 다른 프로젝트가 필요하지 않습니다.

- [서울 한강](http://127.0.0.1:8743/earth.html#mini-seoul)에서 **Another Me**를 눌러 한 시민의 두 경로를 따라가세요.
- [도시의 하루](http://127.0.0.1:8743/earth.html#daily-tokyo)에서 **같은 조건 보기**와 **다른 선택 적용**을 번갈아 눌러 보세요. 노란 표시는 두 세계의 같은 가상 시민입니다.
- [잠실 건물 비교](http://127.0.0.1:8743/seoul.html#jamsil)에서는 예제 파일이나 사용 권한이 있는 Open City 파일을 로컬에서 불러올 수 있습니다.

경로 거리는 단순화한 도로망과 합성 통행을 바탕으로 계산합니다. 대기열은 별도 모형입니다. 일상 장면의 통근선 운항이나 옥상 활용은 가정한 선택이며 실제 정책 효과나 교통량을 예측하지 않습니다.

## License · 라이선스

Original code, documentation and fictional examples use the [MIT License](LICENSE). The six city databases use [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Globe outlines are from Natural Earth. See [NOTICE.md](NOTICE.md) for the individual files, credits and terms.

자체 코드·문서·가상 도시 예제에는 MIT, 여섯 도시의 지도 데이터에는 ODbL 1.0을 적용합니다. 지구본 윤곽은 Natural Earth 자료입니다. [자료별 출처와 조건](NOTICE.md)을 확인하세요.
