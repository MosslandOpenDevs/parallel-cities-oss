import { tr, number, lang, languageMenu, local, head } from "./site.js";
import {
  comparison,
  points,
  route,
  decisionFile,
  matchRecord,
  targetYears,
} from "./market-model.js";
import { schedule } from "./market-observations.js";
import {
  stations,
  letters,
  labels,
  unit,
  lead,
  amount,
  dateText,
  dialogInfo,
} from "./market-words.js";
import { plan, review, patterns, estimate } from "./market-panel.js";
import { icon, chart } from "./market-graphics.js";
import { createMarketView } from "./market-view.js";
import { ledger, calendarPanel } from "./market-notes.js";
import { itinerary, learningRoute, progress } from "./market-residents.js";
import {
  buildPolicies,
  updateScore,
  policyDay,
  samples,
} from "./market-council.js";
import { openBallot, ruleName, voteState } from "./market-vote-view.js";
import { outside } from "./market-atlas.js";

const $ = (id) => document.getElementById(id);
const all = (selector) => [...document.querySelectorAll(selector)];
const text = (id, str) => ($(id).textContent = str);
const name = (el, s) => {
  el.setAttribute("aria-label", s);
  el.title = s;
};
const buttonState = (el, yes) => el.setAttribute("aria-pressed", String(yes));
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const mobile = matchMedia("(max-width:759px)");
const state = route(location.search);
const config = learningRoute(location.search);
config.mobile = !!state.pick && config.mobile;
let run;
const vote = voteState();
let voteRule = null;
let model = comparison(state.year, state.limit);
run = itinerary(model, config.size);
let post = !!state.pick,
  index = 0,
  chosen = null,
  timer,
  view,
  mode,
  fallback = false,
  failed = false;
let hypothetical = model.before.effects[1].size;
const report = () => (state.pick ? model.after : model.before);
const dateYear = () => (state.pick ? state.year : state.year - 1);
const week = () => report().weeks[index];
const steps = () =>
  config.mobile
    ? [run.splits[0] ?? 0, run.splits.at(-1) ?? 51, 51]
    : [...report().effects.map((s) => s.example), report().pivot];
const netSeries = () => progress(model, run, config.policy, config.cost);
const entryVote =
  config.mobile && new URLSearchParams(location.search).get("vote") === "1";
const tabIds = ["usual", "peak", "change"];
let venue = null;
const message = document.createElement("div");
message.id = "focusNote";
message.hidden = true;
document.querySelector(".stage").after(message);
const pinDate = document.createElement("span");
pinDate.id = "pinDate";
$("map").after(pinDate);
const goBack = document.createElement("button");
goBack.id = "pickAnchor";
$("summary").append(goBack);
goBack.onclick = () => bring($("right"));
function bring(el) {
  const b = el.getBoundingClientRect();
  if (b.top < 0 || b.bottom > innerHeight)
    el.scrollIntoView({
      block: "start",
      behavior: motion.matches ? "instant" : "smooth",
    });
}
function bringStage() {
  const el = document.querySelector(".tools"),
    rect = el.getBoundingClientRect();
  const end = document.querySelector(".stage").getBoundingClientRect().bottom;
  if (rect.top < 0 || end > innerHeight)
    el.scrollIntoView({
      block: "start",
      behavior: motion.matches ? "instant" : "smooth",
    });
}
function sync() {
  const url = new URL(location.href);
  url.searchParams.delete("vote");
  url.searchParams.set("year", state.year);
  url.searchParams.set("limit", state.limit);
  if (state.pick) url.searchParams.set("pick", state.pick);
  else url.searchParams.delete("pick");
  for (const key of ["mode", "cost", "policy", "size"]) {
    if (config.mobile)
      url.searchParams.set(key, key === "mode" ? "roam" : config[key]);
    else url.searchParams.delete(key);
  }
  url.searchParams.set("date", week().date);
  const input = url.searchParams.get("trial");
  const via = input && input.length <= 480;
  const back = new URLSearchParams(via ? input : "");
  back.set("lang", lang);
  back.set("view", "spend");
  if (!via) {
    back.set("year", state.year);
    if (state.pick) back.set("week", index);
  }
  $("aiCost").href = "agent.html?" + back.toString();
  text("aiCost", tr("AI 지출 검증", "Agent spending", "AIの支出検証") + " →");
  document.querySelector(".mast").classList.toggle("fromAgent", Boolean(via));
  if (via) {
    $("home").href = $("goHome").href = $("aiCost").href;
    text("goHomeText", tr("지출 검증으로", "Back to spending", "支出に戻る"));
  }
  try {
    history.replaceState(history.state, "", url);
  } catch {
    /* Some file viewers forbid changing their URL. */
  }
}
function setMode(next, info = {}) {
  mode = next;
  if (info.fallback) fallback = true;
  for (const btn of all("[data-view]")) {
    buttonState(btn, btn.dataset.view === mode);
    btn.disabled = failed || !mode || (fallback && btn.dataset.view === "3d");
    if (fallback && btn.dataset.view === "3d")
      name(
        btn,
        tr(
          "3D를 지원하지 않아 2D로 표시합니다.",
          "3D unavailable. Using the flat map.",
          "3Dを使用できないため2Dで表示します。",
        ),
      );
  }
  for (const id of ["plus", "minus", "restore"])
    $(id).disabled = failed || !mode;
}
async function startMap() {
  try {
    const src = await fetch("seoul.json");
    if (!src.ok) throw Error("Map");
    const shape = await src.json();
    view = createMarketView($("map"), shape, {
      onMode: setMode,
      onSelect: (i) => {
        stop();
        chosen = chosen === i ? null : i;
        renderMap();
      },
    });
    $("loading").hidden = true;
  } catch {
    failed = true;
    setMode(null);
    $("loading").querySelector("span").hidden = true;
  }
  renderMap();
}
function renderMap() {
  const day = week();
  const values = post ? day.amount : day.counts;
  pinDate.textContent = dateText(day.date);
  const active = config.mobile
    ? run.strategies[config.policy].stops[index].pick
    : null;
  const on =
    venue === "baseball"
      ? tr("잠실야구장", "Jamsil Baseball Stadium", "蚕室野球場")
      : tr("잠실실내체육관", "Jamsil Indoor Arena", "蚕室室内体育館");
  $("map").dataset.venue = venue || "";
  if (venue) {
    pinDate.textContent = on;
    pinDate.classList.add("asVenue");
  } else {
    pinDate.classList.remove("asVenue");
  }
  view?.setVenue(venue);
  if (failed)
    $("loading").querySelector("b").textContent = tr(
      "지도 없이 수치로 표시합니다.",
      "Showing counts without the map.",
      "地図なしで数値を表示します。",
    );
  view?.update({
    lang,
    stations: stations().map((name, i) => ({
      name,
      xz: points[i],
      value: values[i],
    })),
    max: post ? state.limit : report().maxExits,
    unit: unit(post),
    selected: chosen ?? active,
    reducedMotion: motion.matches,
  });
  message.hidden = chosen === null && !failed;
  if (!message.hidden) {
    const sides = chosen === null ? [0, 1] : [chosen];
    message.replaceChildren(
      ...sides.map((i) => {
        const line = document.createElement("div");
        const title = document.createElement("b");
        title.className = i ? "b" : "a";
        title.textContent = stations()[i] + "  ";
        const v = day.amount[i],
          left = state.limit - v,
          met = Math.floor(day.counts[i] / 20) - v;
        const qty = number(day.counts[i]);
        const status =
          met > 0
            ? tr(
                " · " + amount(met) + " 부족",
                " · " + amount(met) + " short",
                " · " + amount(met) + "不足",
              )
            : tr(
                " · " + amount(left) + " 남음",
                " · " + amount(left) + " left",
                " · 残り" + amount(left),
              );
        line.append(
          title,
          tr(
            qty + "명 하차 → " + amount(v) + " 배부",
            qty + " exits → " + amount(v),
            qty + "人降車 → " + amount(v) + "配布",
          ) + status,
        );
        return line;
      }),
    );
  }
}
function draw() {
  chart(
    $("chart"),
    config.mobile && post
      ? netSeries()
      : report().weeks.map((w) => (post ? w.gap : w.counts[0] - w.counts[1])),
    index,
  );
}
function updatePlay() {
  const l = labels();
  $("play").innerHTML =
    icon(timer ? "pause" : "play") + (timer ? l.pause : l.play);
  buttonState($("play"), !!timer);
}
function stop() {
  if (timer) {
    clearInterval(timer);
    timer = null;
    updatePlay();
    sync();
  }
}
function daily() {
  const w = week();
  const a = stations();
  const change = schedule[w.date];
  text("date", dateText(w.date));
  $("week").value = index;
  const net = post && config.mobile;
  const diff = net
    ? netSeries()[index]
    : post
      ? w.gap
      : w.counts[0] - w.counts[1];
  const code = diff === 0 ? "" : diff > 0 ? "A" : "B";
  const mag = number(Math.abs(diff));
  const viewLabel = post
    ? tr("누적 배부 차이", "Card lead to date", "累計配布差")
    : tr("당일 하차 차이", "Exit gap today", "当日降車差");
  text("lineA", "▲ A · " + a[0]);
  text("lineB", "▼ B · " + a[1]);
  text("plotKey", viewLabel);
  if (net) {
    text("lineA", tr("▲ 이동식", "▲ Mobile", "▲ 移動"));
    text(
      "lineB",
      "▼ " + tr("고정 ", "Fixed ", "固定 ") + letters[report().winner ?? 0],
    );
    text("plotKey", tr("누적 점수 차이", "Running score gap", "累計点差"));
  }
  const m = net
    ? (diff > 0 ? "+" : "") + number(diff) + tr("점", " pts", "点")
    : post
      ? lead(diff)
      : diff === 0
        ? tr("동일", "Equal", "同数")
        : tr(
            code + " " + mag + "명 우세",
            code + " +" + mag + " exits",
            code + " が" + mag + "人リード",
          );
  const today = net
    ? tr("고정 대비 ", "vs fixed ", "固定との差 ")
    : post
      ? tr("누적 ", "To date ", "累計 ")
      : tr("이날 ", "Today ", "当日 ");
  const prev = index ? report().weeks[index - 1].gap : 0;
  const changeLine =
    post && !net && prev * diff < 0 ? lead(prev) + " → " + m : today + m;
  text("dayMessage", changeLine);
  if (!state.pick) ledger(w, state.limit);
  if (config.mobile) policyDay(run, config.policy, w);
  text(
    "venueText",
    change
      ? tr("행사 일정", "Listings", "催事情報")
      : tr("일정 없음", "No listing", "登録なし"),
  );
  name(
    $("calendar"),
    tr(
      "이날의 야구장·실내체육관 등록 일정",
      "Ballpark and arena listings for this day",
      "この日の野球場・体育館の登録",
    ),
  );
  const spoken = w[post ? "amount" : "counts"].map(
    (v, i) => letters[i] + " " + number(v) + " " + unit(post),
  );
  $("week").setAttribute(
    "aria-valuetext",
    [dateText(w.date), ...spoken, today + m].join(", "),
  );
  for (const b of all("[data-unit]"))
    buttonState(b, b.dataset.unit === (post ? "post" : "exits"));
  $("prev").disabled = index === 0;
  $("next").disabled = index === report().weeks.length - 1;
  for (const [k, v] of steps().entries()) {
    const btn = $(tabIds[k]);
    btn.disabled = v === null;
    buttonState(btn, v === index);
    if (v !== null) btn.title = dateText(report().weeks[v].date);
  }
  if (!timer) sync();
  draw();
  renderMap();
}
function move(i, { unit, focus, scroll = false } = {}) {
  stop();
  if (i !== index) venue = null;
  index = i;
  if (unit !== undefined) post = unit;
  if (focus !== undefined) chosen = focus;
  daily();
  if (scroll) bringStage();
}
$("prev").onclick = () => move(Math.max(0, index - 1));
$("next").onclick = () => move(Math.min(report().weeks.length - 1, index + 1));
$("week").oninput = (e) => move(Number(e.target.value));
$("week").onpointerdown = stop;
$("play").onclick = () => {
  if (timer) {
    stop();
    return;
  }
  if (index === report().weeks.length - 1) {
    index = 0;
    daily();
  }
  timer = setInterval(() => {
    venue = null;
    if (++index >= report().weeks.length - 1) stop();
    daily();
  }, 850);
  updatePlay();
};
for (const [i, id] of tabIds.entries()) {
  $(id).onclick = () =>
    move(steps()[i], {
      unit: config.mobile || (i === 2 && report().leadChange >= 0),
      focus: !config.mobile && i === 1 ? 1 : null,
    });
}
for (const b of all("[data-unit]"))
  b.onclick = () => move(index, { unit: b.dataset.unit === "post" });
for (const b of all("[data-view]"))
  b.onclick = () => view?.setMode(b.dataset.view);
$("plus").onclick = () => view?.zoom(1.18);
$("minus").onclick = () => view?.zoom(1 / 1.18);
$("restore").onclick = () => {
  chosen = null;
  venue = null;
  view?.reset();
  renderMap();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
addEventListener("pagehide", (e) => {
  stop();
  if (!e.persisted) view?.destroy();
});
motion.addEventListener("change", renderMap);
new ResizeObserver(draw).observe($("rail"));

function setCount(n) {
  hypothetical = n;
  estimate(model.before, n);
}
$("count").oninput = (e) => setCount(+e.target.value);
function records() {
  text(
    "fileCaption",
    dateYear() +
      " · " +
      tr("토요일 52일", "52 Saturdays", "土曜52日") +
      " · " +
      amount(state.limit),
  );
  text(
    "saveText",
    dateYear() + tr("년 JSON 저장", " · Save JSON", "年のJSONを保存"),
  );
}
function render() {
  const l = labels();
  head(l.title, l.task);
  for (const el of all("[data-t]")) el.textContent = l[el.dataset.t];
  for (const el of all("[data-icon]")) {
    el.innerHTML = icon(el.dataset.icon);
    name(el, l[el.id]);
  }
  name($("method"), l.method);
  name($("week"), l.week);
  $("target").replaceChildren(
    ...targetYears.map((y) => new Option(y, y, false, y === state.year)),
  );
  for (const b of all("[data-stock]")) {
    b.textContent = b.dataset.stock;
    buttonState(b, +b.dataset.stock === state.limit);
  }
  for (const id of ["home", "goHome"])
    $(id).setAttribute("href", local("earth.html"));
  $("moreSites").setAttribute("href", local("rush.html"));
  document.querySelector(".shell").dataset.step = state.pick
    ? "review"
    : "plan";
  $("review").hidden = !state.pick || config.mobile;
  $("council").hidden = !config.mobile;
  $("switchMode").hidden = !state.pick;
  $("switchMode").innerHTML = config.mobile
    ? icon("left") +
      tr("한 역에 머문 결과", "Fixed-site results", "1駅に固定した結果")
    : tr(
        "주마다 장소를 바꿔 보기",
        "Try a mobile stand",
        "毎週場所を変えてみる",
      ) + icon("right");
  document.querySelector(".shell").classList.toggle("councilOn", config.mobile);
  if (config.mobile) {
    buildPolicies(config, run, state.year, choosePolicy);
    votingButton();
  }
  $("plan").hidden = !!state.pick;
  if (state.pick)
    review(model, state.pick, (i) =>
      move(i, { unit: true, focus: null, scroll: true }),
    );
  else
    plan(model, (k) =>
      move(report().effects[k].example, {
        unit: false,
        focus: k === 1 ? 1 : null,
        scroll: true,
      }),
    );
  text("jan", tr("1월", "Jan", "1月"));
  text("mid", tr("7월", "Jul", "7月"));
  text("dec", tr("12월", "Dec", "12月"));
  text("change", report().leadChange >= 0 ? l.change : l.largest);
  if (config.mobile) {
    text("usual", tr("첫 의견 차이", "First split", "初の分岐"));
    text("peak", tr("마지막 의견 차이", "Last split", "最後の分岐"));
    text("change", tr("연말 결과", "Year end", "年末"));
  }
  $("glance").hidden = !state.pick;
  calendarPanel(report(), dateYear(), (i) =>
    move(i, { unit: false, focus: null, scroll: true }),
  );
  text(
    "pickAnchor",
    tr("두 역 중 한 곳 고르기 ↑", "Choose a station ↑", "駅を選ぶ ↑"),
  );
  patterns(model, hypothetical, setCount);
  if ($("compare").open) outside($("pairs"), model, !!state.pick);
  records();
  daily();
  updatePlay();
  setMode(mode);
}
function reset(year, limit, pick = null) {
  stop();
  Object.assign(state, { year, limit, pick });
  model = comparison(year, limit);
  run = itinerary(model, config.size);
  venue = null;
  hypothetical = model.before.effects[1].size;
  post = !!pick;
  index = pick ? report().pivot : report().effects[1].example;
  chosen = null;
  $("recordStatus").hidden = true;
  render();
}
function votingButton() {
  $("applyVote").innerHTML =
    (voteRule === null
      ? tr(
          "같은 표, 다른 선택 · 주민 투표",
          "Hold a neighborhood vote",
          "住民投票を試す",
        )
      : ruleName(voteRule) +
        tr(" 적용 중 · 바꾸기", " applied · change", "で決定 · 変更")) +
    icon("right");
}
$("applyVote").onclick = () => {
  stop();
  openBallot(vote, model, run, index, config, (pick, day, rule) => {
    choosePolicy(pick, rule);
    move(day, { unit: true, focus: null });
    if (mobile.matches) bringStage();
  });
};
function choosePolicy(k, rule = null) {
  voteRule = rule;
  votingButton();
  stop();
  chosen = null;
  config.policy = k;
  post = true;
  updateScore(config, run);
  daily();
}
function price(cost) {
  stop();
  config.cost = cost;
  updateScore(config, run);
  post = true;
  daily();
}
$("cost").oninput = (e) => price(+e.target.value);
$("costExample").onclick = () => price(20);
$("costZero").onclick = () => price(0);
$("switchMode").onclick = () => {
  stop();
  chosen = null;
  venue = null;
  config.mobile = !config.mobile;
  post = true;
  index = config.mobile ? (run.splits[0] ?? report().pivot) : report().pivot;
  render();
  const target = config.mobile ? $("councilTitle") : $("outcome");
  target.focus({ preventScroll: true });
  if (mobile.matches) bringStage();
};
$("nextSplit").onclick = () => {
  const i = run.splits.find((i) => i > index) ?? run.splits[0];
  if (i !== undefined)
    move(i, { unit: true, focus: null, scroll: mobile.matches });
};
function showPeers() {
  stop();
  samples(run, week(), model, config, (size) => {
    config.size = size;
    run = itinerary(model, size);
    chosen = null;
    venue = null;
    render();
    showPeers();
    $("dialog")
      .querySelector('[data-near="' + size + '"]')
      .focus({ preventScroll: true });
  });
}
$("samples").onclick = showPeers;
function choose(pick) {
  config.mobile = false;
  voteRule = null;
  reset(state.year, state.limit, pick);
  const dest = pick ? $("outcome") : $("opinions");
  dest.tabIndex = -1;
  dest.focus({ preventScroll: true });
  if (mobile.matches) {
    if (pick) bring($("right"));
    else bringStage();
  } else bring(document.querySelector(".board"));
}
for (const s of letters) $("site" + s).onclick = () => choose(s);
$("wait").onclick = () => choose("wait");
$("again").onclick = () => choose(null);
$("target").onchange = (e) => reset(Number(e.target.value), state.limit);
for (const b of all("[data-stock]"))
  b.onclick = () => {
    if (state.limit !== +b.dataset.stock) {
      const lastIndex = index,
        unit = post;
      reset(state.year, +b.dataset.stock, state.pick);
      index = lastIndex;
      post = unit;
      daily();
    }
  };
$("compare").ontoggle = () => {
  if ($("compare").open) outside($("pairs"), model, !!state.pick);
};
for (const [id, key] of [
  ["details", "source"],
  ["method", "method"],
  ["calendar", "calendar"],
  ["learn", "learn"],
  ["whyPeople", "why"],
]) {
  $(id).onclick = () => {
    stop();
    const { title, blocks } = dialogInfo(
      key,
      model,
      week(),
      schedule[week().date],
    );
    text("dialogTitle", title);
    $("body").replaceChildren(
      ...blocks.map(([type, content, href]) => {
        const el = document.createElement(type);
        el.textContent = content;
        if (type === "a") {
          el.href = href;
          el.target = "_blank";
          el.rel = "noreferrer";
        }
        return el;
      }),
    );
    if (key === "calendar" && view)
      for (const [i, v] of ["baseball", "arena"].entries()) {
        const btn = document.createElement("button");
        btn.className = "venueButton";
        btn.innerHTML =
          (i
            ? tr("실내체육관 위치 확인", "Locate the arena", "体育館の位置")
            : tr("야구장 위치 확인", "Locate the ballpark", "野球場の位置")) +
          icon("location");
        btn.onclick = () => {
          venue = v;
          chosen = null;
          $("dialog").close();
          view.reset();
          renderMap();
          bringStage();
        };
        const heading = $("body").querySelectorAll("h3")[i];
        heading.after(btn);
      }
    $("dialog").showModal();
    $("dialog").scrollTop = 0;
  };
}
$("close").onclick = () => $("dialog").close();
$("dialog").addEventListener("click", (e) => {
  if (e.target !== $("dialog")) return;
  const { left, right, bottom, top } = e.target.getBoundingClientRect();
  if (
    e.clientX < left ||
    e.clientX > right ||
    e.clientY < top ||
    e.clientY > bottom
  )
    e.target.close();
});
function note(line, risk = false) {
  text("recordStatus", line);
  $("recordStatus").hidden = false;
  $("recordStatus").classList.toggle("risk", risk);
}
$("save").onclick = () => {
  stop();
  const file = decisionFile(dateYear(), state.limit);
  const blob = new Blob([JSON.stringify(file)], { type: "application/json" });
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(blob);
  anchor.download = "stations-" + file.year + "-" + file.limit + ".json";
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 5000);
  note(
    tr(
      "Voting Lab의 ‘기록 열기’에서 내려받은 JSON을 선택하세요.",
      "Open the downloaded JSON in Voting Lab.",
      "保存したJSONをVoting Lab で開いてください。",
    ),
  );
};
$("openFile").onclick = () => {
  stop();
  $("import").click();
};
let importId = 0;
$("import").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  const id = ++importId;
  try {
    if (file.size > 65536) throw Error();
    const record = matchRecord(await file.arrayBuffer());
    if (id !== importId) return;
    config.mobile = false;
    const base = record.year === 2023;
    reset(base ? 2024 : record.year, record.limit, base ? null : "wait");
    note(
      tr(
        "원본 52일과 일치합니다. ",
        "All 52 dates and counts match. ",
        "52日分の記録が一致しました。",
      ) +
        record.year +
        " · " +
        amount(record.limit),
    );
  } catch {
    if (id !== importId) return;
    note(
      tr(
        "기록이 일치하지 않습니다. 수정하지 않은 52일치 역별 집계 JSON을 선택하세요.",
        "This file does not match the 52 dates and station counts. Open an unedited station JSON.",
        "元の記録と一致しません。変更していない駅別の52日分のJSONを選んでください。",
      ),
      true,
    );
  }
};
languageMenu($("language"), () => {
  stop();
  $("recordStatus").hidden = true;
  render();
});
index = state.date
  ? report().weeks.findIndex((w) => w.date === state.date)
  : config.mobile
    ? (run.splits[0] ?? report().pivot)
    : state.pick
      ? report().pivot
      : report().effects[1].example;
render();
startMap();
if (entryVote) $("applyVote").click();
