import { tr, number } from "./site.js";
import { people, stations, amount, dateText } from "./market-words.js";
import { portrait, icon } from "./market-graphics.js";
import { sampleVote, readVote, voteResult } from "./market-ballot.js";
import { score } from "./market-residents.js";

const $ = (id) => document.getElementById(id);
const create = (tag, word, cls) => {
  const node = document.createElement(tag);
  if (word !== undefined) node.textContent = word;
  if (cls) node.className = cls;
  return node;
};
const rules = () =>
  tr(
    ["1인 1표", "구역당 1표"],
    ["One per person", "One per district"],
    ["1人1票", "1地区1票"],
  );
export function openBallot(record, model, run, index, config, onApply) {
  const sheet = $("dialog"),
    body = $("body");
  body.replaceChildren();
  $("dialogTitle").textContent = tr(
    "누구의 제안을 따를까요?",
    "Whose plan should we follow?",
    "どちらの案で出店する？",
  );
  const title = create(
    "p",
    tr(
      "가상의 주민 투표입니다. 같은 표를 개인별 또는 구역별로 세어, 선정된 사람의 방식으로 1년간 장소를 정합니다.",
      "These votes are fictional. Count people or districts. The winner’s rule picks the stand for each Saturday.",
      "架空の投票です。人数または地区で票を集計し、選んだ人の案で毎週の出店場所を決めます。",
    ),
  );
  const identities = create("div", undefined, "identities");
  for (const [k, v] of people().entries()) {
    const block = create("span");
    block.innerHTML = portrait(k) + "<b>" + "AB"[k] + " · " + v.name + "</b>";
    identities.append(block);
  }
  const hint = create(
    "p",
    tr(
      "A표는 민아의 방식에, B표는 준의 방식에 주는 표입니다. 역을 직접 고르는 투표와는 다릅니다.",
      "The votes back Mina’s rule (A) or Jun’s rule (B). The station each person selects can change by week.",
      "A票はミナの案、B票はジュンの案です。選ぶ駅は週ごとに変わります。",
    ),
  );
  const totals = create("div", undefined, "choices");
  const preview = create("div", undefined, "ballotPreview");
  const tools = create("div", undefined, "adjust");
  const load = create(
    "button",
    tr("투표 파일 열기", "Open vote JSON", "投票JSONを開く"),
  );
  load.id = "openVote";
  const save = create(
    "button",
    tr("투표 파일 저장", "Save vote JSON", "投票JSONを保存"),
  );
  save.id = "saveVote";
  const reset = create("button", tr("예시 복원", "Use sample", "例に戻す"));
  const file = create("input");
  file.type = "file";
  file.accept = ".json,application/json";
  file.hidden = true;
  file.id = "voteFile";
  const error = create("p");
  error.setAttribute("role", "alert");
  const note = create(
    "p",
    tr(
      "Voting Lab에서 구역별 표를 바꾸고 저장한 JSON을 열 수 있습니다. 동률인 구역은 빼고, 전체가 동률이면 선택을 보류합니다.",
      "Edit the ballot example in Voting Lab and reopen the saved JSON here. Tied districts give no vote. A tied count makes no decision.",
      "Voting Lab で地区の票を変更して保存したJSONを開けます。地区の同数は除外し、全体が同数なら保留します。",
    ),
  );
  const grid = create("div", undefined, "ballotTable");
  const example = create("p");
  example.className = "exampleTitle";
  const meta = create("p");
  meta.className = "hint";
  let active = record.value,
    serial = 0;
  function show() {
    const { choices, totals: all, wins } = voteResult(active);
    const day = run.weeks[index].split
      ? index
      : (run.splits.find((i) => i >= index) ?? run.splits[0] ?? index);
    const w = model.after.weeks[day];
    const names = people().map((person) => person.name);
    example.textContent =
      tr("이번 자료 · ", "Votes · ", "集計 · ") +
      (active === record.sample
        ? tr("예시", "Example", "サンプル")
        : tr("불러온 파일", "Imported", "読込済み")) +
      " · " +
      number(all[0] + all[1]) +
      tr("표", " votes", "票");
    const table = create("table", undefined, "samplesTable");
    const header = table.createTHead().insertRow();
    for (const name of [
      tr("구역", "District", "地区"),
      ...names,
      tr("구역 승자", "District pick", "地区の勝者"),
    ]) {
      const cell = create("th", name);
      cell.scope = "col";
      header.append(cell);
    }
    const tbody = table.createTBody();
    for (const [id, a, b] of active.rows) {
      const row = tbody.insertRow();
      for (const value of [
        id,
        number(a),
        number(b),
        a === b ? "—" : names[a > b ? 0 : 1],
      ])
        row.insertCell().textContent = value;
    }
    grid.replaceChildren(table);
    const buttons = [];
    for (const [i, count] of [all, wins].entries()) {
      const proposal = choices[i],
        rule = rules()[i];
      const b = create("button");
      b.dataset.rule = String(i);
      const label = create("span", rule);
      const winner = create(
        "b",
        number(count[0]) +
          " : " +
          number(count[1]) +
          " · " +
          (proposal === null ? tr("동률", "Tie", "同数") : names[proposal]),
      );
      b.append(label, winner);
      if (proposal !== null) {
        const strat = run.strategies[proposal];
        const stop = strat.stops[day].pick;
        const out = create(
          "span",
          stations()[stop] + " · " + amount(w.amount[stop]),
        );
        const net = create(
          "small",
          tr("연간 ", "Annual ", "年間 ") +
            number(score(strat, config.cost)) +
            tr("점", " pts", "点"),
        );
        const apply = create(
          "b",
          tr("지도에 적용", "Apply to map", "地図に反映"),
          "apply",
        );
        apply.insertAdjacentHTML("beforeend", icon("right"));
        b.append(out, net, apply);
        b.onclick = () => {
          sheet.close();
          record.value = active;
          onApply(proposal, day, i);
        };
      } else b.disabled = true;
      buttons.push(b);
    }
    preview.textContent =
      dateText(w.date) +
      " · " +
      tr("선정 방식별 결과", "Outcome under each rule", "投票方式ごとの結果");
    totals.replaceChildren(...buttons);
    meta.textContent = tr(
      "장소를 바꿀 때마다 " + config.cost + "점 차감",
      "Cost of each move · " + config.cost + " pts",
      "移動1回に付き" + config.cost + "点を差し引きます",
    );
  }
  load.onclick = () => file.click();
  file.onchange = async () => {
    const f = file.files[0];
    file.value = "";
    if (!f) return;
    const n = ++serial;
    try {
      if (f.size > 65536) throw Error();
      const value = readVote(await f.arrayBuffer());
      if (n !== serial || !sheet.open) return;
      active = value;
      error.textContent = "";
      show();
    } catch {
      if (n === serial)
        error.textContent = tr(
          "잘못된 파일입니다. 구역별 투표 JSON을 확인하세요.",
          "Choose a valid district ballot JSON.",
          "地区別投票のJSONを確認してください。",
        );
    }
  };
  save.onclick = () => {
    const a = create("a");
    a.download = "council-ballots.json";
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(active)], { type: "application/json" }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  };
  reset.onclick = () => {
    serial++;
    active = record.sample;
    error.textContent = "";
    show();
  };
  tools.append(load, save, reset, file);
  body.append(
    title,
    identities,
    hint,
    example,
    grid,
    preview,
    totals,
    meta,
    tools,
    error,
    note,
  );
  show();
  sheet.showModal();
  sheet.scrollTop = 0;
}
export function voteState() {
  const sample = sampleVote();
  return { sample, value: sample };
}
export const ruleName = (i) => rules()[i];
