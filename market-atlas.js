import { tr, number } from "./site.js";
import { amount, lead } from "./market-words.js";
import { compareNetwork } from "./market-model.js";

const tag = (name, text, cls = "") => {
  const node = document.createElement(name);
  node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};
function table(head, rows) {
  const tbl = tag("table"),
    row = tbl.createTHead().insertRow();
  for (const label of head) {
    const th = tag("th", label);
    th.scope = "col";
    row.append(th);
  }
  const body = tbl.createTBody();
  for (const [i, record] of rows.entries()) {
    const tr = body.insertRow();
    for (const [j, value] of record.entries()) {
      const cell = tag(j ? "td" : "th", value);
      if (!j) cell.scope = "row";
      tr.append(cell);
    }
    tr.dataset.line = i;
  }
  return tbl;
}
let version = 0;
let selected;
export async function outside(container, model, reviewing) {
  const stamp = ++version;
  if (!reviewing) {
    container.replaceChildren(
      tag(
        "p",
        tr(
          "두 역 중 하나를 고르거나 선택을 보류하면 다른 노선의 다음 해 결과도 볼 수 있습니다.",
          "Pick a station or skip the choice to see the next year’s comparison on other lines.",
          "駅を選ぶか選択を保留すると、他の路線の翌年の結果も表示します。",
        ),
      ),
    );
    return;
  }
  const { year, limit } = model;
  let comparisonPairs;
  try {
    ({ comparisonPairs } = await import("./market-network.js"));
  } catch {
    if (stamp === version)
      container.replaceChildren(
        tag(
          "p",
          tr(
            "비교 자료를 읽을 수 없습니다.",
            "Comparison data could not be loaded.",
            "比較データを読み込めません。",
          ),
        ),
      );
    return;
  }
  if (stamp !== version) return;
  const { stats, examples } = compareNetwork(comparisonPairs, year, limit);
  const n = examples.length;
  const changed = examples.filter((e) => e.changed).length;
  const grid = tag("div", undefined, "compareGrid");
  const left = tag("div"),
    right = tag("div", undefined, "pairChoice");
  const flips = examples.findIndex((e) => e.changed);
  const bullets = tag("div", undefined, "pairDots");
  bullets.setAttribute("aria-hidden", "true");
  const select = tag("select");
  select.id = "stationPair";
  const direction = (e) =>
    tr(e.line + "호선", "Line " + e.line, e.line + "号線");
  const words = tr(
    ["전년 하차 합계", "더 많이 내린 일수", "전년 모의 배부량"],
    ["Total exits", "Busier days", "Cards given"],
    ["降車人数の合計", "多かった日数", "前年の配布数"],
  );
  examples.forEach((e, i) => {
    const dot = tag("i", undefined, e.changed ? "changed" : "");
    bullets.append(dot);
    select.add(
      new Option(
        (e.changed ? "● " : "") +
          direction(e) +
          " · " +
          e.station +
          " " +
          e.names.join(" / "),
        String(i),
      ),
    );
  });
  const highlight = tag(
    "h3",
    tr(
      "107쌍 중 " + changed + "쌍에서 역전",
      "Lead changes in " + changed + " of 107 pairs",
      "107組中" + changed + "組で逆転",
    ),
  );
  const intro = tag(
    "p",
    tr(
      year -
        1 +
        "년과 " +
        year +
        "년의 모의 배부량을 비교했습니다. 주황색 원은 더 많이 나눠 준 역이 바뀐 경우입니다.",
      "Orange dots mark pairs where the lead in simulated cards switched from " +
        (year - 1) +
        " to " +
        year +
        ".",
      year -
        1 +
        "年と" +
        year +
        "年の試算で、配布数の順位が逆転した組をオレンジの丸で示します。",
    ),
  );
  const label = tag(
    "label",
    tr("역 두 곳을 골라 비교하기", "Compare a pair", "比較する組を選ぶ"),
  );
  label.htmlFor = select.id;
  const rules = table(
    tr(
      ["선택 기준", "적중", "빗나감", "동률"],
      ["Rule", "Hit", "Miss", "Tie"],
      ["基準", "一致", "不一致", "同数"],
    ),
    stats.map(({ won, lost, draw }, i) => [words[i], won, lost, draw]),
  );
  const note = tag(
    "p",
    tr(
      "전년도 기준으로 고른 역이 이듬해 더 많이 배부했는지 확인합니다. 어느 한쪽이라도 동률이면 따로 셉니다.",
      "A hit means the previous year’s rule picked the next year's leader in simulated cards. Ties in either step are separate.",
      "前年の基準で選んだ駅が翌年により多く配れた組を数えます。どちらかが同数なら別に集計します。",
    ),
  );
  const scope = tag(
    "p",
    tr(
      "1·3~8호선에서 기록이 완전하고 이름이 일정한 역을 번호순으로 짝지었습니다. 2호선과 잠실 일대 네 역의 동명 역은 제외했습니다. 번호가 연속이어도 실제 이웃 역이거나 비슷한 상권이라는 뜻은 아닙니다.",
      "Lines 1 and 3–8 only. We matched consecutive codes with complete records and stable names, excluding names shared with four Jamsil stops. Stations may not be geographic neighbors or comparable markets.",
      "1・3～8号線で欠損がなく名称が一定の連番の駅を組にしました。蚕室周辺4駅と同名の駅は除外しました。地理的な隣接や商圏の類似は保証しません。",
    ),
  );
  left.append(highlight, intro, bullets, rules, note);
  const result = tag("div");
  const actions = tag("div", undefined, "adjust");
  const next = tag("button");
  next.textContent = tr("다른 역전 사례", "Next change", "次の逆転例");
  next.hidden = changed <= 1;
  const first =
    selected?.key === year + "-" + limit ? selected.index : Math.max(flips, 0);
  select.selectedIndex = first;
  function show() {
    const i = select.selectedIndex,
      e = examples[i];
    selected = { key: year + "-" + limit, index: i };
    const selectedDot = bullets.querySelector(".selected");
    selectedDot?.classList.remove("selected");
    bullets.children[i].classList.add("selected");
    const scores = table(
      [direction(e), year - 1, year],
      e.names.map((name, j) => [
        "AB"[j] + " · " + name,
        amount(e.previous[j]),
        amount(e.current[j]),
      ]),
    );
    [...scores.tBodies[0].rows].forEach(
      (r, i) => (r.className = i ? "b" : "a"),
    );
    const gap = e.current[0] - e.current[1];
    result.replaceChildren(
      scores,
      tag("p", lead(gap)),
      tag(
        "p",
        tr(
          "하루씩 빼서 순위가 바뀌거나 동률이 된 경우 " + e.unstable + " / 52",
          "Tie or reversal with a day left out · " + e.unstable + " / 52",
          "1日を除くと逆転または同数 · " + e.unstable + " / 52",
        ),
        "hint",
      ),
    );
  }
  next.onclick = () => {
    const start = select.selectedIndex;
    for (let d = 1; d < n; d++) {
      const j = (start + d) % n;
      if (examples[j].changed) {
        select.selectedIndex = j;
        show();
        return;
      }
    }
  };
  select.onchange = show;
  actions.append(next);
  right.append(label, select, result, actions);
  show();
  grid.append(left, right);
  container.replaceChildren(grid, scope);
}
