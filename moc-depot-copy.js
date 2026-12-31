import { lang, t } from "./world-ui.js";
import { money } from "./moc-depot-model.js";
export const units = (n) => money(n) + " MOC";
export const count = (n) => t(n + "대", String(n), n + "台");
export const label = (i) =>
  i ? t("순찰", "Patrol", "巡回") : t("배송", "Delivery", "配送");
export const rule = () => ({
  now: t("바로 충전", "Buy early", "すぐに充電"),
  last: t("출발 직전", "Last hour", "出発直前"),
  guard: t("햇빛 부족 대비", "Plan for no sun", "日照ゼロに備える"),
  report: t("AI 자료 활용", "Use AI report", "AIの資料を使う"),
});
export const explain = () => ({
  now: t(
    "태양광을 먼저 쓰고, 부족하면 첫 시간부터 매시간 최대 150 Wh를 삽니다.",
    "Use solar first. Buy up to 150 Wh in each block while either robot still needs energy.",
    "太陽光を先に使い、不足分は最初の時間から毎時最大150 Whずつ購入します。",
  ),
  last: t(
    "출발이 한 시간 남은 로봇만 전력을 삽니다. 부족분이 150 Wh를 넘으면 늦어요.",
    "Only a robot in its final hour buys power. It cannot cover a gap above 150 Wh.",
    "出発まで1時間のロボットだけが電力を購入します。150 Whを超える不足には間に合いません。",
  ),
  guard: t(
    "지금 받은 태양광만 반영합니다. 앞으로 햇빛이 없다고 보고 미리 필요한 만큼 삽니다.",
    "Count the current solar allocation. Buy enough now in case the remaining hours bring no sun.",
    "今の太陽光だけを計算に入れ、この先は発電ゼロと考えて必要な分を買っておきます。",
  ),
  report: t(
    "앞선 3일의 같은 시간대 발전량 중 가운데 값을 참고합니다. 여유를 늘리면 예상보다 일찍 삽니다.",
    "Use the median for each hour over the last three days. A larger buffer can move purchases earlier.",
    "直近3日の同じ時間帯の発電量の中央値を使います。余裕を持たせると早めに購入できます。",
  ),
});
export const attributes = () => ({
  city: t("실험 도시", "City", "都市"),
  robots: t("로봇 충전소 3D 모형", "3D charging depot", "充電所の3D模型"),
  garage3d: t("충전소 3D 모형", "Depot model", "充電所の3D模型"),
  diagram: t(
    "선택한 한 시간의 전력 배분",
    "Energy split in the selected hour",
    "選んだ1時間の電力配分",
  ),
  projectionChoice: t("보기 방식", "View", "表示方法"),
  in: t("확대", "Zoom in", "拡大"),
  out: t("축소", "Zoom out", "縮小"),
  reset: t("처음 시점으로", "Reset view", "視点を戻す"),
  less: t("1 Wh 줄이기", "Reduce by 1 Wh", "1 Wh減らす"),
  more: t("1 Wh 늘리기", "Increase by 1 Wh", "1 Wh増やす"),
  minutes: t("충전소 현지 시각", "Depot local time", "充電所の現地時刻"),
  rules: t(
    "자동 충전 규칙 바꾸기",
    "Choose a charging rule",
    "充電ルールを選択",
  ),
  cancel: t("취소", "Cancel", "キャンセル"),
  panels: t("결과 자세히 보기", "Explore results", "結果の詳細"),
});
export const text = () => ({
  navDiscover: t("도시 지도", "City map", "都市マップ"),
  navHome: t("날씨", "Weather", "天気"),
  navDepot: t("로봇 충전소", "Robot depot", "ロボット充電所"),
  title: t(
    "로봇 두 대, 부족한 전기는 언제 살까요?",
    "When should two robots buy power?",
    "2台のロボット、足りない電力はいつ買う？",
  ),
  placeLabel: t("도시", "City", "都市"),
  customize: t("조건 변경", "Settings", "条件変更"),
  garage3d: t("3D 충전소", "3D depot", "3D充電所"),
  diagram: t("전력 흐름", "Power flow", "電力の流れ"),
  aName: label(0),
  bName: label(1),
  timeCaption: t("현지 시각", "Local time", "現地時刻"),
  controlsNote: t(
    "드래그 또는 방향키로 회전, 두 손가락 또는 휠로 확대, Home으로 초기화",
    "Drag or use arrows to turn. Pinch or scroll to zoom. Home resets.",
    "ドラッグか矢印で回転、ピンチかホイールで拡大。Homeで元に戻ります。",
  ),
  ruleLabel: t("충전 방식 선택", "Charging rule", "充電方法を選択"),
  doneLabel: t("정시 출발", "On time", "定刻発"),
  totalLabel: t("비용¹ · MOC", "Cost¹ · MOC", "費用¹ · MOC"),
  marginLabel: t(
    "시간당 예상 발전량 낮추기",
    "Reduce each future estimate",
    "1時間の予想発電量を減らす",
  ),
  toOrders: t("결제 내역", "Orders", "支払い明細") + " ↓",
  toDates: t("44일 검증", "44-day test", "44日間の検証") + " ↓",
  inspectorName: t("실험 근거", "Evidence", "実験の根拠"),
  tabEnergy: t("시간별 전력", "Energy", "電力の推移"),
  tabCharges: t("결제 검산", "Payments", "支払い"),
  tabHistory: t("44일 검증", "44 days", "44日間"),
  tabCities: t("36개 도시", "36 cities", "36都市"),
  backTop: t("충전소로", "Back to depot", "充電所へ") + " ↑",
  rawTitle: t(
    "시간별 일사량 원자료와 계산식",
    "Solar inputs and calculation",
    "日射量の記録と計算式",
  ),
  rawFoot: t(
    "각 시각은 한 시간 구간의 시작입니다. NASA POWER의 일사량(Wh/m²)에 가정한 설비 용량 600 W와 효율 계수 0.8을 적용해 발전량을 계산했습니다. 일사량에 0.48을 곱한 뒤 Wh 단위로 반올림합니다. 표의 참고값은 당일을 뺀 앞선 3일의 같은 구간 중간값입니다.",
    "These times start one-hour blocks. Multiply NASA POWER surface solar exposure in Wh/m² by 0.48 for an illustrative 600 W array with an 80% yield factor. Round to whole Wh. The report takes the median output for each block across the previous three days.",
    "各時刻は1時間の開始です。NASA POWERの日射量（Wh/m²）に設備容量600 Wと係数0.8を仮定し、0.48を掛けてWh単位で四捨五入します。参考値は直前3日間の同じ時間帯の発電量の中央値です。",
  ),
  billOk: t("정상 청구", "Correct bill", "通常"),
  billOver: t("10 Wh 초과 청구", "Add 10 Wh", "10 Wh過大請求"),
  billFixed: t("청구 정정", "Correct it", "請求を訂正"),
  savePolicy: t("지출 규칙", "Policy", "利用ルール") + " ↓",
  saveLog: t("거래 기록", "Journal", "取引記録") + " ↓",
  clearMargin: t("여유 0 Wh", "Reset to 0 Wh", "余裕を0 Whに"),
  citiesTitle: t(
    "같은 조건을 36개 도시에 적용하면",
    "One rule in 36 cities",
    "同じ条件で36都市を比較",
  ),
  saveMatrix: t("비교표 CSV", "Compare CSV", "比較表 CSV") + " ↓",
  disclaimer: t(
    "¹ 모의 MOC 비용은 지급액과 보류액을 합친 금액입니다. 과거 일사량을 사용한 모형이며 로봇, 충전기, 가격과 두 AI의 구매 결정은 가상입니다. 실제 지갑이나 결제망에는 연결하지 않습니다.",
    "¹ Cost includes both paid and held simulated MOC. Historical solar data drives a model with fictional robots, chargers, prices and rule-based agents. No wallet or payment network is connected.",
    "¹ 費用は模擬MOCの支払額と保留額の合計です。過去の日射量を用いた模型で、ロボット、充電器、価格とAIの判断ルールは仮想です。ウォレットや決済網には接続しません。",
  ),
  source: "NASA POWER ↗",
  atlas: t("도시 지도", "City map", "都市マップ") + " →",
  settingsTitle: t("충전 조건", "Depot settings", "充電条件"),
  dateLabel: t("기상 기록 날짜", "Weather date", "気象データの日付"),
  startLabel: t("충전 시작 시각", "Start time", "充電開始"),
  budgetLabel: t(
    "공동 예산 · 모의 MOC",
    "Shared budget · simulated MOC",
    "共通予算 · 模擬MOC",
  ),
  feeLabel: t("AI 참고 자료 가격", "AI report price", "AI資料の価格"),
  help: t(
    "도시마다 2025년 4개 기간에서 11일씩 골랐습니다. 각 기간의 첫 3일은 참고값 계산에만 사용합니다. 공개 기상 자료는 무료이며 요금은 가상의 분석 서비스에만 적용합니다.",
    "Each of four periods in 2025 starts with three days of history followed by eleven test dates. Public weather data is free. Only the fictional analysis service has a fee.",
    "2025年の4期間を使用。各期間の初めの3日間は参考値を作るために使い、次の11日間が対象です。気象データは無料で、架空の分析サービスにのみ料金を設定します。",
  ),
  apply: t("적용", "Apply", "適用"),
});

export const presets = () => [
  [
    t(
      "멕시코시티 · 비용 절감",
      "Mexico City · lower cost",
      "メキシコシティ · 費用削減",
    ),
    { city: "mexico", date: "2025-02-12" },
  ],
  [
    t(
      "오클랜드 · 3 Wh의 차이",
      "Auckland · 3 Wh short",
      "オークランド · 3 Whの差",
    ),
    { city: "auckland", date: "2025-02-12" },
  ],
  [
    t("오사카 · 같은 비용", "Osaka · same cost", "大阪 · 同じ費用"),
    { city: "osaka", date: "2025-05-10" },
  ],
  [
    t(
      "싱가포르 · 일사량 비교",
      "Singapore · solar yield",
      "シンガポール · 日射量",
    ),
    { city: "singapore", date: "2025-05-10" },
  ],
];
export function faulty(s) {
  const index = s.steps.findIndex((step) => step.review >= 0);
  if (index < 0) return null;
  const test = s.steps[index],
    i = test.review;
  const n = test.paid[i];
  return { index, i, n, amount: units(n * 4), label: label(i) };
}
export function conclusion(m, min) {
  const s = m.selected,
    c = m.config,
    g = m.scenarios.guard;
  const problem = faulty(s);
  const x = { headline: "", detail: "", action: "", task: "history" };
  if (c.bill === "over" && problem) {
    const { amount, n, label: name } = problem;
    return {
      headline: t(
        amount + " 지급 보류",
        amount + " on hold",
        amount + "を保留",
      ),
      detail: t(
        name +
          " 로봇이 받은 전력은 " +
          n +
          " Wh인데 " +
          (n + 10) +
          " Wh가 청구됐어요. 예산에는 묶어 두고 지급을 멈췄습니다.",
        "The " +
          name.toLowerCase() +
          " robot received " +
          n +
          " Wh but the dock billed " +
          (n + 10) +
          " Wh. The amount stays reserved.",
        name +
          "ロボットの受電は" +
          n +
          " Wh、請求は" +
          (n + 10) +
          " Wh。予算を確保したまま支払いを止めました。",
      ),
      action: t(
        n + " Wh로 고쳐서 다시 확인",
        "Correct the bill to " + n + " Wh",
        n + " Whに訂正して確認",
      ),
      task: "fix",
    };
  }
  if (c.bill === "fixed" && problem) {
    return {
      headline: t(
        "정정 후 " + problem.amount + " 지급",
        "Paid " + problem.amount + " after correction",
        "訂正後に" + problem.amount + "を支払い",
      ),
      detail: t(
        "충전량은 그대로입니다. 청구서만 " +
          (problem.n + 10) +
          " Wh에서 " +
          problem.n +
          " Wh로 정정했고, 같은 주문으로 한 번만 지급했어요.",
        "Energy delivered stayed the same. The bill changed from " +
          (problem.n + 10) +
          " to " +
          problem.n +
          " Wh, with one payment for that order.",
        problem.n +
          10 +
          " Whの請求を" +
          problem.n +
          " Whに訂正。受電量は変えず、同じ注文への支払いは1回です。",
      ),
      action: t("주문별 기록 보기", "See the orders", "注文ごとの記録へ"),
      task: "charges",
    };
  }
  const held = s.committed;
  if (s.complete < 2) {
    const i = s.departed[0] ? 1 : 0;
    const gap = 300 - s.stored[i];
    const r = label(i);
    x.headline = t(
      r + " 로봇에 " + gap + " Wh 부족",
      r + " robot short by " + gap + " Wh",
      r + "に" + gap + " Wh不足",
    );
    if (c.method === "report" && min && min.margin !== c.margin) {
      x.detail = t(
        "이날은 시간당 150 Wh만 살 수 있어요. 예상 발전량을 " +
          min.margin +
          " Wh씩 낮춰 잡으면 두 대 모두 출발합니다.",
        "Grid supply tops out at 150 Wh an hour. On this date both can leave if you reduce each future estimate by " +
          min.margin +
          " Wh.",
        "購入は毎時150 Whまで。この日は各時間の予想発電量を" +
          min.margin +
          " Wh下げると2台とも出発できます。",
      );
      x.action = t(
        "시간당 " + min.margin + " Wh 여유 두기",
        "Try a " + min.margin + " Wh buffer",
        min.margin + " Whの余裕を持たせる",
      );
      x.task = "margin";
    } else if (g.complete === 2) {
      x.detail = t(
        "뒤늦게 사려 해도 시간당 150 Wh까지만 살 수 있어요. 같은 한도로 일찍 충전하면 두 대 모두 출발합니다.",
        "Each hour allows just 150 Wh of grid power. An earlier purchase can get both robots out within this budget.",
        "1時間の購入上限は150 Wh。同じ予算でも早めに買うと2台とも出発できます。",
      );
      x.action = t(
        "햇빛이 없을 때에 대비하기",
        "Plan without future sun",
        "日照ゼロに備える",
      );
      x.task = "guard";
    } else if (m.lower.possible) {
      const n = units(m.lower.cost);
      x.detail = t(
        "이날 두 대가 출발하는 데 필요한 최소 전력비는 " +
          n +
          "입니다. 예산을 늘려 보세요.",
        "Even with perfect information the grid purchase alone needs " +
          n +
          ". Both robots need a larger shared budget.",
        "この日の記録では電力だけで最低" +
          n +
          "が必要。2台とも出発するには予算を増やします。",
      );
      x.action = t(
        "예산 1.800으로 다시 비교",
        "Try a budget of 1.800",
        "予算1.800で比較",
      );
      x.task = "budget";
    } else {
      x.detail = t(
        "세 시간 동안 살 수 있는 양은 최대 450 Wh입니다. 오늘 이 시간대에는 예산을 늘려도 전력이 모자라요.",
        "At most 450 Wh can be bought in three hours. There is too little sun for this shift even with more budget.",
        "3時間で買えるのは450 Whまで。今の時間帯では予算を増やしても発電量が足りません。",
      );
      x.action = t("다른 시간대 선택", "Change the shift", "時間帯を変更");
      x.task = "settings";
    }
  } else if (c.method === "report") {
    const diff = g.committed - held;
    const fee = units(s.cost);
    const n = units(Math.abs(diff));
    x.headline =
      diff > 0
        ? t(
            "두 대 출발 · " + n + " 절감",
            "Both ready · " + n + " less",
            "2台出発 · " + n + "節約",
          )
        : diff < 0
          ? t(
              "두 대 출발 · " + n + " 추가",
              "Both ready · " + n + " more",
              "2台出発 · " + n + "増",
            )
          : t(
              "두 대 모두 같은 비용으로 출발",
              "Both leave at the same cost",
              "同じ費用で2台出発",
            );
    x.detail = t(
      "앞으로 햇빛이 없다고 보고 사면 " +
        units(g.committed) +
        ". 이번에는 자료비 " +
        fee +
        "까지 총 " +
        units(held) +
        "입니다.",
      "Planning for no more sun costs " +
        units(g.committed) +
        ". This run totals " +
        units(held) +
        ", including " +
        fee +
        " for the report.",
      "日照ゼロに備えると" +
        units(g.committed) +
        "。今回は資料代" +
        fee +
        "を含めて" +
        units(held) +
        "です。",
    );
    if (
      c.city === "mexico" &&
      c.date === "2025-02-12" &&
      c.start === 7 &&
      c.budget === "1.200" &&
      c.margin === 0 &&
      c.fee === "0.060"
    ) {
      x.action = t(
        "오클랜드에 같은 규칙 적용",
        "Try the same rule in Auckland",
        "オークランドで同じ条件を試す",
      );
      x.task = "other";
    }
  } else {
    x.headline = t(
      "두 대 정시 출발 · " + units(held),
      "Both ready · " + units(held),
      "2台が定刻発 · " + units(held),
    );
    x.detail = explain()[c.method];
    x.action = t(
      "AI 자료를 사면 달라질까요?",
      "Compare with an AI report",
      "AI資料を使うとどうなる？",
    );
    x.task = "report";
  }
  if (!x.action)
    x.action = t(
      "44일 동안의 결과 확인",
      "Check all 44 days",
      "44日間の結果を見る",
    );
  return x;
}
