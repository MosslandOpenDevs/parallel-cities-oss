import { t } from "./world-ui.js";
import { moveName } from "./bike-copy.js";

export const routeName = (route) =>
  route ? moveName(route) : t("그대로", "Stay", "移動なし");
export const tags = () => [
  t("요약 구매", "Buy a summary", "集計を買う"),
  t("7일간 이득일 때", "If week positive", "7日間が黒字なら"),
  t("중복 청구", "Double billing", "二重請求"),
  t("기한 경과", "Late reply", "期限切れ"),
  t("값이 바뀐 응답", "Altered counts", "件数の不一致"),
  t("무료 기록만", "Free history only", "無料の履歴だけ"),
];
export const stages = () => [
  t("제안", "Offer", "提案"),
  t("검증", "Verify", "検証"),
  t("배차", "Dispatch", "配置"),
  t("결과", "Score", "結果"),
];
export const nextStage = () => [
  t("구매 조건 확인", "Check the offer", "条件を確認"),
  t("자전거 배치 보기", "See the plan", "配置を見る"),
  t("5시간 뒤 비교", "Compare after 5 h", "5時間後を比較"),
  t("처음부터 보기", "Replay", "最初に戻る"),
];
export const verdict = (code) =>
  ({
    paid: t("한 번 결제했습니다", "Paid once", "1回だけ支払い"),
    duplicate: t(
      "두 번째 청구는 막았습니다",
      "Second bill blocked",
      "二度目の請求を拒否",
    ),
    skip: t(
      "무료 기록으로 결정합니다",
      "Using free history",
      "無料の履歴を採用",
    ),
    price: t("구매 상한을 넘었습니다", "Above the price cap", "購入上限を超過"),
    stale: t(
      "도착했을 때 이미 만료됐습니다",
      "The summary arrived too late",
      "届いた時点で期限切れ",
    ),
    content: t(
      "대여 건수가 달라졌습니다",
      "The checkout count changed",
      "貸出件数が不一致",
    ),
  })[code];
export const explain = (r, s) => {
  if (r.signal)
    return t(
      "세 대여소의 대여·반납 건수가 사전 등록한 요약과 일치했습니다. 기한 안에 도착해 배차에 씁니다.",
      "The counts matched the registered summary and arrived in time. The dispatcher can use them.",
      "3か所の貸出・返却数が登録済みの集計と一致し、期限内に届いたため使います。",
    );
  if (r.code === "skip")
    return s.mode === "skip"
      ? t(
          "구매를 건너뛰었습니다. 직전 7일의 기록만 씁니다.",
          "No order was placed. Only the past seven days will be used.",
          "注文せず、直近7日間の履歴だけで決めます。",
        )
      : t(
          "직전 7일간 매일 샀다고 가정했을 때 이익이 없어 오늘은 주문하지 않습니다.",
          "Buying on each of the last seven days would not have paid off. No order today.",
          "過去7日間、毎日買った場合に利益が出なかったので、今日は見送ります。",
        );
  if (r.code === "price")
    return t(
      "한도는 0.300 MOC입니다. 결제 금액을 잡아 두기 전에 거절했습니다.",
      "The cap is 0.300 MOC. The order was rejected before any funds were held.",
      "上限は0.300 MOCです。残高を確保する前に注文を拒否しました。",
    );
  return r.code === "content"
    ? t(
        "A 대여소의 대여 건수가 1건 늘어 등록값과 다릅니다. 보류액을 풀고 무료 기록으로 돌아갑니다.",
        "Station A showed one extra checkout. The hold was released and the dispatcher reverted to free history.",
        "Aの貸出が登録値より1件多いため、残高の確保を解除し無料の履歴に戻します。",
      )
    : t(
        "60초가 되기 전에 받아야 하는데 60초에 도착했습니다. 보류액을 풀고 무료 기록을 씁니다.",
        "Delivery was due before second 60 and arrived at second 60. The hold was released. Free history remains available.",
        "60秒未満が条件でしたが、届いたのは60秒ちょうどです。残高の確保を解除し、無料の履歴を使います。",
      );
};
export const statusName = (key) =>
  ({
    reserved: t("금액 보류", "On hold", "残高確保"),
    verified: t("자료 일치", "Match", "一致"),
    paid: t("결제 완료", "Paid", "支払い"),
    duplicate: t("중복 차단", "Duplicate blocked", "重複を拒否"),
    declined: t("보류 해제", "Released", "確保を解除"),
    content: t("값 불일치", "Mismatch", "不一致"),
    stale: t("시간 초과", "Expired", "期限切れ"),
    price: t("상한 초과", "Over cap", "上限超過"),
  })[key];
export const how = () => [
  [
    t("이 실험의 질문", "Question", "問い"),
    t(
      "과거 기록을 아는 배차 AI가, 다른 AI에게 방금 끝난 한 시간의 대여·반납 요약까지 살 이유가 있을까요? 규칙으로 판단하는 두 프로그램을 재현했습니다. 통신·학습·실제 결제는 없습니다.",
      "Should a dispatch agent with free history pay a station agent for the latest hour? Both are local rule-based programs. No network, training or real transfer is involved.",
      "履歴を持つ配車AIは、もう一方のAIから直近1時間の集計を買うべきでしょうか。どちらもローカルのルールで動き、通信・学習・実際の支払いはありません。",
    ),
  ],
  [
    t("공개 기록과 가정", "Records and assumptions", "記録と仮定"),
    t(
      "2025년 8월 4~10일 기록으로 도시별 대여소 3곳을 정했습니다. 11일부터 비교를 시작해 18~31일의 오전·오후를 평가합니다. 실제 대여·반납 기록을 시간 단위로 합산했습니다. 각 실험은 현지 07시 또는 17시에 대여소마다 24칸·12대로 새로 시작합니다. 첫 시간의 건수는 배차 판단에만 씁니다.",
      "Three stations per city were selected using Aug 4–10, 2025. Comparisons start on Aug 11 and scoring covers two windows per day on Aug 18–31. Real checkouts and returns are aggregated by hour. Each run resets to 12 bikes in 24 docks at 07:00 or 17:00 local time. The first hour informs the choice only.",
      "2025年8月4〜10日の記録で各都市3か所を選定。11日から比較し、18〜31日の午前と午後を評価します。実際の貸出・返却を時間ごとに集計。毎回、現地7時または17時に各24枠・12台から始めます。直前1時間は判断にだけ使います。",
    ),
  ],
  [
    t("어디로 옮길까", "Choosing a route", "移動先の決め方"),
    t(
      "무료 방식은 직전 7일, 유료 방식은 그중 첫 시간 기록이 가장 비슷한 3일을 씁니다. 세 곳의 대여·반납 건수 차이를 절댓값으로 더합니다. 동점이면 최근 날짜를 씁니다. 지난 기록에서 5시간 동안 처리하지 못한 건수가 가장 적은 방안을 고릅니다. 6대를 한 번 옮기거나 그대로 둡니다. 동점 순서는 그대로, B→A, A→B, C→A, C→B, A→C, B→C입니다.",
      "Free uses seven preceding days. Paid uses the three closest first hours among them, by the sum of absolute differences in six counts, with recent days first on ties. Choose a single six-bike move with the fewest modeled gaps over those past five-hour windows. Ties prefer staying, then B→A, A→B, C→A, C→B, A→C, B→C.",
      "無料は直近7日間、有料はそのうち最初の1時間が近い3日間を使います。6つの件数の差の絶対値を合計し、同点なら新しい日を優先。過去の5時間の未対応数が最小になるよう6台を一度だけ移動。並べば移動なし、B→A、A→B、C→A、C→B、A→C、B→Cの順です。",
    ),
  ],
  [
    t("점수 읽기", "Reading the score", "結果の見方"),
    t(
      "결정 후 같은 5시간을 재생합니다. 시간마다 반납에서 대여를 뺀 값을 더해 0~24대를 벗어난 만큼을 미처리로 셉니다. 실제 이용 거절 기록은 아닙니다. 무료 대비 1건을 줄이면 0.100 MOC로 환산하고 정보 가격을 뺍니다. 운송비·실제 수익·시간 내 순서 등은 제외했습니다.",
      "After dispatch, replay the same five hours for both plans. Net returns minus checkouts each hour and count any excess outside 0–24 as modeled gaps. Actual refusals are unknown. Each gap avoided versus free is worth a hypothetical 0.100 MOC, less the price paid. Transport costs, real revenue and within-hour order are excluded.",
      "決定後、同じ5時間を再生します。毎時の返却数から貸出数を引いて加算し、0〜24台を外れた分を未対応と仮定。実際の利用拒否数は不明です。無料より1件減るごとに0.100 MOCと仮定し、情報料を引きます。輸送費、実際の収入、時間内の順番は含みません。",
    ),
  ],
  [
    t("구매 판단과 검증", "When to buy", "購入判断と検証"),
    t(
      "선택 구매는 당시에도 직전 7일만 볼 수 있었다고 가정해 지난 일주일의 손익을 계산합니다. 합계가 양수일 때만 구매합니다. 지난 요약은 하루가 지나면 무료라는 가정입니다. 모의 장부는 한도, 기한, 사전 등록된 내용과의 일치, 중복 청구를 확인합니다. 자료 자체가 정확한지는 보증하지 않습니다.",
      "Selective buying requires positive combined net value over the previous seven dates, with a fresh lookback for each and next-day access to past summaries. The simulated book checks cap, freshness, a pre-registered digest and double billing. A match does not certify data quality.",
      "選択購入では、各日ともその前の7日間だけを使って過去7日分の損益を求め、合計がプラスのときだけ買います。集計は翌日に無料になる設定です。模擬台帳は上限、期限、登録した内容との一致、重複を確認します。データの正しさ自体は保証しません。",
    ),
  ],
];
