import { poolTitle, showPool } from "./agent-pool-view.js";
import { showRestart } from "./agent-restart-view.js";
import { recount } from "./agent-recount.js";
import { lang, head, languageMenu, number, tr } from "./site.js";
import {
  defaults,
  permitted,
  modes,
  replay,
  receipt,
  verify,
  costs,
  holdout,
  referenceDays,
  hindsight,
  omissions,
  bounds,
} from "./agent-model.js";
import { faults } from "./agent-gate.js";
import { t } from "./agent-words.js";
import { icon, scene, graph, signed, pt, when, label } from "./agent-art.js";
import { showRecord } from "./agent-trust.js";
import { guide, reasoning } from "./agent-notes.js";

const $ = (id) => document.getElementById(id);
const all = (selector) => document.querySelectorAll(selector);
const set = (id, value) => {
  $(id).textContent = value;
};
const opts = (id, keys, value, format = t) => {
  $(id).replaceChildren(
    ...keys.map((k) => new Option(format(k), k, false, k === value)),
  );
};
const int = (v, max) =>
  typeof v === "string" && /^(0|[1-9]\d{0,3})$/.test(v) && Number(v) <= max
    ? Number(v)
    : null;
const params = new URLSearchParams(location.search);
const get = (k) => (params.getAll(k).length === 1 ? params.get(k) : null);
const view = get("view") === "trust" ? "trust" : "spend";
let policy = { ...defaults },
  report = {
    weeks: [4, 13, 26].includes(int(get("weeks"), 52)) ? +get("weeks") : 52,
    domain: get("domain") === "robot" ? "robot" : "city",
    omit: int(get("omit"), 100) ?? 40,
    width: [100, 200].includes(int(get("width"), 200)) ? +get("width") : 0,
    force:
      (int(get("force"), 32) ?? 0) % 4 === 0 ? (int(get("force"), 32) ?? 0) : 0,
    defer: get("defer") === "1",
  };
for (const k of Object.keys(policy)) {
  const v = typeof defaults[k] === "number" ? int(get(k), 2025) : get(k);
  if (permitted(k, v)) policy[k] = v;
}
let week = int(get("week"), 51) ?? policy.at;
let axis = get("axis") === "swing" ? "swing" : "cumulative";
let dark =
  get("theme") === "dark" ||
  (get("theme") !== "light" &&
    matchMedia("(prefers-color-scheme: dark)").matches);
let result,
  loop = null,
  lastFile = 0;

function target(page) {
  const url = new URLSearchParams({
    view: page,
    lang,
    theme: dark ? "dark" : "light",
    week,
    axis,
  });
  for (const k of Object.keys(defaults))
    if (policy[k] !== defaults[k]) url.set(k, policy[k]);
  if (page === "trust")
    for (const k of Object.keys(report))
      url.set(k, k === "defer" ? Number(report[k]) : report[k]);
  return "agent.html?" + url;
}
function links() {
  $("trust").href = $("reportLink").href = target("trust");
  $("spend").href = target("spend");
  const current = target(view);
  const url = new URL(location.href);
  url.search = current.slice(current.indexOf("?"));
  try {
    if (location.href !== url.href) history.replaceState(null, "", url);
  } catch {
    /* local file */
  }
  $("goBack").href = $("home").href = "earth.html?lang=" + lang;
  const travel = "&theme=" + (dark ? "dark" : "light");
  $("reserve").href = $("booking").href =
    "reservation.html?lang=" + lang + travel;
  $("mocLab").href="moc.html?lang="+lang+travel;
  $("mocLab").textContent=tr("모의 MOC 결제","Simulated MOC","MOC模擬決済");
  $("delivery").href = "reservation.html?case=delivery&lang=" + lang + travel;
}

function money(id, v, unit = false) {
  set(id, unit ? pt(v, true) : signed(v));
  $(id).classList.toggle("good", v > 0);
  $(id).classList.toggle("bad", v < 0);
}
function theme() {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  $("theme").innerHTML = icon(dark ? "sun" : "moon");
  $("theme").title = t(dark ? "light" : "dark");
  $("theme").setAttribute("aria-label", $("theme").title);
}
function language() {
  $("shared").textContent = poolTitle() + " ›";
  for (const x of all("[data-t]")) x.textContent = t(x.dataset.t);
  for (const x of all("[data-icon]")) x.innerHTML = icon(x.dataset.icon);
  for (const x of all("[data-label]")) {
    x.title = t(x.dataset.label);
    x.setAttribute("aria-label", x.title);
  }
  $("tabs").setAttribute(
    "aria-label",
    tr("실험 선택", "Experiment", "実験を選択"),
  );
  $("years").setAttribute("aria-label", t("year"));
  $("domains").setAttribute("aria-label", tr("비교 과제", "Task", "課題"));
  $("purchase").hidden = view !== "spend";
  $("reputation").hidden = view !== "trust";
  $(view).setAttribute("aria-current", "page");
  opts("mode", modes, policy.mode);
  opts("fault", faults, policy.fault);
  $("weeks").setAttribute(
    "aria-label",
    tr("평가 기간", "Reporting window", "集計期間"),
  );
  opts("weeks", [52, 26, 13, 4], report.weeks, (v) =>
    tr(`마지막 ${v}주`, `Final ${v} weeks`, `最後の${v}週`),
  );
  opts("width", [0, 100, 200], report.width, (v) => (v ? v + " ms" : t("any")));
  opts("force", [0, 4, 8, 12, 16, 20, 24, 28, 32], report.force, (v) =>
    v ? v + " N·s" : t("any"),
  );
  set(
    "tag",
    view === "spend"
      ? t("tag")
      : tr("과제별 실적 검증", "Evidence by task", "課題別の実績検証"),
  );
  set("question", t(view === "spend" ? "question" : "trustTitle"));
  $("explain").innerHTML = guide(view);
  theme();
  refresh();
}

function refresh() {
  links();
  $("proof").replaceChildren();
  lastFile++;
  for (const b of all("[data-year]"))
    b.setAttribute("aria-pressed", +b.dataset.year === policy.year);
  $("years").hidden = view === "trust" && report.domain === "robot";
  set(
    "story",
    t(
      view === "spend"
        ? "story"
        : report.domain === "city"
          ? "trustCity"
          : "trustRobot",
    ),
  );
  head($("question").textContent, $("story").textContent);
  if (view === "trust") {
    showRecord(policy, report, target("spend"));
    return;
  }
  result = replay(policy);
  const r = result;
  $("mode").value = policy.mode;
  $("price").value = policy.price;
  $("price").setAttribute("aria-valuetext", pt(policy.price));
  $("less").disabled = policy.price === 0;
  $("more").disabled = policy.price === 20;
  set("charge", pt(policy.price));
  set("one", t(policy.price === 1 ? "regular" : "cheaper"));
  set("conditions", t("threshold"));
  money("net", r.delta, true);
  money("benefit", r.given - r.base);
  money("cost", -r.spend);
  money("deltaMove", (r.refMoves - r.switches) * policy.move);
  const { perCall, unchanged } = costs(policy);
  const b =
    perCall === null || !unchanged
      ? tr(
          `일정 확인 ${r.seen}회`,
          `${r.seen} listings used`,
          `照会結果を${r.seen}回使用`,
        )
      : perCall < 0
        ? tr(
            "무료로 조회해도 손해",
            "Even a free lookup loses",
            "無料で調べても損失",
          )
        : tr("조회당 손익분기점", "Break-even per lookup", "1回の損益分岐点") +
          " " +
          number(perCall, 2) +
          tr("점", " pt", "点");
  set("breakeven", b);
  set(
    "scoreline",
    tr(
      `무료 ${number(r.base)}장 → AI ${number(r.given)}장 · 역 선택이 달랐던 날 ${r.changed}일`,
      `Free ${number(r.base)} cards · Agent ${number(r.given)} · ${r.changed} different picks`,
      `無料 ${number(r.base)}枚 → AI ${number(r.given)}枚 · 選択が違う日 ${r.changed}日`,
    ),
  );
  const checked = recount(policy, r);
  const missed = checked.filter((d) => d.wrong && d.cost > 0).length;
  $("receiptInfo").innerHTML =
    `<div>${icon("check")}${tr(`하차 기록으로 다시 계산한 ${checked.length}주 일치`, `${checked.length} weeks cross-checked against raw counts`, `元の降車記録から${checked.length}週を再計算し一致`)}</div>
  <p>${tr(`비용이 발생했는데 더 적게 나눠 준 역을 고른 날은 ${missed}일입니다.`, `On ${missed} days the agent paid and chose the lower-yield site.`, `費用がかかり、配布枚数が少ない駅を選んだ日は${missed}日です。`)}</p>`;
  set("budget", pt(policy.cap));
  const segment = (value, col) =>
    `<i style="--w:${policy.cap ? (value / policy.cap) * 100 : 0}%;--col:var(--${col})"></i>`;
  $("balance").innerHTML =
    segment(r.charged, "accent") + segment(r.held, "amber");
  set("paid", pt(r.charged));
  set("held", pt(r.held));
  set("left", pt(r.available));
  set(
    "counts",
    tr(
      `조회 결과 사용 ${r.seen}회 · 건너뜀 ${policy.mode === "off" ? 52 : r.skips}회 · 이용 불가 ${r.refused}회`,
      `Used ${r.seen} · Skipped ${policy.mode === "off" ? 52 : r.skips} · Unavailable ${r.refused}`,
      `利用 ${r.seen}回 · 見送り ${policy.mode === "off" ? 52 : r.skips}回 · 利用不可 ${r.refused}回`,
    ),
  );
  const cv = holdout(policy);
  const { mode, train, test } = cv.best;
  set(
    "validation",
    tr(
      `2024년 결과만 보고 ‘${t(mode)}’ 방식을 골랐다면, 연도별 점수 차이는 2024년 ${pt(train, true)}, 2025년 ${pt(test, true)}입니다.`,
      `The top rule in 2024, “${t(mode)}”, scored ${pt(train, true)} that year and ${pt(test, true)} in 2025.`,
      `2024年の最上位「${t(mode)}」は同年${pt(train, true)}、2025年は${pt(test, true)}でした。`,
    ),
  );
  $("matrix").innerHTML =
    `<div><span>${t("when")}</span><span>2024</span><span>2025</span></div>` +
    cv.results
      .map(
        (
          row,
        ) => `<button data-rule="${row.mode}" aria-pressed="${row.mode === policy.mode}">
    <span>${t(row.mode)}</span>${[row.train, row.test].map((v) => `<span class="${v > 0 ? "good" : v < 0 ? "bad" : ""}">${signed(v)}</span>`).join("")}</button>`,
      )
      .join("");
  const best = (direction) =>
    r.day.reduce((a, b) =>
      a.swing * direction >= b.swing * direction ? a : b,
    );
  $("worst").disabled = best(-1).swing >= 0;
  $("best").disabled = best(1).swing <= 0;
  $("worst").onclick = () => jump(best(-1).i);
  $("best").onclick = () => jump(best(1).i);
  dateView();
}

function redraw() {
  if (!result || view !== "spend") return;
  const { clientWidth: w, clientHeight: h } = $("canvas");
  if (w && h) $("canvas").innerHTML = graph(result.day, week, axis, w, h);
}
function playLabel() {
  const key = loop ? "pause" : "play";
  $("play").innerHTML = icon(key) + `<span>${t(key)}</span>`;
  $("play").setAttribute("aria-label", t(key));
}
function dateView() {
  const r = result.day[week],
    date = when(r.d);
  set("date", date + " · " + tr("토요일", "Saturday", "土曜日"));
  money("swing", r.swing, true);
  const sceneNode = $("stations");
  if (sceneNode.dataset.stamp !== lang + r.loc) {
    sceneNode.innerHTML = scene(r);
    sceneNode.dataset.stamp = lang + r.loc;
  }
  $("rows").innerHTML = [
    [r.ref, "free"],
    [r.loc, "agent"],
  ]
    .map(([idx, key]) => {
      const amt = r.amt[idx];
      return `<div class="pick ${key}">
      <span>${t(key)}</span>
      <b>${label(idx)}</b>
      <i><i style="width:${amt * 0.4}%"></i></i>
      <strong>${number(amt) + tr("장", " cards", "枚")}</strong></div>`;
    })
    .join("");
  const signal = t(["neither", "baseball", "arena", "both"][r.m] ?? "neither");
  const insight = r.ok
    ? tr(
        `${signal} · 조회 비용 ${pt(r.value)}`,
        `${signal} · Cost ${pt(r.value)}`,
        `${signal} · 費用 ${pt(r.value)}`,
      )
    : t(r.state) +
      " · " +
      tr("일정 없이 결정", "No listing used", "情報なしで判断");
  set("decision", insight);
  const issue = r.ok && omissions(r.d).length > 0;
  set(
    "signalInfo",
    issue
      ? tr(
          "사후 수정된 일정은 제외했습니다.",
          "Later edits are excluded.",
          "後日の更新は除外しました。",
        )
      : r.ref === r.loc
        ? tr(
            "두 방식이 같은 역을 골랐습니다.",
            "Both chose the same station.",
            "どちらも同じ駅を選択。",
          )
        : tr(
            `엽서 ${signed(r.diff)}장 · 이동비 차이 ${pt((+r.refMove - Number(r.move)) * policy.move, true)}`,
            `Cards ${signed(r.diff)} · Move savings ${pt((+r.refMove - Number(r.move)) * policy.move, true)}`,
            `配布 ${signed(r.diff)}枚 · 移動費節約 ${pt((+r.refMove - Number(r.move)) * policy.move, true)}`,
          ),
  );
  $("why").querySelector("span").textContent = issue
    ? tr("뒤늦게 바뀐 일정 보기", "Inspect edited listing", "後日の変更を見る")
    : t("why");
  $("map").href =
    `market.html?lang=${lang}&year=${policy.year}&date=${r.d}&pick=wait&trial=${encodeURIComponent(target("spend").split("?")[1])}`;
  $("seek").value = week;
  $("seek").setAttribute("aria-valuetext", date + " " + pt(r[axis], true));
  $("prev").disabled = week === 0;
  $("next").disabled = week === 51;
  playLabel();
  for (const b of all("[data-axis]"))
    b.setAttribute("aria-pressed", b.dataset.axis === axis);
  redraw();
  const trail = result.events.filter((e) => e.id === r.d);
  const track = trail.length ? trail.map((x) => x.code) : [r.state];
  const test = policy.fault !== "none" && policy.at !== week;
  $("fault").value = test ? "none" : policy.fault;
  set("faultTitle", date + " · " + tr("처리 조건", "Request", "処理条件"));
  $("path").innerHTML = track
    .map(
      (code) =>
        `<b class="${code === "settled" ? "good" : code === "held" ? "" : code === "duplicate" ? "violet" : "muted"}">${t(code === "held" ? "heldStep" : code)}</b>`,
    )
    .join(icon("right"));
  let note = "";
  if (test) {
    note = `<button class="text" id="activeTest">${when(result.day[policy.at].d)} · ${t(policy.fault)} ${icon("right")}</button> `;
  }
  $("caseNote").innerHTML = note + reasoning(r, policy);
  if (test) $("activeTest").onclick = () => jump(policy.at);
  if (!loop) set("live", date + ", " + insight + ", " + pt(r.swing, true));
}

function stop() {
  if (loop) {
    clearInterval(loop);
    loop = null;
    playLabel();
    links();
  }
}
function jump(i) {
  stop();
  week = i;
  dateView();
  links();
}
function change(delta) {
  stop();
  Object.assign(policy, delta);
  refresh();
  if (view === "spend") set("live", t("net") + " " + pt(result.delta, true));
}
function clearLab() {
  const url = new URL(location.href);
  if (url.searchParams.get("lab") !== "restart") return;
  url.searchParams.delete("lab");
  url.searchParams.delete("budgetLimit");
  try {
    history.replaceState(null, "", url);
  } catch {}
}
$("dialog").addEventListener("close", clearLab);
function dialog(title, body) {
  clearLab();
  stop();
  set("dialogTitle", title);
  $("content").innerHTML = body;
  if (!$("dialog").open) $("dialog").showModal();
  else $("close").focus({ preventScroll: true });
  $("dialog").scrollTop = 0;
}
function terms() {
  const ranges = ["cap", "limit", "end", "move"];
  const choices = [
    ["rule", [0, 1, 2], (k) => t(["wins", "exits", "capped"][k])],
    ["k", [5, 7, 9], (v) => String(v)],
  ];
  dialog(
    t("threshold"),
    `<form id="rules"><div class="inputs">` +
      ranges
        .map(
          (k) =>
            `<label><span>${t(k === "cap" ? "budget" : k)} · 0–${bounds[k]}</span><input id="i-${k}" type="number" min="0" max="${bounds[k]}" step="1" required inputmode="numeric" value="${policy[k]}"></label>`,
        )
        .join("") +
      choices
        .map(
          ([k]) =>
            `<label><span>${t(k)}</span><select id="i-${k}"></select></label>`,
        )
        .join("") +
      `</div><p>${tr("한도를 넘거나 위임이 끝나면 그날은 무료로 결정합니다. 0주로 설정하면 한 번도 조회하지 않습니다.", "If a limit is exceeded or permission expires, the agent uses the free rule. Zero weeks disables all lookups.", "上限を超えた場合や期限が過ぎた場合は無料で決めます。0週にすると照会しません。")}</p>
  <div class="inline"><button type="button" id="cancel" class="outline">${t("cancel")}</button>
  <button class="filled" type="submit" id="apply">${t("apply")}</button></div></form>`,
  );
  for (const [k, list, fmt] of choices) opts("i-" + k, list, policy[k], fmt);
  $("cancel").onclick = () => $("dialog").close();
  $("rules").onsubmit = (e) => {
    e.preventDefault();
    const patch = {};
    for (const k of [...ranges, "rule", "k"]) {
      const v = +$("i-" + k).value;
      if (!permitted(k, v)) return;
      patch[k] = v;
    }
    $("dialog").close();
    change(patch);
  };
}
function explainDay() {
  const r = result.day[week];
  const card = (m, key) => {
    const { dates, values, choice } = referenceDays(policy, week, m);
    const target = key === "free" ? r.ref : r.loc;
    return `<section class="peers"><div class="inline"><h3>${t(key)}</h3><b>${label(target)}</b></div>
      <p>${t(["wins", "exits", "capped"][policy.rule])}</p>
      <div class="inline"><span>A · ${number(values[0])}</span><span>B · ${number(values[1])}</span></div>
      <p class="note">${choice === null ? tr("동점이면 전주 역을 유지하고 첫 주에는 A를 고릅니다.", "Ties keep the previous site, or A on week one.", "同点なら前週の駅、初回ならAを選択。") + " " : ""}
      ${dates.map(when).join(" · ")}</p></section>`;
  };
  const alt = hindsight(policy, week);
  let pane = `<p>${tr("직전 해의 비슷한 토요일을 비교했습니다. 그날의 하차 인원은 결정한 뒤에만 사용합니다.", "Only previous-year Saturdays inform the choice. The day's exits are for scoring only.", "前年の条件が近い土曜と比較しました。当日の降車人数は採点のみに使います。")}</p>`;
  pane += card(null, "free") + card(r.m, "agent");
  const prediction = number(r.estimate / 13, 2);
  pane += `<h3>${tr("조회 전 예상 이득", "Before buying", "照会前の予想効果")}</h3>
  <p>${tr(
    `작년의 비슷한 13주에서 조회로 얻은 차이는 주당 평균 ${prediction}점입니다. 조회료를 빼기 전 추정치이며, 예상 이득을 기준으로 정할 때만 씁니다.`,
    `Across 13 nearby weeks last year, the estimated gain was ${prediction} points per week before fees. Only the expected-gain rule uses it.`,
    `前年の近い13週では、照会料金を引く前の差は週平均${prediction}点でした。予想効果で判断するときのみ使います。`,
  )}</p>
  <h3>${tr("결정 뒤 확인한 하차 인원", "Exits checked after the choice", "決定後に確認した降車人数")}</h3>
  <p>A · ${label(0)} ${number(r.counts[0])} → ${r.amt[0]}<br>B · ${label(1)} ${number(r.counts[1])} → ${r.amt[1]}</p>
  <p>${tr("하차 20명당 엽서 한 장, 하루 250장까지입니다.", "One card per 20 exits, up to 250 per day.", "降車20人につき1枚、1日250枚までです。")}</p>
  <div class="peers formula">${signed(r.diff)} − ${r.value} + (${signed((+r.refMove - Number(r.move)) * policy.move)}) = <b>${pt(r.swing, true)}</b><br>
  ${tr("엽서 차이 − 조회 비용 + 이동비 절감", "Extra cards − fee + move savings", "配布枚数の差 − 照会費用 + 移動費の節約")}</div>`;
  if (alt) {
    const entry = alt.late
      .map((x) => t(x.venue ? "arena" : "baseball") + " " + x.updated)
      .join(", ");
    pane =
      `<section class="peers timing"><h3>${tr("사후 기록을 넣으면?", "What if we used later records?", "後日の記録を使ったら？")}</h3><p>${entry}</p>
    <p>${tr(
      `당일 이후 수정된 기록이라 제외했습니다. 이 날에만 포함하면 ${label(alt.loc)}을 선택하고 연간 차이는 ${pt(alt.delta, true)}입니다. 이 가정은 검증 기록에 넣지 않습니다.`,
      `We excluded listings edited on or after this date. Including them just this once picks ${label(alt.loc)}, for ${pt(alt.delta, true)} over the year. The record excludes this what-if.`,
      `当日以降に更新されたため除外しました。この日だけ含めると${label(alt.loc)}を選び、年間差は${pt(alt.delta, true)}です。検証記録には含めません。`,
    )}</p><div class="inline"><b>${pt(result.delta, true)}</b><span>→</span><b>${pt(alt.delta, true)}</b></div></section>` +
      pane;
  }
  dialog(when(r.d) + " · " + t("why"), pane);
}
function journal() {
  dialog(
    t("journal"),
    `<table><thead><tr>${["date", "reason", "paid", "left"].map((k) => `<th>${t(k)}</th>`).join("")}</tr></thead><tbody>` +
      result.day
        .map(
          (r) =>
            `<tr ${r.i === week ? 'class="picked"' : ""}><td><button class="text" data-day="${r.i}">${when(r.d)}</button></td><td>${t(r.state)}</td><td>${r.value}</td><td>${r.left}</td></tr>`,
        )
        .join("") +
      "</tbody></table>",
  );
  for (const b of all("[data-day]"))
    b.onclick = () => {
      $("dialog").close();
      jump(+b.dataset.day);
      $("why").focus({ preventScroll: true });
      $("stations").scrollIntoView({ block: "nearest" });
    };
}

function inspect(payload, practice = false) {
  const check = verify(payload),
    box = $("proof");
  box.className = check.ok ? "good" : practice ? "violet" : "bad";
  if (check.ok) {
    const rerun = replay(check.policy);
    set(
      "proof",
      tr(
        `${check.policy.year}년 52주 일치 · 연간 차이 ${pt(rerun.delta, true)}`,
        `All 52 weeks match · ${check.policy.year} · ${pt(rerun.delta, true)}`,
        `${check.policy.year}年の52週が一致 · 年間差 ${pt(rerun.delta, true)}`,
      ),
    );
    const open = document.createElement("button");
    open.className = "text";
    open.id = "inspect";
    open.textContent = t("inspect");
    open.onclick = () => {
      policy = { ...check.policy };
      week = policy.at;
      change({});
      $("price").focus();
    };
    box.append(open);
    return;
  }
  const hint =
    check.index >= 0
      ? tr(
          `${check.index + 1}주차의 기록이 다릅니다.`,
          `Week ${check.index + 1} differs.`,
          `第${check.index + 1}週が一致しません。`,
        )
      : check.code === "mismatch"
        ? tr(
            "다시 계산한 결과와 다릅니다.",
            "Record differs from replay.",
            "再計算と一致しません。",
          )
        : tr(
            "이 실험의 JSON 파일을 선택하세요. 최대 128KB입니다.",
            "Choose a JSON record from this experiment, up to 128 KiB.",
            "この実験のJSON記録を選択してください。128 KBまでです。",
          );
  set(
    "proof",
    (practice
      ? tr(
          "1주차의 금액을 1점 늘렸습니다. ",
          "We added 1 pt to the first charge. ",
          "第1週の金額を1点増やしました。",
        )
      : "") + hint,
  );
}

$("prev").onclick = () => jump(Math.max(0, week - 1));
$("next").onclick = () => jump(Math.min(51, week + 1));
$("seek").oninput = (e) => jump(+e.target.value);
$("seek").onkeydown = (e) => {
  if (e.key === " ") {
    e.preventDefault();
    $("play").click();
  }
};
$("play").onclick = () => {
  if (loop) {
    stop();
    return;
  }
  if (week === 51) week = 0;
  loop = setInterval(() => {
    week++;
    if (week === 51) stop();
    dateView();
  }, 1250);
  dateView();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
window.addEventListener("pagehide", stop);
$("theme").onclick = () => {
  dark = !dark;
  theme();
  links();
};
$("reset").onclick = () => {
  policy = { ...defaults };
  axis = "cumulative";
  week = defaults.at;
  report = {
    domain: report.domain,
    weeks: 52,
    omit: 40,
    defer: false,
    width: 0,
    force: 0,
  };
  change({});
};
for (const b of all("[data-axis]"))
  b.onclick = () => {
    axis = b.dataset.axis;
    jump(week);
  };
for (const b of all("[data-year]"))
  b.onclick = () => change({ year: +b.dataset.year });
$("mode").onchange = (e) => change({ mode: e.target.value });
$("matrix").onclick = (e) => {
  const target = e.target.closest("[data-rule]");
  if (target) {
    change({ mode: target.dataset.rule, fault: "none" });
    document
      .querySelector(`[data-rule="${policy.mode}"]`)
      .focus({ preventScroll: true });
  }
};
$("price").oninput = (e) => change({ price: +e.target.value });
$("less").onclick = () => change({ price: Math.max(0, policy.price - 1) });
$("more").onclick = () => change({ price: Math.min(20, policy.price + 1) });
$("one").onclick = () => change({ price: policy.price === 1 ? 4 : 1 });
$("terms").onclick = terms;
$("why").onclick = explainDay;
$("journal").onclick = journal;
$("fault").onchange = (e) => change({ fault: e.target.value, at: week });
$("close").onclick = () => $("dialog").close();
$("save").onclick = () => {
  const payload = JSON.stringify(receipt(policy));
  const url = URL.createObjectURL(
    new Blob([payload], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "agent-" + policy.year + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
};
$("tamper").onclick = () => {
  lastFile++;
  const copy = receipt(policy);
  copy.result.day[0].value++;
  inspect(JSON.stringify(copy), true);
};
$("load").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  e.target.value = "";
  const id = ++lastFile;
  let text = "";
  if (file.size <= 131072) {
    try {
      text = await file.text();
    } catch {
      /*unreadable*/
    }
  }
  if (id === lastFile) inspect(text);
};
for (const b of all("[data-domain]"))
  b.onclick = () => {
    report.domain = b.dataset.domain;
    refresh();
  };
$("omit").oninput = (e) => {
  report.omit = +e.target.value;
  refresh();
};
$("showAll").onclick = () => {
  report.omit = 0;
  refresh();
};
$("perfect").onclick = () => {
  report.omit = 100;
  refresh();
};
$("defer").onchange = (e) => {
  report.defer = e.target.checked;
  refresh();
};
for (const k of ["width", "force", "weeks"])
  $(k).onchange = (e) => {
    report[k] = +e.target.value;
    refresh();
  };
new ResizeObserver(redraw).observe($("canvas"));
languageMenu($("language"), () => {
  stop();
  language();
});
$("shared").onclick = () => showPool(dialog);
language();
if (view === "spend" && get("lab") === "shared") {
  showPool(dialog, { cap: int(get("poolCap"), 10), first: get("poolFirst") });
}

if (view === "spend" && get("lab") === "restart")
  showRestart(dialog, () => showPool(dialog), int(get("budgetLimit"), 7));
