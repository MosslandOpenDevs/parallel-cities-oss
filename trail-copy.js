import { t, lang } from "./world-ui.js";
import { number } from "./site.js";
import { atlas, funding } from "./trail-model.js";
export const metresText = (n) =>
  number(n) + (lang === "ko" || lang === "ja" ? "m" : " m");
export const plus = (n) => (n === 0 ? "" : "+") + metresText(n);
export const shops = (n) =>
  t(n + "곳", n + (n === 1 ? " shop" : " shops"), n + "店");
export const group = (n) => t(n + "팀", "Trip " + n, n + "組");
export const tourNames = () => [
  t("최단 코스", "Shortest", "最短"),
  t("지정 명소", "Must-see", "指定優先"),
  t("고르게 소개", "Share visits", "分散"),
];
export const start = () => t("출발지", "Start", "出発点");
export const arrival = () => t("복귀", "Return", "帰着");
export const labels = () => ({
  navDiscover: t("도시 지도", "City map", "都市マップ"),
  square: t("광장 만들기", "Market square", "広場づくり"),
  navTrail: t("명소 코스", "City trails", "街歩き"),
  nextPlace: t("다른 도시 →", "Next city →", "次の都市 →"),
  render3d: t("3D 모형", "3D scene", "3D模型"),
  render2d: t("실제 좌표", "Coordinates", "実座標"),
  pickTitle: t("코스 추천 기준", "How to pick a route", "コースの選び方"),
  resetLimits: t("초기화", "Reset", "初期化"),
  detour: t(
    "팀별 추가 거리 한도",
    "Extra distance per trip",
    "1組の追加距離の上限",
  ),
  poolTitle: t(
    "안내문 예산 · 모의 MOC",
    "Guide budget · simulated MOC",
    "案内文の予算 · 模擬MOC",
  ),
  shopTitle: t("소개한 가게", "Shops shown", "紹介店舗"),
  addedTitle: t("추가 거리 합계", "Total extra", "追加距離の合計"),
  quoteTitle: t("견적 · MOC", "Quote · MOC", "見積 · MOC"),
  exposure: t(
    "어느 가게가 몇 번 소개됐나요?",
    "Which shops appear most?",
    "どの店が何回登場？",
  ),
  prior: t(
    "첫 팀은 최단 코스로 다녀왔습니다. 두 번째와 세 번째 팀의 코스만 바꿔 봅니다. 숫자는 팀별 방문 순서입니다.",
    "Trip 1 already ran the shortest loop. Only trips 2 and 3 can change. Numbers indicate the order in which shops appear.",
    "1組目は最短コースで出発済み。2組目と3組目を変更します。数字は各組の訪問順です。",
  ),
  orders: t(
    "같은 안내문을 또 사야 할까요?",
    "Pay for the same guide twice?",
    "同じ案内文にまた払う？",
  ),
  simulation: t("모의 MOC", "Simulated MOC", "模擬MOC"),
  deal: t(
    "코스를 짜는 AI가 다른 AI에게 명소 안내문을 한 건에 0.300 MOC로 주문합니다. 검수를 마친 안내문은 같은 언어를 쓰는 다른 팀도 무료로 다시 씁니다.",
    "The planner orders place cards from a guide agent for 0.300 MOC each. An approved card in the same language can be shared across trips.",
    "企画AIが案内AIに1件0.300 MOCで依頼します。確認済みの同じ言語の案内文は別の組でも使えます。",
  ),
  paidTitle: t("지급", "Paid", "支払済み"),
  heldTitle: t("보류", "Held", "保留"),
  roomTitle: t("주문 가능", "Available", "注文可能"),
  policy: t("한도 파일 ↓", "Policy ↓", "予算設定 ↓"),
  journal: t("주문 기록 ↓", "Log ↓", "注文履歴 ↓"),
  tours: t("해외 24개 도시", "24 city challenges", "24都市のコース"),
  variants: t(
    "각 도시의 실제 명소 6곳과 가상의 가게 5곳으로 코스를 다시 만듭니다. 도시를 고르면 해당 도시의 기본 조건으로 시작합니다.",
    "Start each city with six real landmarks, five fictional shops and the detour that first makes all five possible.",
    "各都市に実在の名所6か所と架空の店5軒があります。都市を選ぶと、5店を紹介できる最小の追加距離で始まります。",
  ),
  how: t(
    "공개 위치 자료와 모의 조건",
    "Sources and assumptions",
    "公開データと仮定",
  ),
  basis: t(
    "지명과 기준 좌표는 Wikidata의 공개 자료를 사용합니다. 가게, 추천 순서와 금액은 가정입니다. 실제 상점의 광고·매출·방문 기록은 사용하지 않습니다.",
    "The place names and reference coordinates use Wikidata. Shops, recommendation rules and fees are simulated. The model contains no advertising, revenue or visits from actual shops.",
    "地名・基準座標はWikidataに基づきます。店舗・推薦順・費用は仮定で、実際の広告、売上、来店履歴は使いません。",
  ),
  readMore: t(
    "계산 방법과 여섯 명소의 출처",
    "Check the calculation and all six sources",
    "計算方法と6地点の出典",
  ),
  topLink: t("처음으로 ↑", "Back to top ↑", "先頭へ ↑"),
  mapLink: t("← 도시 지도", "← City map", "← 都市マップ"),
});
export function tips() {
  return [
    t(
      "명소 한 곳에서 출발해 서로 다른 세 곳을 들른 뒤 출발지로 돌아옵니다. 첫 팀은 60개 순서 중 최단 거리를 고릅니다. 이후 각 세 곳의 조합마다 최단 순서를 남기고, 두 팀이 이용할 55쌍을 비교합니다.",
      "Every trip visits three distinct stops and returns to the starting landmark. Trip 1 takes the shortest of 60 ordered loops. Retain the shortest order per set of stops, then compare the 55 unordered pairs for trips 2 and 3, including repeats.",
      "出発点から異なる3か所を経て戻ります。1組目は60通りの最短。目的地の組み合わせごとに最短の順序を残し、2・3組目の組み合わせ55通りを比較します。同じコースも選べます。",
    ),
    t(
      "최단 코스는 세 팀 거리의 합을 줄입니다. 지정 명소는 선택한 곳을 포함하는 팀 수를 먼저 늘립니다. 고른 소개는 서로 다른 가게 수를 늘리고, 가장 자주 소개한 횟수와 가게별 횟수의 제곱합을 차례로 줄입니다. 동률이면 총거리, 팀별 추가 거리의 최댓값, 코스 번호 순입니다.",
      "Shortest minimises total distance. Must-see maximises trips that visit a selected stop. Share visits maximises distinct shops, then minimises the highest count and the sum of squared counts. Break ties by total distance, largest detour and route code.",
      "最短は合計距離を最小に、指定優先は選んだ場所を訪れる組数を最大にします。分散では店の種類を増やし、最多回数と各店の回数の二乗和を順に減らします。同点は合計距離、最も遠回りする組の追加距離、コース番号の順です。",
    ),
    t(
      "팀별 추가 거리 한도는 첫 팀의 최단 거리와 비교합니다. 좌표 사이의 구면 거리를 각 구간에서 1m 단위로 반올림합니다. 위치의 정밀도는 지점마다 다릅니다. 도로와 강, 건물 출입구, 영업시간을 고려하지 않아 실제로 걷는 거리와 다를 수 있습니다.",
      "Each detour is measured against trip 1. Round each great-circle leg to the nearest metre. Reference points vary in precision. The model omits roads, rivers, entrances and opening hours. These figures cannot be used for walking directions.",
      "追加距離は1組目との比較です。座標間の大円距離を区間ごとにメートル単位で丸めます。精度は地点ごとに異なり、道路・河川・入口・開館時間は考慮しません。実際の道案内には使えません。",
    ),
    t(
      "Wikidata의 구조화 데이터는 CC0입니다. 예산은 가상의 언어별 안내문에만 씁니다. SDK는 기준 문구와 도착한 문구의 일치 여부와 예산을 확인합니다. 원자료의 정확성이나 번역 품질은 별도 검토가 필요합니다. 기기 위치를 수집하지 않고 지갑 또는 결제망에 연결하지 않습니다.",
      "Structured Wikidata facts are CC0. Only the simulated language-specific card service has a fee. The SDK compares delivered bytes with the reference and checks the budget. It cannot verify the underlying facts or translation quality. No device location, wallet or payment network is used.",
      "Wikidataの構造化データはCC0。費用は言語別の案内文を作る想定のものです。SDKは届いたデータと基準との一致、予算を確認します。元データの正確さや翻訳の質は別に確認が必要です。端末の位置情報、ウォレット、決済網は使用しません。",
    ),
  ];
}
export function explain(model) {
  const { config: c, market: m, chosen: p, variants, budget } = model;
  const isFive = p.count === 5,
    pin = m.city.sites[c.pin][lang];
  const [, b, d] = m.exact;
  const paradox = b > d;

  if (c.mode === "near")
    return [
      t(
        "세 팀 모두 같은 세 곳을 들릅니다.",
        "All three take the same loop.",
        "3組とも同じコースです。",
      ),
      t(
        "한 팀은 " +
          metresText(m.base.distance) +
          "를 이동합니다. 가게를 고르게 소개하면 같은 한도에서 " +
          shops(variants[2].count) +
          "을 소개합니다.",
        "Each loop is " +
          metresText(m.base.distance) +
          ". Share visits can feature " +
          shops(variants[2].count) +
          " under these limits.",
        "1組は" +
          metresText(m.base.distance) +
          "。分散では今の上限で" +
          shops(variants[2].count) +
          "を紹介できます。",
      ),
    ];
  if (c.mode === "pick") {
    const n = p.visits[c.pin - 1],
      required = m.pinCost[c.pin - 1];
    return [
      t(
        pin + " · 세 팀 중 " + n + "팀",
        pin + " · " + n + " of 3 trips",
        pin + " · 3組中" + n + "組",
      ),
      n
        ? t(
            "지정한 곳을 우선한 뒤 거리의 합이 짧은 코스를 고릅니다. 가게 " +
              (5 - p.count) +
              "곳은 코스에서 빠집니다.",
            "We favour this stop, then minimise distance. " +
              (p.count === 4
                ? "One shop is left out."
                : p.count === 5
                  ? "All shops are included."
                  : "Two shops are left out."),
            "指定した場所を優先し、次に距離を短くします。" +
              (5 - p.count) +
              "店が外れます。",
          )
        : t(
            "이곳을 넣으려면 팀별 추가 거리를 최소 " +
              metresText(required) +
              " 허용하고 새 안내문 예산도 확보해야 합니다.",
            "This stop needs at least " +
              metresText(required) +
              " extra and room in the guide budget.",
            "追加距離は最低" +
              metresText(required) +
              "、新規案内文の予算も必要です。",
          ),
    ];
  }
  if (paradox && c.extra >= d && c.extra < b) {
    return [
      t(
        "새 가게 두 곳을 한 코스에 넣으면 덜 돌아갑니다.",
        "Two new stops fit one loop.",
        "2店を一つのコースに入れられます。",
      ),
      t(
        "정확히 네 곳만 소개하려면 한 팀이 " +
          metresText(b) +
          "를 더 가야 합니다. 두 곳을 함께 넣으면 " +
          metresText(d) +
          "만 더 가면 됩니다. 안내문은 다섯 건이 필요합니다.",
        "Exactly four needs " +
          metresText(b) +
          " extra. Taking both new stops together needs only " +
          metresText(d) +
          " but requires five cards.",
        "4店だけなら追加" +
          metresText(b) +
          "。2店をまとめると追加" +
          metresText(d) +
          "で済みますが、案内文は5件必要です。",
      ),
    ];
  }
  if (isFive)
    return [
      t(
        "세 팀이 나눠서 다섯 곳을 모두 소개합니다.",
        "All five shops appear across the trips.",
        "3組で5店をすべて紹介します。",
      ),
      t(
        "가장 많이 우회한 팀은 " +
          metresText(p.worst) +
          "를 더 갑니다. 안내문을 네 건만 사면 어떻게 될까요?",
        "The longest detour is " +
          metresText(p.worst) +
          ". What changes with only four guide cards?",
        "最大の追加距離は" +
          metresText(p.worst) +
          "。案内文を4件にするとどうなる？",
      ),
    ];
  const need = p.count === 3 && paradox && budget === 5 ? 5 : p.count + 1,
    next = m.exact[need - 3];
  return [
    t(
      "가게 " + (5 - p.count) + "곳이 코스에 없습니다.",
      p.count === 4 ? "One shop is left out." : "Two shops are left out.",
      5 - p.count + "店がコースから外れています。",
    ),
    t(
      (need === 5
        ? "다섯 곳을 모두 소개하려면 팀별 추가 거리를 "
        : "네 곳을 소개하려면 팀별 추가 거리를 ") +
        metresText(next) +
        "까지 허용하고, 안내문에는 최소 " +
        funding(need) +
        " MOC가 필요합니다.",
      "To feature " +
        shops(need) +
        ", allow " +
        metresText(next) +
        " per trip and at least " +
        funding(need) +
        " MOC in guides.",
      shops(need) +
        "を紹介するには、追加距離" +
        metresText(next) +
        "と案内予算" +
        funding(need) +
        " MOC以上が必要です。",
    ),
  ];
}
export function routeTag(id) {
  const { gates, exact, base } = atlas(id);
  const x = metresText(gates[1]),
    y = metresText(exact[2]);
  if (exact[1] > exact[2])
    return t(
      "네 곳만 들를 때보다 다섯 곳을 소개하는 코스가 짧습니다.",
      "Five shops can need less of a detour than four.",
      "4店より5店の方が遠回りが少ない例です。",
    );
  return t(
    "네 번째 가게까지 " + x + " 추가, 다섯 곳 모두는 " + y + " 추가.",
    "One more shop at +" + x + ". All five at +" + y + ".",
    "4店目まで追加" + x + "、5店すべてなら追加" + y + "。",
  );
}
