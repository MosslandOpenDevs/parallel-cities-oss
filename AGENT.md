# Can an agent justify what it spends?

Each Saturday a pop-up hands out postcards at one of two subway stations in Jamsil. The agent can buy a clue about events nearby. A free strategy gets the same stock, time window, route memory and historical records. Compare cards handed out and fees paid, then inspect the worst day on the map.

Run `npm ci` and `npm start` with Node.js 22 or later. Open [Saturday replay](https://mosslandopendevs.github.io/parallel-cities-oss/agent.html?lang=en), [shared budget](https://mosslandopendevs.github.io/parallel-cities-oss/agent.html?lang=en&lab=shared) or [selective reporting](https://mosslandopendevs.github.io/parallel-cities-oss/agent.html?lang=en&view=trust). The controls support English, Korean and Japanese. The simulation runs locally. It uses deterministic policies and fictional points. There is no wallet, LLM service, real payment, signature verification or ledger submission.

## First replay

Each card is worth one point. With stock reset to 250 each Saturday, 52 lookups at 4 points, no travel penalty and seven reference days ranked by total exits, both annual replays use the same rules.

| Evaluation year | Free cards | Cards with listings | Fee | Score after fees | Change vs free |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2024 | 4,134 | 4,830 | 208 | 4,622 | +488 |
| 2025 | 4,070 | 4,164 | 208 | 3,956 | −114 |

1. Switch the 2025 fee from four points to one. The 94 additional cards now cost 52 points, yielding +42. A fixed schedule of 52 calls breaks even near 1.81 points per call. A budget or rule that changes which days are queried changes that calculation.
2. Inspect April 12, 2025. The two routes hand out 250 and 81 cards. Paying four more points means a 173-point deficit that day. The baseball record dated May 16 was unavailable in the conservative history. Including it for that one day gives a separate retrospective scenario, never an input to the reported score.
3. Set a per-call ceiling of three at a price of four. No call is allowed. Next test a missing reply, retry, wrong recipient, mismatched amount, negative confirmation or late answer. Inspect the journal before drawing conclusions from the point difference.
4. Open the shared budget. Two agents read the same six-point allowance. A four-point calendar request and a three-point robot check can both pass separate checks. Shared admission reserves the first amount before considering the second. A confirmed rejection makes room for a retry. An unknown result keeps the first hold open.

## What the agent knows

- [Seoul Metro station exits](https://data.seoul.go.kr/dataList/OA-12921/A/1/datasetView.do) cover Saturdays from 13:00 to 14:00 at Jamsilsaenae (A) and Sports Complex (B) in 2023–2025. Five percent of exits, rounded down and capped by stock, is a distribution assumption. No sales, attendance or crowd movement are measured.
- [Seoul Sports Facilities schedules](https://data.seoul.go.kr/dataList/OA-15497/A/1/datasetView.do) supply two flags for the baseball stadium and arena. A record counts only if its last recorded update precedes the decision day. An absent flag can mean a missing or later-edited record. The source is free. The fee is a scenario parameter. See [MARKET.md](MARKET.md) for dates, data preparation and map limitations.
- Only the preceding year provides reference Saturdays. Sort by flag mismatches, then circular distance on a 52-week index, then original index. The free route uses no flags. Each chooses the station with more daily wins, higher total exits or more capped cards among 5, 7 or 9 peers. Ties keep that route's last station, or A on the first day. The evaluation day's exits are applied after both routes decide.
- The selective rule asks only if some possible pair of flags can alter the choice. The estimated-value rule also requires the mean historical gain over 13 nearby reference days to exceed the fee. Its estimates exclude each historical day from its own neighbours. It uses the previous choice to price a move and ignores future moves. The estimate can fail. Under the default prices the latter rule yields +34 in 2024 and −231 in 2025.
- Weekly gain equals the difference in cards, minus the confirmed fee, minus the difference in travel penalties. Displayed year comparisons use the chosen rules with fault injection off. These dates support retrospective comparisons within two stations. They cannot establish general performance or causal effects.

## Spending limits

`agent-gate.js` pins the allowed resource, service, job, payee, amount convention and time window in memory. A valid quote reserves points. A matched confirmation charges once. A matched decline releases the hold. No reply or an inconsistent answer leaves the hold intact. A late confirmation costs points even if the answer arrives too late to change the choice. The three buckets always sum to the starting allowance. A pending amount can still become a cost.

`agent-pool.js` serializes admission within one JavaScript process. The two fixed quotes use distinct jobs from the local HTTP exercise. Initial independent approvals are compared with simultaneous shared holds. The final row reports movement after all simulated replies. This browser model keeps its state in memory. The restart example below adds a separate single-machine SQLite test. A receipt can re-create a trace, but cannot prove who sent it, whether work really happened or whether records are missing.

The [HTTP 402 flow](https://docs.x402.org/core-concepts/http-402) and [idempotent retry guidance](https://docs.x402.org/extensions/payment-identifier) motivate the transport exercise. `scripts/agent-http.js` listens on a short-lived loopback port and uses three V2-shaped headers with a custom `demo-points` scheme, mock merchant, non-routable example resource and a simulation marker. It does not implement a supported x402 scheme or payment-identifier extension. Its retry keys apply only to these two fixtures. Never supply a key, signed transaction or production header.

## What survives a restart?

Open the [restart experiment](https://mosslandopendevs.github.io/parallel-cities-oss/agent.html?lang=en&lab=restart). A robot report costs three points to verify under this example contract. Immediately after those points are reserved the program stops. A retry and a four-point calendar request then arrive together.

| Limit | Response | Charged | Reserved | Available |
| ---: | --- | ---: | ---: | ---: |
| 6 | Waiting for evidence | 0 | 3 | 3 |
| 6 | Verified | 3 | 0 | 3 |
| 6 | Explicit decline | 4 | 0 | 2 |
| 7 | Waiting for evidence | 4 | 3 | 0 |
| 7 | Verified | 7 | 0 | 0 |
| 7 | Explicit decline | 4 | 0 | 3 |

An unrecognized report cannot authorize a fee. The calendar retries after the robot response. Only an explicit decline frees a reservation. The three-point fee is a separate exercise from the G1 workspace’s simulated 100-point award. Load a saved G1 job JSON to compare its exact content with one of seven known `g1-review-v1` exports. The six non-passing cases leave the fee pending. A different engine, numerically different rerun or archive file can also leave the result unverified. This check cannot identify the sender. It performs no physical measurement or payment.

The browser replays seven actions. To reproduce the process interruptions and concurrent writes, use a local Node.js build with `node:sqlite` available without flags, such as 22.22.0. The SQLite module may print an experimental warning. No extra packages or service are needed for these commands.

```sh
node tests/agent-restart.js --workers
node scripts/agent-restart.js 6 pending > restart.json
node scripts/agent-restart.js 7 pass
node scripts/agent-restart.js 6 decline
```

Alternatively pass a saved G1 job file in place of `pending`. A fresh temporary database records a six- or seven-point budget for a single run. The test exits a child before commit and confirms the write was rolled back. A second child stops after commit. The next two workers open the same database and compete for a write transaction. Each rebuilds the existing prefix under `BEGIN IMMEDIATE` before appending. Their order can change. The final amounts must match the table for either order. The database is removed after the test. Use “Check a file” on the restart screen to replay the JSON output. The file reports the seven decisions and amounts. It cannot establish where the computation ran.

This exercise models a process restart on one machine. It does not establish recovery from a power failure, distributed coordination, durable service operation or independent authentication.

## When a ranking flips

For the station problem, a correct decision chooses a station that distributes at least as many cards as the other. This count excludes prices, so it answers a different question from the net score. The free policy is correct on 27 of 52 Saturdays. Omit 10 of its 25 misses and it shows 27/42 (64.3%), ahead of 32/52 (61.5%). Restoring all entries reverses the comparison. Reported success divides by disclosed attempts. Coverage divides disclosed attempts by registered tasks. Deferrals remain separate from withheld outcomes. A displayed range bounds registered success by assigning every missing report to failure or success. It is not a confidence interval. Each side needs 20 disclosed attempts for a displayed rank.

The independent G1 task asks whether a second simulated push, 50 ms later, will lead to a fall. Always predicting upright gets 3,587 of 3,840 cases right yet identifies none of the 253 falls. Reusing the first trial's outcome gets 3,682 right and catches 170 falls. Filter duration and impulse, then select a direction to inspect the underlying physics. The G1 scores have a separate denominator. These are results in simulation. The two tasks do not share a leaderboard.

## Reproduce

```sh
node tests/agent.js
node tests/agent-pool.js
node tests/reservation.js
node scripts/agent-audit.js replay
node scripts/agent-audit.js sample 2025 > season.json
node scripts/agent-audit.js verify season.json
node scripts/agent-audit.js pool > shared.json
node scripts/agent-audit.js verify-pool shared.json
node scripts/agent-http.js
npm run test:agent
```

The last command also runs Playwright checks with Chromium. The two log formats are separate. A yearly receipt uses `parallel-cities/agent-run@1` and is limited to 128 KiB. A shared log uses `parallel-cities/shared-points@1` and is limited to 16 KiB. Both are checked by rebuilding all actions, amounts and decisions. Preserve generated keys, integer encoding and tokens. Whitespace between JSON tokens is accepted.

### G1 source

Run `python3 scripts/agent-pairs.py path/to/pairs.csv path/to/sweep.csv > counts.js` with the [G1 pairs](https://github.com/MosslandOpenDevs/physical-sim-lab/blob/main/web/public/robots/workspace/pairs.csv) and [G1 trials](https://github.com/MosslandOpenDevs/physical-sim-lab/blob/main/web/public/robots/balance/sweep.csv). The script checks the pinned tables and derives counts and per-direction fall masks independently. Compare the exported arrays with `agent-pairs.js`, allowing formatting differences.

| Input | Rows | SHA-256 |
| --- | ---: | --- |
| pairs.csv | 3,840 | `70174560e969c23ecefebc7d8a3f31b27f7a0807d77e86f2ff6d504835e1ae6e` |
| sweep.csv | 4,096 | `8b8cce46a4beabf015e33c6081a14595324e80b39f4f1b01fcb94fd67f24e1eb` |

### Network summary for Voting Lab

Run `python3 scripts/network-volume.py path/to/partitions > network.json` with DuckDB for Python and the 26 pinned [Helium Mobile](https://docs.helium.com/network-data/mobile-network-data/) usage files in [the source inventory](scripts/network-partitions.csv). Use their original basenames. The exporter checks file digests, keeps the latest report for each device and epoch, and ranks positive rewarded-byte totals separately each UTC Monday from 2026-07-06 to 2026-12-28. It includes the top 1%, 10% and 25%, rounding group sizes up. Device keys stay out of the output. Each row describes a day of reports. Owners and service quality are unknown.

Load only the summary in Voting Lab's network data check. Both tools expect snapshot `2987826782184557252` and the same schema. The canonical compact JSON without a trailing newline has SHA-256 `fb35517ccacc6a7f104f0aaeb306d3f630d65f66266e1a6d04e900da8410c936`. A restored file is a fresh copy of this pinned aggregate. It cannot recover individual traffic records.

AI-assisted · human-reviewed · [AI content labelling policy](https://github.com/mossland/Disclosure-and-Materials/blob/main/disclosures/2026/2026-09-16_ai-content-labelling-policy.md)
