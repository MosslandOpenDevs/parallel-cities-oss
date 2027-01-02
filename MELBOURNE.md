# Parallel Cities · `melbourne`

[melbourne ↗](https://mosslandopendevs.github.io/parallel-cities-oss/melbourne.html) · [한국어](https://mosslandopendevs.github.io/parallel-cities-oss/melbourne.html?lang=ko) · [English](https://mosslandopendevs.github.io/parallel-cities-oss/melbourne.html?lang=en) · [日本語](https://mosslandopendevs.github.io/parallel-cities-oss/melbourne.html?lang=ja)

## Sources

© City of Melbourne · [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/)

[Pedestrian Counting System (counts per hour)](https://data.melbourne.vic.gov.au/explore/dataset/pedestrian-counting-system-monthly-counts-per-hour/information/) · [Pedestrian Counting System – Sensor Locations](https://data.melbourne.vic.gov.au/explore/dataset/pedestrian-counting-system-sensor-locations/information/)

## Data

[`melbourne-data.js`](melbourne-data.js)

**Δ** · 2025-02 · Bou292_T / PriNW_T · hourly subset / sorting / conversion

## Code

[`scripts/melbourne-data.py`](scripts/melbourne-data.py) · [`melbourne-model.js`](melbourne-model.js)

[NOTICE](NOTICE.md) · [README](README.md) · [GitHub](https://github.com/MosslandOpenDevs/parallel-cities-oss)

## Inspect a day

In [the first day's review](melbourne.html?lang=en&date=2025-02-01&slot=5&lag=1&rate=2), open **Review this day’s shifts & gaps**. Each cell compares two hourly bins at the selected horizon. A and B are the higher observed counters, = is a tie and ? denotes a missing pair. Select **13–14** and switch between the two time buttons. The street figures and shaded chart column follow the displayed hour. The dotted line marks the other endpoint. At 13:00 B led by 294 passes. At 14:00 A led by 174. With the assumed 2% rate A would sell four more cones, a simulated difference.

The overview and next-gap search use the same City of Melbourne hourly extract cited above. They are retrospective tools, not predictions. The endpoint comparison cannot locate a change within an hour or prove the lead persisted between endpoints. Gaps break plotted lines. The pinned month has no missing counts, so the next-gap action is disabled. The browser test substitutes one missing observation in memory to exercise that branch.

AI-assisted · human-reviewed (Melbourne hourly comparisons) · [AI content labelling policy](https://github.com/mossland/Disclosure-and-Materials/blob/main/disclosures/2026/2026-09-16_ai-content-labelling-policy.md)
