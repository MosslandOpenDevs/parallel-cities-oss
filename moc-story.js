export const locales = ["ko", "en", "ja"];
export function pickLanguage(requested, preferences) {
  for (const id of [requested, ...preferences]) {
    const short = String(id).toLowerCase().split(/[-_]/)[0];
    if (locales.includes(short)) return short;
  }
  return "en";
}
export function translator(lang) {
  const k = locales.indexOf(lang);
  return (...words) => words[k < 0 ? 1 : k];
}
export function signed(n) {
  return n > 0 ? "+" + n : n < 0 ? "−" + Math.abs(n) : "0";
}
export function names(t) {
  return [
    t("잠실새내역", "Jamsilsaenae", "蚕室セネ駅"),
    t("종합운동장역", "Sports Complex", "総合運動場駅"),
  ];
}
export function cards(t, n) {
  return t(n + "장", n + " cards", n + "枚");
}
export function scenarioLabels(t, s) {
  if (s === "data")
    return {
      title: t(
        "AI가 산 정보, 돈값을 했을까요?",
        "Was the AI’s data worth buying?",
        "AIが買った情報は役に立った？",
      ),
      intro: t(
        "가판대 AI가 행사 일정 AI에게 0.300 MOC를 내면, 엽서를 더 많이 나눠 줄 수 있을까요?",
        "A pop-up AI can buy a calendar from another AI for 0.300 MOC. Will it hand out more postcards?",
        "屋台のAIが別のAIから0.300 MOCでイベント情報を購入。ポストカードをもっと配れるでしょうか。",
      ),
      actors: [
        t("가판대 AI", "Pop-up AI", "屋台のAI"),
        t("행사 일정 AI", "Calendar AI", "日程のAI"),
      ],
      steps: t(
        ["요청", "확보", "검증", "결제", "결과"],
        ["Request", "Hold", "Check", "Pay", "Result"],
        ["依頼", "確保", "照合", "支払い", "結果"],
      ),
      choices: {
        complete: [
          t("정상 구매", "Buy data", "通常の購入"),
          t(
            "같은 가격으로 다른 날의 행사 일정을 사면 결과가 달라집니다.",
            "Keep the price fixed. Try the same purchase on a different Saturday.",
            "同じ価格でも土曜日を変えると配布数は変わります。",
          ),
        ],
        tamper: [
          t("내용 불일치", "Wrong file", "内容が違う"),
          t(
            "실내체육관 일정 한 곳만 바꾼 파일을 보냅니다.",
            "The seller changes one field in the arena calendar.",
            "販売側が体育館の予定を1か所だけ変更します。",
          ),
        ],
        stale: [
          t("기한 만료", "Late data", "期限切れ"),
          t(
            "60초 미만만 유효한 파일이 정확히 60초에 도착합니다.",
            "The file arrives exactly at the 60-second cutoff.",
            "有効期限は60秒未満。ちょうど60秒でファイルが届きます。",
          ),
        ],
        retry: [
          t("중복 청구", "Repeat bill", "二重請求"),
          t(
            "같은 거래의 결제 확인이 한 번 더 들어옵니다.",
            "The same transaction is submitted for payment twice.",
            "同じ取引の支払い依頼がもう一度届きます。",
          ),
        ],
        refund: [
          t("전액 환불", "Full refund", "全額返金"),
          t(
            "판매자가 원래 결제에 연결된 환불 기록을 보냅니다.",
            "The seller issues a credit against the original payment.",
            "元の取引にひもづく返金記録が届きます。",
          ),
        ],
        limit: [
          t("예산 부족", "Short budget", "予算不足"),
          t(
            "가판대가 쓸 수 있는 예산을 0.200 MOC로 줄입니다.",
            "Limit the stand to a budget of 0.200 MOC.",
            "屋台の予算を0.200 MOCに減らします。",
          ),
        ],
      },
    };
  if (s === "robot")
    return {
      title: t(
        "충전이 도중에 끊기면 얼마를 낼까요?",
        "What if charging stops early?",
        "途中で充電が止まったら、支払いは？",
      ),
      intro: t(
        "배터리가 18% 남은 배송 로봇이 충전소에 도착했습니다. 충전기 계량값과 청구서를 맞춰 보세요.",
        "A delivery robot arrives with 18% left. Check the charger’s meter against the bill.",
        "バッテリー残量18％の配送ロボットが到着。充電器の計量値と請求書を照らし合わせましょう。",
      ),
      actors: [
        t("배송 로봇", "Courier", "配送ロボット"),
        t("충전소 07", "Dock 07", "充電器 07"),
      ],
      steps: t(
        ["도착", "충전", "검증", "정산", "결과"],
        ["Arrive", "Charge", "Check", "Settle", "Result"],
        ["到着", "充電", "照合", "精算", "結果"],
      ),
      choices: {
        complete: [
          t("30분 충전", "30 minutes", "30分充電"),
          t(
            "600 W로 30분간 충전합니다. 충전기에 표시되는 전력량은 300 Wh입니다.",
            "The dock supplies 600 W for 30 minutes, or 300 Wh at the meter.",
            "600 Wで30分充電。計量値は300 Whです。",
          ),
        ],
        partial: [
          t("12분 후 중단", "Stop at 12 min", "12分で停止"),
          t(
            "충전을 일찍 마칩니다. 미리 확보한 금액 중 얼마가 풀릴까요?",
            "The robot unplugs early. How much of the hold is released?",
            "早めに充電を終えます。いくら使えるようになるでしょうか。",
          ),
        ],
        mismatch: [
          t("과다 청구", "Overbilled", "過大請求"),
          t(
            "충전기는 120 Wh를 공급했는데 청구서에는 300 Wh로 적혀 있습니다.",
            "The bill says 300 Wh. Only 120 Wh passed through the meter.",
            "請求は300 Wh、実際の計量値は120 Whです。",
          ),
        ],
        offline: [
          t("통신 끊김", "Lost signal", "通信切断"),
          t(
            "마지막 계량값만 남고 충전 종료 기록이 도착하지 않습니다.",
            "The last reading arrives without an end-of-session record.",
            "最後の計量値は届いても、終了記録が届きません。",
          ),
        ],
        retry: [
          t("중복 청구", "Repeat bill", "二重請求"),
          t(
            "충전소가 같은 거래 번호로 다시 결제를 요청합니다.",
            "The dock sends the same transaction reference twice.",
            "充電器が同じ取引番号でもう一度請求します。",
          ),
        ],
        corrected: [
          t("청구서 정정", "Correct bill", "訂正後に精算"),
          t(
            "과다 청구를 보류한 뒤 충전소가 청구서를 정정합니다.",
            "An overcharge is blocked. A corrected bill then arrives.",
            "過大請求を保留したあと、訂正した請求書を受け取ります。",
          ),
        ],
      },
    };
  return {
    title: t(
      "둘이 같은 예산을 쓰면 누가 먼저일까요?",
      "Who gets to spend a shared budget?",
      "共通の予算、先に使えるのは？",
    ),
    intro: t(
      "AI의 데이터값은 0.300 MOC, 로봇 충전비는 1.200 MOC입니다. 먼저 요청하는 쪽과 예산을 바꿔 보세요.",
      "The calendar costs 0.300 MOC and charging needs 1.200 MOC. Switch the order or change the budget.",
      "情報は0.300 MOC、充電は1.200 MOC。依頼の順番と予算を変えてみましょう。",
    ),
    actors: [
      t("가판대 AI", "Pop-up AI", "屋台のAI"),
      t("배송 로봇", "Courier", "配送ロボット"),
    ],
    steps: t(
      ["예산", "첫 요청", "다음 요청", "확인", "결과"],
      ["Budget", "First", "Second", "Check", "Result"],
      ["予算", "先着", "次の依頼", "照合", "結果"],
    ),
    choices: {
      robotFirst: [
        t("로봇 먼저", "Robot first", "ロボット優先"),
        t(
          "로봇이 1.200 MOC 전액을 먼저 확보합니다.",
          "The robot reserves the full 1.200 MOC budget first.",
          "ロボットが予算1.200 MOCを先に全額確保します。",
        ),
      ],
      dataFirst: [
        t("AI 먼저", "AI first", "AI優先"),
        t(
          "AI가 먼저 요청합니다. 남은 0.900 MOC로는 예정한 만큼 충전할 수 없습니다.",
          "The AI goes first. The remaining 0.900 MOC cannot cover the planned charge.",
          "AIの依頼が先着。残り0.900 MOCでは予定した充電に足りません。",
        ),
      ],
      both: [
        t("예산 1.500", "Budget 1.500", "予算1.500"),
        t(
          "두 요청의 합계만큼 예산을 늘립니다.",
          "The two holds exactly fit the larger budget.",
          "両方の依頼をまかなえる額まで予算を増やします。",
        ),
      ],
      cancel: [
        t("충전 취소", "Cancel charge", "充電を取消"),
        t(
          "충전소가 거절하면 AI가 새 요청을 보냅니다.",
          "The dock declines before delivery. The AI makes a new request.",
          "充電器が利用を断ると、AIが新しく依頼します。",
        ),
      ],
    },
  };
}

export function narrate(plan, n, t) {
  const { scene: s, choice: c, day } = plan,
    bal = plan.history[n].balance;
  const a = day.picks[0],
    b = day.picks[1],
    sites = names(t);
  const ready = t("시작 전", "Ready", "開始前"),
    holding = t("금액 확보", "On hold", "確保中"),
    approved = t("검증 통과", "Verified", "照合済み"),
    paid = t("결제 완료", "Paid", "支払い済み"),
    stopped = t("결제 보류", "Blocked", "支払い保留"),
    no = t("요청 거절", "Declined", "拒否");
  const frame = (title, body, rule, flow, status, mood = "") => ({
    title,
    body,
    rule,
    flow,
    status,
    mood,
  });
  const retry = () =>
    frame(
      t(
        "같은 청구는 두 번 반영하지 않아요",
        "The second charge was ignored",
        "2回目の請求は反映されません",
      ),
      t(
        "이미 결제한 거래 번호예요. 요청 이름이 달라도 한 번만 차감합니다.",
        "The transaction was already paid. A new request ID cannot charge it again.",
        "支払い済みの取引です。依頼のIDを変えても引き落としは1回です。",
      ),
      t(
        "처음 결제한 " + bal.spent + " MOC만 남았습니다.",
        "Only the first " + bal.spent + " MOC was charged.",
        "最初の" + bal.spent + " MOCだけを計上しました。",
      ),
      t("중복 차단", "Duplicate blocked", "重複を拒否"),
      t("1회 결제", "Paid once", "1回のみ"),
      "ok",
    );
  if (s === "data") {
    const cap = c === "limit",
      bad = c === "tamper" || c === "stale";
    if (n === 0)
      return frame(
        t(
          "토요일, 어느 역 앞에 가판대를 열까요?",
          "Which station should host the pop-up?",
          "土曜日、屋台を出すのはどちらの駅？",
        ),
        t(
          `작년 하차 기록만 보면 ${sites[a.site]}이 유리합니다. 재생을 눌러 행사 일정까지 확인해 보세요.`,
          `Last year’s exits point to ${sites[a.site]}. Press play to see whether a venue calendar helps.`,
          `前年の降車記録では${sites[a.site]}が有力です。再生してイベント情報と比べましょう。`,
        ),
        t(
          "행사 일정 한 건에 0.300 MOC. 구매 전에 판매자, 가격, 남은 예산을 확인합니다.",
          "One calendar lookup costs 0.300 MOC. Check the seller, price and remaining budget first.",
          "照会1件は0.300 MOC。販売元、単価、残りの予算を先に確認します。",
        ),
        t("행사 일정", "Venue calendar", "今日のイベント"),
        ready,
      );
    if (cap)
      return frame(
        t(
          "예산이 0.100 MOC 부족해요",
          "Short by 0.100 MOC",
          "0.100 MOC足りません",
        ),
        t(
          "정보를 받기 전에 구매를 중단합니다. 가판대 AI는 무료 기록만 이용합니다.",
          "The order stops before delivery. The AI sticks with the free records.",
          "受け取る前に購入を中止。無料の記録だけを使います。",
        ),
        t(
          "한도 0.200 MOC를 초과해 확보한 금액도, 차감한 금액도 없습니다.",
          "The 0.200 MOC budget cannot cover this order. No hold or payment.",
          "予算は0.200 MOC。確保も支払いもしません。",
        ),
        t("예산 초과", "Over budget", "予算超過"),
        no,
        "warn",
      );
    if (n === 1)
      return frame(
        t(
          "0.300 MOC를 따로 잡아 둡니다",
          "Set aside 0.300 MOC",
          "0.300 MOCを確保します",
        ),
        t(
          "행사 일정 AI가 파일을 보냅니다. 약속한 내용이 맞는지 확인한 뒤에만 돈을 건넵니다.",
          "The calendar AI sends a file. Payment waits until the file matches what was agreed.",
          "日程のAIがファイルを送信。約束した内容と一致するまで支払いを待ちます。",
        ),
        t(
          "확보한 금액은 다른 작업에 쓸 수 없습니다. 판매자에게 지급한 금액은 아직 0입니다.",
          "Held funds cannot be reused. The seller has received nothing yet.",
          "確保中の金額は他に使えません。まだ相手に支払っていません。",
        ),
        t("← 일정 전송", "← Calendar", "← 日程を送信"),
        holding,
      );
    if (bad) {
      const late = c === "stale";
      return frame(
        late
          ? t(
              "내용은 맞지만 기한이 지났어요",
              "Right file, too late",
              "内容は一致、でも期限切れです",
            )
          : t(
              "받은 파일의 내용이 달라요",
              "The file has changed",
              "届いた内容が違います",
            ),
        late
          ? t(
              "정확히 60초에 도착했습니다. 60초 미만이라는 조건을 넘겨 결제를 보류합니다.",
              "Delivery at exactly 60 seconds misses the strict cutoff. Payment stays on hold.",
              "ちょうど60秒で到着。60秒未満という条件を満たさず、支払いを保留します。",
            )
          : t(
              "실내체육관 일정이 달라져 파일의 해시값이 약속한 값과 다릅니다. 이 정보는 쓰지 않습니다.",
              "One arena entry changed. The file digest differs from the approved digest, so the AI skips it.",
              "体育館の予定が変わり、ファイルのハッシュ値が事前の値と一致しません。この情報は使いません。",
            ),
        t(
          "0.300 MOC는 계속 확보 중입니다. 정정 기록이나 취소가 있어야 상태가 바뀝니다.",
          "0.300 MOC stays held pending a resolution. Nothing goes to the seller.",
          "解決まで0.300 MOCを確保します。相手への支払いはありません。",
        ),
        late
          ? t("기한 초과", "Too late", "期限切れ")
          : t("내용 불일치", "Mismatch", "不一致"),
        stopped,
        "warn",
      );
    }
    if (n === 2)
      return frame(
        t(
          "약속한 파일이 4초 만에 왔어요",
          "The agreed file arrived in four seconds",
          "予定どおりのファイルが4秒で到着",
        ),
        t(
          "주문 전에 정해 둔 값과 받은 파일의 해시값이 같습니다. 60초의 유효기간 안에도 들어왔습니다.",
          "The file matches the saved digest and arrived before the 60-second cutoff.",
          "事前に決めたハッシュ値と一致し、60秒の期限にも間に合いました。",
        ),
        t(
          "파일 일치 여부를 확인했습니다. 일정의 정확성이나 판매 효과는 따로 평가합니다.",
          "A matching file says nothing about forecast quality. Check the outcome separately.",
          "ファイルの一致を確認しました。情報の正しさや効果は別に評価します。",
        ),
        t("파일 일치", "File matched", "一致"),
        approved,
        "ok",
      );
    if (n === 3)
      return frame(
        t(
          "행사 일정 AI에 0.300 MOC를 냅니다",
          "Pay the calendar AI 0.300 MOC",
          "日程のAIに0.300 MOCを支払います",
        ),
        t(
          `일정을 반영한 가판대 AI의 선택은 ${sites[b.site]}입니다. 당시 하차 인원으로 결과를 비교합니다.`,
          `The AI now picks ${sites[b.site]}. Use the observed exit counts to compare outcomes.`,
          `情報を加えたAIの選択は${sites[b.site]}です。当時の降車人数で比べます。`,
        ),
        t(
          "지급한 만큼 확보액이 줄고 판매자에게 지불한 기록이 한 건 남습니다.",
          "The hold becomes a single payment to the seller.",
          "確保額を販売元への支払い1件に振り替えます。",
        ),
        "0.300 MOC →",
        paid,
        "ok",
      );
    if (c === "retry") return retry();
    if (c === "refund")
      return frame(
        t(
          "원래 거래로 전액 돌려받았어요",
          "A full refund returns to the original order",
          "元の取引に全額返金",
        ),
        t(
          "구매 기록은 그대로 남고 0.300 MOC가 예산에 돌아옵니다.",
          "The purchase remains in the log and 0.300 MOC returns to the budget.",
          "購入記録を残したまま、予算に0.300 MOCが戻ります。",
        ),
        t(
          "지급 0.300 − 환불 0.300 = 순지출 0.000 MOC",
          "Paid 0.300 − refunded 0.300 = net 0.000 MOC",
          "支払い0.300 − 返金0.300 = 純支出0.000 MOC",
        ),
        "← 0.300 MOC",
        t("환불 완료", "Refunded", "返金済み"),
        "ok",
      );
    return frame(
      b.change > 0
        ? t(
            `일정 덕분에 엽서를 ${b.change}장 더 나눠 줬어요`,
            `${b.change} more postcards with the calendar`,
            `日程を使うと${b.change}枚多く配れました`,
          )
        : b.change < 0
          ? t(
              `돈을 쓰고도 엽서를 ${-b.change}장 덜 나눠 줬어요`,
              `${-b.change} fewer cards despite paying`,
              `購入しても配布数は${-b.change}枚減少`,
            )
          : t(
              "일정을 사도 배포량은 같았어요",
              "Same handouts with or without the data",
              "購入しても配布数は同じでした",
            ),
      t(
        `무료 기록으로는 ${a.cards}장, 행사 일정을 쓰면 ${b.cards}장입니다. 날짜를 바꿔 다른 결과도 확인해 보세요.`,
        `Free records gave ${a.cards} cards, the calendar ${b.cards}. Try another date to see a different outcome.`,
        `無料なら${a.cards}枚、日程を使えば${b.cards}枚。別の日でも比べてみましょう。`,
      ),
      t(
        "정상 결제와 정보의 가치는 별개입니다. 엽서 수와 MOC를 서로 환산하지 않습니다.",
        "Successful payment doesn’t guarantee useful data. Postcards have no MOC exchange rate.",
        "支払いの成立と情報の価値は別です。配布数はMOCに換算しません。",
      ),
      cards(t, signed(b.change)),
      paid,
      "ok",
    );
  }

  if (s === "robot") {
    const short = c === "partial" || c === "corrected",
      pending = c === "offline",
      bad = c === "mismatch" || (c === "corrected" && n === 2);
    if (n === 0)
      return frame(
        t(
          "배터리 18%, 다음 배송을 준비합니다",
          "18% left before the next delivery",
          "次の配送までに充電。残り18％です",
        ),
        t(
          "재생을 누르면 로봇이 충전기에 연결됩니다. 1 Wh당 0.004 MOC로 최대 300 Wh를 주문합니다.",
          "Press play to dock. The robot requests up to 300 Wh at 0.004 MOC per Wh.",
          "再生すると接続します。1 Whあたり0.004 MOCで最大300 Whを依頼します。",
        ),
        t(
          "최대 충전비는 300 × 0.004 = 1.200 MOC입니다. 실제 요금은 공급한 만큼만 계산합니다.",
          "At most 300 × 0.004 = 1.200 MOC. The meter determines the bill.",
          "上限は300 × 0.004 = 1.200 MOC。料金は計量値で決まります。",
        ),
        t("최대 300 Wh", "Up to 300 Wh", "最大300 Wh"),
        ready,
      );
    if (n === 1)
      return frame(
        t(
          "충전 중에도 돈은 아직 나가지 않아요",
          "Charging starts before payment",
          "充電中はまだ支払いません",
        ),
        t(
          "흐르는 불빛은 로봇으로 들어가는 전기입니다. 충전기에서 보낸 에너지의 90%가 배터리에 남습니다.",
          "Moving lights follow energy to the robot. In this model the battery stores 90% of the delivered energy.",
          "動く光は電気の流れです。ここでは供給した電力量の90%がバッテリーに残ります。",
        ),
        t(
          "1.200 MOC를 미리 확보했습니다. 종료 기록과 청구서가 일치해야 돈을 냅니다.",
          "1.200 MOC is held until the final meter record and bill agree.",
          "1.200 MOCを確保。終了記録と請求書が一致するまで待ちます。",
        ),
        t("← 충전 중", "← Charging", "← 充電中"),
        holding,
      );
    if (pending || bad)
      return frame(
        pending
          ? t(
              "12분째부터 통신이 끊겼어요",
              "Contact lost at 12 minutes",
              "12分で通信が途切れました",
            )
          : t(
              "120 Wh를 공급하고 300 Wh를 청구했어요",
              "120 Wh delivered, 300 Wh billed",
              "供給120 Whに対して請求は300 Wh",
            ),
        pending
          ? t(
              "마지막으로 확인된 값은 120 Wh입니다. 충전이 끝났는지는 알 수 없어 결제를 보류합니다.",
              "120 Wh is the last known reading. Without an end record the robot cannot know if charging has stopped.",
              "最後の計量値は120 Wh。充電が終わったか判断できないため保留します。",
            )
          : t(
              "청구서가 계량값보다 180 Wh 큽니다. 차액 0.720 MOC를 포함해 지급을 전부 멈춥니다.",
              "The bill exceeds the meter by 180 Wh, or 0.720 MOC. The entire charge is blocked.",
              "差は180 Wh、0.720 MOCです。支払いを全額保留します。",
            ),
        pending
          ? t(
              "종료 기록을 기다리며 1.200 MOC를 확보해 둡니다. 미확인 구간을 0으로 간주하지 않습니다.",
              "The 1.200 MOC hold stays. Missing readings are unknown, not zero.",
              "1.200 MOCを確保したまま終了記録を待ちます。欠損分は不明です。",
            )
          : t(
              "같은 충전 기록에 맞는 정정 청구서가 필요합니다.",
              "A corrected bill must agree with the same charging record.",
              "同じ充電記録に合う訂正後の請求書が必要です。",
            ),
        pending
          ? t("신호 끊김", "No signal", "通信断")
          : t("청구 불일치", "Wrong bill", "不一致"),
        stopped,
        "warn",
      );
    if (n === 2 || (c === "corrected" && n === 3))
      return frame(
        c === "corrected"
          ? t(
              "정정 청구서와 계량값이 일치합니다",
              "The corrected bill matches",
              "訂正後の請求が一致しました",
            )
          : short
            ? t(
                "12분 만에 충전을 끝냈어요",
                "Unplugged after 12 minutes",
                "12分で充電終了",
              )
            : t(
                "30분 충전 후 계량값을 대조합니다",
                "Check the meter after 30 minutes",
                "30分後に計量値を照合",
              ),
        short
          ? t(
              "공급량은 120 Wh, 배터리에 더해진 양은 108 Wh입니다. 충전기는 120 Wh만 청구합니다.",
              "120 Wh delivered, 108 Wh added to the battery. The dock bills only the 120 Wh delivered.",
              "供給は120 Wh、蓄電は108 Wh。供給した120 Whだけを請求します。",
            )
          : t(
              "600 W로 30분간 300 Wh를 공급했습니다. 배터리에는 270 Wh가 더해졌습니다.",
              "600 W for half an hour delivered 300 Wh. The battery gained 270 Wh.",
              "600 Wで30分、供給量は300 Wh。蓄電量は270 Wh増えました。",
            ),
        short
          ? "120 Wh × 0.004 MOC/Wh = 0.480 MOC"
          : "300 Wh × 0.004 MOC/Wh = 1.200 MOC",
        t("계량값 일치", "Meter matched", "計量値一致"),
        approved,
        "ok",
      );
    if (c === "retry" && n === 4) return retry();
    return frame(
      short
        ? t(
            "0.480 MOC만 내고 0.720 MOC는 풀렸어요",
            "Pay 0.480 MOC and release 0.720 MOC",
            "0.480 MOCを支払い、0.720 MOCを解放",
          )
        : t(
            "충전소에 1.200 MOC를 지불했어요",
            "The dock receives 1.200 MOC",
            "充電器に1.200 MOCを支払いました",
          ),
      short
        ? t(
            "배터리는 18%에서 28.8%로 올랐습니다. 남은 예산은 1.020 MOC입니다.",
            "The battery went from 18% to 28.8%. The robot has 1.020 MOC left.",
            "残量は18%から28.8%へ。残りの予算は1.020 MOCです。",
          )
        : t(
            "배터리는 18%에서 45%로 올랐습니다. ‘12분 후 중단’을 눌러 일찍 멈췄을 때와 비교해 보세요.",
            "Battery level rose from 18% to 45%. Choose “Stop at 12 min” to compare a shorter session.",
            "残量は18%から45%に。「12分で停止」を選んで比べてみましょう。",
          ),
      t(
        "충전기에서 공급한 전력량을 기준으로 한 번만 결제했습니다.",
        "One payment based on energy delivered at the dock.",
        "充電器の供給量に対し1回だけ支払いました。",
      ),
      bal.spent + " MOC →",
      paid,
      "ok",
    );
  }
  const first = c === "dataFirst",
    both = c === "both",
    cancel = c === "cancel";
  if (n === 0)
    return frame(
      t(
        "가판대 AI와 로봇이 지갑을 함께 씁니다",
        "One balance, two requests",
        "二つの依頼で一つの予算を共有",
      ),
      t(
        "두 요청에 모두 응하려면 1.500 MOC가 필요합니다. 재생을 눌러 먼저 들어온 요청을 확인하세요.",
        "Together they need 1.500 MOC. Press play to see which request arrives first.",
        "両方には1.500 MOC必要です。再生してどちらの依頼が先に届くか確認しましょう。",
      ),
      t(
        "같은 예산을 중복해서 쓰지 않도록 먼저 확보한 금액은 제외합니다.",
        "Already held amounts are removed from the next request’s available budget.",
        "先に確保した分を残高から除いて、重複利用を防ぎます。",
      ),
      t("공동 예산", "Shared budget", "共通の予算"),
      ready,
    );
  if (n === 1)
    return frame(
      first
        ? t(
            "AI가 0.300 MOC를 먼저 확보했어요",
            "The AI holds 0.300 MOC first",
            "AIが先に0.300 MOCを確保",
          )
        : t(
            "로봇이 1.200 MOC를 먼저 확보했어요",
            "The robot holds 1.200 MOC first",
            "ロボットが先に1.200 MOCを確保",
          ),
      t(
        `다음 요청이 쓸 수 있는 돈은 ${bal.available} MOC입니다. 아직 차감액은 0입니다.`,
        `The next request has ${bal.available} MOC available. Nothing has been paid yet.`,
        `次に使えるのは${bal.available} MOC。引き落としはまだありません。`,
      ),
      t(
        "차감액과 확보액을 모두 뺀 잔액으로 다음 요청을 판단합니다.",
        "Subtract both spending and holds before evaluating the next order.",
        "支払いと確保額を引いた残りで次の依頼を判断します。",
      ),
      first ? "← 0.300 MOC" : "1.200 MOC →",
      holding,
    );
  if (n === 2)
    return frame(
      both
        ? t(
            "두 요청을 모두 처리할 수 있어요",
            "Both orders fit",
            "両方とも確保できました",
          )
        : first
          ? t(
              "로봇 충전비가 0.300 MOC 모자라요",
              "The robot is short by 0.300 MOC",
              "充電に0.300 MOC足りません",
            )
          : t(
              "지금은 행사 일정을 살 돈이 없어요",
              "No room for the calendar",
              "今は日程を買えません",
            ),
      both
        ? t(
            "충전 1.200 MOC와 일정 0.300 MOC를 각각 확보합니다.",
            "Hold 1.200 MOC for charging and 0.300 MOC for the calendar.",
            "充電に1.200 MOC、日程に0.300 MOCを確保します。",
          )
        : t(
            "두 번째 요청은 거절됐습니다. 먼저 확보한 금액은 그대로 둡니다.",
            "The second order is declined. The first hold stays in place.",
            "2件目を拒否。最初の確保額はそのままです。",
          ),
      t(
        `확보액 ${bal.held} MOC · 남은 가용 예산 ${bal.available} MOC`,
        `Held ${bal.held} MOC · Available ${bal.available} MOC`,
        `確保額 ${bal.held} MOC · 残高 ${bal.available} MOC`,
      ),
      both
        ? t("둘 다 확보", "Both held", "両方確保")
        : t("두 번째 거절", "Second declined", "2件目拒否"),
      both ? holding : no,
      both ? "" : "warn",
    );
  if (n === 3 && cancel)
    return frame(
      t(
        "충전이 취소돼 AI가 다시 요청했어요",
        "The dock declines. The AI tries again.",
        "充電が取り消され、AIが再依頼",
      ),
      t(
        "충전소가 서비스를 제공하기 전에 거절해 1.200 MOC가 풀렸습니다. 새 요청으로 0.300 MOC를 확보합니다.",
        "The dock declines before delivery. All 1.200 MOC is released, then a fresh request reserves 0.300 MOC.",
        "充電前に断られ、1.200 MOCが戻りました。新しい依頼で0.300 MOCを確保します。",
      ),
      t(
        "이전 거절을 취소하지 않고 새로운 요청 기록을 남깁니다.",
        "The declined request remains in the log alongside the new request.",
        "拒否の履歴を残し、新しい依頼を記録します。",
      ),
      "← 0.300 MOC",
      holding,
    );
  if (n === 3)
    return frame(
      t(
        "확보한 주문의 증빙을 확인합니다",
        "Check evidence for each held order",
        "確保できた依頼の証拠を照合",
      ),
      both
        ? t(
            "행사 일정 파일과 충전기 계량값이 모두 조건을 통과했습니다.",
            "The calendar file and meter record both pass.",
            "日程ファイルと充電記録が両方とも一致しました。",
          )
        : first
          ? t(
              "행사 일정 파일의 내용과 도착 시각을 확인했습니다.",
              "The calendar file and its delivery time match.",
              "ファイルの内容と到着時刻を確認しました。",
            )
          : t(
              "충전소의 300 Wh 청구와 계량값이 일치합니다.",
              "The dock’s 300 Wh bill matches the meter.",
              "充電器の請求300 Whと計量値が一致しました。",
            ),
      t(
        "각 주문은 별도로 검증합니다. 한 번의 확인이 다른 구매를 허용하지 않습니다.",
        "Each order needs its own evidence. Approval does not transfer.",
        "注文ごとに別々の証拠が必要です。",
      ),
      t("증빙 확인", "Checked", "照合済み"),
      approved,
      "ok",
    );
  return frame(
    both
      ? t(
          "예산 안에서 두 건 모두 결제했습니다",
          "Both paid within budget",
          "予算内で2件とも支払いました",
        )
      : first || cancel
        ? t(
            "행사 일정만 구매했습니다",
            "Only the calendar was paid for",
            "日程だけ購入しました",
          )
        : t(
            "충전비만 지불했습니다",
            "Only charging was paid for",
            "充電だけ支払いました",
          ),
    t(
      `총 ${bal.spent} MOC를 쓰고 ${bal.available} MOC가 남았습니다. 요청 순서를 바꿔 비교해 보세요.`,
      `Spent ${bal.spent} MOC. Remaining budget: ${bal.available} MOC. Try a different order.`,
      `支出は${bal.spent} MOC、残りは${bal.available} MOC。順番を変えて比べましょう。`,
    ),
    t(
      "먼저 요청한 쪽을 우선합니다. 필요도에 따라 순서를 정하는 기능은 없습니다.",
      "This example uses arrival order. It does not rank needs by importance.",
      "この例は先着順です。必要性の優先順位は評価しません。",
    ),
    bal.spent + " MOC",
    paid,
    "ok",
  );
}
