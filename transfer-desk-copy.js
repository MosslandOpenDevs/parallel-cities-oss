import { t } from "./world-ui.js";
import { clock } from "./transfer-model.js";
import { duration, riders } from "./transfer-copy.js";

export const options = () => ({
  first: {
    arrival: t("지연 정보 먼저", "Delay first", "遅れを先に"),
    load: t("승객 수 먼저", "Load first", "乗客数を先に"),
    selective: t("필요할 때만", "As needed", "必要なときだけ"),
  },
  incident: {
    ok: t("정상 응답", "As ordered", "正常"),
    noReply: t("응답 없음", "No reply", "応答なし"),
    wrong: t("다른 자료 도착", "Wrong report", "別の資料"),
    decline: t("판매 취소 확인", "Sale cancelled", "取消確認済み"),
  },
});
export const statusText = () => ({
  group_limit: t("한도 초과", "Over cap", "上限超過"),
  skip: t("구매 생략", "Skipped", "見送り"),
  wrong: t("내용 불일치", "Mismatch", "内容不一致"),
  noReply: t("응답 대기", "No reply", "応答待ち"),
  decline: t("취소 확인", "Cancelled", "取消済み"),
  paid: t("지급 완료", "Paid", "支払い済み"),
});
export const brief = (id) =>
  id === "arrival"
    ? t("지연 정보", "Delay report", "遅れの情報")
    : t("버스 안 승객 수", "Riders on board", "車内の人数");
export const supplied = (id, n) =>
  id === "load"
    ? riders(n)
    : n === 0
      ? t("정시", "On time", "定刻")
      : t(duration(n) + " 지연", duration(n) + " late", duration(n) + "遅れ");
export function waitText(hold) {
  return hold
    ? t(
        duration(hold) + " 대기",
        "Hold " + duration(hold),
        duration(hold) + "待機",
      )
    : t("정시 출발", "Leave on time", "定刻に出発");
}
export function impact(n, compact = false) {
  const abs = Math.abs(n);
  if (compact)
    return (n > 0 ? "+" : n < 0 ? "−" : "") + abs + t("분", " min", "分");
  if (!n) return t("시간 차이 없음", "No time change", "差なし");
  return n > 0
    ? t("총 " + abs + "분 절약", abs + " min saved", "計" + abs + "分短縮")
    : t("총 " + abs + "분 손실", abs + " min lost", "計" + abs + "分の損失");
}
export function tell(r) {
  const { advice: a, config: c, both: s, acquired: seen } = r;
  if (!Object.hasOwn(seen, "late")) {
    return t(
      "첫 버스가 늦는지 몰라 시간표대로 출발합니다. " +
        (s.required
          ? "환승객이 놓친 시간은 아래에서 확인하세요."
          : "이번에는 시간표만으로도 환승할 수 있습니다."),
      "Without a delay report the desk follows the timetable. " +
        (s.required
          ? "See the missed connection below."
          : "The riders still make this connection."),
      "遅れの情報がないため時刻表どおりに出発します。" +
        (s.required
          ? "乗り継ぎの結果を下で確認できます。"
          : "今回はそのまま乗り継げます。"),
    );
  }
  if (s.required === 0)
    return t(
      "걸어서 갈아타는 1분을 더해도 늦지 않습니다. 두 번째 버스가 기다릴 필요가 없습니다.",
      "The one-minute walk still fits. No need to hold the second bus.",
      "乗り換えに1分かかっても間に合います。待つ必要はありません。",
    );
  if (s.required > c.limit)
    return t(
      "갈아타려면 " +
        s.required +
        "분이 필요합니다. 최대 " +
        c.limit +
        "분만 기다릴 수 있어 바로 출발합니다.",
      "Riders need " +
        s.required +
        " min. A " +
        c.limit +
        " min hold would still leave them behind.",
      "乗り継ぎには" +
        s.required +
        "分必要です。上限の" +
        c.limit +
        "分では間に合わないため定刻に出ます。",
    );
  if (!Object.hasOwn(seen, "riders")) {
    if (r.status.load === "skip")
      return t(
        "승객이 0명이든 65명이든 결론이 같습니다. 승객 수 조회료 0.600 MOC를 아꼈습니다.",
        "With 0 or 65 on board, the decision is the same. The desk saved the 0.600 MOC lookup fee.",
        "乗客が0人でも65人でも結論は同じです。照会料の0.600 MOCを節約しました。",
      );
    return t(
      "승객 수를 몰라 30명으로 가정했습니다. 설정한 " +
        c.riders +
        "명을 적용하면 " +
        (r.regret ? "판단이 바뀝니다." : "결론은 같습니다."),
      "The desk assumed 30 on board. At the simulated count of " +
        c.riders +
        ", the decision " +
        (r.regret ? "would change." : "stays the same."),
      "車内は30人と仮定しました。設定した" +
        c.riders +
        "人で計算すると、判断は" +
        (r.regret ? "変わります。" : "同じです。"),
    );
  }
  return t(
    "기다리면 환승객 " +
      c.change +
      "명이 합쳐서 " +
      s.saved +
      "분을 아끼고, 타고 있던 " +
      c.riders +
      "명은 총 " +
      s.onboard +
      "분을 더 씁니다.",
    "A hold saves " +
      s.saved +
      " min across " +
      c.change +
      " transferring and adds " +
      s.onboard +
      " min across " +
      c.riders +
      " on board.",
    "待機すると乗り継ぐ" +
      c.change +
      "人が計" +
      s.saved +
      "分短縮し、車内の" +
      c.riders +
      "人には計" +
      s.onboard +
      "分の待ち時間が生じます。",
  );
}
export function lesson(r) {
  const { actual: s, both: p } = r;
  const route = t(
    "환승 준비 " +
      clock(s.ready) +
      " · " +
      s.two.name +
      "번 출발 " +
      clock(s.leave) +
      " · 목적지 도착 " +
      clock(s.end) +
      ". ",
    "Ready " +
      clock(s.ready) +
      " · " +
      s.two.name +
      " departs " +
      clock(s.leave) +
      " · destination " +
      clock(s.end) +
      ". ",
    "乗り換え準備 " +
      clock(s.ready) +
      " · " +
      s.two.name +
      "系統の発車 " +
      clock(s.leave) +
      " · 到着 " +
      clock(s.end) +
      "。",
  );
  if (p.required === 0)
    return (
      route +
      t(
        "정시 출발해도 갈아탈 수 있습니다.",
        "No hold is needed.",
        "定刻発で間に合います。",
      )
    );
  if (p.required > r.config.limit)
    return (
      route +
      t(
        "대기 한도를 늘리거나 지연 시간을 줄여 보세요.",
        "Try a higher hold limit or a shorter delay.",
        "待機上限を長くするか、遅れを短くしてください。",
      )
    );
  return (
    route +
    t(
      "기다릴 때의 이득은 " +
        p.config.change +
        "명 × " +
        p.recovered +
        "분, 부담은 " +
        p.config.riders +
        "명 × " +
        p.held +
        "분입니다. " +
        (r.regret
          ? "두 정보를 알면 총 " + r.regret + "분을 더 아낄 수 있습니다."
          : "두 정보를 모두 알아도 같은 결정을 내립니다."),
      "A hold saves " +
        p.config.change +
        " × " +
        p.recovered +
        " min and costs " +
        p.config.riders +
        " × " +
        p.held +
        " min. " +
        (r.regret
          ? "Full information could save another " + r.regret + " min."
          : "Full information yields the same action."),
      "待機で短縮できるのは" +
        p.config.change +
        "人×" +
        p.recovered +
        "分、負担は" +
        p.config.riders +
        "人×" +
        p.held +
        "分です。" +
        (r.regret
          ? "両方の情報があればさらに計" + r.regret + "分を短縮できます。"
          : "両方の情報があっても判断は同じです。"),
    )
  );
}
export function notes() {
  return [
    t(
      "각 도시의 과거 버스 시간표에서 같은 정류장에서 갈아타는 두 노선과 그다음 버스를 뽑았습니다. 정류장의 모습은 설명용 모형입니다. 당시 실제 운행이나 승객 수를 재현하지 않습니다.",
      "Each archived timetable supplies two buses at one stop and the next service. The stop is illustrative. Delays, rider counts, messages and charges are simulation inputs.",
      "各都市の過去の時刻表から同じ停留所で乗り継げる2便と次の便を選びました。停留所は説明用の模型です。遅れ、乗客数、通信、料金は仮定です。",
    ),
    t(
      "모의 환승객은 정류장에서 1분 걸어 출발 시각까지 도착하면 탑승합니다. 기다릴 수 있는 범위에서 환승객이 아낀 시간이 기존 승객의 대기 시간보다 클 때만 출발을 늦춥니다. 동률이면 정시 출발합니다. 다른 교통이나 이후 운행의 영향은 생략합니다.",
      "Allow one minute to walk and board up to the departure time. Hold only when the connection fits the limit and the saved passenger-minutes exceed the cost. Ties leave on time. Downstream traffic and further connections are outside the model.",
      "乗り換えは徒歩1分で発車時刻までに到着すれば乗れます。上限内で乗り継げ、短縮時間の合計が車内の待ち時間の合計を上回る場合だけ待機します。同じなら定刻に出ます。その後の接続や渋滞は考慮しません。",
    ),
    t(
      "배차 AI는 확인한 정보만 사용합니다. 모르는 값은 지연 0분, 승객 30명으로 가정합니다. ‘필요할 때만’은 지연 정보를 먼저 산 뒤 기존 승객이 0명일 때와 65명일 때 판단이 달라지는 경우에만 승객 수를 요청합니다.",
      "Only paid reports reach the decision rule. Missing values default to zero minutes late and 30 on board. As needed buys the delay first and requests the count only when the choice differs at 0 and 65 on board.",
      "購入済みの情報だけを使い、情報がなければ遅れ0分、車内30人と仮定します。「必要なときだけ」では遅れを先に購入し、0人と65人で判断が変わるときだけ人数を照会します。",
    ),
    t(
      "각 도시는 독립적으로 모의 1.500 MOC를 받습니다. 그중 공동 한도만 두 AI가 쓸 수 있습니다. 응답이 없거나 자료가 다르면 금액을 묶어 두고 판매자의 취소가 확인되면 해제합니다. 기록 재검증은 계산이 일관적인지만 확인합니다. 실제 송금과 지갑 연결은 없습니다.",
      "Each city starts separately with 1.500 simulated MOC. The two agents share a smaller cap. Silence and incorrect reports keep a hold. An explicit cancellation releases it. Replay checks consistency only. No wallet or external payment is involved.",
      "各都市の予算は独立して模擬1.500 MOCです。2つのAIは共通上限の範囲で使います。応答なしと内容の不一致では仮押さえを続け、取消確認で解除します。再検証は記録の整合性だけを確認します。送金やウォレット接続はありません。",
    ),
  ];
}
