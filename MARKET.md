# Picking a pop-up site in Jamsil

The same 52 Saturdays support three different questions. Which station leads on more days? Which has more exits in total? Where could a stall distribute more cards if it ran out each day?

## A replay in three steps

1. Run `npm ci`, then `npm start`. Open [the Saturday map](https://mosslandopendevs.github.io/parallel-cities-oss/market.html?lang=en&date=2024-09-21). Use the date slider or its arrow keys. A and B are Line 2 stations Jamsilsaenae (217) and Sports Complex (218).
2. Pick one site. With 250 cards, the 2024 replay gives A 3,752 and B 3,875. In 2025 A has 3,731 and B has 3,610. Raise stock to 275 and B edges ahead by four cards in 2025. Omitting one date at a time reverses that result in 13 of 52 trials. Leave-one-out counts measure sensitivity, not probability.
3. Select [a mobile stand](https://mosslandopendevs.github.io/parallel-cities-oss/market.html?lang=en&pick=wait&mode=roam&cost=20). Change the number of reference days, site rule and moving cost. The example vote represents 27 fictional ballots in three groups, kept separate from the passenger records. A 15–12 overall choice becomes 1–2 by group. No wallet or voter identifier is involved.

For Korean use `lang=ko`. For Japanese use `lang=ja`. The camera supports drag, wheel, pinch and reset. A flat map remains available without WebGL. The map shows station locations and two observed counts per Saturday. It does not trace individuals, rank exits within a station or describe an indoor layout.

## Observations and limits

- [Seoul Metro, OA-12921](https://data.seoul.go.kr/dataList/OA-12921/A/1/datasetView.do). Use the original annual CSVs for 2023, 2024 and 2025 (download entries 45, 44 and 46). Files for 2023 and 2024 are listed as 서울교통공사_역별 시간대별 승하차인원. The 2025 file is 서울교통공사_역별 일별 시간대별 승하차인원_20251231.csv. Use the exact raw bytes. Only the 13:00–14:00 Seoul-time exit count on Saturdays is compared. This excludes Line 9, street traffic and other hours.
- [Seoul Metropolitan Government, Seoul T Data, 지하철역_GEOM (역사마스터)](https://t-data.seoul.go.kr/dataprovide/trafficdataviewfile.do?data_id=36) provides representative points in longitude and latitude order. A is (127.086162, 37.511687), B is (127.073704, 37.511022). A separate [Seoul Metro file, OA-22534](https://data.seoul.go.kr/dataList/OA-22534/S/1/datasetView.do) dated 2025-08-14 places 217 near station 215, about 1.85 km from the master entry. We use the master positions and match counts by line and number.
- [Seoul Sports Facilities Management Office, OA-15497](https://data.seoul.go.kr/dataList/OA-15497/A/1/datasetView.do). Of 156 Saturdays, 119 overlap at least one published date range for the baseball stadium or indoor arena. There are 168 distinct schedule records in those overlaps. A date range does not establish the hour, attendance, cancellation status or a cause for exit volume.
- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). [Stadium geometry](market-stadium.js) is derived from [this bounding box](https://api.openstreetmap.org/api/0.6/map?bbox=127.0698,37.5104,127.0815,37.5186) and rendered with [the Seoul base layer](seoul.json). See [NOTICE.md](NOTICE.md) for reuse conditions. Map heights, transport flows and occupants are not survey measurements.

## Calculations

For each Saturday, give out `min(stock, floor(exits / 20))` cards. The assumed take-up is 5%. Stock resets each day. No queue model, revenue forecast or attendance inference is used.

The two-group comparison fits an exact one-dimensional least-squares split to the previous year's 52 gaps (B minus A) by testing every boundary between distinct sorted values. The two fitted means for 2024 are −563.27 and 5,783.125. The midpoint is about 2,609.93. The same threshold is used in 2025. With B ahead by at least 2,610 exits there are eight such days in 2024 and five in 2025. The scenario slider changes the group mix while holding previous-year average card differences fixed. It does not label any event as a cause.

The mobile stand uses the previous calendar year only. Two bits denote schedule availability. Each record's last registration or modification date must precede the Saturday in question. This removes at least one overlapping entry on 2023-06-17, 2024-02-24, 2025-04-12 and 2025-04-26. This is a retrospective filter. A later snapshot cannot recreate the exact schedule that a visitor saw on an earlier day.

Compare the current pattern to the 52 reference patterns. Sort first by number of differing bits, then cyclic week distance `min(abs(i-j), 52-abs(i-j))`, then earlier date. Select 5, 7 or 9 references. Each rule compares a different pair of totals. Ties retain the previous site, starting at A. Evaluation uses actual counts only after the choice. One point is earned per card. Changes after the first week cost the selected number of points.

| Site rule, 2025 · 250 cards · 7 references | Cards | Moves | Score, 20 points per move |
| --- | ---: | ---: | ---: |
| More days leading on exits | 3,856 | 4 | 3,776 |
| Higher exit total | 4,164 | 22 | 3,724 |
| Higher capped total | 3,873 | 20 | 3,473 |

The higher-scoring fixed site is selected in hindsight (3,731). Changing the reference count changes the ranking. These deterministic comparisons use no language model. They are not live advice.

The broader check uses 107 non-overlapping pairs on lines 1 and 3–8. Require complete Saturday coverage and stable names, exclude the four Jamsil study names, then pair remaining consecutive station numbers in ascending order within each line. The codes do not guarantee geographic adjacency. This is a convenience sample. It does not represent the whole network.

## Repeat the checks

Rename the input files locally as shown. Do not transcode the CSVs or save them in a spreadsheet before running the checks. The extracts and their source references are included separately from the original source datasets.

```sh
python3 scripts/market-data.py metro2023.csv metro2024.csv metro2025.csv geom.csv sporting.csv
python3 scripts/market-stadium.py stadium.osm --check
node tests/market-model.js
npx playwright install chromium
npm run test:market
```

The data script checks existing outputs unless passed `--write`. The geometry script rewrites its output if `--check` is omitted. Upstream data may change. Compare SHA-256 digests before interpreting a changed result.

```text
0bb6af0b8ac63d9f679ab2031930db3ec50ca80860ce6cc9ac4e1051a93cfe0f metro2023.csv
8629c3a13ac94155cc3310db88e494f66119cbe543d9dfb44a82305d433fdd15 metro2024.csv
99591265daf498015499f03913cd3253a57c3ff976ae182f9c4af89fcca4e5ba metro2025.csv
f6a1eb4282660041ce791ef9391848f320a3b8f7ea7ffbd4365372ea6e5b1608 geom.csv
aefc68abaf4bc8284bfbe5c511ed14830755cbf81c77f04cb54db9dbe32afe8d sporting.csv
6f7b0e9cad8e2f36ba1d08d5643b1f97789a2737b58f8291b8f5ee653365c6ea stadium.osm
```

The local exchange format is `mossland.decisions.v1`. A `stations` file must match the complete station records and a supported stock limit to recover a map. Voting Lab can explore a different stock limit or remove a date temporarily. A `ballots` file contains group counts. The two data kinds are never joined as if station counts were votes. Only approved fields are decoded, and no file is uploaded.

AI-assisted · human-reviewed · [AI content labelling policy](https://github.com/mossland/Disclosure-and-Materials/blob/main/disclosures/2026/2026-09-16_ai-content-labelling-policy.md)
