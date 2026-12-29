# 두 강의 교량 실험 / River Atlas

README의 로컬 실행 후 [런던](http://127.0.0.1:8743/atlas.html#london) 또는 [서울](http://127.0.0.1:8743/atlas.html#seoul)을 연다. 출발지 12곳과 목적지 20곳의 조합 240건을 사용한다. 출발지와 목적지는 각 도시의 직사각형 표본 구역에서 고정 난수로 선택한다. 화면의 첫 통행은 최대 우회 사례다. 우회하지 않은 통행도 전체 평균에 포함한다.

Each city uses its own 12 × 20 origin and destination pairs, sampled without replacement in each zone with seed 1977. Each closure removes one or two road links across the selected bridge in both directions. Dijkstra minimizes planar distance. Both views share a clock at 18× and use 30 km/h. White points disappear at arrival except for the selected traveler. The bridges remain visible for orientation.

| 차단 / Closure | 우회 / Longer trips | 평균 추가 거리 / Mean extra |
|---|---:|---:|
| Westminster | 92 / 240 | 441 m |
| Waterloo | 128 / 240 | 380 m |
| Jamsil | 220 / 240 | 1,058 m |
| Jamsil railway bridge road corridor | 20 / 240 | 17 m |

모든 수치는 합성 결과다. 지도 경계와 출발지·목적지 선정에 민감하다. 두 도시의 교통 성능을 비교하거나 정책 효과를 추정할 수 없다. 서울의 기존 신호 실험과 별도 모형이다.

The cropped networks omit external alternatives, turn restrictions, one-way constraints, congestion, signal timing and much access information. This is a sensitivity illustration. Results cannot support cross-city rankings, navigation or predictions. The synthetic samples are independent of the rush-hour and street experiments.

## 지도 / Maps

London uses a derivative database under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Keep attribution with the maps. Seoul sources and database terms are in [SEOUL.md](SEOUL.md).

런던은 OpenStreetMap API v0.6의 [중심부](https://api.openstreetmap.org/api/0.6/map?bbox=-0.127,51.497,-0.104,51.511) 및 [북쪽](https://api.openstreetmap.org/api/0.6/map?bbox=-0.127,51.510,-0.104,51.515) 자료를 병합했다. 사용자 정보와 원본 XML은 포함하지 않는다. 건물 높이에는 층수 환산 및 추정값이 포함된다.

Coordinates use local east/south metres relative to −0.1155°, 51.504° with 69200 and 111100 m per degree. The Thames is drawn from eight joined outer ways of relation 28934 with a simplified closure beyond the study area. Polygon holes and some buildings are omitted. Only the largest connected road component is routed.

Use the committed london.json snapshot for reproduction. SHA-256 is 4b74b0fdcaf00e2eaf8537a1b2350c1c5f2313c350744dfef9aa23779023da97. Run `npm test` and, with the local server and Playwright Chromium, `node scripts/atlas-capture.js`. Optional rebuilding via `python3 london.py output/london.xml output/north.xml` overwrites the snapshot. Future extracts may require remapping river ways and bridge indices in atlas-model.js.

## Parallel Earth

[지구본 열기 / Open the globe](http://127.0.0.1:8743/earth.html)

지구본을 드래그해 회전하거나 도시 버튼을 누른다. 25초 동안 지구가 돌아가고 해안선에서 도시 지도로 전환된 뒤, 같은 카메라가 두 화면으로 갈라진다. 첫 사례는 각 도시의 기본 교량에서 우회 거리가 가장 긴 가상 통행이다. 재생 막대는 연출 시간이다. 개방 쪽이 도착할 때까지 두 경로에 같은 이동 거리를 적용한다. ‘지도 조작’에서 모형 시계와 다른 표본을 확인할 수 있다.

The globe and local street maps use separate coordinate systems. The transition between scales is an artistic dissolve. The camera visits a landmark, then splits the same view into two synchronized perspectives. The 25-second sequence follows both travelers on one simulation clock. The interactive atlas provides a separate simulation clock.

### 표현과 한계 / Visual interpretation

야간 지도는 해안과 도로의 선, 창문 불빛과 어두운 물의 명도 차이를 강조한다. 종이 판화는 건물의 면을 좁은 색 범위와 사선 무늬로 구분한다. 두 모드 모두 지도에 없는 세부 외관과 보행자 얼굴을 상상해 채우지 않는다. 흰 점은 가상 통행, 지구의 빛 무늬와 창문은 장식이다. 런던 아이는 길쭉한 건물 윤곽을 단순화한 관람차로 대체했다. 형상과 색은 실측 복원이 아니다.

Night mode uses illuminated coastlines, roads and stylized windows. Print mode uses flat tonal planes, hatching and paper grain. The observation wheel is a procedural approximation aligned to a mapped footprint. Globe flecks represent neither population nor observed light. The sequence does not use satellite imagery, photo textures or continuous regional terrain.

Globe land outlines use [Natural Earth 1:110m land](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/) ([terms](https://www.naturalearthdata.com/about/terms-of-use/)). The bundled land.json contains the outer rings of 127 polygons from [the vector dataset](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson), rounded to 0.001 degrees. Small coast features and holes are omitted. SHA-256 is 4f6e9a66f41aaefb0d2693b4d112abdb440b26186c92727e70abee7cdfc7d566. Local map credits and limitations above still apply.

With the local server running, run `node scripts/earth-capture.js` for interaction checks and stills. Run `node scripts/earth-film.js` with FFmpeg and libx264 for sequential 26-second exports (one second on the globe and 25 seconds of motion) in output/another-earth-seoul.mp4 and output/another-earth-london.mp4.

### 거리에서 · 미니어처 / Street level and miniature

‘거리에서’를 누르면 두 카메라가 같은 시민의 개방·차단 경로를 따라 내려간다. 움직임 줄이기를 켜면 차량 장면에서 멈춘다. 시민 선택 메뉴는 도시별 240건을 우회 거리순으로 정렬한다. ‘미니어처’는 따뜻한 색의 지붕, 단순한 나무와 자동차, 화면 위아래의 초점 흐림을 사용한다. 도로 폭, 가로등, 가로수, 도착선, 차량은 연출용이다. 시야 확보를 위해 차량 주변 건물을 일부 숨기고 도착선 너머로 도로를 짧게 연장해 그린다.

The two cameras track the same synthetic Atlas traveler, independently following the open and closed paths. Motion is accelerated until 15 seconds. The last ten seconds use a local queue by default or constant 30 km/h when toggled off. The camera approaches the last 64 metres of the open trip (or 75% of a shorter trip). Each car stops at its own endpoint. The closing sentence gives the time difference from the full trip distances at the chosen car speed. It leaves the local queue out. The miniature is an illustrative cutaway with a shallow-focus effect and synthetic street furniture. No geometry beyond an endpoint affects the calculation. This does not use the separate street signal model or its driver IDs.

### 거리에서 보이는 정체 / Local queues

기본 시나리오에서 개방 쪽 목적지 64m 전부터 10초를 비교한다. 두 차량은 같은 누적 거리에서 출발한다. 두 경로에서 각각 개방 쪽 총 거리보다 32m 짧은 누적 거리의 방향성 도로 구간을 찾는다. 같은 방향으로 해당 구간을 이용한 합성 통행 건수를 세므로 두 세계에서 비교되는 도로의 위치는 달라질 수 있다. 해당 통행이 실제로 동시에 도착했다고 가정하지 않는다.

실험에서는 나머지 통행을 180초에 균등 배분하고 앞선 12초의 도착량을 초기 대기열로 쓴다. 신호는 5초 뒤 녹색이 된다. 빨간 막대는 현재 0.5m/s 미만 차량 수를 9대에서 포화되도록 표시한다. 숫자는 전체 정지 대수다. 보행자는 보도에서 서로 다른 보폭과 속도로 걷는다. 반대 차로와 보행자는 장식이며 차량과의 충돌, 횡단, 보행 신호를 계산하지 않는다. 전 구간의 지연이나 실제 교통량을 추정할 수 없다.

For each path, count the synthetic trips sharing the directed link sampled at the open trip length minus 32 m. This is a route count, not observed simultaneous occupancy. The paired paths can be on different roads. At street entry both drivers have covered the same distance. The starting queue is floor((count − 1) × 12 / 180). Place up to eight vehicles ahead of the focal car and the rest behind it. The signal holds for five more seconds. At 0.05 s intervals the lead vehicle obeys the stop line and followers maintain at least 6.8 m center spacing along the route. Interpolation makes scrubbing deterministic. Stopped means below 0.5 m/s in this queue, excluding parked arrivals. Scenery traffic and sidewalk walkers are independent. The local delay is not propagated through the atlas or used to predict whole-trip arrival times.

| 기본 합성 사례 / Default sample | 구간 이용 / Trips (open → closed) | 10초 이동 / Distance in 10 s |
|---|---:|---:|
| Seoul #213 | 12 → 168 | 64.0 → 6.4 m |
| London #85 | 12 → 100 | 64.0 → 21.7 m |

These are the largest route detours in the two initial samples. Use the traveler selector for other cases. Run `node scripts/earth-film.js --street` to render both miniature street clips sequentially, including a one-second final hold. Output stays local.

## 추가 도시 / Four additional regions

각 실험은 아래 경계 내부의 일부 지역만 다룬다. 도쿄와 파리는 서울·런던과 같은 240건 표본 및 거리 대기열 모형을 사용한다. 뉴욕과 두바이는 별도의 가정을 사용한다. 지도 형상은 실제 건물 수와 다를 수 있다.

- **New York · 미드타운** — 같은 도로 중심선 경로를 자동차 30 km/h와 보행 5 km/h로 이동한다. The longest sampled trip appears first. The car-free world replaces vehicles with walkers. Sidewalk routing, subway access, signal timing, crossings and real modal behavior are omitted. Both sides share endpoints and a clock. This is a fixed-speed thought experiment.
- **Tokyo · 시부야** — 교차로 중심 노드에 연결된 도로 여섯 개를 차량 경로에서 제외한다. The pedestrian-only experiment removes motor access at the sampled junction. 73 of 240 trips become longer. Mean additional distance including unchanged trips is 19 m. Pedestrian capacity is not estimated.
- **Paris · 센강** — 추출 범위에서 온전히 연결되는 두 차량 교량 중 퐁루아얄 또는 콩코르드교를 선택한다. Closing Pont Royal lengthens 233 sampled trips (mean across all trips 1,264 m). Closing Pont de la Concorde lengthens seven (mean 8 m). The small extract excludes many alternatives. This does not close half of all Paris bridges. The Seine uses joined outer ways 123374200 and 930786304.
- **Dubai · 다운타운** — 같은 건물 윤곽의 높이를 12, 24, 48, 100m로 제한해 비교한다. At 24 m, 189 of 1,196 building or part records change. The original layer includes height-tagged parts around the tower in place of a single extruded shell. Overlapping parts and estimated heights preclude inference about usable floor area, occupants or actual planning effects. No travel model runs here.

## 가정을 바꾸면 / When the assumptions move

[정책 효과 / Policy effects](http://127.0.0.1:8743/effects.html)

위의 결과는 통행 240건을 한 번 뽑아 자동차가 시속 30km로 달린다고 가정한 값이다. 정책 효과 화면은 같은 정책을 다른 가정으로 다시 계산한다. 모든 값은 합성 결과이며 실제 교통을 예측하지 않는다.

- **표본** 같은 구역에서 출발지 12곳과 도착지 20곳을 1,000번 다시 뽑는다. 첫 번째가 위의 표본이고 나머지는 같은 난수열을 이어서 쓴다. 범위는 1,000번 중 가운데 90%다.
- **모든 통행** 구역 안의 출발지와 도착지를 빠짐없이 짝지은 값이다. 가정을 비교하는 표는 이 값을 쓴다.
- **구역** 출발·도착 구역의 가운데를 그대로 두고 가로와 세로를 0.75배, 1.25배로 바꾼다.
- **속도** 자동차 10~60km/h, 뉴욕의 보행 3~7km/h. 자동차 속도는 같은 도시의 두 정책에 똑같이 적용되므로 순위를 바꾸지 않는다.
- **정체** 서울에만 있는 별도 모형(rush-model.js)에서 차 510대와 2,040대가 다리 앞에서 차례를 기다린다.
- **높이** 두바이 형상 1,196개 중 높이가 기록된 것은 242개다. 나머지는 층수나 건물 종류로 추정했으므로 추정한 높이만 0.5~3배로 바꾼다.

"달라진다"는 표시(▲▼)는 통행 240건을 다시 뽑을 때 생기는 범위를 벗어났다는 뜻이다. 두바이에서는 추정 그대로일 때보다 10% 넘게 다르다는 뜻이다.

The results above come from one draw of 240 trips with cars at 30 km/h. The policy effects page recomputes the same policies under other assumptions. Every value is synthetic. Origins and destinations are drawn 1,000 times from the same zones. The first draw is the published sample, later draws continue the same random sequence, and ranges cover the middle 90%. "All trips" pairs every origin node with every destination node in the zones, and the comparison table uses these shares. Zone sizes scale the sides of both rectangles around their centres. Car speed applies to both policies of a city alike and cannot change their order. The queue rows use the separate rush-hour model (Seoul only). In Dubai only the 954 estimated heights are scaled, never the 242 recorded ones. The marks ▲▼ show values outside the range of the 1,000 draws, or in Dubai values more than 10% away from those with the estimates as they are.

| 차단 / Closure | 첫 표본 / First sample | 1,000번의 가운데 90% / Middle 90% of draws | 모든 통행 / All trips | 좁은 구역 / Smaller zones | 넓은 구역 / Larger zones |
|---|---:|---:|---:|---:|---:|
| Jamsil | 2 min 7 s | 1 min 50 s – 2 min 44 s | 2 min 17 s | 2 min 29 s | 2 min 6 s |
| Jamsil railway bridge road corridor | 2.0 s | 0 – 2.0 s | 0.7 s | 0.1 s | 1.8 s |
| Westminster | 53 s | 9.4 s – 1 min 3 s | 34 s | 58 s | 34 s |
| Waterloo | 46 s | 20 s – 1 min 3 s | 41 s | 19 s | 51 s |
| Pont Royal | 2 min 32 s | 2 min 22 s – 2 min 50 s | 2 min 37 s | 2 min 44 s | 2 min 7 s |
| Pont de la Concorde | 0.9 s | 0 – 3.3 s | 0.5 s | 0 s | 7.4 s |
| Shibuya crossing | 2.3 s | 1.7 – 5.8 s | 3.7 s | 5.9 s | 2.6 s |

서울과 파리에서는 어떤 다리를 닫을 때 더 늦어지는지가 1,000번 모두 같다. 런던에서는 정해지지 않는다. 첫 표본에서는 웨스트민스터교가 더 늦지만 1,000번 중에서는 388번뿐이고 612번은 워털루교가 더 늦다. 구역을 좁히면 940번이 웨스트민스터교, 넓히면 715번이 워털루교다.

In Seoul and Paris the same closure delays more in all 1,000 draws. In London the order is not settled: Westminster delays more in the first sample but in only 388 of the 1,000 draws. Smaller zones favour Westminster (940) and larger ones Waterloo (715).

계산 결과는 effects.json에 저장한다. 모형이나 지도를 바꿨다면 `node scripts/effects-data.js --write`로 다시 만든다. 옵션 없이 실행하면 저장된 파일이 지금의 모형과 같은지 확인한다. The results are saved in effects.json. Run the script with `--write` after changing the model or a map, and without it to check that the file still matches.

### 재현 / Reproduction

All four JSON snapshots are derivative databases under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Raw XML, user information and feature names are excluded. Each snapshot stores numeric geometry and graph indices plus attribution. Use the committed snapshots for offline experiments. Optional rebuilding uses the OpenStreetMap API v0.6 map extracts below. Run `python3 regions.py CITY output/first.xml` with the matching lowercase file stem. For Paris, append the second local XML path in the listed order. Rebuilding overwrites the snapshot. New extracts can require remapping edge indices. Coordinates are rounded to 0.1 m using approximate local east and south scales defined in regions.py.

| File stem | OSM bounds | SHA-256 |
|---|---|---|
| newyork | [Midtown](https://api.openstreetmap.org/api/0.6/map?bbox=-73.997,40.750,-73.975,40.764) | ef26fc6e14904d27375ff68e492e2713cdc1ea422744ec30d21a3009d263ff51 |
| tokyo | [Shibuya](https://api.openstreetmap.org/api/0.6/map?bbox=139.693,35.653,139.710,35.666) | 7cc68cd19c2a1a6b7044bd21522220d83fcb4d8cdc22c1f2686534fcbd08e9b6 |
| paris | [West](https://api.openstreetmap.org/api/0.6/map?bbox=2.317,48.854,2.330,48.866), [East](https://api.openstreetmap.org/api/0.6/map?bbox=2.329,48.854,2.342,48.866) | 2d216e00c4b156d499f256fd0565aff511177ac76adfadc2fb662d8d14306867 |
| dubai | [Downtown](https://api.openstreetmap.org/api/0.6/map?bbox=55.262,25.188,55.286,25.206) | 4336e91cf1797a683ae5e0b015a477506ae96582723af222abd6d439f40b7240 |

Use `npm test` for model checks. With the local server and Playwright installed, `node scripts/regions-capture.js` checks globe selection and the four new scenarios. `node scripts/regions-film.js` uses FFmpeg to render the 16-second local portrait preview in output/four-cities.mp4.

---

작성 방식: **AI 보조 · 사람 검토 예정** · [AI 생성 콘텐츠 표시 정책 v1.0](https://github.com/mossland/Disclosure-and-Materials/blob/main/disclosures/2026/2026-09-16_ai-content-labelling-policy.md)

Authoring: **AI-assisted · human review pending** · [AI-Generated Content Labelling Policy v1.0](https://github.com/mossland/Disclosure-and-Materials/blob/main/disclosures/2026/2026-09-16_ai-content-labelling-policy.md)
