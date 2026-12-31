import { t, lang } from "./world-ui.js";
import { time, short, plain } from "./clock-model.js";
import { prompts, stories, products, chapters } from "./clock-stories.js";
export const titleOf = (id) => t(...prompts[id]);
export const reading = (id) => t(...stories[id]);
export const chapter = (j) => t(...chapters[j]);
export const item = (r) => t(...products[r.view]);
export const routeName = (r) => r.a[lang] + " → " + r.b[lang];
export const titles = () => ({
  navDiscover: t("도시 지도", "City map", "都市マップ"),
  navCases: t("사례 30개", "30 cases", "30の事例"),
  navClock: t("두 도시의 시계", "Two clocks", "2都市の時計"),
  clockModel: t("3D 시계", "3D clocks", "3D時計"),
  table: t("시각 대조", "Timetable", "時刻表"),
  replayTitle: t(
    "같은 순간, 두 도시",
    "One instant, two cities",
    "同じ瞬間、2つの都市",
  ),
  labelOrder: t("AI의 주문서", "Agent order", "AIの注文"),
  again: t("다시 풀기", "Try again", "やり直す"),
  nextCity: t("다음 도시", "Next city", "次の都市") + " →",
  tryFrame: t("단서 보기", "Show a clue", "ヒントを見る"),
  checkTitle: t("결제 확인", "Payment check", "支払いの確認"),
  revise: t("시각 변경", "Change time", "時間を変更"),
  traceBill:
    t("검수 내역과 영수증", "Checks and receipt", "検収記録と明細") + " ↓",
  returnBill: t("시계로", "Back to clocks", "時計へ") + " ↑",
  traceTitle: t(
    "정확히 어느 시각의 자료인가요?",
    "Which instant did the agent receive?",
    "どの瞬間の記録が届いた？",
  ),
  traceScope: t(
    "현지 날짜, 시각, 시간대와 UTC 시차를 함께 대조합니다. 한 주문은 최대 한 번만 지급합니다.",
    "Compare local date, clock, time zone and UTC offset. Each order allows one payment.",
    "現地日時、タイムゾーン、UTCとの差を照合します。1件の注文につき支払いは1回までです。",
  ),
  download: t("영수증 저장", "Save receipt", "明細を保存") + " ↓",
  openAudit: t(
    "저장한 영수증 대조",
    "Check a saved receipt",
    "保存した明細を照合",
  ),
  citiesTitle: t(
    "세계의 주문 30건",
    "Thirty orders around the world",
    "世界の30件の注文",
  ),
  pickHint: t(
    "도시를 고르면 그날의 시계로 돌아갑니다. 푼 문제는 이 브라우저에만 표시합니다.",
    "Choose a city to replay that date. Solved cases are marked only in this browser.",
    "都市を選ぶと、その日の時計を再現。正解した問題はこのブラウザだけで記録します。",
  ),
  notYet: t("안 풀어 본 도시로", "Next unsolved", "未回答の都市へ") + " →",
  allCSV: t("30개 사례 CSV", "Cases CSV", "全事例 CSV") + " ↓",
  resetProgress: t("풀이 기록 지우기", "Clear progress", "記録を消す"),
  cancelReset: t("취소", "Cancel", "取り消し"),
  hoursCSV: t("분 단위 CSV", "Minutes CSV", "分ごとに CSV") + " ↓",
  sourceTitle: t(
    "시각의 기준과 실험 조건",
    "Sources and assumptions",
    "時刻の基準と条件",
  ),
  sourceInfo: t(
    "IANA 시간대 데이터베이스 2026f에서 각 주문 시각 전후 3일의 시차를 추출했습니다. 그 범위 안에서 실제로 해당 현지 시각을 가리키는 UTC 분을 모두 찾습니다. 시간표는 선택한 기준점 앞뒤 2시간을 보여 줍니다. 과거 규칙은 새 자료에 따라 달라질 수 있습니다.",
    "The source is IANA tzdb 2026f. We search a six-day window around each local request for every UTC minute that maps back to it. The player shows two hours on either side of its anchor. Historical rules can be revised.",
    "IANA tzdb 2026fから注文時刻の前後3日間を抽出し、指定した現地時刻に一致するUTCの各分を調べます。再生範囲は基準時刻の前後2時間。過去の規則は後から修正されることがあります。",
  ),
  sourcePoints: t(
    "도시 기준점은 Natural Earth 5.1.2, 시간대는 지정한 도시의 대표 지역을 사용했습니다. 건물·열차·배·상점·주문·검수 자료와 가격은 모두 가상입니다. 실제 예약이나 현장 운영에 사용할 수 없습니다.",
    "City reference points use Natural Earth 5.1.2. Time zones represent the named localities. Buildings, journeys, stalls, orders, evidence and prices are fictional. This is a historical simulation only.",
    "都市の代表点はNatural Earth 5.1.2を使用。モデル、便、店、注文、検収資料、料金はすべて架空です。過去の時刻を試すためのシミュレーションです。",
  ),
  limits: t("시간대 기록의 한계", "Time zone limits", "データの限界") + " ↗",
  disclaimer: t(
    "IANA tzdb 2026f · 시간대는 과거 기록입니다. AI 주문과 MOC 지급은 모의 실험입니다.",
    "IANA tzdb 2026f · Historical clocks. The orders and MOC transfers are simulated.",
    "IANA tzdb 2026f · 過去の現地時刻を再現。AIの注文とMOCの支払いはシミュレーションです。",
  ),
  atlas: t("도시 지도", "City map", "都市マップ") + " →",
  minus: t("−1분", "−1 min", "−1分"),
  plus: t("＋1분", "+1 min", "＋1分"),
});
export const labels = () => ({
  route: t(
    "자료를 보낼 도시와 받을 도시",
    "Source and buyer cities",
    "送信元と購入先の都市",
  ),
  prev: t("이전 도시", "Previous city", "前の都市"),
  next: t("다음 도시", "Next city", "次の都市"),
  switch: t("표시 방식", "View", "表示方法"),
  towers: t(
    "두 도시의 시계 모형. 방향키로 회전, Home으로 복귀",
    "Two model clocks. Arrow keys turn, Home resets.",
    "2都市の時計模型。矢印で回転、Homeでリセット",
  ),
  zoomIn: t("확대", "Zoom in", "拡大"),
  zoomOut: t("축소", "Zoom out", "縮小"),
  homeView: t("시점 복귀", "Reset view", "視点を戻す"),
  seek: t(
    "시뮬레이션 시각을 분 단위로 변경",
    "Change replay time by the minute",
    "1分単位で時刻を変更",
  ),
  groups: t("시계 주제 선택", "Choose a theme", "テーマを選択"),
  closeTime: t("닫기", "Close", "閉じる"),
});
export const steps = () => ({
  reserved: t("금액 보류", "Held", "仮押さえ"),
  content: t("시각 불일치", "Wrong time", "時刻不一致"),
  unverified: t("자동 지급 차단", "Payment blocked", "支払い停止"),
  verified: t("주문과 일치", "Matched", "注文と一致"),
  paid: t("지급 완료", "Paid", "支払済"),
  duplicate: t("중복 지급 차단", "Repeat blocked", "二重払いを防止"),
});
export const countLabel = (n) =>
  [
    t("없어요", "Never", "一度もない"),
    t("한 번", "Once", "1回"),
    t("두 번", "Twice", "2回"),
  ][n];
export const correctText = (r) => {
  if (!r.options.length)
    return t(
      "그날 시계는 이 시각을 건너뛰었어요",
      "This time never occurred",
      "この時刻はありません",
    );
  if (r.options.length === 2)
    return t(
      time(r.stamp) + "을 두 번 가리켰어요",
      "The clock showed " + time(r.stamp) + " twice",
      time(r.stamp) + "が2回ありました",
    );
  return r.b[lang] + " · " + short(r.options[0].right.wall);
};
export const duration = (n) => {
  const h = Math.floor(n / 60),
    m = n % 60;
  const units = [];
  if (h) units.push(t(h + "시간", h + " h", h + "時間"));
  if (m || !h) units.push(t(m + "분", m + " min", m + "分"));
  return units.join(" ");
};
export const distanceLine = (f) => {
  if (!f.span) return t("두 곳의 시각이 같아요", "Same local time", "時差なし");
  const delta = duration(Math.abs(f.span));
  return t(
    "받는 쪽이 " + delta + (f.span > 0 ? " 앞섬" : " 늦음"),
    "Buyer " + delta + (f.span > 0 ? " ahead" : " behind"),
    "購入側が" + delta + (f.span > 0 ? "先" : "後"),
  );
};
export const choices = () => ({
  first: t("첫 번째", "First", "1回目"),
  second: t("두 번째", "Second", "2回目"),
  after: t("건너뛴 직후", "First valid minute", "空白の直後"),
  tomorrow: t("다음 날 같은 시각", "Same time next day", "翌日の同時刻"),
  only: t("이 시각으로 주문", "Use this instant", "この時刻で注文"),
});
export function answerPrompt(r) {
  if (r.kind === "one")
    return t(
      r.b[lang] + "에서 같은 순간은 언제일까요?",
      "What is the local time in " + r.b[lang] + "?",
      r.b[lang] + "ではいつ？",
    );
  return t(
    r.a[lang] + "에서 이 시각은 몇 번 올까요?",
    "How many times does that clock show this time on that date?",
    r.a[lang] + "でこの日時は何回ある？",
  );
}
export function hintText(r) {
  if (r.kind !== "one")
    return t(
      "시계를 1분 앞으로 돌려 날짜와 시각을 확인하세요.",
      "Move ahead one minute. Check the date as well as the time.",
      "1分進めて、日付と時刻を確認してください。",
    );
  if (r.jump)
    return t(
      "시계를 1분 움직여 상대 도시의 변화를 확인하세요. 그런 다음 주문 시각을 찾아보세요.",
      "Advance one minute to see the buyer’s clock change, then find the order time.",
      "1分進めて相手の時計の変化を見てから、注文時刻に移動してください。",
    );
  return t(
    "두 시계의 날짜와 분까지 비교해 보세요.",
    "Compare both calendars, including the minutes.",
    "2つの日付と分まで比べてください。",
  );
}
export function questionStep(r) {
  return r.kind === "gap"
    ? t("새 시각으로 다시 주문", "Choose a replacement", "別の時刻で再注文")
    : r.kind === "fold"
      ? t("둘 중 한 시각 선택", "Choose one occurrence", "片方だけ注文")
      : t("주문할 기록", "Requested record", "注文する記録");
}
export function bookingText(r, booking) {
  return (
    booking.event.left.utc +
    " → " +
    r.b[lang] +
    " " +
    plain(booking.event.right.wall)
  );
}
export function ledgerCopy(c, r) {
  const price = r.price + " MOC";
  return {
    quote: t(
      "결제할 금액을 따로 떼어 뒀습니다. 다른 시각의 기록을 받으면 어떻게 될까요?",
      "The fee is reserved. What if the wrong time arrives?",
      "料金を仮押さえしました。時刻が違う記録が届いたら？",
    ),
    sent: t(
      "요청 시각과 자료가 일치해 " + price + "를 지급했습니다.",
      "The right report arrived. The agent paid " + price + ".",
      "指定時刻と一致し、" + price + "を支払いました。",
    ),
    wrong:
      r.kind === "fold"
        ? t(
            "현지 시각은 같지만 UTC가 다릅니다. 정확한 기록이 올 때까지 지급을 보류합니다.",
            "The wall time matches but the UTC instant differs. The fee stays on hold.",
            "時計の表示は同じでも、UTCの瞬間は別。支払いを保留しました。",
          )
        : t(
            "다른 시각의 기록입니다. 돈을 보내지 않고 정정본을 기다립니다.",
            "The time does not match. The fee is held until the right report arrives.",
            "別の時刻の記録です。正しい記録が届くまで送金は保留します。",
          ),
    fixed: t(
      "수정본을 확인하고 " + price + "를 한 번 지급했습니다.",
      "The correction matched. The agent paid " + price + " once.",
      "訂正分が一致し、" + price + "を1回支払いました。",
    ),
    twice: t(
      "같은 청구가 다시 왔지만 추가로 지급하지 않았습니다. 총 " +
        price +
        "를 지급했습니다.",
      "The confirmation arrived twice. The total stays at " + price + ".",
      "同じ請求が2回届きました。合計は" + price + "のままです。",
    ),
  }[c.bill === "retry" ? "twice" : c.bill];
}
