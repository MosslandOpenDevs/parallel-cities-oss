# Should a stand buy a venue calendar?

Open [the 12 April 2025 replay](https://mosslandopendevs.github.io/parallel-cities-oss/signal.html?lang=en&date=2025-04-12). Use **Before purchase** to hide the answer. The top card estimates the historical benefit of obtaining schedule data. **Show outcome** reveals the venue records and station counts. The daily chart compares the chosen strategy with a stand that always relies on seasonal data. A second link passes the date and language to the simulated purchase page. Viewing the estimate never initiates a purchase.

## Inputs and timing

The demo reads the repository’s [Jamsil observations and provenance](MARKET.md) without network requests. Seoul Metro OA-12921 reports Saturday exits from 13:00 to 14:00 KST at Line 2 Jamsilsaenae (217, A) and Sports Complex (218, B). Seoul Sports Facilities Management Office OA-15497 supplies date ranges at the baseball stadium and indoor arena. Only records whose last registration or modification date strictly precedes the target Saturday are eligible. This is a retrospective availability proxy. The original publication time, cancellations, attendance and event hour are not established. Historical exit files are assumed available for the prior year, not reconstructed as real-time releases.

A date on the schedule is not evidence of increased ridership. In particular, the baseball entry for 12 April 2025 was updated on 16 May and is excluded. The arena entry was updated on 1 April and qualifies. The before view hides both answers. All records ship with the demo, so hiding the answer is a presentation choice, not an access control.

## Reproduction

For each of 52 Saturdays in 2024 or 2025:

1. Use the preceding year's Saturdays. The free route ranks by circular week distance, then earlier week. With a lookup, first minimize mismatches across the two venue flags. Choose the station with the larger total exits among the nearest 5, 7 or 9 records. Each strategy breaks ties using its own previous station, initially A.
2. The history rule tests each prior Saturday while excluding it from its own reference set. For the closest 13 historical test dates, compare cards with and without schedule access. The mini chart plots those differences chronologically with the displayed symmetric range. Buy only if the sum is positive and at least one possible answer could change the current choice. The mean is a historical comparison, not a probability or a forecast.
3. Only after choosing, score the site with `min(250, floor(exits / 20))`. These are fictional handouts. A miss means the other site would strictly outperform the chosen one. A loss means fewer cards than the free route. Neither includes ties.
4. The yearly chart uses a fixed ±250-card scale. Advance with arrow keys, choose a date, or jump to the next gain, loss or miss. Timeline playback is manual and slowed under reduced motion.

The implementation calls `agent-model.js` with the exit-total rule, no faults and zero internal point and movement penalties. This removes point costs from the purchase threshold. Only raw cards and lookup counts are compared. A single lookup has an illustrative **0.300 MOC** price. No token is moved and no exchange rate or financial return is inferred.

| Year · 7 references | Strategy | Lookups | Cards | Change vs free | Misses |
| --- | --- | ---: | ---: | ---: | ---: |
| 2024 | Free | 0 | 4,134 | 0 | 20 |
| 2024 | Always buy | 52 | 4,830 | +696 | 15 |
| 2024 | History rule | 23 | 4,308 | +174 | 17 |
| 2025 | Free | 0 | 4,070 | 0 | 25 |
| 2025 | Always buy | 52 | 4,164 | +94 | 20 |
| 2025 | History rule | 35 | 4,003 | −67 | 24 |

For 12 April 2025 the historical sum was +69 cards over 13 tests. The free choice was B, while consulting the calendar led to A. The two observed counts were 1,637 and 6,987, corresponding to 81 and 250 simulated cards. The result was −169 cards despite the positive prior estimate.

Run `node tests/signal.js` for model checks and `node tests/signal-browser.js` for a local Chromium replay with request interception. Both use the existing repository dependencies.

AI-assisted · human-reviewed · [AI content labelling policy](https://github.com/mossland/Disclosure-and-Materials/blob/main/disclosures/2026/2026-09-16_ai-content-labelling-policy.md)
