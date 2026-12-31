import { t, lang } from "./world-ui.js";
import { amount, swap, includes, dayText, clock } from "./observatory-model.js";
export const letter = (i) => String.fromCharCode(65 + i);
export const dayShort = (i) =>
  t("2월 " + (i + 1) + "일", "Feb " + (i + 1), "2月" + (i + 1) + "日");
export const units = (n) => n + " MOC";
export const names = () => ({
  records: t("기록 수", "Records", "記録数"),
  reach: t("확인한 시간", "Hours covered", "記録のある時間"),
  pair: t("대조 가능", "2+ points", "2地点以上"),
  manual: t("직접 선택", "My selection", "手動選択"),
});
export const priorities = () => ({
  records: t("건수 우선", "Most records", "件数優先"),
  reach: t("공백 최소", "Fewest gaps", "空白を最小に"),
  pair: t("대조 우선", "More overlap", "比較を優先"),
  manual: t("내 조합", "My picks", "自分で選ぶ"),
});
export const hourCount = (n) =>
  t(n + "시간", n === 1 ? "1 hour" : n + " hours", n + "時間");
export const stageName = (f) =>
  !f.incoming
    ? "empty"
    : !f.covered
      ? "skip"
      : f.covered === 1
        ? "solo"
        : "duo";
export const swatches = () => ({
  solo: t("한 곳", "One", "1地点"),
  duo: t("둘 이상", "Two or more", "2地点以上"),
  skip: t("미포함", "Uncovered", "未収録"),
  empty: t("자료 없음", "No data", "記録なし"),
});
export const notices = () => ({
  1: t("유효 기록", "Valid record", "有効な記録"),
  2: t(
    "검출한계 미만 · 원자료 값 있음",
    "Below detection limit · reported value",
    "検出限界未満 · 報告値あり",
  ),
  3: t(
    "검출한계 미만 · 대체값",
    "Below detection limit · substituted value",
    "検出限界未満 · 代替値",
  ),
  X: t("유효하지 않음", "Invalid or missing", "無効または欠測"),
  M: t("정비 또는 교정", "Maintenance or calibration", "保守または校正"),
  "-": t("기록 없음", "No record", "記録なし"),
  "?": t(
    "검증 기준 제외",
    "Outside the verification filter",
    "検証条件の対象外",
  ),
});
export function display(v, short = false) {
  if (!v.active) return "—";
  if (v.flag === "2" || v.flag === "3")
    return t("한계 미만", "Below limit", "限界未満");
  if (v.value < 0) return t("음수 기록", "Negative", "負の値");
  const r = v.value.toLocaleString(lang, {
    maximumFractionDigits: short ? 1 : 5,
  });
  return short ? r : r + " μg/m³";
}
export function status(v) {
  if (!v.active)
    return v.chosen
      ? t("유효값 없음", "No reading", "記録なし")
      : t("자료 없음", "No record", "記録なし");
  return v.chosen
    ? t("포함", "Included", "収録")
    : t("미선택", "Unselected", "未選択");
}
export const visible = () => ({
  navDiscover: t("도시 지도", "City map", "都市マップ"),
  navDepot: t("로봇 충전소", "Robot depot", "ロボット充電所"),
  navRecords: t("관측 기록", "Observations", "観測記録"),
  kicker: t(
    "공개 NO₂ 기록 · 모의 검수비",
    "Public NO₂ data · Simulated fees",
    "公開NO₂記録 · 模擬検収費",
  ),
  title: t(
    "한 달 동안 몇 시간을 확인했을까요?",
    "How many hours did we check?",
    "何時間の記録を確認できる？",
  ),
  areaLabel: t("도시", "City", "都市"),
  capLabel: t("검수 한도", "Review limit", "検収の上限"),
  garage: t("3D 관측실", "3D workshop", "3D観測室"),
  sheet: t("24시간표", "24-hour chart", "24時間表"),
  period: t(
    "2024년 2월 · 29일",
    "February 2024 · 29 days",
    "2024年2月 · 29日間",
  ),
  targetLabel: t(
    "어떤 기준으로 고를까요?",
    "What matters most?",
    "何を優先する？",
  ),
  ruleNote: t(
    "한 묶음은 관측 지점 한 곳의 같은 8시간대, 29일치 기록입니다. 두 곳 이상에서 같은 시각을 기록하면 값을 대조할 수 있어요.",
    "One report checks the same eight hours at one point for all 29 days. Two points in the same hour allow comparison.",
    "1件の依頼で、1地点の同じ8時間帯を29日分確認。2地点以上に記録がある時間は比較できます。",
  ),
  builder: t("직접 고르기", "Pick reports", "自分で選ぶ") + " ↓",
  toPayments: t("지급 내역 확인", "Check fees", "検収費を確認") + " ↓",
  detailTitle: t("세부 내역", "Details", "詳細"),
  tabChoose: t("내 조합", "Build", "選択"),
  tabMonth: t("월간 기록", "Month", "月間"),
  tabCities: t("도시 비교", "Cities", "都市比較"),
  tabPayments: t("지급 내역", "Payments", "支払い"),
  tabSources: t("원자료", "Sources", "出典"),
  up: t("관측실로", "Back to workshop", "観測室へ") + " ↑",
  chooseTitle: t(
    "한 묶음을 바꾸면 몇 시간이 더 보일까요?",
    "What changes when you swap a report?",
    "1件入れ替えると何時間増える？",
  ),
  recommended: t("공백 최소로", "Minimise gaps", "空白を最小に"),
  clear: t("선택 해제", "Clear", "選択を解除"),
  watch: t("관측실에서 보기", "See in workshop", "観測室で見る") + " ↑",
  csv: t("시간별 CSV", "Hourly CSV", "時間別 CSV") + " ↓",
  nextHidden: t("빠진 시간 찾기", "Find a gap", "未収録の時間へ"),
  nextEmpty: t("원자료 공백", "No source data", "記録なしの時間へ"),
  groupTitle: t(
    "같은 예산으로 30개 도시 비교",
    "One budget across 30 cities",
    "同じ予算で30都市を比較",
  ),
  normal: t("정상", "As ordered", "通常"),
  wrong: t("다른 시간대 납품", "Wrong shift", "時間帯違い"),
  restored: t("다시 납품", "Correct it", "再提出"),
  policy: t("예산 규칙", "Policy", "予算ルール") + " ↓",
  journal: t("지출 기록", "Log", "履歴") + " ↓",
  claims: t("검수표", "Reports", "検収表") + " ↓",
  methodTitle: t(
    "관측 기록과 모의 검수의 경계",
    "What did the city actually report?",
    "観測記録と模擬検収の範囲",
  ),
  sampling: t(
    "유럽환경청(EEA) E1a의 시간별 이산화질소(NO₂) 기록입니다. 2024년 2월 1일부터 29일까지 모든 도시에 자료의 고정 시각 UTC+1을 적용했습니다. 일광절약시간이나 도시별 시차를 적용하지 않았습니다.",
    "Hourly nitrogen dioxide (NO₂) records from the European Environment Agency (EEA), E1a. All cities use the source's fixed UTC+1 reporting clock from 1 to 29 February 2024. Times are not converted to the local time of each city.",
    "欧州環境庁（EEA）E1aの二酸化窒素（NO₂）の毎時記録です。2024年2月1日から29日まで、都市ごとの現地時間には換算せず、配信元の固定時刻UTC+1で比較しています。",
  ),
  notices: t(
    "검증 코드가 1이고 유효성 코드가 1·2·3인 수치만 셉니다. 검출한계 미만과 음수는 원자료에 표시된 상태로 구분합니다. 정비·무효·누락은 0으로 채우지 않습니다. 화면에 반올림한 수치의 원본은 시간별 CSV에 있습니다.",
    "We count numeric entries with verification 1 and validity 1, 2 or 3. Below-limit and negative records retain their flags or signs. Missing and invalid entries stay blank. The CSV preserves the values behind rounded labels.",
    "検証コード1かつ有効性コード1・2・3の数値だけを集計。検出限界未満や負の値を区別し、保守・無効・欠測をゼロで埋めません。丸める前の数値はCSVに収録しています。",
  ),
  scope: t(
    "유효 기록이 348시간 이상인 시계열 중 식별자순으로 최대 세 개를 골랐습니다. 여러 지점에서 같은 시각을 비교해도 값이 서로 일치한다는 뜻은 아닙니다. 3D 장면은 원리를 설명하는 그림입니다. 실제 배치·실시간 대기 상태나 건강 위험을 나타내지 않습니다.",
    "Up to three series per area were selected in identifier order from those with at least 348 usable hours. Overlap enables comparison, never agreement by assumption. The 3D illustration does not depict actual locations, current air quality or health risk.",
    "有効な記録が348時間以上ある系列から、識別子順に最大3件を採用。比較できても値が一致するとは限りません。3D図は模式図です。実際の観測地点の配置、現在の大気や健康リスクは表していません。",
  ),
  licence: t(
    "출처 · European Environment Agency, CC BY 4.0. 일부 지역과 시각을 추출해 상태 표시와 비교 지표로 변환했습니다. 도시 좌표는 Natural Earth의 대표 지점입니다.",
    "Source · European Environment Agency, CC BY 4.0. Selected areas and dates, encoded status flags and calculated coverage. City reference points from Natural Earth.",
    "出典 · European Environment Agency, CC BY 4.0。地域と期間を抽出し、状態を表示して収録時間を集計しました。都市の代表点はNatural Earthです。",
  ),
  flags: t("검증 코드", "Quality flags", "検証コード") + " ↗",
  disclaimer: t(
    "EEA · CC BY 4.0. 2024년 2월 공개 기록을 재구성했습니다. 자료는 무료입니다. 검수 의뢰와 MOC 결제는 모의 실험입니다.",
    "EEA · CC BY 4.0. Adapted public records from February 2024. Access is free. The review contracts and MOC payments are simulated.",
    "EEA · CC BY 4.0。2024年2月の無料の公開記録を再構成。検収の依頼とMOCの支払いはシミュレーションです。",
  ),
  atlas: t("도시 지도", "City map", "都市マップ") + " →",
});
export const attributes = () => ({
  area: t("30개 도시에서 선택", "Choose from 30 cities", "30都市から選択"),
  cap: t("검수 예산과 묶음 수", "Review budget and reports", "検収予算と件数"),
  hour: t("기록 시각 · UTC+1", "Reporting hour · UTC+1", "記録時刻 · UTC+1"),
  pickDay: t("2024년 2월 날짜", "Date in February 2024", "2024年2月の日付"),
  screen: t(
    "관측 지점과 시간표 3D 모형 · 방향키로 회전",
    "Observation model · Arrow keys to turn",
    "観測模型 · 矢印キーで回転",
  ),
  projection: t("보기 방식", "View", "表示方法"),
  in: t("확대", "Zoom in", "拡大"),
  out: t("축소", "Zoom out", "縮小"),
  reset: t("시점 초기화", "Reset view", "視点を戻す"),
  ticks: t("24시간 기록", "24 hourly results", "24時間の結果"),
  feeds: t("관측 지점별 기록", "Reporting points", "地点別記録"),
  strategies: t("검수 기준", "Review objective", "検収方針"),
  tabs: t("비교와 검산", "Comparisons and checks", "比較と検証"),
  closePoint: t("닫기", "Close", "閉じる"),
  billChoices: t("납품 조건", "Delivery scenario", "納品条件"),
});

function fallback(m) {
  if (m.config.target === "manual" && m.r.count < m.config.n)
    return t(
      "남은 예산으로 검수할 기록을 골라보세요.",
      "Choose another report within the remaining budget.",
      "残った予算で検収する記録を選べます。",
    );
  return t(
    "같은 시각에 여러 지점에서 기록을 보내도 확인한 시간은 한 시간만 늘어납니다.",
    "Two points in one hour give two records but still cover a single hour.",
    "同じ時間に複数の地点が記録しても、確認できるのは1時間分です。",
  );
}
export function suggestion(m, focus) {
  const { config: c, r, options: o } = m;
  const note = (heading, body, action, op, at = -1) => ({
    heading,
    body,
    action,
    op,
    at,
  });
  const missing = m.frames.find((f) => !f.covered && f.incoming);
  const unavailable = m.frames.find((f) => !f.incoming);
  const fill = t("빈 시간부터 채우기", "Cover the gaps", "空白から埋める");
  const overlap = t(
    "두 지점의 값 대조하기",
    "Compare two points",
    "2地点を比べる",
  );
  const expected = t("검수비 확인", "Check the payments", "検収費を確認");
  if (c.target === "records" && m.gain > 0) {
    return note(
      t(
        r.records + "건인데 " + r.gaps + "시간이 비어요",
        r.records + " records, " + r.gaps + " hours missing",
        r.records + "件でも" + r.gaps + "時間が空白",
      ),
      t(
        "같은 시각에 기록이 쏠렸어요. " +
          m.loss +
          "건을 덜 모아도 같은 검수비로 " +
          m.gain +
          "시간을 더 볼 수 있습니다.",
        "Several points cover the same hours. For the same fee, " +
          m.loss +
          " fewer " +
          (m.loss === 1 ? "record covers " : "records cover ") +
          m.gain +
          " more hours.",
        "同じ時間に記録が集中しています。件数を" +
          m.loss +
          "件減らして選び直すと、同じ予算でさらに" +
          m.gain +
          "時間を確認できます。",
      ),
      fill,
      "reach",
      m.first,
    );
  }
  if (
    c.target === "reach" &&
    c.n === 3 &&
    c.city === "bilbao" &&
    focus !== 325
  ) {
    return note(
      t(
        "한 건 덜 모아 231시간 더 확인",
        "One less record, 231 more hours",
        "1件減らして231時間増加",
      ),
      t(
        "B 지점의 새벽 대신 오전 8시부터 오후 4시까지를 골랐어요. 2월 14일에 한 시간이 비네요.",
        "Point B is now checked from 08:00 to 16:00 instead of overnight. One hour on 14 February still has no reading in our selection.",
        "B地点を深夜帯から8時〜16時に変更。2月14日にあと1時間だけ空白が残ります。",
      ),
      t("2월 14일 13시 확인", "Inspect 14 Feb at 13:00", "2月14日13時を確認"),
      "find",
      325,
    );
  }
  if (c.target === "reach" && c.city === "bilbao" && c.n === 3 && focus === 325)
    return note(
      t(
        "B는 무효, A와 C는 기록이 있어요",
        "B has a gap. A and C have records.",
        "Bは無効、AとCには記録あり",
      ),
      t(
        "이 시간의 유효한 값은 A에서 13, C에서 10 μg/m³입니다. A의 같은 시간대를 추가하면 마지막 한 시간이 채워집니다.",
        "The valid values are 13 at A and 10 μg/m³ at C. One more report from A fills the last gap.",
        "この時間の有効値はAが13、Cが10 μg/m³。Aの同じ時間帯を加えると最後の1時間を補えます。",
      ),
      t(
        "A 추가 · 0.100 MOC 더 사용",
        "Add A for 0.100 MOC",
        "0.100 MOCでAを追加",
      ),
      "addA",
      325,
    );
  if (
    c.target === "manual" &&
    c.city === "bilbao" &&
    c.n === 4 &&
    c.mask === 86
  )
    return note(
      t(
        "2월의 696시간을 모두 확인했어요",
        "All 696 hours covered",
        "2月の696時間をすべて確認",
      ),
      t(
        "A를 더하니 228시간은 다른 지점과 값을 비교할 수 있어요. 시간대가 다른 검수표를 보내도 돈을 내야 할까요?",
        "With A included, 228 hours have a second point for comparison. What if a seller delivers the wrong shift?",
        "Aを加えると228時間で別の地点と比較できます。違う時間帯の検収表が届いたら？",
      ),
      t("다른 시간대 납품 시험", "Test a wrong delivery", "時間帯違いを試す"),
      "wrong",
    );
  if (c.target === "manual") {
    const option = swap(c);
    if (option) {
      const add = letter(Math.floor(option.add / 3)),
        drop = letter(Math.floor(option.drop / 3));
      return note(
        t(
          "한 번 바꾸면 " + option.delta + "시간 더 확인",
          option.delta + " more hours in one move",
          "1回の変更でさらに" + option.delta + "時間",
        ),
        (option.drop < 0
          ? ""
          : drop + " " + clock((option.drop % 3) * 8) + " → ") +
          add +
          " " +
          clock((option.add % 3) * 8) +
          " · " +
          t(
            "바꾼 뒤에는 " + option.to.reach + "시간을 확인할 수 있어요.",
            "This brings coverage to " + hourCount(option.to.reach) + ".",
            "変更後は" + option.to.reach + "時間を確認できます。",
          ),
        t("추천 조합 적용", "Apply this change", "この変更を試す"),
        "swap",
      );
    }
  }
  if (c.target === "pair" && r.pair) {
    const lost = o.reach.reach - r.reach;
    return note(
      t(
        r.pair + "시간은 두 곳 이상에서 대조",
        hourCount(r.pair) + " with a second point",
        r.pair + "時間で2地点以上を比較",
      ),
      t(
        "같은 시각의 서로 다른 지점을 비교할 수 있어요. 공백 최소 방식보다 확인한 시간은 " +
          lost +
          "시간 적습니다.",
        "The points report at the same time. Covering more hours instead would gain " +
          hourCount(lost) +
          ".",
        "同時刻の別地点を比較できます。空白を減らす方法より確認できる時間は" +
          lost +
          "時間少なくなります。",
      ),
      lost ? fill : expected,
      lost ? "reach" : "payments",
    );
  }
  if (c.target === "reach" && m.gain > 0 && focus !== m.first && !unavailable) {
    return note(
      t(
        "같은 예산으로 " + m.gain + "시간 추가",
        m.gain + " more hours for the same fee",
        "同じ費用で" + m.gain + "時間増加",
      ),
      t(
        "시간 겹침을 줄여 " +
          r.reach +
          "시간을 확인했습니다. 선택을 바꿔서 처음 채워진 시간을 보세요.",
        "Less overlap gives " +
          hourCount(r.reach) +
          " of coverage. Inspect the first gap this choice filled.",
        "重なりを減らして" +
          r.reach +
          "時間を確認。新たに埋まった最初の時間へ移動します。",
      ),
      t("첫 차이 보기", "See the first change", "最初の差を見る"),
      "find",
      m.first,
    );
  }
  if (unavailable && focus !== unavailable.n)
    return note(
      t(
        "모든 지점을 골라도 " + m.full.gaps + "시간은 비어요",
        hourCount(m.full.gaps) + " missing even with all reports",
        "全地点を選んでも" + m.full.gaps + "時間は空白",
      ),
      t(
        "선택한 묶음의 공백 " +
          r.gaps +
          "시간 중 " +
          m.missed +
          "시간은 다른 자료를 고르면 확인할 수 있어요. 나머지는 원자료에도 기록이 없습니다.",
        "Other reports cover " +
          hourCount(m.missed) +
          " of the " +
          hourCount(r.gaps) +
          " currently missing. The remaining hours have no valid source in this sample.",
        "未収録の" +
          r.gaps +
          "時間のうち" +
          m.missed +
          "時間は別の記録で補えます。残りは元の資料にも有効な記録がありません。",
      ),
      t("원자료 공백 확인", "Find a source gap", "元の記録の空白へ"),
      "find",
      unavailable.n,
    );
  if (c.n === 1)
    return note(
      t(
        "검수표 한 장으로 " + hourCount(r.reach) + " 확인",
        hourCount(r.reach) + " from one report",
        "検収表1件で" + r.reach + "時間",
      ),
      t(
        "두 곳을 대조하려면 같은 시간대에 두 지점의 자료가 필요해요.",
        "Comparing points takes two reports covering the same hour.",
        "地点を比較するには同じ時間帯の依頼が2件必要です。",
      ),
      t("두 장으로 비교", "Try two reports", "2件で比較"),
      "two",
    );
  if (!r.count)
    return note(
      t("검수표를 골라주세요", "Choose a report", "検収表を選択"),
      fallback(m),
      t("직접 골라보기", "Pick a report", "自分で選ぶ"),
      "choose",
    );
  if (r.reach === m.full.reach)
    return note(
      t(
        r.reach + "시간 확인 · 대조 가능 " + r.pair + "시간",
        r.reach + " hours covered, " + r.pair + " paired",
        r.reach + "時間を確認 · " + r.pair + "時間で比較",
      ),
      m.full.gaps
        ? t(
            "남아 있는 공백은 이 표본만으로 채울 수 없습니다.",
            "The remaining gaps cannot be filled from this sample.",
            "残る空白はこの資料では補えません。",
          )
        : o.pair.pair > r.pair
          ? t(
              "기록이 있는 시간을 늘리는 대신, 같은 시각에 두 곳을 비교하는 데 검수비를 써 볼까요?",
              "You can also spend the budget on overlap to compare different points in the same hour.",
              "同じ時刻に別の地点を比べるために予算を使うとどうなるでしょう。",
            )
          : fallback(m),
      o.pair.pair > r.pair ? overlap : expected,
      o.pair.pair > r.pair ? "pair" : "payments",
    );
  if (missing && !unavailable && missing.n !== focus)
    return note(
      t(
        "추가로 확인 가능한 시간은 " + hourCount(m.missed),
        hourCount(m.missed) + " available in other reports",
        "別の記録で" + m.missed + "時間を確認可能",
      ),
      fallback(m),
      t("빠진 시간 보기", "Find a gap", "空白の時間へ"),
      "find",
      missing.n,
    );
  return note(
    t(
      r.reach + "시간 확인 · " + r.gaps + "시간 공백",
      r.reach + " hours covered · " + r.gaps + " missing",
      r.reach + "時間を確認 · " + r.gaps + "時間が空白",
    ),
    fallback(m),
    expected,
    "payments",
  );
}
