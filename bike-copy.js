import { bikeQuestions } from "./bike-questions.js";
import { t } from "./world-ui.js";
const norway = (id) => [
  "NLOD 2.0",
  "https://data.norge.no/nlod/en/2.0",
  "https://" + id + "bysykkel.no/en/open-data/historical",
];
const cc = ["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"];
export const sources = {
  oslo: ["Oslo Bysykkel", ...norway("oslo")],
  bergen: ["Bergen Bysykkel", ...norway("bergen")],
  trondheim: ["Trondheim Bysykkel", ...norway("trondheim")],
  taipei: [
    "臺北市政府交通局",
    "Open Government Data License 1.0",
    "https://data.gov.tw/en/license",
    "https://data.taipei/dataset/detail?id=c5924c17-25db-4f1e-99c4-f8ada40f2445",
  ],
  toronto: [
    "City of Toronto",
    "Open Government Licence – Toronto",
    "https://open.toronto.ca/open-data-licence/",
    "https://open.toronto.ca/dataset/bike-share-toronto-ridership-data/",
  ],
  helsinki: [
    "City Bike Finland · HSL",
    ...cc,
    "https://www.hsl.fi/hsl/avoin-data#kaupunkipyorilla-ajetut-matkat",
  ],
  montreal: [
    "BIXI Montréal",
    ...cc,
    "https://www.donneesquebec.ca/recherche/dataset/vmtl-bixi-historique-des-deplacements",
  ],
  buenosaires: [
    "Gobierno de la Ciudad de Buenos Aires",
    "CC BY 2.5 AR",
    "https://creativecommons.org/licenses/by/2.5/ar/",
    "https://data.buenosaires.gob.ar/dataset/bicicletas-publicas",
  ],
};
export const cityName = (id) =>
  t(
    ...{
      oslo: ["오슬로", "Oslo", "オスロ"],
      bergen: ["베르겐", "Bergen", "ベルゲン"],
      trondheim: ["트론헤임", "Trondheim", "トロンハイム"],
      montreal: ["몬트리올", "Montréal", "モントリオール"],
      toronto: ["토론토", "Toronto", "トロント"],
      taipei: ["타이베이", "Taipei", "台北"],
      helsinki: ["헬싱키", "Helsinki", "ヘルシンキ"],
      buenosaires: ["부에노스아이레스", "Buenos Aires", "ブエノスアイレス"],
    }[id],
  );
export const question = (id) => t(...bikeQuestions[id]);
export const weekdays = () =>
  t(
    ["월", "화", "수", "목", "금", "토", "일"],
    ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    ["月", "火", "水", "木", "金", "土", "日"],
  );
export const shortDay = (d) =>
  t("8월 " + d + "일", "Aug " + d, "8月" + d + "日") +
  " · " +
  weekdays()[(d - 4) % 7];
export const moveName = (d) => d[0] + " → " + d[1];
export const signed = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n);
export const effect = (n) =>
  n === 0
    ? t("차이 없음", "No change", "差なし")
    : n > 0
      ? t(n + "건 감소", n + " fewer", n + "件減")
      : t(-n + "건 증가", -n + " more", -n + "件増");
export const methods = () => [
  [
    t("어떤 판단을 하나요?", "The decision", "判断すること"),
    t(
      "한 번에 한 대여소에서 다른 한 곳으로만 옮깁니다. 아침과 저녁을 바꿔 같은 방향이 계속 유리한지, 이동 방향을 바꾸면 어느 대여소가 달라지는지 살펴보세요.",
      "Send a truck from one station to another before a shift. Switch shifts, then reverse the route. Look for the station where the difference first appears.",
      "シフト開始前に1回だけ自転車を移します。朝と夕方を切り替え、運ぶ方向を逆にして、最初に差が出る場所を探してください。",
    ),
  ],
  [
    t("기록을 읽는 법", "Reading the record", "記録の見方"),
    t(
      "2025년 8월 현지 시각 기준으로 완료된 대여·반납 기록을 각각 시간당 건수로 집계했습니다. 이미 거절된 요청은 자료에 남지 않습니다. 두 경우에 같은 기록을 쓰며, 개별 자전거의 경로나 대여소 간 이동은 추적하지 않습니다.",
      "We count logged checkouts and returns separately in each local hour of August 2025. Requests that never became trips are missing. Both scenarios replay the same counts. We do not trace individual trips or infer links between the three stops.",
      "2025年8月の貸出・返却記録を現地時刻で1時間ごとに集計。断られた利用は記録に残りません。両案に同じ件数を使い、個々の自転車や3地点間の経路は追跡しません。",
    ),
  ],
  [
    t("세 곳을 고른 기준", "Choosing three stops", "3地点の選び方"),
    t(
      "8월 4~10일 중 6일 이상 아침 기록이 있는 곳에서 골랐습니다. 첫 평일 5일의 오전에 대여가 반납보다 가장 많았던 곳이 A, 반대가 B입니다. 나머지 중 첫 주 오전 이용이 가장 많은 곳을 C로 뽑았습니다. 도시 전체의 평균과 다를 수 있습니다.",
      "We require six mornings with activity in Aug 4–10. A has the largest net checkouts on the first five weekdays. B has the largest net returns. C has the most morning activity that week among the remaining stations. These stops need not represent the whole city.",
      "8月4〜10日のうち朝の記録が6日以上ある地点から選択。最初の平日5日間の朝に貸出超過が最大の地点がA、返却超過が最大の地点がB、残りで初週の朝の利用が最多の地点がCです。都市全体の平均とは異なります。",
    ),
  ],
  [
    t("모의 운영 조건", "Operating assumptions", "モデルの条件"),
    t(
      "시작할 때 세 곳 모두 거치대의 절반에 자전거가 있습니다. 트럭 한 대가 출발 전에 자전거와 빈자리가 허용하는 만큼만 옮깁니다. 두 시간대는 독립된 6시간 실험입니다. 실제 재고, 인력, 비용, 운송 시간은 반영하지 않았습니다.",
      "All three simulated stations start half full. The truck moves only what fits at both ends before the shift. The two six-hour shifts start independently. Actual inventories, staff, transport time and costs are unknown.",
      "開始時は各地点とも収容数の半分を配置。トラックは開始前に在庫と空きの範囲で移します。朝と夕方は独立した6時間の実験です。実在庫、人員、費用、運搬時間は含みません。",
    ),
  ],
  [
    t("미처리 건수", "What counts as a gap?", "未対応件数"),
    t(
      "빌릴 자전거가 없거나 반납할 자리가 없을 때 처리하지 못하는 건수입니다. 기본값은 같은 시간의 대여와 반납을 먼저 상계합니다. 순서를 바꿔 시간대 안의 쏠림이 결과에 얼마나 영향을 주는지 확인하세요. 실제 실패 건수나 서로 다른 사람 수로 해석할 수 없습니다.",
      "A gap is a checkout without a bike or a return without a dock. The default nets out simultaneous hourly activity. Process all checkouts or all returns first to stress-test that assumption. Gaps are simulated events, not observed failures or unique customers.",
      "自転車不足で貸し出せない件数と、満車で返却できない件数の合計です。初期設定は同じ時間の貸出と返却を相殺します。順序を変えて影響を確認できます。実際の失敗件数や利用者数は示しません。",
    ),
  ],
  [
    t(
      "첫 주를 기준으로 추천",
      "Using only the first week",
      "初週だけを使った提案",
    ),
    t(
      "같은 시간대와 조건에서 첫 주의 평일 5일 또는 주말 2일로 여섯 방향을 비교합니다. 미처리 건수가 가장 적은 방향을 제안하며, 이동해도 나아지지 않으면 현 상태를 권합니다. 아래 21일은 같은 선택을 날짜별로 다시 계산한 결과입니다.",
      "Using the same settings, compare six directions on the first five weekdays or two weekend days. Prefer the fewest gaps. If moving bikes never helps, leave them in place. The 21 later days replay a fixed plan independently.",
      "同じ条件で初週の平日5日間または週末2日間に6方向を比較し、未対応が最少の案を提案します。改善しない場合は移動を勧めません。その後21日間は同じ案を日ごとに検証します。",
    ),
  ],
  [
    t("그림과 데이터", "Reading the scene", "図とデータ"),
    t(
      "거리와 건물은 설명용 모형입니다. 거치대 위 자전거 수가 모의 재고입니다. 주행 중인 자전거는 대여·반납이 발생한 시간에 움직이며 한 대가 한 건을 뜻하지 않습니다. 대여소는 원자료의 이름으로 표시합니다.",
      "Street and skyline are illustrations. Parked bikes show simulated inventory. Riders move during hours with activity and illustrate flow, without a one-to-one trip scale. Station names follow the source.",
      "街並みは模式図です。駐輪中の自転車は想定在庫の台数を示します。走行中の自転車は利用がある時間帯の流れを表し、1台が1件とは限りません。地点名は元の名称です。",
    ),
  ],
];
