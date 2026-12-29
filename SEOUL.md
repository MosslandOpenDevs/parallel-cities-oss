# 서울 한강 · 잠실 / Seoul Han River

[서울 3D 실험 열기](http://127.0.0.1:8743/seoul.html) · [가상 도시 실험](http://127.0.0.1:8743/)

## 실행 / Run

Node.js 22+, WebGL 2. Run in the project root.

```sh
npm ci
npm test
npm start
```

서울 화면은 설치한 Three.js(MIT)와 저장소에 포함된 지도만 사용한다. 실행 중 지도 서버나 별도 프로젝트에 연결하지 않는다. ‘비행’으로 타워에서 강으로 이동하거나 ‘두 도시 나란히’에서 같은 시각과 시점으로 비교한다. 통행 1과 4를 번갈아 선택하면 유리한 경로가 달라진다. 두 경로를 겹칠 때는 가독성을 위해 중심선을 약간 옆으로 옮긴다.

The Seoul page uses installed Three.js (MIT) and a bundled map with no runtime map service or sibling checkout. Use **Fly** for the flyover and **Side by side** for synchronized comparison. Try trips 1 and 4. Overlay mode offsets route lines slightly. Drag to orbit, right-drag to pan, scroll to zoom. The original synthetic model remains independent.

With the local server running, install the Playwright browser as described in README and run npm run seoul. FFmpeg with libx264 and a Korean font are required. The renderer produces five local stills and output/han-short.mp4. Its captions and flight are authored for the default trip and must be updated if the dataset changes. To generate the shorter preview:

```sh
ffmpeg -y -threads 1 -i output/han-short.mp4 -filter_complex_threads 1 -filter_complex 'setpts=PTS/4,fps=10,scale=324:-1,split[a][b];[a]palettegen[p];[b][p]paletteuse' output/han-preview.gif
```

## 실험과 한계 / Model and limits

최다 득표 A와 결선 B의 교환 규격은 기존과 같다. 아홉 가상 출발·도착 쌍과 세 가상 직선 연결의 양 끝을 지도 그래프의 가장 가까운 지점에 붙인다. 각 후보는 따로 한 개씩 추가한다. 기존 경로가 짧으면 신설 교량을 이용하지 않는다. 비용은 단순 비교용 가상 단위다.

The same ballots and election fixtures select A by plurality and B by runoff. Nine hand-selected synthetic trips run north to south. Endpoints and candidate links snap to the nearest node in the largest connected road component. Each alternative adds one straight bidirectional edge. Dijkstra minimizes planar length. Time is distance divided by the selected constant speed. The sample is small, purposive and unweighted.

| 조건 / Network | 01 거리 km | 9건 합계 km |
|---|---:|---:|
| Existing / 기존 | 4.56 | 33.230 |
| A | 2.89 | 30.005 |
| B | 3.59 | 30.152 |
| C | 4.56 | 32.574 |

근사 평면 좌표의 도로 중심선 거리이며 실제 차량 통행시간이 아니다. 도로 방향, 회전 제한, 신호, 혼잡, 지형 고도, 접근 권한 전체와 교량의 실제 접속·안전·환경·토지 조건은 검토하지 않았다. 지도 외부 우회로는 없다. 건물 형상 수에는 부속 구조가 포함되며 서로 다른 추출 시점으로 중복·누락될 수 있다. 결과는 실제 건설 타당성이나 시민 선호를 나타내지 않는다.

This is not a navigation, engineering or policy recommendation. One-way rules, turn restrictions, traffic, signals, elevation, comprehensive access restrictions, bridge feasibility and trips outside the extract are omitted. Heights include level-based and class-based estimates. Sky, lighting, shadows, bridge structures and ground are illustrative. Open shorelines are closed for drawing and some polygon holes are omitted. Counts include building parts and possible omissions or overlaps across snapshots.

## 지도와 재현 / Data and attribution

**seoul.json** is a derivative database under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Keep attribution with shared maps and footage. This database license is independent of the code. The raw XML and account metadata are excluded.

- The first 128 buildings and parts are drawn directly from the [Jamsil OSM extract](https://api.openstreetmap.org/api/0.6/map?bbox=127.094,37.508,127.109,37.519). A first vertex within 460 metres on each axis of (147, 1496) selects the editable layer. We omit roof-only parts and the whole-building envelope near the tower to avoid filling its stepped profile. Explicit heights take priority. Level estimates use 3.4 metres per storey for this layer, including minimum levels. Six parts have raised bases. The field openCityCount retains its historical name for importer compatibility. No external Open City file is bundled.
- OpenStreetMap API v0.6 map extracts supplement buildings, road ways, parks, water and bridges. Local axes in metres east and south of 127.101° E, 37.526° N. Longitude and latitude scaled by 88300 and 111100 respectively. Rounded to 0.1 m for storage, not survey precision.
- Pinned seoul.json SHA-256 6e7609554a0874723a9bf2831f4979f93aebd05ed1b004e513411a92a59ea142. Use the committed snapshot for exact reproduction. Updates can change coverage, topology and test expectations.

지도 재생성은 선택 사항이다. 잠실과 아래 경계의 OSM XML을 별도로 준비한 경우에만 실행한다. 실험과 테스트에는 원본 파일이 필요 없다.

| XML | bounding box (west, south, east, north) |
|---|---|
| jamsil.osm | 127.094,37.508,127.109,37.519 |
| han.osm | 127.083,37.511,127.119,37.542 |
| west.osm | 127.069,37.508,127.0831,37.547 |
| north.osm | 127.083,37.5419,127.119,37.550 |
| south.osm | 127.083,37.504,127.119,37.5111 |

```sh
python3 extract.py output/jamsil.osm output/han.osm output/west.osm output/north.osm output/south.osm
```

## 서울 교통 흐름 · 680명 / Paired flow study

[통행량](http://127.0.0.1:8743/flow.html) · [3D로 보기](http://127.0.0.1:8743/flow.html?layer=sky) · [지금 몰린 곳](http://127.0.0.1:8743/flow.html?layer=live) · [지역별 단축](http://127.0.0.1:8743/flow.html?layer=gain)

고정 시드 1977로 양안의 500m 격자 중 도로 후보 지점이 12개 이상인 34곳을 고른다. 각 격자에서 출발 후보 세 곳을 복원추출하고 시민 20명을 배정한다. 각 시민은 반대편으로 분류한 구역과 구역 안의 목적지를 차례로 균등 추출한다. N·S 구역은 근사 좌표로 나눈 실험 격자이며 행정구역이나 실제 인구 비중이 아니다. 9개 투표는 A와 B를 선택하는 용도로만 쓴다. 서울의 9개 예시 통행과도 다른 표본이다.

Seed 1977 fixes 680 agents in 34 synthetic origin cells. A coordinate mask approximates the banks. Each eligible 500 m cell has at least 12 road nodes, three origin draws with replacement and 20 commuters. Destination cells on the opposite side and then nodes within them are sampled uniformly. Neither the nine ballots nor the original nine Seoul trips represent this new population.

- 통행량 / Traffic volume — 각 구간을 양방향으로 통과하는 전체 인원. The static layer counts full-trip traversals in either direction. Width and color use square-root scaling and a shared maximum across both maps. Moving dots indicate current positions.
- 지금 몰린 곳 / Crowded now — 100m 격자 안에서 현재 이동 중인 인원. Red saturates at 12 people per cell, with a visual halo. This is simulated occupancy, not measured congestion.
- 지역별 단축 / Time saved by area — 기존 도로만 있을 때와 비교한 1인 평균 절약 초. Mean travel seconds saved per origin cell, including unchanged trips. Both maps share a scale. Select a cell to highlight its moving members. Differences below 0.05 seconds count as ties in the display. CSV contains all cells regardless of filtering.
- 3D로 보기 / In 3D — WebGL 2 and npm ci required. Rotate, zoom and pan both cameras together. The other flow layers use Canvas without Three.js.

각 시민은 0~90초에 출발하며 고정 속도는 시속 22~38km다. 출발지·목적지·속도·시간은 두 도시에서 일치한다. 각 신규 교량은 따로 추가하며 이동 인원에 따라 속도가 변하지 않는다. 정체·수요 변화·실제 정책 효과를 추정하는 모형이 아니다.

A shared clock, origins, destinations, speeds (22–38 km/h) and departure offsets (0–90 s) isolate the routing change. The model has no feedback from traffic density to speeds. All savings are for one synthetic commute, with no annualization.

| 교량 / Bridge | 단축 인원 / Beneficiaries | 총 절약 분 / Minutes saved |
|---|---:|---:|
| A | 174 | 261.1 |
| B | 163 | 167.0 |
| C | 128 | 65.6 |

Run npm test for model checks. With the server, Playwright and FFmpeg ready, npm run flow checks the browser and renders output/sky.png, output/flow.png, output/live.png, output/gain.png, output/flow-light.png, output/flow-short.mp4 and output/flow-preview.gif. The film captions assume the bundled seed and default pair.

## 한강 다리가 사라진다면? / What if the crossings disappeared?

[포털 / Portal](http://127.0.0.1:8743/portal.html) · [20초 체험 / Guided replay](http://127.0.0.1:8743/portal.html?demo)

빛의 경계를 끌면 같은 시각·같은 시점에서 기존 도시와 평행 도시를 비교한다. 처음에는 평행 도시의 네 구간이 모두 닫혀 있다. 지도 위의 버튼으로 구간을 열고 ‘한 사람 비교’에서 시민을 고르거나 ‘두 지점 직접 찍기’로 출발지와 목적지를 고른다. ‘따라가기’에서는 두 카메라가 각 세계의 시민을 추적한다. 재생 중 복구 조건 변경은 출발 시점부터 새 경로로 다시 계산한 결과다.

Swipe the divider to reveal two views of the same moment. The original network stays intact. Four buttons independently restore crossing groups in the alternative network. One person compares paths for the same citizen. Follow mode tracks each traveler independently. Changing the network recomputes the trip from departure, without modeling construction or rerouting in progress.

네 구간은 지도 평면 좌표 x(동쪽), z(남쪽)에 대해 z = min(375, −x−510)인 경계를 가로지르는 도로 연결을 중점의 x로 묶었다. 8개 무방향 연결을 2·1·2·3개로 분류한다. 동쪽 경계는 지도 끝의 도로 묶음이다. 화면에서 제거한 교량 범위는 근사치이며 교량 진입로 일부는 남는다. 철도, 보행자 통행, 지도 밖 우회, 교량 용량 및 정체는 반영하지 않는다. 직접 선택한 지점은 화면상 34픽셀 안의 가장 가까운 도로 노드로 맞춘다. 선택 경로는 즉시 출발, 시속 30km를 가정하고 680명 집계에 넣지 않는다. 좌표는 페이지 메모리에서만 유지한다.

The separator z = min(375, −x−510) identifies eight undirected road edges in the local east/south frame. Edge midpoint x groups them into four corridors, with two, one, two and three edges. The eastern group represents boundary connections. Approximate deck masks may leave stubs. Rail service, pedestrian paths, out-of-area trips, capacity and queues are excluded. Personal points snap to road nodes within 34 screen pixels. These additional trips use 30 km/h and time zero, stay in page memory and are excluded from population metrics.

| 열린 구간 / Open group | 연결 인원 / Connected | 평균 분 / Mean minutes |
|---|---:|---:|
| 없음 / None | 0 | — |
| 잠실대교 / Jamsil only | 680 | 8.86 |
| 잠실철교 구간 / Jamsil Railway Bridge road corridor only | 680 | 10.64 |
| 올림픽대교 / Olympic only | 680 | 11.71 |
| 동쪽 경계 / Eastern boundary only | 680 | 15.40 |
| 전체 / All | 680 | 8.73 |

모든 시민은 애초에 반대편으로 이동하도록 생성됐다. 이 표의 0명은 해당 실험 표본의 도달 가능성에만 해당한다. 출발 전 대기와 연결되지 않은 통행은 평균 계산에서 제외한다.

All generated trips intentionally cross banks. Zero reachable trips is specific to this sample and bounded graph. Means exclude departure offsets and disconnected trips. Run npm test for all 16 network combinations. With the local server and media dependencies ready, npm run portal checks browser interactions and creates stills, output/portal-short.mp4 and output/portal.gif. The guided sequence uses citizen 1 and the pinned snapshot.

## 교량 하나를 닫으면? / Rush hour

[동시 비교](http://127.0.0.1:8743/rush.html) · [최장 대기열](http://127.0.0.1:8743/rush.html?view=peak) · [최대 지연 시민](http://127.0.0.1:8743/rush.html?view=driver)

서울 잠실 도로망에서 한 횡단 구간을 닫고 차량 2,040대의 통행을 비교한다. 기본 설정은 잠실대교 구간 차단, 통행 용량 100%, 출발 시 대기 반영이다. 양쪽을 모두 개방하면 같은 결과가 나와야 한다. 시간 그래프를 눌러 해당 시점을 확인한다. 병목 추적은 평행 도시의 최장 대기 지점으로 두 카메라를 이동한다. 시민 추적은 같은 사람의 두 경로를 따로 따라간다.

The two worlds share 2,040 synthetic drivers and differ only in crossing availability. For a control, select 모두 개방. The graph is seekable. Automatic tracking targets the longest current queue in the alternative city. Driver mode follows the same person independently in each world.

### 합성 가정 / Assumptions

- 기존 표본 680명을 세 집단으로 늘렸다. 출발 지점과 자유 속도는 유지하고 집단별로 같은 강변의 운전자 명단에서 목적지를 83자리씩 순환한다. 출발 시각은 기존 값의 세 배에 집단별 0·65·130초를 더한다. 출발 전 시간은 통행시간에서 제외한다.
- 네 구간에 걸친 방향별 강 횡단 연결마다 양안의 최단 경로를 연결해 후보를 만든다. 강은 한 번만 건넌다. 출발 시 대기 반영은 후보의 자유 통행시간에 현재 시각의 각 도로 진입 대기를 더한다. 실제 도착 시각의 대기를 미리 알지 못하며 주행 중에는 다시 경로를 바꾸지 않는다.
- 각 방향 진입점은 선착순이다. 기본 진입 간격은 일반 도로 0.62초, 잠실대교 1.10초, 잠실철교 구간 2.60초, 올림픽대교 1.65초, 동쪽 경계 1.50초다. 용량 배수를 높이면 이 간격을 배수로 나눈다. 모두 실험용 가정이다.
- 차량 모형은 확대 표시한다. 대기열은 진입 지점에서 집계하며 가장 긴 대기열을 최대 세 개까지 표시한다. 그래프는 초 단위 전체 대기 차량 수다. 한 지점의 최대 대수와 전체 최대 대수가 발생하는 시각은 다를 수 있다. 영상을 포함해 실제 교통량·공간 대기 길이·신호·차선·뒤 교차로 차단은 재현하지 않는다.

Three copies of the 680 commuters retain origin and speed. Destinations rotate by 83 positions per cohort within each origin bank. Departure offsets equal three times the original plus 0, 65 or 130 seconds. Travel times exclude pre-departure time. For each directionally valid crossing edge, join the shortest bank-only paths at either end. Choose the fastest free-flow candidate or add the currently observable entry delays at departure. No future queue knowledge or mid-trip rerouting.

Each directed edge is a FIFO point queue. Minimum entry intervals in seconds are 0.62 on ordinary links and 1.10, 2.60, 1.65, 1.50 on crossing groups 0–3. Divide intervals by the capacity factor. Ties use driver ID. Vehicles are magnified. Queues are aggregated at entrances with up to three labels per view. The chart samples total waiting vehicles at whole seconds. This model does not simulate queue length in metres, upstream spillback, individual lanes or real-world traffic. CSV crossing codes 0–3 follow the order above, −1 indicates no closure.

| 출발 시 경로 선택 / Routing | 모두 개방 / Open | 잠실대교 차단 / Closed |
|---|---:|---:|
| 대기 반영 / Current delays | 9.63 min | 17.97 min |
| 최단 거리 / Shortest distance | 9.44 min | 26.83 min |

Run npm test and, with the server running, npm run rush for browser checks, local captures and the 20-second short. Film captions assume the default experiment. Files are output/rush.png, output/queue.png, output/rush-me.png, output/rush-short.mp4 and output/rush.gif.

## 거리의 신호 · 잠실철교 구간 북행 / Northbound approach

[거리 체험 / Street experiment](http://127.0.0.1:8743/street.html)

앞 단계의 기본 2,040대 실험에서 잠실철교 구간 북행 연결(그래프 노드 5378 → 5399)의 대기 전 도착 시각만 가져온다. 기존 도시에서는 202대, 잠실대교 차단 시에는 756대다. 가상의 180m 직선 진입로에서 새로 계산하므로 기존 도시 모형의 진입 대기 시간을 중복해서 더하지 않는다. 결과는 도시 전체 경로로 다시 전파하지 않는다.

The 2,040-driver model supplies arrival times before entry queuing on directed edge 5378 → 5399. This isolated street experiment replaces that queue and does not feed its delays back into city routing. The scene, signal, lane geometry and vehicle types are illustrative. It uses no street imagery. Underlying demand map © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.

- 0.2초 간격으로 선두부터 갱신하며 정지선·앞차까지의 가용 거리를 넘지 않도록 속도를 제한한다. 차로 변경 없이 입구의 빈 공간이 가장 큰 차로에 배정한다. 빈 공간이 2.5m 미만이면 밖에서 대기한다. 뒤쪽 교차로 차단은 계산하지 않는다.
- 승용차는 4.6m, 버스는 11m이며 차량 번호가 19의 배수일 때 버스로 가정한다. 최소 앞뒤 간격 2m. 보행자는 적색 시작 8초 후부터 시차를 두고 횡단한다. 개별 보행자 수요, 승하차와 보행 대기는 모형에 없다.
- 대기 대수는 진입 전 대기 차량과 정지선 이전 속도 0.5m/s 미만 차량의 합이다. 구간 내 길이는 정지선부터 맨 뒤 대기 차량 후미까지로 최대 180m다. CSV는 1초 간격과 마지막 시점의 두 도시 결과를 담는다. 차량 추적은 각 도시에서 별도 차량을 선택한다.

At each 0.2 s step, update leaders first, limiting progress to the available gap. Vehicles select the roomiest entrance lane, then keep it. An external FIFO holds arrivals if less than 2.5 m is available. Cars and buses are 4.6 and 11 m long, with at least 2 m clearance. Every nineteenth ID is treated as a bus. Queue counts include external waits and vehicles below 0.5 m/s before the stop line. Queue extent is capped at 180 m. Each tracking camera selects its own vehicle. Walkers are signal-timed animations. Neither upstream blocking nor individual pedestrian delays are modeled.

| 2차로 · 차량 녹색 / Green | 기존 평균 대기 / Open | 잠실대교 차단 평균 대기 / Closed |
|---|---:|---:|
| 24 s | 23.4 s | 561.3 s |
| 38 s | 11.3 s | 395.1 s |
| 55 s | 5.9 s | 309.6 s |

적색은 32초로 고정하므로 녹색을 늘리면 보행 기회 간격도 길어진다. 차량 대기시간만으로 최적 신호를 결정할 수 없다. These synthetic results are not a timing recommendation. Extending green with a fixed 32-second red phase also makes pedestrian opportunities less frequent.

Run npm test for all 12 combinations. With the server and media dependencies ready, npm run street verifies browser controls and writes output/street.png, output/aerial.png, output/wheel.png, output/street-night.png, output/street-short.mp4 and output/street.gif.

### 한 운전자 비교 / Compare one driver

동일 ID와 출발 시각을 대조합니다. 두 세계에서 모두 이 구간을 이용한 120명 중 버스 6대를 제외합니다. 기본 두 차로, 녹색 38초에서 최대 차이 사례인 #1276은 실험 시작 665.4초와 1577.6초에 각각 출구를 지납니다. 출발부터 진입점까지는 도시 모형의 시간, 이후에는 진입 대기와 거리 모형의 주행 시간을 포함합니다. 구간 밖에서는 입구 또는 출구를 보여 주며 차량 위치를 추정하지 않습니다. 이 표본으로 전체 시민의 지연을 추정할 수 없습니다.

We match IDs and departure times across scenarios and exclude six buses from 120 common vehicles. Each bar spans departure to the first simulation step past 95 m downstream of the stop line. The difference includes upstream arrival variation, external queuing and street travel. The camera follows the highlighted car only inside the street. This selected sample cannot estimate citywide or workplace arrival delays.

### 한강에서 내 차까지 / Camera descent

거리 화면의 ‘한강에서 내 차까지’를 누르면 기존 도시에서 선택한 운전자의 진입 직전 최대 90초를 6초로 압축해 보여 준다. 항공 시점의 높이는 지도 평면 기준 가상 카메라 값이다. 잠실철교 북행 진입점에서 가상 거리로 전환하고 실제 재생 시간 7초 동안 기존 도시의 차를 따라간 뒤 같은 모형 시각의 두 세계를 비교한다. 거리 밖에서는 입구나 출구를 보여 준다. 움직임 줄이기 설정에서는 정지 상태로 시작한다.

The opening follows the selected baseline driver over up to 90 simulated seconds. The camera blends from the mapped approach node to a separate synthetic street at admission. External waiting time is skipped in this transition. The final split synchronizes both scenes at the baseline entry time plus seven seconds. Use the slider to scrub or Escape to skip. Reduced motion starts paused.

With the local server running and Playwright Chromium installed, run `node tests/descent-test.js` for browser checks and `node scripts/descent-film.js` for a portrait video in `output/descent.mp4` (requires FFmpeg with libx264).

To refresh only the editable district on the pinned road network, run `python3 extract.py output/jamsil.osm`. This overwrites `seoul.json`. Live extracts change over time. Recheck the graph indices and snapshot tests after rebuilding.

### Open City 파일로 잠실 건물 교체 / Jamsil building import

[잠실 비교 화면](http://127.0.0.1:8743/seoul.html#jamsil)에서 색으로 강조한 기본 형상 128개를 숨기거나 표시한다. ‘예제 파일 받기’는 저장된 형상을 잠실 로컬 좌표로 역변환한다. 원본 ID와 이름은 복원하지 않는다. ‘파일 열기’는 이 화면의 두 세계에 동일한 건물 묶음을 교체한다. 지도의 다른 건물, 교통망, 통행 결과는 유지한다. 기본값 복원 또는 새로고침으로 취소한다. 원점이 다른 파일은 좌표 범위 검사만으로 구별할 수 없으므로 잠실 파일만 사용한다.

The browser reads a local file in the Jamsil Open City layout documented below. The selected building layer appears here and in the aerial flight opened from this view. There is no upload, persistence, live sync or automatic alignment. Pages opened separately use the bundled snapshot. The example reconstructs geometry from rounded coordinates and uses placeholder metadata. It is not the original dataset. Other extracts may overlap the fixed OSM context.

- Each map.b row starts with [id, name, u, z, height, base, source, flatPolygon]. The first four fields are ignored. Source is 0, 1 or 2. Local east/south metres are shifted by +132.45 and +1444.3 and rounded to 0.1 m.
- Limits are 5 MB, 1–1,500 records, 3–1,024 points per ring, 50,000 points total, local coordinates within ±1,200 m and 0 ≤ base < height ≤ 1,000 m. Use simple rings. Nonzero signed area is checked but self-intersections are not fully validated.
- Run npm test for the bundled geometry round trip. With the local server and Playwright Chromium installed, run node scripts/open-city-capture.js for browser checks.

[스카이라인 비교](http://127.0.0.1:8743/seoul.html#compare)에서는 기본 잠실 형상 128개의 높이와 바닥 고도를 절반으로 줄인 합성 예시를 연다. 슬라이더 왼쪽은 기본 형상, 오른쪽은 변경 형상이다. ‘두 도시 나란히’는 양쪽 모두 변경 형상으로 경로를 비교한다. ‘이 도시에서 비행’은 선택한 형상을 항공 장면에 적용한다. 도로와 수요는 동일하며 거리 확대 장면은 가상 도로다.

The skyline slider uses one camera. The left side shows bundled geometry and the right side shows the selected Jamsil layer. The 50% preset halves both roof and base elevations of the 128 bundled parts. Route comparison uses the selected geometry on both sides. An embedded flight receives only reconstructed geometry, a preset label and the theme within the same origin. Street geometry, routing and traffic demand remain unchanged.

### 잠실 규모와 출근 수요 / Skyline and demand

[수요 실험](http://127.0.0.1:8743/seoul.html#demand)은 기본 건물과 선택한 건물의 밑면적 × (지붕 고도 − 바닥 고도) 합을 비교한다. 겹친 부속 형상도 합산하므로 상대 규모 지수로만 사용한다. 타워 기준점 (147, 1496) 반경 600m에 도착하는 174대만 조정한다. 두 세계의 교량 조건은 동일하다. 지도 아래 아홉 통행과 비행의 교통은 별개다. 로컬 파일도 같은 범위를 표현해야 의미가 있다. 인구, 용도, 실제 교통량 추정에는 사용할 수 없다.

The demand multiplier is 1 + sensitivity × (relative mass − 1), capped at 2. With a complete comparable Jamsil layer, the default doubles all roof and base elevations. Target trips are rounded to the nearest integer. Reductions retain evenly spaced trips in cohort order. Additions repeat evenly spaced routes with deterministic departures 1–29 seconds later. Both sides run the 2,040-driver rush model with the selected closure, adaptive routing and unit capacity. The modified side adjusts the trip count before simulation. Average wait includes every link. Peak counts waiting drivers across links sampled each second. Crossing bars show trip counts and delays at the crossing entry only. The fourth gate is a map boundary. The separate map and flight keep their own traffic. Browser checks use `node scripts/skyline-capture.js` with the local server running.

---

작성 방식: **AI 보조 · 사람 검토 예정** · [AI 생성 콘텐츠 표시 정책 v1.0](https://github.com/mossland/Disclosure-and-Materials/blob/main/disclosures/2026/2026-09-16_ai-content-labelling-policy.md)

Authoring: **AI-assisted · human review pending** · [AI-Generated Content Labelling Policy v1.0](https://github.com/mossland/Disclosure-and-Materials/blob/main/disclosures/2026/2026-09-16_ai-content-labelling-policy.md)
