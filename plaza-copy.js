import { t, lang } from "./world-ui.js";
import { timeLabel, targets } from "./plaza-model.js";
export const names = () => ({
  last: t("마지막 작업자", "Last worker", "最後の担当者"),
  equal: t("균등 분배", "Equal shares", "均等に配分"),
  effort: t("작업량 비례", "By effort", "作業量に比例"),
  supply: t("운반", "Supply", "運搬"),
  build: t("조립", "Assembly", "組み立て"),
  service: t("점검·수리", "Service", "点検・修理"),
  inspect: t("개장 점검", "Inspection", "開店点検"),
  cover: t("비가림 설치", "Fit rain cover", "雨よけ設置"),
  empty: t("빈터", "Empty", "空き"),
  crate: t("자재", "Crate", "資材"),
  built: t("점검 전", "Built", "点検前"),
  open: t("영업", "Open", "営業中"),
  covered: t("비가림", "Sheltered", "雨よけ付"),
  closed: t("임시 휴업", "Closed", "休業中"),
});
export const ruleText = () => ({
  always: t("계속 참여", "Stay on", "休憩なし"),
  flat: t("모두 16점", "16 each", "全員16点"),
  trade: t("조립 30점", "Builder 30", "組立30点"),
  field: t("수리 24점", "Service 24", "点検24点"),
});
export const weatherText = () => ({
  dry: t("비 영향 끄기", "Ignore rain", "雨の影響なし"),
  normal: "0.50 mm",
  sensitive: "0.20 mm",
  heavy: "1.00 mm",
});
export const calendar = (iso, compact = false) =>
  new Intl.DateTimeFormat(lang, {
    year: compact ? undefined : "numeric",
    month: compact ? "numeric" : "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso + "T12:00:00Z"));
export const stalls = (n) =>
  t(n + "곳", n + (n === 1 ? " stall" : " stalls"), n + "店");
export const points = (n) =>
  t(n + "점", n + (n === 1 ? " pt" : " pts"), n + "点");
export const local = (run, i) =>
  timeLabel(run.city, run.day, run.frames[i].hour);
export const nameOf = (n) => t(n + 1 + "번", "Stall " + (n + 1), n + 1 + "番");
export const formatSum = (n) =>
  t(n + "회", n + (n === 1 ? " slot" : " slots"), n + "枠");
export const closures = (n) =>
  t("비가림 " + n + "곳", n + " covered", "雨よけ" + n + "店");
export const terms = (p) =>
  ({
    last: t(
      "그 시간에 맨 마지막으로 일한 한 명이 60점을 받습니다. 순서는 운반, 조립, 점검·수리입니다.",
      "The last active worker gets all 60 points. Delivery comes first, assembly second, service last.",
      "その時間に最後に働いた1人が60点を得ます。運搬、組み立て、点検・修理の順です。",
    ),
    equal: t(
      "그 시간에 일한 사람끼리 60점을 나눕니다. 세 명이면 20점씩, 두 명이면 30점씩입니다.",
      "Only active workers split the 60 points. Three workers get 20 each. Two get 30 each.",
      "その時間に作業した人だけで60点を分けます。3人なら各20点、2人なら各30点です。",
    ),
    effort: t(
      "운반 1, 조립 2, 점검 1, 비가림 3의 비중으로 그 시간에 일한 사람끼리 60점을 나눕니다.",
      "Split 60 points by tasks completed. Delivery and inspection count as 1, assembly as 2, a rain cover as 3.",
      "60点を運搬1、組み立て2、点検1、雨よけ設置3の比率で作業した人に配分します。",
    ),
  })[p];

export function resultSummary(run, alternatives) {
  const { config: c, final: f } = run,
    holds = targets[c.rule];
  const scores = alternatives.map((x) => x.final.provided);
  const best = Math.max(...scores),
    gap = best - f.provided;
  const end = t(
    "마감 때 " + f.open + "곳 영업",
    f.open + " open at close",
    "終了時に" + f.open + "店が営業",
  );
  const label =
    end +
    " · " +
    t(
      "수리 " + f.repairs + "회",
      f.repairs + (f.repairs === 1 ? " repair" : " repairs"),
      "修理" + f.repairs + "回",
    );
  if (c.rule === "always")
    return [
      label,
      t(
        "점수와 무관하게 계속 참여하면 세 방식의 영업 실적이 같습니다. 개인별 점수만 달라집니다.",
        "With everyone staying on, the three policies deliver the same stall service. Only the point split changes.",
        "点数にかかわらず働くと、どの配分でも営業実績は同じです。個人の点数だけが変わります。",
      ),
    ];
  const who = alternatives
    .filter((r) => r.final.provided === best)
    .map((r) => names()[r.config.policy]);
  const trigger = holds.join(" / ");
  const rule =
    c.rule === "flat"
      ? t(
          "16점 미만을 받으면 다음 차례를 쉽니다. ",
          "Workers rest one round if paid below 16. ",
          "16点未満で次の回を休みます。",
        )
      : t(
          "운반·조립·점검 담당자가 각각 " +
            trigger +
            "점 미만을 받으면 한 차례 쉽니다. ",
          "Supply, assembly and service sit out one round after earning below " +
            trigger +
            " respectively. ",
          "運搬・組立・点検の順で" +
            trigger +
            "点を下回ると次の1回を休みます。",
        );
  let why;
  if (who.length === 3)
    why = t(
      "세 방식의 누적 영업 횟수가 같습니다.",
      "All three have the same total.",
      "3方式の営業枠は同じです。",
    );
  else if (who.length === 2)
    why = t(
      who.join("·") + " 방식이 공동 1위입니다.",
      who.join(" and ") + " tie for the most slots.",
      who.join("・") + "が同数で最多です。",
    );
  else if (gap)
    why = t(
      who[0] + " 방식이면 " + gap + "회 늘어납니다.",
      who[0] + " would add " + gap + " slots.",
      who[0] + "なら" + gap + "枠増えます。",
    );
  else
    why = t(
      "세 방식 중 누적 영업 횟수가 가장 많습니다.",
      "This split delivers the most slots.",
      "この配分が最多です。",
    );
  return [label, rule + why];
}

export function moment(run, f) {
  if (f.soaked >= 0) {
    const n = nameOf(f.soaked);
    return f.tiles[f.soaked] === "covered"
      ? t(
          n + "에 비가림을 설치해 다시 열었습니다.",
          n + " reopened with a rain cover.",
          n + "に雨よけを付けて営業再開。",
        )
      : t(
          n + "은 수리를 기다립니다.",
          n + " is waiting for a cover.",
          n + "は修理待ちです。",
        );
  }
  const action = f.actions.at(-1);
  if (!action)
    return t(
      "이번 차례에는 작업이 없습니다.",
      "No tasks this round.",
      "今回は作業がありません。",
    );
  const lot = nameOf(action.slot);
  if (action.task === "inspect")
    return t(
      lot + " 가판대가 점검을 마치고 문을 열었습니다.",
      lot + " passed inspection and opened.",
      lot + "が点検を終えて開店しました。",
    );
  if (action.task === "cover")
    return t(
      lot + "에 비가림을 달았습니다.",
      lot + " now has a rain cover.",
      lot + "に雨よけを設置しました。",
    );
  if (action.task === "build")
    return t(
      lot + " 조립 완료. 다음은 개장 점검입니다.",
      lot + " is built and awaits inspection.",
      lot + "を組み立てました。次は点検です。",
    );
  return t(
    lot + "에 자재가 도착했습니다.",
    "Materials delivered to stall " + (action.slot + 1) + ".",
    lot + "に資材が届きました。",
  );
}
export function footnotes() {
  return [
    t(
      "가판대 10곳과 가상 작업자 3명이 참여합니다. 12차례에 걸쳐 운반, 조립, 개장 점검을 진행합니다. 같은 가판대는 한 차례에 한 단계씩 진행합니다. 이번 차례에 배달한 자재는 다음 차례부터 조립할 수 있습니다.",
      "Ten stalls and three game characters have twelve rounds. One person supplies materials, one assembles and one inspects or repairs. A stall advances at most one work step per round. A crate delivered now can be used next round.",
      "10店の屋台を3人で12回に分けて準備します。運搬、組み立て、点検・修理を担当し、同じ店では1回に1工程だけ進みます。届いた資材は次の回から組み立てられます。",
    ),
    t(
      "매시간 한 번씩 영업 중인 가판대 수를 더합니다. 두 곳이 세 차례 연속 문을 열면 6회로 셉니다. 마감 때 열린 가판대가 같아도 먼저 연 쪽의 합계가 더 큽니다. 매출 또는 방문객 수를 추정하지 않습니다.",
      "An open stall at the end of one round earns one service slot. Sum the twelve counts. Two teams can finish with the same number open yet offer different totals. No sales or attendance are inferred.",
      "各回の終了時に営業できる1店を1枠と数え、12回分を足します。終了時の店数が同じでも早く開けば合計が増えます。売上や来場者数の推定は行いません。",
    ),
    t(
      "시간당 강수가 선택한 기준 이상이면 비가림이 없는 영업점 중 가장 먼저 연 한 곳을 잠시 닫습니다. 점검 담당자는 새 가판대를 열기 전에 먼저 닫힌 곳부터 비가림을 설치합니다. 설치 후에는 다시 닫히지 않습니다. 비가림 기준은 이 게임에만 적용합니다.",
      "At or above the rain threshold, the oldest unprotected open stall closes. The inspector fits one cover before opening a new stall. A covered stall stays open. The threshold is a game setting.",
      "1時間の降水量が基準以上なら雨よけのない営業中の店を開店順に1店休ませます。点検担当は新規開店より先に雨よけを付けます。設置後は休業しません。ゲーム内のルールです。",
    ),
    t(
      "활동이 있는 차례마다 60점을 나눕니다. 일이 없는 차례의 점수는 남겨 둡니다. 한도는 720점입니다. 쉬었거나 할 일이 없던 사람은 다음에 바로 참여할 수 있습니다. 마지막 차례 이후의 휴식은 세지 않습니다. 점수는 게임 안에서만 쓰이며 실제 보상이나 사람의 행동을 예측하지 않습니다.",
      "Every active round allocates 60 points. Unused points stay out of play. The ceiling is 720. Anyone who rested or had no task returns for the next round. Pauses after the last round do not count. The points have no monetary value. This is a sensitivity test of behavior assumptions.",
      "作業があった回ごとに60点、最大720点を配分します。作業がない回は持ち越しません。休んだ人や仕事がなかった人は次の回に参加できます。最終回後の休憩は数えません。実際の報酬や人の行動を予測しません。",
    ),
    t(
      "기본 비교일은 2025년 2·5·8·11월 각 14일 중, 모두 일할 때 0.50mm 기준으로 임시 휴업이 가장 많은 날입니다. 동률이면 12시간 강수 합이 큰 날, 그다음 이른 날짜를 택합니다. 두 번째 날짜는 나머지 중 강수 합이 가장 작은 날입니다.",
      "The featured date is drawn from four 14-day windows in February, May, August and November 2025. It maximizes closures under uninterrupted staffing at 0.50 mm. Greater 12-hour precipitation and then earlier dates break ties. The other date has the lowest precipitation among the remaining days.",
      "2025年2・5・8・11月の各14日から、全員参加、基準0.50mmで休業が最多の日を選びました。同数なら12時間の降水量が多い日、次に早い日を選びます。比較日は残りで降水量が最も少ない日です。",
    ),
  ];
}
