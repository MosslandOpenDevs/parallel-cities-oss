# One charging slot, two agents

[Last slot](https://mosslandopendevs.github.io/parallel-cities-oss/reservation.html?case=conflict&lang=en) · [Payment notices](https://mosslandopendevs.github.io/parallel-cities-oss/reservation.html?case=delivery&lang=en)

Two simulated agents can request the same slot (01) or separate slots (01 and 02). Change B’s arrival from 100 to 90 ms or give B priority on a tie. Both policies run on the same inputs. The event slider advances one recorded step at a time, including separate decisions at the same timestamp. The clock shows elapsed synthetic milliseconds. A dash means free, an ellipsis means held and a check means issued. The ledger always shows final totals, even during playback.

## Reading the two views

**Conflict.** Switch from the shared slot to separate slots. The attempt schedule groups decisions by policy. Each bar starts at the request time and spans the wait until issuance, refusal or expiry. Its scale runs from zero to the last event across both policies. Zero-length waits have a small visible tick. Refund counts belong to the attempt, but time spent on refunds and the 200 ms retry gap are excluded from its wait. Select a row to jump to the decision. With simultaneous requests, successful 450 ms delivery and a retry, pay first waits 570, 120 and 570 ms across three attempts. Separate slots eliminate the collision and its refund.

**Delivery.** The two lanes follow the same agent at each selected event. The source, notice, ticket and refund symbols summarize the current attempt. The debit shown in the caption is the agent’s net balance change across attempts. Compare 990 ms with 1,000 ms, then choose mismatch, duplicate or failure. An invitation to request again is informational. Only the busy-slot retry runs automatically. Animation and playback are illustrative, with one step per event rather than real-time pacing.

The case links carry arrival times, tie priority, retry and slot choice. Each case opens its own notification preset.

## Independent allocation check

`simulate` consumes a single chronological queue. `byResource` instead sorts competing arrivals locally for each slot and maintains the interval in which the slot is unavailable. A lost claim on 01 can insert a request on 02. The UI compares final ticket destinations for both agents under each policy. This checks the allocation result, not event ordering, billing equivalence or throughput. The calendar assumes two agents, fixed durations, one possible retry, no cancellations and a shared notice outcome. It does not simulate worker threads or network performance.

## Model

- A request for an occupied slot can retry once at 02 after 200 ms. No retry follows expiry or a payment error.
- Pay first checks availability, waits 120 ms and attempts a debit before claiming the slot. A failed claim can require a refund. Hold first checks and claims atomically. Both enforce one owner per slot.
- A successful debit costs one fictional credit. Issuance requires an active hold, matching owner and destination, and a successful notice. A mismatched destination releases the hold and schedules a refund. A failed payment costs zero.
- The hold lasts 1,000 ms from acquisition. Expiry precedes notices at equal times. Notices precede new requests, which precede delayed claims and refunds. Equal arrivals use the selected priority. A late notice never revives an expired hold.
- A duplicate arrives 50 ms after the original. Pay first models an extra debit followed by compensation. Hold first deduplicates by agent and slot. This key is sufficient only because each agent tries each slot at most once per run.
- Refunds finish after 80 ms. For expired paid holds the protected policy starts compensation on expiry, the other on receipt of a late notice. All notices and refunds eventually arrive in this model. The comparison changes several safeguards together.

## Replay

Choose **Export JSON**, change a setting, then **Open JSON** and **Replay**. Files are limited to 128 KiB. The reader validates slider ranges and input choices and recomputes both traces locally. It compares parsed JSON in exporter key order, rejecting changed events, additional fields and inconsistent inputs. Keep the original key order. This is a reproducibility check, not authentication: a consistently regenerated scenario will pass. No file is uploaded.

Export JSON contains the inputs and both event histories. Use `simulate(config, false)` and `simulate(config, true)` from `reservation-model.js` to reproduce the histories. The simulation uses no payment provider, live charging data or blockchain. Timings and outcomes do not estimate real systems.

Run `node tests/reservation.js` and `node tests/reservation-browser.js` with the existing development dependencies.

## 마지막 충전 자리

[예약 충돌](https://mosslandopendevs.github.io/parallel-cities-oss/reservation.html?case=conflict&lang=ko) · [결제 통지](https://mosslandopendevs.github.io/parallel-cities-oss/reservation.html?case=delivery&lang=ko)

B의 도착 시각을 바꾸고 두 방식에서 누가 01번을 확보하는지 확인하세요. 선결제에서는 빈자리 확인과 배정 사이에 120ms가 걸려 결제 후 자리를 놓칠 수 있습니다. 자리 먼저 확보 방식에서는 확인과 보류를 한 번에 처리합니다. 두 방식 모두 한 자리에 이용권을 두 장 발급하지 않습니다.

통지 지연을 990ms와 1,000ms로 바꿔 보세요. 보류 후 정확히 1초가 되면 만료가 먼저입니다. 결제 실패는 차감이 없고, 결제가 됐어도 충전소 번호가 다르면 발권하지 않고 환불합니다. 시간축은 사건 순서이며 같은 시각에도 여러 사건이 있습니다. 정산표는 재생 위치와 무관하게 최종 결과를 보여 줍니다. 가상 포인트 실험이며 실제 결제나 통신 성능을 측정하지 않습니다.

## 最後の充電枠

[予約の競合](https://mosslandopendevs.github.io/parallel-cities-oss/reservation.html?case=conflict&lang=ja) · [決済通知](https://mosslandopendevs.github.io/parallel-cities-oss/reservation.html?case=delivery&lang=ja)

Bの到着時刻を変えて、どちらが01を確保するか比べます。先払いでは空き確認から確保まで120msあり、支払い後に枠を失うことがあります。先に確保する方式では確認と仮押さえを同時に処理します。どちらも同じ枠には一度しか発券しません。

通知の遅れを990msと1,000msに変えてみましょう。確保からちょうど1秒で失効が優先されます。決済失敗では引き落としがなく、支払い後に充電所番号が一致しない場合は発券せず返金します。スライダーはイベント順で、同時刻に複数の処理があり得ます。精算欄は常に最終結果です。仮想ポイントを使った実験で、実決済や通信性能の測定は行いません。

## From a booking to an event pass

Only the final hold-first outcome for A is projected into a local Voting Lab example. In the example, booking any slot qualifies for one event A pass. A successful booking emits ["issue","show"]. An unsuccessful booking emits ["show"]. Neither file contains the agent ID, resource number, time, amount or receipt. The quick link carries only the issued/missing scenario and display language.

Save the pass JSON, open the pass case in Voting Lab, import that log and click Redeem twice. Only a presented, unexpired pass succeeds once in the current session. Opening the file in a new session restarts the simulation. The link and log are editable. They cannot establish entitlement or prevent real reuse.

AI-assisted · human-reviewed / AI-translated · human-reviewed · [AI content labelling policy](https://github.com/mossland/Disclosure-and-Materials/blob/main/disclosures/2026/2026-09-16_ai-content-labelling-policy.md)
