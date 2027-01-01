# Sources and reuse · 출처와 사용 조건

## Original work

[MIT](LICENSE) covers the original program, text, scripts, tests and fictional inputs (`city.json`, `plurality.json`, `runoff.json`). It also covers our original artwork in the previews, subject to the underlying map attribution below. No rights to project names or logos are granted by this notice.

## Parallel Cities · [Three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE) · [MIT](LICENSE)

| Web | Sources · Δ | Code |
| --- | --- | --- |
| [world](https://mosslandopendevs.github.io/parallel-cities-oss/world.html) | [WORLD.md](WORLD.md) | [world-model.js](world-model.js) |
| [trail](https://mosslandopendevs.github.io/parallel-cities-oss/trail.html) | [TRAIL.md](TRAIL.md) | [trail-model.js](trail-model.js) |
| [trail-quest](https://mosslandopendevs.github.io/parallel-cities-oss/trail-quest.html) | [TRAIL-QUEST.md](TRAIL-QUEST.md) | [trail-quest.js](trail-quest.js) |
| [festival](https://mosslandopendevs.github.io/parallel-cities-oss/festival.html) | [FESTIVAL.md](FESTIVAL.md) | [festival-model.js](festival-model.js) |
| [clocks](https://mosslandopendevs.github.io/parallel-cities-oss/clocks.html) | [CLOCKS.md](CLOCKS.md) | [clock-model.js](clock-model.js) |
| [midnight](https://mosslandopendevs.github.io/parallel-cities-oss/midnight.html) | [MIDNIGHT.md](MIDNIGHT.md) | [midnight-model.js](midnight-model.js) |
| [observatory](https://mosslandopendevs.github.io/parallel-cities-oss/observatory.html) | [OBSERVATORY.md](OBSERVATORY.md) | [observatory-model.js](observatory-model.js) |
| [transfer](https://mosslandopendevs.github.io/parallel-cities-oss/transfer.html) | [TRANSFERS.md](TRANSFERS.md) | [transfer-model.js](transfer-model.js) |
| [library](https://mosslandopendevs.github.io/parallel-cities-oss/library.html) | [LIBRARY.md](LIBRARY.md) | [library-model.js](library-model.js) |
| [melbourne](https://mosslandopendevs.github.io/parallel-cities-oss/melbourne.html) | [MELBOURNE.md](MELBOURNE.md) | [melbourne-model.js](melbourne-model.js) |
| [reach](https://mosslandopendevs.github.io/parallel-cities-oss/reach.html) | [REACH.md](REACH.md) | [reach-model.js](reach-model.js) |
| [counters](https://mosslandopendevs.github.io/parallel-cities-oss/counters.html) | [COUNTERS.md](COUNTERS.md) | [counters-model.js](counters-model.js) |
| [bike](https://mosslandopendevs.github.io/parallel-cities-oss/bike.html) | [BIKES.md](BIKES.md) | [bike-model.js](bike-model.js) |
| [budget](https://mosslandopendevs.github.io/parallel-cities-oss/budget.html) | [BUDGET.md](BUDGET.md) | [budget-model.js](budget-model.js) |
| [bike-trade](https://mosslandopendevs.github.io/parallel-cities-oss/bike-trade.html) | [BIKE-TRADE.md](BIKE-TRADE.md) | [bike-trade-model.js](bike-trade-model.js) |
| [plaza](https://mosslandopendevs.github.io/parallel-cities-oss/plaza.html) | [PLAZA.md](PLAZA.md) | [plaza-model.js](plaza-model.js) |
| [moc-cart](https://mosslandopendevs.github.io/parallel-cities-oss/moc-cart.html) | [MOC-CART.md](MOC-CART.md) | [moc-cart-model.js](moc-cart-model.js) |
| [moc-depot](https://mosslandopendevs.github.io/parallel-cities-oss/moc-depot.html) | [MOC-DEPOT.md](MOC-DEPOT.md) | [moc-depot-model.js](moc-depot-model.js) |
| [moc-fair](https://mosslandopendevs.github.io/parallel-cities-oss/moc-fair.html) | [MOC-FAIR.md](MOC-FAIR.md) | [moc-fair-model.js](moc-fair-model.js) |

## MOC replay

The two-agent and charging scenes use original procedural models with [Three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE) (MIT). The 3D stadium is schematic. The [calendar comparison](SIGNAL.md) uses the Seoul Metro and Seoul venue records credited in [MARKET.md](MARKET.md). Input prices, handouts and robot traces are educational examples. No token exchange rate is used.

The [three follow-up studies](MOC-STUDIES.md) use adapted NESO Carbon Intensity data (CC BY 4.0), a graph adapted from the GTFS.org Pathways tutorial (CC BY 3.0), and three unaltered Open Access JPEGs from The Metropolitan Museum of Art (CC0). See the linked study notes for individual credits and original records.

## Jamsil station records and event listings

The following tables are separate from the map databases. The counts are aggregated and joined by station code. The program's MIT license does not replace the sources' terms.

- [Seoul Metro via Seoul Open Data Plaza, OA-12921](https://data.seoul.go.kr/dataList/OA-12921/A/1/datasetView.do). Saturday exits from 13:00 to 14:00, 2023–2025. The extracted two-site series is in [market-observations.js](market-observations.js) and the disjoint comparison pairs are in [market-network.js](market-network.js).
- [Seoul Metropolitan Government, Seoul T Data, 지하철역_GEOM (역사마스터)](https://t-data.seoul.go.kr/dataprovide/trafficdataviewfile.do?data_id=36). Station locations, attribution required. The two station points were extracted into the observations table. Source and coordinates are credited in the map's information panel.
- [Seoul Metropolitan Government, Sports Facilities Management Office, OA-15497](https://data.seoul.go.kr/dataList/OA-15497/A/1/datasetView.do). The two venue schedules are reduced to record numbers, category codes, dates and the latest filing or update day. Record titles, links, contact information and ticketing details are excluded.
- The three Jamsil images under [docs](docs/) show the same datasets over OpenStreetMap. © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

See [MARKET.md](MARKET.md) for source files, checksums, geographic limitations and the simulation rules.

## Decision replay and derived summaries

- The station results and illustrations use the Seoul sources described above. The fee, two-agent reservation policies and slot drawings are simulation inputs. The numeric results in the agent screenshots use the same attribution as the station experiment.
- Counts and direction masks in [agent-pairs.js](agent-pairs.js) are derived from the [G1 workspace](https://github.com/MosslandOpenDevs/physical-sim-lab/tree/main/web/public/robots/workspace) and [pulse study](https://github.com/MosslandOpenDevs/physical-sim-lab/tree/main/web/public/robots/balance) by Mossland OpenDevs, Physical Simulation Lab, [Apache License 2.0](https://github.com/MosslandOpenDevs/physical-sim-lab/blob/main/LICENSE). The tables are reduced to grouped outcomes and fall bits. The restart test includes one G1 job report with four time samples per run. The matcher checks seven exact report digests. This project does not package the robot model or simulator.
- [Helium Mobile public data](https://docs.helium.com/network-data/mobile-network-data/) provides the daily usage report partitions listed in scripts/network-partitions.csv. The inventory contains source object names, checksums and row counts only. Use the original provider terms for data retrieval and redistribution. See [AGENT.md](AGENT.md) for the aggregation rules and limits.

## Map databases

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The modified databases below are distributed under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Individual OSM contents are subject to the [Database Contents License](https://opendatacommons.org/licenses/dbcl/1-0/). Machine-readable copies are included in this repository.

| Files | Transformations and sources |
| --- | --- |
| [seoul.json](seoul.json) | [Seoul extraction notes](SEOUL.md). Projected and rounded OSM ways, estimated heights, building parts and a connected road graph. The editable Jamsil layer was generated directly from OSM XML. |
| [london.json](london.json), [tokyo.json](tokyo.json), [paris.json](paris.json), [newyork.json](newyork.json), [dubai.json](dubai.json) | [Atlas bounds and checksums](ATLAS.md). Selected local geometries and transport links where applicable. Some heights are estimated. |
| [market-stadium.js](market-stadium.js) | [Jamsil bounding box](https://api.openstreetmap.org/api/0.6/map?bbox=127.0698,37.5104,127.0815,37.5186). The [extractor](scripts/market-stadium.py) projects the ballpark, main stadium and arena outlines and pitch geometry into the Seoul scene. Derived geometry © OpenStreetMap contributors, ODbL 1.0. |
| [land.json](land.json) | Public domain [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) land outlines at 1:110m, simplified to exterior rings. This file is separate from the OSM databases. |

Preserve attribution and license links when sharing maps. When redistributing a modified OSM database or publicly using a work made from it, review [ODbL sections 4.2–4.6](https://opendatacommons.org/licenses/odbl/1-0/) for notice, share-alike and database access obligations. For images and video include a visible credit and the [OSM copyright link](https://www.openstreetmap.org/copyright) in the accompanying text. See the [OSMF attribution guidelines](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines).

The Shibuya previews in [docs](docs/) use [tokyo.json](tokyo.json). The scene layout and timing are illustrative. No real trip histories are included.

[effects.json](effects.json) holds only counts and means that [scripts/effects-data.js](scripts/effects-data.js) computes from the city databases and synthetic trips. The policy effects previews use [london.json](london.json).

## Optional inputs and software

The Jamsil importer accepts compatible Open City files supplied by the user. No separate Open City dataset is distributed here. Obtain permission for your own input and for any images or data you intend to redistribute. A valid file format says nothing about permission.

The lockfile identifies [Three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE) (MIT) and [Playwright](https://github.com/microsoft/playwright/blob/main/LICENSE) (Apache-2.0). The hosted demo includes the required Three.js modules and their [MIT notice](https://mosslandopendevs.github.io/parallel-cities-oss/vendor/three/LICENSE). Playwright is a development dependency. Browser and video tools are not bundled. Chromium has its own third-party notices and FFmpeg licensing depends on the build, including use of libx264.

## 한국어

여섯 도시의 지도는 © OpenStreetMap contributors의 자료를 변환한 ODbL 1.0 데이터베이스입니다. 위 파일에서 기계 판독 가능한 원본을 받을 수 있습니다. 지도·영상 공유 시 출처와 라이선스를 표시하고, 수정한 데이터베이스를 사용하는 경우 동일 조건 배포 및 데이터 제공 의무를 확인하세요. 지구본의 Natural Earth 육지 윤곽은 퍼블릭 도메인입니다.

잠실 기본 지도는 OSM 자료로 생성했습니다. Open City는 선택적으로 파일을 불러오는 형식입니다. 별도 원본은 포함하지 않으며, 외부 파일의 사용·재배포 권한은 해당 제공처의 조건을 따릅니다.

## Wind observations

- [NOAA National Weather Service · Central Park (KNYC)](https://api.weather.gov/stations/KNYC/observations?limit=24) · `ny-wind.js` · 2026-12-20 – 2026-12-21 UTC · km/h
- [Public domain · National Weather Service Disclaimer](https://www.weather.gov/disclaimer) · [Web Service API](https://www.weather.gov/documentation/services-web-api)

---

작성 방식: **AI 보조 · 사람 검토 예정** · [AI 생성 콘텐츠 표시 정책 v1.0](https://github.com/mossland/Disclosure-and-Materials/blob/main/disclosures/2026/2026-09-16_ai-content-labelling-policy.md)

Authoring: **AI-assisted · human review pending** · [AI-Generated Content Labelling Policy v1.0](https://github.com/mossland/Disclosure-and-Materials/blob/main/disclosures/2026/2026-09-16_ai-content-labelling-policy.md)

AI-assisted · human-reviewed (MOC replay, Jamsil records and decision replay attributions) · [AI content labelling policy](https://github.com/mossland/Disclosure-and-Materials/blob/main/disclosures/2026/2026-09-16_ai-content-labelling-policy.md)
