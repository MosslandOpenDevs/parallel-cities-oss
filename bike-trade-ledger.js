import { $, put, t, pressed, saveFile } from "./world-ui.js";
import { dayLabel, cityCodes, shifts, padHour } from "./bike-model.js";
import { ledger, limit, amount } from "./bike-trade-model.js";
import { cityName, shortDay } from "./bike-copy.js";
import { parseMoc } from "./sdk/moc-spend/index.js";
import { statusName } from "./bike-trade-copy.js";

const memo = new Map();
export function pool(fee) {
  if (!memo.has(fee)) {
    const runs = cityCodes.flatMap((city) =>
      shifts.map((shift) => ledger(city, shift, fee)),
    );
    const rows = runs.flatMap((v) => v.rows);
    const sum = (key) => runs.reduce((acc, v) => acc + v[key], 0n);
    const win = rows.filter((v) => v.always > 0n).length;
    const loss = rows.filter((v) => v.always < 0n).length;
    const count = runs.reduce((acc, v) => acc + v.count, 0);
    memo.set(fee, {
      runs,
      total: rows.length,
      win,
      loss,
      tie: rows.length - win - loss,
      net: sum("always"),
      select: sum("select"),
      count,
    });
  }
  return memo.get(fee);
}
const stateColor = (n) => (n > 0n ? "gain" : n < 0n ? "loss" : "same");
const money = (n) => amount(n) + " MOC";
function csv(runs) {
  const header = [
    "city",
    "local_date",
    "summary_start",
    "quote_MOC",
    "free_move",
    "free_gaps",
    "buy_if_allowed",
    "move_if_allowed",
    "gaps_if_allowed",
    "buy_within_cap_net_MOC",
    "previous_seven_hypothetical_net_MOC",
    "selective_buys",
    "selective_net_MOC",
    "optimal_free_routes",
    "optimal_allowed_routes",
    "paid_net_if_keep_free_on_tie_MOC",
  ];
  const raw = (n) => amount(n).replace("−", "-").replace("+", "");
  const rows = runs.flatMap((run) => {
    const ok = parseMoc(run.fee) <= parseMoc(limit);
    return run.rows.map((r) => [
      run.city,
      dayLabel(r.day),
      padHour(run.shift),
      run.fee,
      r.free || "stay",
      r.before,
      +ok,
      (ok ? r.paid : r.free) || "stay",
      ok ? r.after : r.before,
      raw(r.always),
      raw(r.gate),
      +r.buy,
      raw(r.select),
      r.freeTies,
      ok ? r.paidTies : r.freeTies,
      raw(r.stable),
    ]);
  });
  return [header, ...rows].map((line) => line.join(",")).join("\r\n") + "\r\n";
}
export function sweep(s, pick) {
  const { fee, city, shift } = s;
  const { runs, total, win, loss, tie, net, select, count } = pool(fee);
  const allowed = parseMoc(fee) <= parseMoc(limit);
  const here = runs.find((v) => v.city === city && v.shift === shift);
  const N = String(total);
  cities(s, runs, pick, allowed);
  put(
    "retrospective",
    t(
      "사후 비교 · 8개 도시 × 14일 × 하루 두 번",
      "Retrospective · 8 cities × 14 days × 2 windows",
      "事後比較 · 8都市 × 14日 × 1日2回",
    ),
  );
  put(
    "horizon",
    t(
      N + "번 모두 " + fee + " MOC에 구매를 시도하면?",
      "What if we try to buy all " + N + " at " + fee + " MOC?",
      N + "回すべて" + fee + " MOCで購入を試みたら？",
    ),
  );
  put("overall", money(net));
  $("overall").className = stateColor(net);
  const groups = [
    [win, t("이득", "Better", "プラス"), "gain"],
    [tie, t("동일", "Even", "同じ"), "same"],
    [loss, t("손실", "Worse", "マイナス"), "loss"],
  ];
  $("frequency").innerHTML =
    `<div class="strip">${groups.map(([n, _, c]) => `<i class="${c}" style="flex:${n}"></i>`).join("")}</div><div class="spread">${groups.map(([n, title, c]) => `<span class="${c}">${title} <b>${n}</b></span>`).join("")}</div>`;
  put(
    "context",
    allowed
      ? t(
          "위에서 고른 오류 상황을 제외하고 정상 응답만 비교했습니다. 지난 7일의 손익이 양수일 때만 사면 " +
            count +
            "번 구매해 총 " +
            money(select) +
            "입니다. 무료 방식은 0.000 MOC입니다.",
          "This comparison assumes valid replies, regardless of the test above. Buying only when the previous week had positive total net value would mean " +
            count +
            " purchases for " +
            money(select) +
            ". Free history is the 0.000 MOC baseline.",
          "上で選んだ異常を除き、正常な応答を比較しています。過去7日間の合計が黒字のときだけ買えば、" +
            count +
            "回購入し合計" +
            money(select) +
            "。無料の基準は0.000 MOCです。",
        )
      : t(
          "전부 상한을 넘어 거절됩니다. 가격을 낮춰 보세요.",
          "Every order exceeds the cap. Try a lower price.",
          "全件が上限を超えます。価格を下げてみてください。",
        ),
  );
  put(
    "fortnight",
    cityName(city) + " · " + padHour(shift) + " · " + money(here.always),
  );
  put(
    "export",
    t("전체 " + N + "건 CSV", "All " + N + " · CSV", "全" + N + "件 CSV"),
  );
  $("export").onclick = () =>
    saveFile("bike-purchases-" + fee + "-MOC.csv", csv(runs));
  const max = here.rows.reduce(
    (n, r) => Math.max(n, Math.abs(Number(r.always))),
    1,
  );
  const cells = here.rows.map((r) => {
    const b = document.createElement("button");
    const label = shortDay(r.day) + " · " + money(r.always);
    b.title = label;
    b.setAttribute("aria-label", label);
    b.dataset.day = r.day;
    pressed(b, r.day === s.day);
    b.className = stateColor(r.always);
    b.innerHTML = `<span><i style="height:${Math.max(2, (48 * Math.abs(Number(r.always))) / max)}%"></i></span><b>${r.day}</b><small>${amount(r.always).slice(0, -2)}</small>`;
    b.onclick = () => pick(r.day);
    return b;
  });
  $("tradingDays").replaceChildren(...cells);
  put(
    "legend",
    t(
      "8월 18~31일 · 무료 방식 대비 하루 한 번의 모의 손익(MOC). 날짜를 누르면 해당 건의 정상 주문을 다시 봅니다.",
      "Aug 18–31 · Simulated net MOC vs free for this window. Pick a day to replay a standard order.",
      "8月18〜31日 · 無料と比べたこの時間帯の模擬損益（MOC）。日付を選ぶと通常の注文を再生します。",
    ),
  );
}
export function journal(s, r) {
  const any = r.steps.length > 0;
  const head = [
    t("경과", "Elapsed", "経過"),
    t("확인 결과", "Result", "結果"),
    t("보류", "Held", "確保"),
    t("지출", "Spent", "支出"),
    t("잔액", "Free", "残高"),
  ];
  put(
    "proof",
    t(
      "주문 기록과 검증 파일",
      "Order events & verification files",
      "注文履歴と検証ファイル",
    ) +
      " · " +
      r.steps.length,
  );
  $("records").innerHTML = any
    ? `<table><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${r.steps.map((row) => `<tr><td>${row.at}s</td><td>${statusName(row.code)}</td><td>${row.held}</td><td>${row.spent}</td><td>${row.available}</td></tr>`).join("")}</tbody></table>`
    : "";
  for (const field of ["policy", "receipt"]) {
    const id = field === "policy" ? "downloadPolicy" : "downloadReceipt";
    $(id).hidden = !any;
    put(
      id,
      field === "policy"
        ? t("구매 규칙", "Policy", "購入条件") + " ↓"
        : t("거래 기록", "Log", "取引記録") + " ↓",
    );
    $(id).onclick = any
      ? () =>
          saveFile(
            [
              "bike",
              s.city,
              dayLabel(s.day),
              s.shift,
              s.mode,
              s.fee,
              field,
            ].join("-") + ".json",
            field === "policy" ? JSON.stringify(r.policy, null, 2) : r.receipt,
            "application/json",
          )
      : null;
  }
  put(
    "auditNote",
    any
      ? t(
          "모의 MOC · 로컬 장부 재검증 완료. 두 JSON 파일은 SDK로 다시 대조할 수 있습니다.",
          "Simulated MOC · Replayed locally. Check both JSON files with the SDK.",
          "模擬MOC · ローカルで再検証済み。2つのJSONはSDKで照合できます。",
        )
      : t(
          "주문하지 않아 거래 기록이 없습니다.",
          "No order, no charge and no receipt.",
          "注文がないため取引記録はありません。",
        ),
  );
}

function cities(s, runs, pick, allowed) {
  put(
    "metroTitle",
    t(
      "같은 가격으로 다른 도시에서 샀다면?",
      "How did each city fare at this price?",
      "同じ価格で他の都市では？",
    ),
  );
  const cards = cityCodes.map((city) => {
    const group = document.createElement("article");
    const title = document.createElement("b");
    title.textContent = cityName(city);
    group.append(title);
    for (const run of runs.filter((x) => x.city === city)) {
      const b = document.createElement("button");
      pressed(b, city === s.city && run.shift === s.shift);
      b.className = stateColor(run.always);
      b.innerHTML = `<span>${padHour(run.shift)}</span> <b>${amount(run.always)}</b>`;
      b.setAttribute(
        "aria-label",
        cityName(city) + " · " + padHour(run.shift) + " · " + money(run.always),
      );
      b.onclick = () => pick(s.day, { city, shift: run.shift });
      group.append(b);
    }
    return group;
  });
  $("metros").replaceChildren(...cards);
  const rows = runs.flatMap((run) => run.rows);
  const stable = rows.reduce((n, x) => n + x.stable, 0n);
  const count = rows.filter((x) => x.stayWithFree).length;
  const any = rows.filter((x) => x.freeTies > 1 || x.paidTies > 1).length;
  put(
    "tieNote",
    t(
      "14일 합계(MOC) · 시간대를 누르면 현재 날짜의 주문을 엽니다.",
      "14-day total in MOC. Pick a window to replay the selected date.",
      "14日間の合計（MOC）。時間帯を選ぶと同じ日の注文へ移ります。",
    ) +
      (allowed
        ? " " +
          t(
            rows.length +
              "건 중 " +
              any +
              "건은 적어도 한 방식에서 배차안이 공동 1위였습니다. 유료 정보로도 무료 배차안이 공동 1위일 때 그 배치를 유지하면 " +
              count +
              "건이 달라져 총 " +
              money(stable) +
              "입니다.",
            "In " +
              any +
              " of " +
              rows.length +
              " runs, at least one plan had a tie. Keeping the free route whenever it also tied for best after purchase would change " +
              count +
              " dispatches for " +
              money(stable) +
              " overall.",
            rows.length +
              "件中" +
              any +
              "件は少なくとも一方で最良案が複数ありました。有料でも無料の案が同率1位ならそのままにすると、" +
              count +
              "件が変わり、合計" +
              money(stable) +
              "です。",
          )
        : ""),
  );
  put(
    "osloHeadline",
    t(
      "오슬로 · 같은 판단을 했는데 왜 결과가 달라졌을까요?",
      "Oslo · Same decision, opposite results",
      "オスロ · 同じ判断なのに結果が逆転",
    ),
  );
  put(
    "osloStory",
    t(
      "8월 20일과 21일 모두 무료는 A→B, 유료는 C→B를 골랐습니다. 동점은 없었습니다. 정보료를 0.300 MOC로 고정하고, 오후 5시 이후 반납할 자리가 얼마나 부족했는지 비교해 보세요.",
      "On Aug 20 and 21 the free choice was A→B and paid chose C→B, with no ties. Compare return shortfalls after 17:00 at a fixed price of 0.300 MOC.",
      "8月20日と21日、無料はA→B、有料はC→Bを選びました。同点はありません。0.300 MOCに固定し、17時以降の返却枠不足を比べてみましょう。",
    ),
  );
  for (const [id, day] of [
    ["twenty", 20],
    ["twentyOne", 21],
  ]) {
    put(id, shortDay(day) + " →");
    $(id).onclick = () => pick(day, { city: "oslo", shift: 16, fee: "0.300" });
  }
}
