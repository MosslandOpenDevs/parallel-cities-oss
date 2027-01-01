# Spending decisions with public records

Open [the studies](https://mosslandopendevs.github.io/parallel-cities-oss/moc-explore.html). To work locally, run `npm ci` and `npm start`. Choose a language in the header or set `lang=ko`, `lang=en` or `lang=ja`. All scenes run locally. Amounts, observations by the two station reviewers and orders for museum guides are examples. No actual payment, model API, current station status or robot control is involved.

## Charging window

Use [the evening of 22 November](https://mosslandopendevs.github.io/parallel-cities-oss/moc-explore.html?study=grid&lang=en&date=2025-11-22) and the [morning of 22 February](https://mosslandopendevs.github.io/parallel-cities-oss/moc-explore.html?study=grid&lang=en&date=2025-02-22&case=morning) to compare a lower and a higher outcome.

Source: [National Energy System Operator (NESO), Carbon Intensity API](https://carbonintensity.org.uk/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Extracted and reformatted national forecast and estimated actual grid intensity in g CO₂/kWh. The four observation windows in 2025 are [16–22 February](https://api.carbonintensity.org.uk/intensity/2025-02-16T00:00Z/2025-02-23T00:00Z), [16–22 May](https://api.carbonintensity.org.uk/intensity/2025-05-16T00:00Z/2025-05-23T00:00Z), [16–22 August](https://api.carbonintensity.org.uk/intensity/2025-08-16T00:00Z/2025-08-23T00:00Z) and [16–22 November](https://api.carbonintensity.org.uk/intensity/2025-11-16T00:00Z/2025-11-23T00:00Z). Times are UTC. Start timestamps determine membership in a half-open window. The sample contains 1,344 complete intervals in Great Britain.

1. Choose the earliest minimum forecast among allowed half-hours. Never feed the after-the-fact estimate into this decision.
2. Compare the estimated intensity at arrival and at the chosen time, multiplying each by a fixed 0.300 kWh. Keep the synthetic price at 1.200 MOC in both alternatives.
3. Report the ex-post minimum separately. Each day contributes one 30-minute session. A tied minimum counts as reaching the minimum. Forecast issue times cannot be established from the archived values used here.

| Allowed window, UTC | Lower | Higher | Same | Chosen interval reached the lowest estimate |
| --- | ---: | ---: | ---: | ---: |
| 18:00 to midnight | 27 | 0 | 1 | 11 |
| 06:00 to 10:00 | 18 | 3 | 7 | 19 |

These are descriptive results on four selected weeks. Generation estimates are not a direct measurement at the charging station. The exercise does not estimate a marginal grid response, a carbon credit or a yearly reduction. The payment file checks the same fictional 300 Wh meter delivery as the charging scenario. It carries no assertion about emissions or the operation of an external device.

## Commissioned museum guides

Open [the art guide](https://mosslandopendevs.github.io/parallel-cities-oss/moc-explore.html?study=label&case=correct&lang=en). The public-domain records and images come from [The Metropolitan Museum of Art, Open Access](https://metmuseum.github.io/) under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

| Original work | Catalog | Image |
| --- | --- | --- |
| Vincent van Gogh, *Wheat Field with Cypresses*, 1889 | [436535](https://www.metmuseum.org/art/collection/search/436535) | [JPEG](https://images.metmuseum.org/CRDImages/ep/web-large/DP-42549-001.jpg) |
| Katsushika Hokusai, *Under the Wave off Kanagawa*, ca. 1830–32 | [45434](https://www.metmuseum.org/art/collection/search/45434) | [JPEG](https://images.metmuseum.org/CRDImages/as/web-large/DP130155.jpg) |
| Joseph Mallord William Turner, *Venice, from the Porch of Madonna della Salute*, ca. 1835 | [437853](https://www.metmuseum.org/art/collection/search/437853) | [JPEG](https://images.metmuseum.org/CRDImages/ep/web-large/DP169568.jpg) |

The three JPEG files are unaltered copies. Short descriptions were written for this exercise. Opening a painting is always free. A simulated visitor can order a specific approved label for 0.120 MOC. The expected digest covers the object ID, requested language and original example text. A wrong object or language leaves the amount on hold. Repeated payment confirmation cannot increase spending. Matching bytes cannot establish cultural accuracy, translation quality or the legal status of any other artwork. The sample is independent of the museum.

## Reports about a lift

Open the [two reports](https://mosslandopendevs.github.io/parallel-cities-oss/moc-explore.html?study=route&case=down&lang=en). The schematic adapts six graph edges and eight node identifiers in the [GTFS.org Pathways and Physical Accessibility tutorial](https://gtfs.org/documentation/schedule/examples/pathways/) ([credits](https://gtfs.org/about/), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)). The tutorial describes two elevator doors, 92 and 99. The printed pathway rows in this example cover four bidirectional walkways, one staircase and an up-only escalator. The added 92–99 edge, diagram layout, observations, time slot and reward rule are illustrative.

A fictional reviewer supplies a reference for the same slot as the submitted report. Only agreement by two different example IDs leads to a 0.050 MOC reward, whether the reported state is running or stopped. Only the running state connects the sample graph. The step-free filter omits steps and escalators. Distinct IDs alone cannot establish independent observers. This is a test of information handling, not a live accessibility assessment or route planner.

## Reproduce

Run `node tests/moc-studies.js` for all 32,928 day/window combinations, 45 guide orders, six report cases, graph direction checks and image integrity. To reproduce the dataset, provide an empty scratch folder outside the project. The first command fetches the published inputs only when missing and compares their derived outputs with local files. The second verifies the local cache without requests. Omitting `--check` writes the derived assets.

```sh
python3 scripts/moc-records.py /tmp/moc-study-inputs --fetch --check
python3 scripts/moc-records.py /tmp/moc-study-inputs --check
```

The core replay uses no external requests. Links under sources are optional. Review policy and receipt files with the [local SDK](sdk/moc-spend/README.md).

## Subscription pricing

Open [the price comparison](https://mosslandopendevs.github.io/parallel-cities-oss/moc-refresh.html?lang=en) and switch between the two agreements. Each contract makes four distinct checks on each of 104 Saturdays. Reconstruct the baseball stadium and indoor arena schedule flags from [Seoul event registration dates](https://data.seoul.go.kr/dataList/OA-15497/A/1/datasetView.do), through the end of the local day at 14, 7, 3 and 1 day before the target. A listing whose date range covers Saturday counts once for the flag. An additional listing for an already flagged venue leaves the answer unchanged. The final two flags match the calendar in [the annual decision study](SIGNAL.md).

The first answer includes two booleans, even when neither venue has a listing. In 67 cases neither flag changes, in 35 cases one changes, and in two both change on separate checks. At 0.300 simulated MOC per answer, 416 checks cost 124.800 on a pay-per-check plan. Paying for 143 new versions costs 42.900. The difference of 81.900 concerns simulated billing alone. No event attendance, live API, real token price or network savings are implied. Registration dates approximate what could have been known. They do not reconstruct edits, cancellations or publication times.

Each day has its own policy and budget. Each lookup has a fresh job ID, so reusing an answer differs from retrying a failed network request. The fixture provides an independent reference digest per lookup window. Only the target date and venue flags enter the content. On the reuse plan [the SDK](sdk/moc-spend/README.md) checks the journal and the host rechecks the saved bytes before skipping a purchase. Each version can be reused through the last check under this hypothetical agreement. Replay a downloaded log against the matching policy. Inspect the separate check history for skipped calls. Run `node tests/moc-versions.js` to compare every prefix under both agreements.

AI-assisted · human-reviewed · [AI content labelling policy](https://github.com/mossland/Disclosure-and-Materials/blob/main/disclosures/2026/2026-09-16_ai-content-labelling-policy.md)
