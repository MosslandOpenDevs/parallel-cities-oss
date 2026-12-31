import { tr as t } from "./site.js";
import { clock, amount } from "./moc-cart-model.js";

export function copy() {
  return {
    kicker: t(
      "멜버른  ·  2025년 2월  /  모의 MOC · 실제 송금 없음",
      "Melbourne  ·  Feb 2025  /  Simulated MOC · No transfers",
      "メルボルン  ·  2025年2月  /  模擬MOC・送金なし",
    ),
    title: t(
      "AI가 산 정보, 아이스크림 몇 개 값일까요?",
      "Is that AI report worth the price?",
      "AIが買った情報、アイス何個分？",
    ),
    intro: t(
      "아이스크림을 어디서 팔까요? 다른 AI에게 한 시간치 통행량을 사서 매대를 정하고, 예상이 맞았는지 확인하세요.",
      "Where should the ice cream cart open? Buy a one-hour footfall report from another AI and see what happened next.",
      "屋台をどこに出す？ 別のAIから直近1時間の通行集計を買い、その後にどちらが混んだか確かめます。",
    ),
    one: t("구매 체험", "One sale", "取引を体験"),
    month: t("전략 비교", "Compare", "作戦を比較"),
    log: t("영수증", "Receipt", "明細"),
    demoOne: t("토요일", "Sat", "土曜"),
    demoTwo: t("일요일", "Sun", "日曜"),
    dateTitle: t("날짜", "Date", "日付"),
    slotLabel: t("통행 기록", "Counts", "通行時間"),
    lagLabel: t("판매 시각", "Sell at", "販売時刻"),
    baseLabel: t("기본 위치", "Default", "基本の場所"),
    feeLabel: t("요약료", "Fee", "情報料"),
    rateLabel: t("판매율 가정", "Sale rate", "販売率"),
    casesLabel: t(
      "다른 상황을 시험해 보세요",
      "Try another delivery",
      "別のケースを試す",
    ),
    reserveLabel: t("보류", "Held", "保留"),
    paidLabel: t("지급", "Paid", "支払い"),
    fundsLabel: t("남은 예산", "Available", "利用可能"),
    runAll: t("결과 바로 보기", "See result", "結果を見る"),
    compare: t("전략 비교 →", "Compare rules →", "作戦を比較 →"),
    rules: t("자료와 계산 방법 ↗", "Sources & method ↗", "出典と計算方法 ↗"),
    how: t(
      "통행 기록에서 모의 결제까지",
      "From a count to a payment",
      "通行記録から模擬決済まで",
    ),
    cart: t("두 매대 직접 비교 →", "Compare the two sites →", "2地点を比較 →"),
    relatedMoc: t(
      "AI와 충전 로봇 →",
      "AI and charging robot →",
      "AIと充電ロボット →",
    ),
    stillNote: t(
      "예시 그림 · 수치는 아래 참조",
      "Illustration · counts below",
      "参考図・数値は下へ",
    ),
    smallGuide: t(
      "두 장소를 나란히 그린 모형 · 드래그로 회전",
      "Two sites side by side · Drag to rotate",
      "2地点を並べた模型 · ドラッグで回転",
    ),
    limit: t(
      "공개 통행 기록 · 판매량과 요금은 가정입니다.",
      "Historical passes · Sales and fees are simulated.",
      "通行記録を使用。販売数と料金は仮定です。",
    ),
    compTitle: t(
      "무료 기록보다 나았을까요?",
      "Did paying beat the free record?",
      "無料の記録より有利？",
    ),
    compareTitle: t(
      "2월 15–28일 합계 · MOC",
      "Feb 15–28 total · MOC",
      "2月15〜28日の合計 · MOC",
    ),
    csv: t("한 달 기록 CSV ↓", "Full month CSV ↓", "全記録 CSV ↓"),
    sample: t(
      "이 시간에 직접 요청해 보기 →",
      "Try requesting this hour →",
      "この時間に集計を依頼してみる →",
    ),
    checks: t(
      "요청부터 지급까지",
      "From quote to settlement",
      "依頼から決済まで",
    ),
    receipt: t("영수증 저장 ↓", "Save receipt ↓", "明細を保存 ↓"),
    rule: t("구매 규칙 저장 ↓", "Save policy ↓", "購入条件を保存 ↓"),
    again: t("거래 재생 →", "Replay →", "再現 →"),
    why: t(
      "이 기록을 다시 검산하려면",
      "Check the record again",
      "記録を再計算する",
    ),
    labelCheck: t(
      "저장한 영수증을 이 기기에서 대조",
      "Check a saved receipt on this device",
      "保存した明細をこの端末で照合",
    ),
    verifyNote: t(
      "현재 날짜와 시간에 맞춰 승인한 내용의 SHA-256입니다. 아래 요약은 실제로 받은 파일입니다. 두 파일이 같아도 매출은 보장되지 않습니다.",
      "The approved SHA-256 digest is for this date and hour. Compare it with the delivered report below. A valid report can still lead to a poor sale.",
      "この日時に承認した内容のSHA-256です。下は届いた集計。内容が一致しても売れ行きは保証されません。",
    ),
  };
}
export function variants(fee) {
  return [
    t("요약 구매", "Buy summary", "集計を購入") + " · " + fee + " MOC",
    t("중복 청구", "Repeat bill", "二重請求"),
    t("수치 불일치", "Altered count", "数値の不一致"),
    t("기한 초과", "Late reply", "期限切れ"),
    t("무료로 진행", "Skip purchase", "購入しない"),
  ];
}
export function events() {
  return {
    reserved: t("예산에서 보류", "Funds reserved", "予算を確保"),
    verified: t("요약 일치", "Report matches", "集計が一致"),
    paid: t("한 번 지급", "Paid once", "1回支払い"),
    stale: t("유효 시간 초과", "Report expired", "期限切れ"),
    content: t("승인한 요약과 다름", "Report mismatch", "内容が不一致"),
    duplicate: t("중복 지급 차단", "Repeat ignored", "重複を除外"),
    declined: t(
      "구매 취소 · 보류 해제",
      "Order declined · hold released",
      "購入取消・保留解除",
    ),
    price: t("구매 한도 초과", "Above price cap", "上限を超過"),
    skip: t("구매 안 함", "Skipped", "購入なし"),
  };
}
export const stepNames = () => [
  t("제안", "Quote", "見積"),
  t("보류", "Hold", "確保"),
  t("대조", "Check", "照合"),
  t("위치", "Site", "場所"),
  t("결과", "Result", "結果"),
];
export const strategies = () => [
  t("매번 요청", "Always ask", "毎回依頼"),
  t("무료 기록", "Free history", "無料記録"),
  t("선택 구매", "Selective", "選別購入"),
];
export function phrase(c, res, step) {
  const { score, decision: d } = res;
  const status = d.reason,
    invalid = d.advice === null;
  const site = "AB"[d.site],
    base = "AB"[c.base],
    from = clock(c.slot),
    through = clock(c.slot + 1),
    at = clock(c.slot + c.lag);
  const event = events();
  const extra = Math.abs(score.extra),
    price = c.fee;
  const noDeal = {
    skip: t(
      "공개 기록은 무료입니다. 이번에는 별도 집계를 사지 않고 기본 위치를 지킵니다.",
      "The source data is free. Skip the instant summary and keep the default site.",
      "元の記録は無料。即時集計は買わず、基本の場所を使います。",
    ),
    price: t(
      "요약료가 한도 0.300 MOC를 넘었습니다. 보류한 금액도 없습니다.",
      "The quote is above the 0.300 MOC cap. Nothing was reserved.",
      "料金が上限の0.300 MOCを超えたため、予算も確保しません。",
    ),
    stale: t(
      "60초가 되는 순간 요약이 도착했습니다. 유효 시간이 끝났으므로 사용하지 않습니다.",
      "It arrived at second 60, exactly when the report expired. Ignore it.",
      "届いたのはちょうど60秒後。有効期限を過ぎた集計は使いません。",
    ),
    content: t(
      "한쪽 통행량이 승인한 값과 1건 다릅니다. 이 요약으로는 위치를 바꾸지 않습니다.",
      "One count differs by a single pass. The cart ignores this report.",
      "片方の通行数が承認値と1件違います。この集計は使いません。",
    ),
  };
  const payNote = t(
    "공개 데이터의 가격이 아닙니다. 즉시 집계해 주는 서비스에 내는 가상 요금입니다.",
    "Only the instant summary carries a simulated fee. The source counts are public.",
    "元の記録は無料です。料金は即時集計を想定した架空のものです。",
  );
  const waiting = t("주문 전", "Before order", "依頼前"),
    skip = status === "skip",
    blocked = status === "price";
  if (step === 0)
    return {
      heading: skip
        ? t(
            "무료로 한 번 해 볼까요?",
            "Try it without buying?",
            "買わずに試しますか？",
          )
        : t(
            "지금 더 붐비는 길을 알 수 있다면?",
            "Which site is busier right now?",
            "今、人通りが多いのは？",
          ),
      body: t(
        `기본 위치는 ${base}입니다. ${from}부터 한 시간 동안의 통행량을 보고 ${at}에 팔 곳을 정합니다.`,
        `Default site ${base}. Use the hour starting at ${from} to choose where to sell at ${at}.`,
        `基本は${base}。${from}から1時間の通行数で、${at}の売り場を決めます。`,
      ),
      action: skip
        ? t("기본 위치로", "Keep site", "基本の場所へ")
        : t("요약 요청", "Get quote", "集計を依頼"),
      tag: waiting,
      banner: "Cart AI  →  Counts AI",
      metric: t("요약 1건 가격", "Price per report", "集計1件の料金"),
      value: skip ? "0.000" : price,
      note: payNote,
    };
  if (step === 1)
    return {
      heading:
        blocked || skip
          ? event[status]
          : t(
              "먼저 예산을 잡아 둡니다",
              "Set the money aside",
              "先に予算を確保",
            ),
      body:
        blocked || skip
          ? noDeal[status]
          : t(
              "요약을 확인할 때까지 지급하지 않습니다. 이 금액은 다른 주문에도 쓸 수 없습니다.",
              "The seller gets nothing until the report passes. Other orders cannot use this hold.",
              "集計を確認するまで支払わず、他の注文にも使えないようにします。",
            ),
      action: t("다음 →", "Next →", "次へ →"),
      tag: blocked || skip ? event[status] : event.reserved,
      banner:
        blocked || skip
          ? event[status]
          : t(
              "기한 60초 · 구매 한도 0.300 MOC",
              "60 s window · 0.300 MOC cap",
              "期限60秒 · 上限0.300 MOC",
            ),
      metric: t("보류한 요약료", "Amount held", "保留額"),
      value: blocked || skip ? "0.000" : price,
      note: payNote,
    };
  if (step === 2)
    return {
      heading: invalid
        ? event[status]
        : t(
            "기록과 집계 시간이 맞습니다",
            "The report and time match",
            "記録も到着時刻も確認済み",
          ),
      body: invalid
        ? noDeal[status]
        : t(
            "승인한 내용과 일치하고 5초 만에 왔습니다. 통행량이 더 많은 쪽을 선택합니다.",
            "It matches the approved file and arrived after five seconds. The cart chooses the busier site.",
            "承認した内容と一致し5秒で届きました。人通りの多い方を選びます。",
          ),
      action: invalid
        ? t("기본 위치", "Keep site", "基本の場所")
        : t("모의 지급", "Pay once", "支払う"),
      banner: invalid ? event[status] : "Counts AI  →  Cart AI  ·  5 s",
      tag: invalid ? event[status] : event.verified,
      metric: t("지급 가능액", "Amount due", "支払い可能額"),
      value: invalid ? "0.000" : price,
      note: t(
        `${from}~${through}에 통과한 횟수를 집계합니다. 같은 사람이 여러 번 지나갈 수 있습니다.`,
        `${from}–${through} counts are passes. The same person can pass more than once.`,
        `${from}〜${through}の通行回数です。同じ人の複数回の通過も含みます。`,
      ),
    };
  if (step === 3)
    return {
      heading: t(
        `${site}에 매대를 놓았습니다`,
        `The cart opens at ${site}`,
        `屋台は${site}に決定`,
      ),
      body: invalid
        ? noDeal[status]
        : status === "duplicate"
          ? t(
              "같은 결제 번호로 청구가 두 번 왔지만 한 번만 지급했습니다.",
              "The seller submitted the same transaction twice. The buyer paid once.",
              "同じ取引番号の請求が2回届きました。支払いは1回だけです。",
            )
          : t(
              `${through}까지의 기록으로 정했습니다. ${at}부터 한 시간 동안 어느 쪽이 더 붐빌까요?`,
              `We chose using records up to ${through}. Which site leads in the hour starting at ${at}?`,
              `${through}までの記録で決定。${at}からの1時間はどちらが多いでしょう？`,
            ),
      action: t("실제 기록 보기", "Reveal counts", "実績を見る"),
      banner: event[status],
      tag: invalid ? event.skip : event.paid,
      metric: t("지급한 요약료", "Simulated spend", "模擬支出"),
      value: d.price,
      note: t(
        `통행 ${100}건당 ${c.rate}개가 팔리고 한 개에 0.100 MOC가 남는다고 가정합니다.`,
        `Assume ${c.rate} sales per 100 passes and 0.100 MOC earned per sale.`,
        `100回の通行につき${c.rate}個売れ、1個で0.100 MOC残ると仮定します。`,
      ),
    };
  const gain = score.extra > 0,
    even = score.extra === 0;
  const title = invalid
    ? t(
        "요약을 쓰지 않아 추가 비용도 없습니다",
        "No report used, no extra cost",
        "未使用なので追加費用なし",
      )
    : even
      ? t(
          "더 팔지 못해 요약료만 들었습니다",
          "No extra sales to cover the fee",
          "追加販売はなく、料金だけ発生",
        )
      : gain
        ? t(
            `기본 위치보다 ${extra}개 더 팔립니다`,
            `${extra} more than at the default site`,
            `基本の場所より${extra}個多く売れます`,
          )
        : t(
            `기본 위치보다 ${extra}개 덜 팔립니다`,
            `${extra} fewer than at the default site`,
            `基本の場所より${extra}個少なく売れます`,
          );
  const equation = `${amount(score.gross)} − ${d.price} = ${amount(score.net)} MOC`;
  return {
    heading: title,
    body: t(
      `${at} 한 시간의 통행량에 판매율 ${c.rate}%를 가정했습니다. 매출 기록은 아닙니다.`,
      `At ${at}, apply a ${c.rate}% sales rate to the observed passes. Sales are estimates.`,
      `${at}から1時間の通行数で販売率${c.rate}％と仮定。販売数は推定です。`,
    ),
    action: t("다시 하기", "Restart", "やり直す"),
    banner: `${site}  ·  ` + t("선택한 위치", "Chosen site", "出店先"),
    metric: t(
      `기본 ${base} 대비 순효과`,
      `Net change vs ${base}`,
      `基本${base}との差額`,
    ),
    value: amount(score.net),
    tag: invalid
      ? event.skip
      : BigInt(score.net) > 0n
        ? t("이득", "Gain", "プラス")
        : BigInt(score.net) < 0n
          ? t("손해", "Loss", "マイナス")
          : t("동일", "Even", "同じ"),
    note:
      t(
        "추가 판매 이익에서 요약료를 뺐습니다.",
        "Extra margin less the fee.",
        "利益の差から情報料を引きます。",
      ) +
      " " +
      equation,
  };
}
