import { tr, number } from "./site.js";
import { stations, letters, dateText, amount, people } from "./market-words.js";
import { icon, portrait } from "./market-graphics.js";
import { score, itinerary } from "./market-residents.js";
const $ = (id) => document.getElementById(id);
const policies = () => [
  ...people().map((p) => p.name),
  tr("재고 반영", "Stock cap", "在庫重視"),
];
const times = (v) =>
  tr(v + "회 이동", v + (v === 1 ? " move" : " moves"), v + "回移動");
const pt = (value) => number(value) + tr("점", " pts", "点");
const delta = (value) => (value > 0 ? "+" + pt(value) : pt(value));
const method = () =>
  tr(
    ["더 자주 붐빈 역", "총 하차 인원이 많은 역", "엽서를 더 많이 나눠 준 역"],
    ["More days with a lead", "More exits in total", "More giveaways in total"],
    ["降車人数が上回る日数", "降車人数の合計", "配布枚数の合計"],
  );
export function buildPolicies(config, run, year, onPolicy) {
  $("councilTag").textContent = tr(
    year + "년 · 이동식 팝업",
    year + " · Mobile stand",
    year + "年 · 移動出店",
  );
  $("samples").textContent = tr(
    "참고한 " + config.size + "일 보기",
    "View " + config.size + " cases",
    "参考にした" + config.size + "日",
  );
  $("councilTitle").textContent = tr(
    "매주 장소를 바꿀 수 있다면?",
    "What if you could move?",
    "毎週、場所を選べたら？",
  );
  $("councilHelp").textContent = tr(
    "지난해 일정과 시기가 비슷한 토요일 " +
      config.size +
      "일을 참고합니다. 두 사람의 선택이 달랐던 날은 " +
      run.splits.length +
      "일입니다.",
    "Each choice uses " +
      config.size +
      " similar Saturdays from last year. The two residents disagree on " +
      run.splits.length +
      " days.",
    "前年の似た土曜" +
      config.size +
      "日間を基に選びます。2人の意見が割れたのは" +
      run.splits.length +
      "日です。",
  );
  $("policySet").replaceChildren(
    ...policies().map((title, k) => {
      const btn = document.createElement("button");
      btn.className = "policy";
      btn.type = "button";
      btn.innerHTML =
        (k === 2
          ? '<span class="stockIcon">' + icon("mark") + "</span>"
          : portrait(k)) +
        '<span class="policyWords"><b>' +
        title +
        "</b><span>" +
        method()[k] +
        '</span></span><span class="pickToday"></span><span class="pScore"></span>';
      btn.onclick = () => onPolicy(k);
      return btn;
    }),
  );
  $("nextSplit").textContent = tr("의견이 갈린 날", "Next split", "別の分岐日");
  $("nextSplit").hidden = run.splits.length === 0;
  $("costPrompt").textContent = tr(
    "장소를 바꿀 때마다 차감",
    "Cost per move",
    "移動1回の負担",
  );
  $("costZero").textContent = tr("비용 없이", "No cost", "負担なし");
  $("costExample").textContent = tr("한 번에 20점", "20 per move", "1回20点");
  $("netRule").textContent = tr(
    "엽서 1장당 1점. 연중 한 역에 머문 두 결과 중 더 높은 점수와 비교합니다.",
    "One point per card. The benchmark is the better of the two fixed sites over the year.",
    "1枚1点。通年で1駅に固定した2案のうち、高い方と比べます。",
  );
  updateScore(config, run);
}
export function updateScore({ cost, policy }, run) {
  $("cost").value = cost;
  $("costValue").textContent = pt(cost);
  $("cost").setAttribute("aria-valuetext", pt(cost));
  $("costExample").setAttribute("aria-pressed", String(cost === 20));
  $("costZero").setAttribute("aria-pressed", String(cost === 0));
  run.strategies.forEach((r, i) => {
    const btn = $("policySet").children[i];
    btn.setAttribute("aria-pressed", String(i === policy));
    btn.querySelector(".pScore").innerHTML =
      "<b>" + pt(score(r, cost)) + "</b><small>" + times(r.moves) + "</small>";
  });
  const r = run.strategies[policy];
  const gap = score(r, cost) - r.baseline;
  $("netLabel").textContent = tr(
    policies()[policy] + " · 한 곳에 머물 때보다 " + delta(gap),
    policies()[policy] + " · " + delta(gap) + " vs fixed",
    policies()[policy] + " · 固定より " + delta(gap),
  );
  $("breakdown").textContent =
    number(r.given) +
    " − " +
    r.moves +
    " × " +
    cost +
    " = " +
    pt(score(r, cost)) +
    "  /  " +
    tr("고정 ", "Fixed ", "固定 ") +
    pt(r.baseline);
  $("netLabel").classList.toggle("down", gap < 0);
}
export function policyDay(run, policy, w) {
  const day = run.weeks[w.i];
  run.strategies.forEach(({ stops }, i) => {
    const row = $("policySet").children[i];
    const pick = stops[w.i].pick;
    const badge = row.querySelector(".pickToday");
    badge.className = "pickToday " + (pick === 0 ? "a" : "b");
    badge.textContent = letters[pick];
    badge.title = stations()[pick];
  });
  const current = run.strategies[policy].stops[w.i];
  const site = stations()[current.pick];
  const n = amount(w.amount[current.pick]);
  const selected =
    day.choices[policy] === null
      ? tr("동률", "Tie", "同数")
      : current.changed
        ? tr("이동", "Move", "移動")
        : tr("선택", "Pick", "選択");
  $("advice").textContent = selected + " · " + site + " · " + n;
  $("glance").textContent =
    dateText(w.date, false) +
    " · " +
    policies()[policy] +
    " → " +
    site +
    " " +
    n;
}

export function samples(run, day, model, config, setSize) {
  const record = run.weeks[day.i];
  const flags = (flags) => {
    const list = tr(
      ["야구장", "실내체육관"],
      ["Ballpark", "Arena"],
      ["野球場", "体育館"],
    ).filter((_, i) => flags[i]);
    return list.length
      ? list.join(" + ")
      : tr("사전 일정 없음", "No advance listing", "事前登録なし");
  };
  const nodes = [];
  function p(s) {
    const tag = document.createElement("p");
    tag.textContent = s;
    nodes.push(tag);
  }
  p(day.date + " · " + flags(record.flags));
  const grid = document.createElement("div");
  grid.className = "sampleSizes";
  const buttons = document.createElement("div");
  buttons.className = "nearby";

  const best = [];
  for (const n of [5, 7, 9]) {
    const trial = n === config.size ? run : itinerary(model, n);
    const scores = trial.strategies.map((r) => score(r, config.cost));
    const chosen = scores
      .map((s, i) => (s === Math.max(...scores) ? i : -1))
      .filter((i) => i >= 0)
      .join(",");
    const current = trial.weeks[day.i].choices[config.policy];
    const btn = document.createElement("button");
    btn.dataset.near = n;
    btn.type = "button";
    btn.setAttribute("aria-pressed", String(n === config.size));
    const total = scores[config.policy];
    const heading = tr(n + "일", n + " days", n + "日");
    const decision =
      current === null ? tr("동률", "Tie", "同数") : letters[current];
    btn.innerHTML =
      "<b>" +
      heading +
      " → " +
      decision +
      "</b><small>" +
      pt(total) +
      "</small>";
    btn.onclick = () => setSize(n);
    buttons.append(btn);
    best.push(chosen);
  }
  const explain = document.createElement("b");
  explain.textContent =
    policies()[config.policy] +
    tr(
      " · 참고 일수별 선택과 연간 점수",
      " · Daily pick and annual score",
      " · 参照日数ごとの選択と年間得点",
    );
  const variability = document.createElement("span");
  const changes = new Set(best).size > 1;
  variability.textContent = changes
    ? tr(
        "참고 일수에 따라 세 이동 방식의 1위가 달라집니다.",
        "The leading mobile strategy varies with the sample size.",
        "移動する3案の首位は参照日数によって変わります。",
      )
    : tr(
        "세 이동 방식의 1위는 참고 일수를 바꿔도 같습니다.",
        "The same mobile strategy leads at all three sample sizes.",
        "3条件とも年間最高点の案は同じです。",
      );
  grid.append(explain, buttons, variability);
  nodes.push(grid);
  p(
    tr(
      "야구장과 실내체육관의 행사 기간이 이날과 겹치는지 봅니다. 당일 또는 그 뒤에 등록·수정된 자료는 제외합니다. 지난해 같은 시설에 일정이 있었는지 먼저 비교한 뒤 시기가 가까운 토요일 " +
        config.size +
        "일을 찾습니다.",
      "We look for a listing at each of two venues, excluding entries filed or changed on or after the day. Pick " +
        config.size +
        " Saturdays from the prior year with the closest listing pattern, then the closest time of year.",
      "野球場と体育館の登録期間を調べ、当日以降の登録・更新を除きます。前年のうち予定の有無が似ていて、時期も近い土曜日を" +
        config.size +
        "日選びます。",
    ),
  );
  const table = document.createElement("table");
  table.className = "samplesTable";
  const head = table.createTHead().insertRow();
  for (const name of [
    tr("전년 날짜", "Previous", "前年"),
    tr("사전 일정", "Listings", "事前登録"),
    "A",
    "B",
  ]) {
    const t = document.createElement("th");
    t.textContent = name;
    t.scope = "col";
    head.append(t);
  }
  const body = table.createTBody();
  for (const { week: w, flags: f } of record.peers) {
    const row = body.insertRow();
    for (const cell of [
      w.date.slice(5),
      flags(f),
      ...w.counts.map((v) => number(v)),
    ])
      row.insertCell().textContent = cell;
  }
  nodes.push(table);
  p(
    tr(
      "오른쪽 두 열은 작년 그날 각 역에 내린 인원입니다.",
      "The last two columns show recorded exits on each date last year.",
      "右の2列は前年の各日の降車人数です。",
    ),
  );
  for (const [k, vec] of [record.wins, record.total, record.capped].entries()) {
    const pick = record.choices[k];
    const label = pick === null ? tr("동률", "Tie", "同数") : letters[pick];
    p(
      policies()[k] +
        " · " +
        method()[k] +
        " · A " +
        number(vec[0]) +
        " / B " +
        number(vec[1]) +
        " → " +
        label,
    );
  }
  p(
    tr(
      "지난해 사례를 찾는 최근접 이웃 방식입니다. 동률이면 지난주 장소를 유지하고 첫 주에는 A에서 시작합니다. 올해의 하차 인원은 장소를 정한 뒤에만 확인합니다. 일정은 사후에 수집했으므로 그날 실제 공지 상태를 완전히 복원할 수는 없습니다.",
      "This nearest-neighbor replay keeps the last site on ties, using A for an opening tie. Choices do not use this year's exits. The calendar was retrieved later. Historic posting dates cannot reconstruct every notice as originally seen.",
      "最近傍法による再現です。同数なら先週の駅を維持し、初回の同数ではAを選びます。今年の降車人数は選択に使いません。後日取得した日程では当時の告知内容を完全には再現できません。",
    ),
  );
  $("dialogTitle").textContent = tr(
    "두 사람은 어떤 날을 참고했을까요?",
    "How the residents chose",
    "2人が参考にした日",
  );
  $("body").replaceChildren(...nodes);
  if (!$("dialog").open) $("dialog").showModal();
  $("dialog").scrollTop = 0;
}
