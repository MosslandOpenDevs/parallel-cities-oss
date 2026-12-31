import { t } from "./world-ui.js";
export const names = () => ({
  ny: t("뉴욕", "New York", "ニューヨーク"),
  hel: t("헬싱키", "Helsinki", "ヘルシンキ"),
  paris: t("파리", "Paris", "パリ"),
});
export const prompts = () => ({
  ny: t(
    "가장 많은 표를 받은 사업부터 고르면 될까요?",
    "Should the top vote-getter come first?",
    "得票数の多い事業から選べばいい？",
  ),
  hel: t(
    "사업비가 오르면 예산이 얼마나 모자랄까요?",
    "How far can costs rise before funds run short?",
    "事業費が上がると、予算は足りる？",
  ),
  paris: t(
    "선정된 사업 중 얼마나 끝났을까요?",
    "How many approved projects are finished?",
    "採択された事業はどこまで進んだ？",
  ),
});
export const cases = () => [
  t("교육", "Education", "教育"),
  t("공원·여가", "Parks & recreation", "公園・レジャー"),
  t("주택", "Housing", "住宅"),
  t("문화·공공시설", "Culture & community", "文化・公共施設"),
  t("거리 환경", "Streets", "道路"),
  t("대중교통", "Transit", "公共交通"),
  t("생활 안전", "Public safety", "安全"),
  t("청소년", "Youth", "青少年"),
  t("어르신", "Older residents", "高齢者"),
  t("환경", "Environment", "環境"),
];
// Short descriptions of the work in District 31. Project numbers distinguish
// similar proposals, particularly the two classroom board applications.
const district31 = () => [
  t("초등학교 급식실 신설", "New school kitchen", "小学校の給食室を新設"),
  t("교내 정보기기 교체", "School technology", "校内の情報機器を更新"),
  t("학교 강당 개선", "Auditorium renovation", "学校の講堂を改修"),
  t("학교 온실 설치", "School greenhouse", "学校に温室を設置"),
  t(
    "학교 디지털 장비 개선",
    "Classroom technology",
    "教室のデジタル機器を更新",
  ),
  t("공학 실습실 장비 교체", "Engineering lab", "工学実習室の機器を更新"),
  t("학교 공원 정비", "School park", "学校の公園を整備"),
  t("초등학교 화장실 개선", "School restrooms", "小学校のトイレを改修"),
  t("학교 운동장 정비", "Schoolyard", "校庭を整備"),
  t("교실 전자칠판 설치", "Classroom smart boards", "教室に電子黒板を設置"),
  t("로커웨이 공원 정비", "Rockaway park", "ロッカウェイの公園を整備"),
  t("학교 도서관 장비 교체", "Library technology", "学校図書館の機器を更新"),
  t("학교 도서관 개선", "Library renovation", "学校図書館を改修"),
  t("학교 외관 정비", "School exterior", "校舎の外観を整備"),
  t("고등학교 강당 개선", "High school auditorium", "高校の講堂を改修"),
  t("교실 전자칠판 설치", "Classroom smart boards", "教室に電子黒板を設置"),
  t("오도너휴 공원 정비", "O’Donohue Park", "オドノヒュー公園を整備"),
  t("초등학교 정보기기 개선", "School technology", "小学校の情報機器を更新"),
  t(
    "공원 체스 테이블과 벤치",
    "Park chess tables & benches",
    "公園にチェス台とベンチを設置",
  ),
  t(
    "실시간 교통 안내",
    "Live passenger information",
    "運行情報をリアルタイムで案内",
  ),
];
export const nyLabel = (d, p) =>
  d === 31 ? district31()[p.id - 1] : cases()[p.category];
export const areaNames = (year) => [
  t("시 전체", "Citywide", "市全体"),
  t("남부", "Southern", "南部"),
  year >= 2023
    ? t("동부·외스테르순돔", "East & Östersundom", "東部・エステルスンドム")
    : t("동부", "Eastern", "東部"),
  t("남동부", "Southeastern", "南東部"),
  t("중부", "Central", "中央部"),
  t("북동부", "Northeastern", "北東部"),
  t("서부", "Western", "西部"),
  t("북부", "Northern", "北部"),
];
export const helYear = (y) =>
  ({ 2019: "2018–19", 2020: "2020–21", 2023: "2023–24", 2025: "2025–26" })[y];
export const progressNames = () => [
  t("완료", "Finished", "完了"),
  t("인도 단계", "Delivery", "引き渡し"),
  t("공사 중", "Construction", "工事中"),
  t("행정 절차", "Procedures", "手続き中"),
  t("사전 검토", "Studies", "調査中"),
  t("착수 전", "Not started", "未着手"),
  t("중단", "Abandoned", "中止"),
];
export const codes = [
  "FIN",
  "LIVRAISON",
  "TRAVAUX",
  "PROCEDURES",
  "ETUDES",
  "(non démarré)",
  "ABANDONNÉ",
];
export const scopeNames = () => ({
  "-1": t("전체 사업", "All projects", "すべて"),
  "-2": t("구 단위 사업", "Local projects", "区の事業"),
  0: t("시 전체 사업", "Citywide projects", "市全体の事業"),
});
export const topics = () => [
  t("생활 환경", "Living environment", "生活環境"),
  t("교육·청소년", "Education & youth", "教育・青少年"),
  t("환경", "Environment", "環境"),
  t("문화·유산", "Culture & heritage", "文化・遺産"),
  t("복지·연대", "Social support", "福祉・共助"),
  t("스포츠", "Sports", "スポーツ"),
  t("이동·교통", "Mobility", "交通・移動"),
  t("예방·안전", "Safety & prevention", "予防・安全"),
  t("청결", "Cleanliness", "清掃"),
  t("건강", "Health", "健康"),
  t("지역 활력·일자리", "Appeal & jobs", "地域振興・雇用"),
];
export const sources = {
  ny: [
    "NYC Council · NYC Open Data",
    "https://data.cityofnewyork.us/d/wwhr-5ven",
    "https://council.nyc.gov/press/2017/05/15/1414/",
  ],
  hel: [
    "City of Helsinki · OmaStadi",
    "https://omastadi.hel.fi/api/",
    "https://omastadi.hel.fi/pages/aanestysprosessi?locale=en",
  ],
  paris: [
    "Ville de Paris · Paris Data",
    "https://opendata.paris.fr/explore/assets/bp_projets_gagnants/",
    "https://www.data.gouv.fr/datasets/budget-participatif-les-projets-laureats",
  ],
};
export const odbl = "https://opendatacommons.org/licenses/odbl/1-0/";

export const notes = () => ({
  ny: [
    t(
      "뉴욕 시의회가 공개한 2017년 사업 중 제안 번호가 중복되지 않고 필요한 수치가 있는 26개 선거구 328건을 사용했습니다. 제23·27·29·32·44선거구와 39번 경상비 항목은 제외했습니다.",
      "This extract uses 328 proposals in 26 NYC Council districts with distinct proposal numbers and complete inputs for 2017. Districts 23, 27, 29, 32 and 44 and the separate 39 Expense ballot are omitted.",
      "ニューヨーク市議会の2017年の記録から、番号の重複や必要な値の欠落がない26選挙区の328件を使いました。第23・27・29・32・44選挙区と第39選挙区の別枠の経常費は対象外です。",
    ),
    t(
      "득표순은 표가 많은 사업부터 남은 돈으로 할 수 있는 것만 고릅니다. 동점이면 번호가 작은 사업부터 봅니다. 득표 합계 최대는 예산 안에서 선정 사업의 득표 합이 가장 큰 조합을 찾습니다. 합계가 같으면 더 저렴한 쪽을 택합니다.",
      "Vote order funds each project that still fits, prioritising higher votes and then lower proposal numbers. Max marks searches for the package with the largest sum of proposal votes under the cap, preferring a cheaper package on ties.",
      "得票順では得票が多い事業から、残額に収まるものを選びます。同票なら番号の小さい順です。得票合計の最大化では、予算内で採択事業の得票合計が最も多い組み合わせを探し、同点なら費用が低い方を選びます。",
    ),
    t(
      "실제 선정 여부는 원자료의 winner 값입니다. 이 실험은 별도 재원이나 당시 심사 과정을 재현하지 않습니다. 한 사람이 여러 사업에 투표할 수 있어 득표 합계로 고유 유권자 수나 주민 만족도는 알 수 없습니다.",
      "The historical column uses the recorded winner flag. The model does not reconstruct other funding sources or screening. A person may support several projects. Marks cannot identify unique voters or community satisfaction.",
      "実際の採択は元データの winner 欄に基づきます。別の財源や当時の審査は再現していません。複数の事業に投票できるため、得票の合計は投票者数や満足度を表しません。",
    ),
  ],
  hel: [
    t(
      "헬싱키 시민참여예산의 4차례 공모, 예산 30개와 제안 2,031건을 확인했습니다. 시 전체와 각 권역의 예산은 따로 계산합니다. 2023년 이후 동부에 외스테르순돔이 포함됩니다.",
      "Four OmaStadi rounds cover 30 budgets and 2,031 proposals. Each area or citywide budget is calculated separately. Eastern Helsinki includes Östersundom in the two most recent rounds.",
      "OmaStadiの4回分、30の予算枠と2,031件の提案が対象です。市全体と各地域の予算は別々に計算します。直近2回では東部にエステルスンドムを含みます。",
    ),
    t(
      "선정된 제안의 공개 금액(budgetAmount)을 합친 뒤 모든 항목에 같은 인상률을 적용합니다. 예산 한도(total_budget)는 고정하고 추가 비용은 센트 단위로 계산합니다.",
      "Sum budgetAmount for selected proposals and apply a uniform increase to each item. The published total_budget stays fixed. Extra costs are calculated in euro cents.",
      "採択された提案の公開額（budgetAmount）に一律の上昇率を掛けます。予算枠（total_budget）は固定し、追加費用はセント単位で計算します。",
    ),
    t(
      "실제 지출이나 초과 지출을 의미하지 않습니다. 2025–26년의 공식 배분에는 유지관리비도 고려됩니다. 이 실험은 공개된 금액을 그대로 쓰며 관리비를 따로 더하거나 사업을 자동으로 탈락시키지 않습니다.",
      "This is a stress test, not an actual overspend. The 2025–26 allocation accounts for maintenance. This model uses the published amounts as given, without separately adding maintenance or cancelling projects.",
      "実際の支出や超過額を示すものではありません。2025～26年の公式配分では維持費も考慮されます。この試算では公開額をそのまま使い、維持費の再加算や事業の取り消しはしません。",
    ),
  ],
  paris: [
    t(
      "파리시가 공개한 2014~2025년 선정 사업 1,447건의 2026년 12월 25일 자료입니다. 2020년 회차는 없고, 2014년에는 시 전체 사업만 있습니다. 각 회차는 자료가 갱신된 시점의 상태입니다.",
      "Snapshot dated 25 December 2026 of 1,447 approved projects from 2014–25. The extract has no 2020 edition and only citywide projects for 2014. Each edition shows its status at the snapshot date.",
      "2014～25年に採択された1,447件について、2026年12月25日時点のデータを使います。2020年分はなく、2014年は市全体の事業のみです。表示するのは各採択年の事業の更新日時点の状況です。",
    ),
    t(
      "완료는 FIN 상태만 셉니다. 인도 단계(LIVRAISON)는 분리했습니다. 구 단위 1,378건과 시 전체 69건은 사업 범위를 기준으로 구분해 한 번씩만 합산합니다.",
      "Only FIN is counted as finished. LIVRAISON remains separate. The scope field separates 1,378 local projects and 69 citywide projects without counting an address twice.",
      "完了に含めるのはFINだけです。引き渡し段階（LIVRAISON）は分けています。区の事業1,378件と市全体の事業69件は対象範囲で区別し、重複なく集計します。",
    ),
    t(
      "예산 기준 비율은 선정 당시 사업 예산 중 완료 상태인 사업에 배정된 몫입니다. 집행률이 아닙니다. 최근 회차일수록 추진 기간이 짧아 회차별 비율로 행정 능력을 비교하기 어렵습니다.",
      "Budget share uses the approved budgets of projects marked FIN, not expenditure. Newer editions have had less time to progress. Rates alone cannot rank administrative performance.",
      "予算別の割合は、完了した事業の採択時予算が占める割合で、執行率とは異なります。最近の回ほど経過期間が短く、比率だけで行政の実績を比較することはできません。",
    ),
  ],
});
