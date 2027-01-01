import { tr } from "./site.js";

import { pt } from "./agent-art.js";

export function reasoning(r, p) {
  if (!r.ok) {
    if (r.state === "late")
      return tr(
        `${pt(r.value)}이 차감됐지만 정보가 늦어 선택에 쓰지 못했습니다.`,
        `Charged ${pt(r.value)}. The answer missed the decision deadline.`,
        `${pt(r.value)}を支払いましたが、回答は判断に間に合いませんでした。`,
      );
    if (["pending", "mismatch"].includes(r.state))
      return tr(
        `${pt(p.price)}은 확인될 때까지 다시 쓸 수 없습니다. 역은 무료로 골랐습니다.`,
        `${pt(p.price)} reserved until resolved. The agent fell back to the free rule.`,
        `${pt(p.price)}は確認まで保留。無料で駅を選びました。`,
      );
    if (r.state === "released")
      return tr(
        "취소가 확인돼 보류한 점수를 돌려놨습니다.",
        "Void confirmed. The reserved points are available again.",
        "取消を確認し、保留分を戻しました。",
      );
    return tr(
      "조회 요청을 보내기 전에 멈췄습니다. 차감은 없습니다.",
      "Stopped before purchasing. No debit.",
      "購入前に停止。引き落としはありません。",
    );
  }
  if (p.at === r.i && p.fault === "retry")
    return tr(
      `요청과 영수증이 두 번씩 와도 ${pt(r.value)}만 차감됐습니다.`,
      `Two requests and two receipts. Only one charge of ${pt(r.value)}.`,
      `要求と領収書が2回ずつ届いても、引き落としは1回分の${pt(r.value)}です。`,
    );
  return tr(
    "중복 요청이나 응답 지연을 넣어 이 날의 처리 내역을 확인하세요.",
    "Try a duplicate request or a late response for this Saturday.",
    "この土曜に重複要求や応答の遅れを加えてみましょう。",
  );
}

export function guide(view) {
  const city = tr(
    "서울 지하철 2호선 잠실새내역(A)과 종합운동장역(B)의 토요일 오후 1~2시 하차 기록을 씁니다. 20명당 엽서 1장, 하루 최대 250장으로 가정합니다. 사람이 실제로 받은 엽서 수는 알 수 없습니다.",
    "Saturday exits, 13:00–14:00 in Seoul, Line 2 at Jamsilsaenae (A) and Sports Complex (B). Assume one postcard per 20 exits, capped at 250 daily. Actual take-up is unknown.",
    "ソウル地下鉄2号線の蚕室セネ駅（A）と総合運動場駅（B）の土曜13〜14時の降車記録を使います。20人につき1枚、1日250枚までと仮定しています。実際の配布数は不明です。",
  );
  const inputs = tr(
    "무료 방식은 직전 해 같은 시기와 가까운 토요일을 찾습니다. 일정을 조회하면 야구장과 실내체육관 일정이 비슷한 날을 먼저 고릅니다. 시설별로 당일보다 먼저 수정된 공개 일정만 씁니다. 행사 개최나 그날 조회 가능했다는 사실까지 확인할 수는 없습니다.",
    "The free rule takes nearby Saturdays in the previous year. A lookup first matches baseball and arena flags, then seasonal proximity. Only listings last edited before that day count. The archive cannot confirm attendance or historical availability.",
    "無料の場合は前年の同じ時期の土曜を参照します。照会すると野球場と屋内体育館の予定が近い日を優先し、その中で時期の近い日を選びます。当日より前に更新された公開記録に限り、実際の開催や当時の入手可否は確認できません。",
  );
  const method = tr(
    "이 AI는 기기에서 실행하는 가까운 사례 기반 모델입니다. 일정을 보기 전에 네 가지 답을 모두 가정해 선택이 달라질 수 있는지 살핍니다. 예상 이득 방식은 직전 해의 가까운 13주를 한 주씩 빼고 양쪽 선택을 다시 계산합니다. 이동비를 반영한 평균 이득이 조회료를 넘을 때만 조회합니다.",
    "This local nearest-neighbour agent can test all four answers before buying. The expected-gain rule holds out each of 13 nearby prior-year Saturdays, scores both decisions using the other weeks, and requires the average gain after moving costs to exceed the fee.",
    "端末内で動く近傍事例モデルです。購入前に4通りの回答で選択が変わるかを調べます。予想効果を使う場合、前年の近い13週を1週ずつ除外して両方の選択を再計算し、移動費を引いた平均効果が照会料金を上回るときだけ購入します。",
  );
  const score = tr(
    "각 방식은 따로 이동합니다. 동점이면 이전에 갔던 역을 유지하고 첫 주에는 A를 고릅니다. 연간 점수는 엽서 수에서 조회료와 이동비를 뺍니다. 손익분기점은 같은 날짜에 같은 횟수로 조회할 때의 평균값입니다. 지출이 불확실한 건은 사용 가능액에서만 빼며 점수에 반영하지 않습니다.",
    "Ties keep each route's own prior station, or A initially. Score is cards less lookup and moving costs. Break-even holds the request dates fixed. Unconfirmed amounts reduce available funds, but are excluded from scores.",
    "同点なら各ルートで前回の駅を維持し、初回はAを選びます。得点は配布枚数から照会と移動の費用を引いた値です。損益分岐点は同じ日に同じ回数調べた場合の平均です。未確定分は利用可能額からのみ除きます。",
  );
  const policy = tr(
    "서울시 자료 자체는 무료입니다. 조회료는 가정입니다. 이 실험의 1회 승인과 중복 방지는 현재 계산 안에서만 유효합니다. 실제 지갑·서명·송금은 사용하지 않습니다. 재생은 선택한 연도 전체를 미리 계산해 한 주씩 보여줍니다.",
    "The public records are free. Fees are hypothetical. Approvals and deduplication are local to each replay. No wallet, signature or transfer. Playback walks through a full year computed in advance.",
    "公開記録自体は無料です。料金は仮定です。承認と重複防止は再計算ごとに有効で、ウォレット、署名、送金は使いません。再生では計算済みの1年を1週ずつ表示します。",
  );
  const tasks = tr(
    "역을 고를 때는 가능한 엽서 수가 더 많은 쪽을 고르면 성공입니다. 동점은 두 역 모두 성공입니다. 로봇은 같은 조건에서 충격 시점을 50밀리초 늦춘 두 번째 실험의 넘어짐 여부를 맞히는 별도 과제입니다. 물리 시뮬레이션 결과이며 인접한 쌍에 같은 실행이 들어갈 수 있습니다.",
    "A station choice succeeds if it ties or beats the alternative on cards. The separate robot task predicts whether a simulated G1 falls when a pulse starts 50 ms later. Neighbouring pairs can share a run.",
    "配布可能枚数が他方以上なら正解とします。同数なら両方とも正解です。別課題では、G1のシミュレーションで衝撃を50ミリ秒遅らせたときに転倒するかを予測します。隣接ペアで実行結果が重複する場合があります。",
  );
  const exposure = tr(
    "보고 누락과 판단 보류는 가정입니다. 실패 중 숨길 개수를 반올림합니다. 공개 정답률은 공개한 성공과 실패만 셉니다. 등록 기준은 판단 보류까지 포함한 전체 건수를 분모로 둡니다. 표시 범위는 누락된 건을 모두 실패 또는 성공으로 봤을 때의 양 끝입니다. 과제 간 점수는 합치지 않습니다.",
    "Omissions and abstention are simulated. Round the number of errors omitted to the nearest integer. Public accuracy counts reported decisions only. Registered coverage includes abstentions in the denominator. Bounds treat missing cases as all wrong or all right, not a statistical interval. Tasks are never pooled.",
    "未報告と判断保留は仮定です。隠す件数は四捨五入します。公開正解率は報告済みの判定のみで計算し、登録件数には保留も含めます。幅は未報告がすべて不正解または正解の場合の両端です。異なる課題の点数は合算しません。",
  );
  return (
    (view === "spend"
      ? [city, inputs, method, score, policy]
      : [tasks, exposure, city, inputs]
    )
      .map((x) => `<p>${x}</p>`)
      .join("") +
    `<p><a href="https://data.seoul.go.kr/dataList/OA-12921/A/1/datasetView.do">Seoul Metro · OA-12921 ↗</a> · <a href="https://data.seoul.go.kr/dataList/OA-15497/A/1/datasetView.do">Seoul · OA-15497 ↗</a> · ${view === "spend" ? '<a href="https://docs.x402.org/core-concepts/http-402">HTTP 402 ↗</a>' : '<a href="https://github.com/MosslandOpenDevs/physical-sim-lab/blob/b668d20bd962758bd5652393e08e06c9e0ea7fd4/web/public/robots/workspace/pairs.csv">Physical Simulation Lab · G1 ↗</a>'}</p>`
  );
}
