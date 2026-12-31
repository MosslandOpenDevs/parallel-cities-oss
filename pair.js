import {
  $,
  put,
  t,
  lang,
  chrome,
  announce,
  pressed,
  dark,
  motion,
  address,
  args,
  saveFile,
  badges,
} from "./world-ui.js";
import { cities, cityOf, types, dates } from "./world-model.js";
import { maps } from "./world-areas.js";
import { describe } from "./world-text.js";
import { diorama } from "./world-stage.js";
import {
  journeys,
  config,
  fields,
  compare,
  focal,
  timeline,
  matchRoute,
  exportDay,
} from "./pair-model.js";
import {
  title,
  metric,
  consumption,
  preference,
  hours,
  explain,
  scope,
} from "./pair-copy.js";

const raw = new URLSearchParams(location.search);
const s = config(raw);
let run,
  day,
  info,
  timelines,
  animated = false,
  timer = 0,
  active = true,
  failed = false;
let stages = [];
const cards = [$("city0"), $("city1")];
cards.forEach((card) => card.append($("location").content.cloneNode(true)));
const el = (i, name) => cards[i].querySelector("." + name);
const value = (i, name, label) => (el(i, name).textContent = label);
const name = (id) => cityOf(id)[lang];
const n = (x) => x.toLocaleString(lang, { maximumFractionDigits: 3 });
const two = (x) => String(x).padStart(2, "0");
const show = (x, diff = false) => {
  const suffix =
    lang === "en" && Math.abs(x) === 1 && info.unit === "parcels"
      ? "parcel"
      : info.unit;
  return (
    (x > 0 && diff && s.topic === "cinema" ? "+" : "") +
    n(x / info.factor) +
    (info.factor === 1 && lang !== "en" ? "" : " ") +
    suffix
  );
};
const when = (d, full = false) =>
  new Date(dates[d] + "T00:00Z").toLocaleDateString(lang, {
    month: "short",
    day: "numeric",
    ...(full ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
const dayCount = (v) => t(v + "일", v + (v === 1 ? " day" : " days"), v + "日");
function select(box, entries, pick, handler) {
  box.replaceChildren(...entries.map(([v, title]) => new Option(title, v)));
  box.value = String(pick);
  box.onchange = () => handler(box.value);
}
function button(label, cb, selection) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.onclick = cb;
  if (selection !== undefined) pressed(b, selection);
  return b;
}
function urls() {
  const f = fields(s);
  address(f);
  for (const [i, city] of [s.left, s.right].entries()) {
    const next = new URLSearchParams({
      city,
      topic: s.topic,
      plan: s.choice,
      date: dates[s.d],
      hour: s.h,
      scenario: s.scenario,
      view: s.view,
      from: "pair",
      left: s.left,
      right: s.right,
    });
    el(i, "inspect").href = "world.html" + args() + "&" + next;
  }
  $("navHome").href = el(0, "inspect").href;
}
function label() {
  const p = animated
    ? t("Ⅱ 멈춤", "Ⅱ Pause", "Ⅱ 一時停止")
    : s.h === 23
      ? t("↻ 다시 재생", "↻ Replay", "↻ もう一度")
      : t("▶ 시간 재생", "▶ Play hours", "▶ 再生");
  put("run", p);
  pressed($("run"), animated);
}
function stop() {
  clearTimeout(timer);
  animated = false;
  label();
}
function advance() {
  if (!animated) return;
  if (s.h === 23 || document.hidden) {
    stop();
    return;
  }
  timer = setTimeout(
    () => {
      if (!animated) return;
      s.h++;
      tick();
      overview();
      advance();
    },
    810 / Number($("speed").value),
  );
}
$("run").onclick = () => {
  if (animated) {
    stop();
    return;
  }
  if (s.h >= 23) s.h = 0;
  animated = true;
  label();
  tick();
  advance();
};
$("speed").onchange = () => {
  clearTimeout(timer);
  advance();
};
const freeze = () => {
  if (document.hidden) stop();
};
document.addEventListener("visibilitychange", freeze);
window.addEventListener("pagehide", (e) => {
  stop();
  if (!e.persisted) destroy();
});
function hour(h) {
  stop();
  s.h = h;
  tick();
  overview();
}
$("scrub").oninput = () => hour(Number($("scrub").value));
$("bestHour").onclick = () => hour(focal(day));
$("endHour").onclick = () => hour(23);
function move(d, show = false) {
  s.d = d;
  refresh();
  if (show && $("duet").getBoundingClientRect().top < -16)
    $("theatre").scrollIntoView({ block: "start" });
}
function change(changes, reset = true) {
  Object.assign(s, changes);
  update(reset);
}
function swap() {
  change({ left: s.right, right: s.left }, false);
}
function tour(i) {
  const j = journeys[(i + journeys.length) % journeys.length];
  change({ ...j, scenario: "b" });
}
$("earlier").onclick = () =>
  tour(matchRoute(s) < 0 ? journeys.length - 1 : matchRoute(s) - 1);
$("later").onclick = () => tour(matchRoute(s) + 1);
$("swap").onclick = swap;
$("maxGap").onclick = () => move(run.far.d, true);
$("minGap").onclick = () => move(run.near.d, true);
function rotate(mode) {
  s.scenario = mode;
  pressed($("plain"), mode === "a");
  pressed($("test"), mode === "b");
  tick();
}
$("plain").onclick = () => rotate("a");
$("test").onclick = () => rotate("b");
$("data").onclick = () =>
  saveFile(
    "paired-" +
      s.left +
      "-" +
      s.right +
      "-" +
      s.topic +
      "-" +
      dates[s.d] +
      ".csv",
    exportDay(s),
  );
$("explain").onclick = () => {
  stop();
  $("helpPanel").open = true;
  overview();
  $("helpPanel").scrollIntoView({ block: "start" });
};
$("helpPanel").ontoggle = () => {
  if ($("helpPanel").open) overview();
};
function destroy() {
  stages.forEach((g) => g.dispose());
  stages = [];
}
function create() {
  if (stages.length || failed) return;
  try {
    for (let i = 0; i < 2; i++) {
      if (
        !el(i, "town").getContext("webgl2", {
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        })
      )
        throw new Error("WebGL unavailable");
      stages.push(diorama(el(i, "town")));
    }
    stages[0].follow(stages[1].orient);
    stages[1].follow(stages[0].orient);
  } catch {
    destroy();
    failed = true;
    s.view = "map";
  }
}
function region(i) {
  const c = cityOf(i ? s.right : s.left);
  const { land, urban, lakes, rivers } = maps[c.id];
  const label = failed
    ? t("3D 미지원 · 지역 지도", "3D unavailable · Map", "3D非対応・地図")
    : t("지역 지도", "Local map", "地域地図");
  el(i, "regionMap").innerHTML =
    `<svg viewBox="0 0 1000 660" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill-rule="evenodd"><path d="${land}" fill="var(--land)"/><path d="${urban}" fill="var(--urban)"/><path d="${lakes}" fill="var(--sea)"/><path d="${rivers}" fill="none" stroke="var(--sea)" stroke-width="6"/></g><circle cx="500" cy="330" r="44" fill="var(--team)" opacity=".21"/><circle cx="500" cy="330" r="17" fill="var(--team)" stroke="white" stroke-width="5"/></svg><small>${label} · ↑ N</small>`;
}
function visibility() {
  const requested = s.view === "scene" && !failed;
  if (requested) create();
  const enabled = requested && !failed;
  $("pairKeys").hidden = !enabled;
  $("viewMode").disabled = failed;
  $("motion").hidden = !enabled;
  put(
    "viewMode",
    enabled
      ? t("지도", "Map", "地図")
      : failed
        ? t("지도", "Map", "地図")
        : "3D",
  );
  for (let i = 0; i < 2; i++) {
    el(i, "town").hidden = !enabled;
    el(i, "regionMap").hidden = enabled;
    stages[i]?.active(active && enabled);
    stages[i]?.animate(motion);
    if (!enabled) region(i);
  }
}
$("viewMode").onclick = () => {
  s.view = s.view === "scene" ? "map" : "scene";
  visibility();
  tick();
};
for (const k of ["in", "out", "reset"])
  $(k).onclick = () => stages[0]?.control(k);
for (let i = 0; i < 2; i++) {
  el(i, "town").addEventListener("keydown", (event) => {
    const k = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowUp: "up",
      ArrowDown: "down",
      "+": "in",
      "=": "in",
      "-": "out",
      Home: "reset",
    }[event.key];
    if (k) {
      event.preventDefault();
      stages[i]?.control(k);
    }
  });
  el(i, "town").addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    failed = true;
    s.view = "map";
    visibility();
    urls();
  });
  el(i, "town").addEventListener("webglcontextrestored", () => {
    destroy();
    failed = false;
    visibility();
  });
}
new IntersectionObserver((items) => {
  active = items[0].isIntersecting;
  if (!active) stop();
  for (const stage of stages) stage.active(active && s.view === "scene");
}).observe($("theatre"));

function tick() {
  if (!day) return;
  const h = s.h;
  $("scrub").value = h;
  $("needle").style.left = (100 * h) / 23 + "%";
  const a = timelines[0][h].clock,
    b = timelines[1][h].clock;
  put("clockText", a === b ? a : two(h) + t("시 구간", " h", "時台"));
  $("scrub").setAttribute(
    "aria-valuetext",
    name(s.left) + " " + a + ", " + name(s.right) + " " + b,
  );
  for (let i = 0; i < 2; i++) {
    const r = i ? day.right : day.left,
      point = timelines[i][h],
      f = r.frames[h];
    value(i, "stamp", point.clock);
    const reading = hours(s.topic, f, r, s.scenario);
    value(i, "readout", reading);
    const live = s.scenario === "b";
    let amount = 0,
      tag = "";
    if (s.topic === "solar") {
      amount = f.need && live ? f.used / f.need : 0;
      tag = f.need
        ? t("태양광 ", "Solar ", "太陽光 ") + Math.round(100 * amount) + "%"
        : t("충전 대기", "Idle", "充電待機");
    } else if (s.topic === "water") {
      amount = live ? f.tank / f.capacity : 0;
      tag = live
        ? t("채움 ", "Fill ", "貯水率 ") + Math.round(100 * amount) + "%"
        : t("수돗물만", "Tap only", "水道のみ");
    } else if (s.topic === "courier") {
      amount = f[s.scenario] / 40;
      tag =
        f.h < 8 || f.h > 21
          ? t("영업 종료", "Off shift", "営業時間外")
          : live && f.wet
            ? t("지원 중", "Backup", "応援あり")
            : t("기본 배송", "Regular", "通常配送");
    } else {
      amount = (live ? f.slotB : f.slotA) && f.suitable ? 1 : 0;
      tag = live ? two(r.value) + ":00" : "16:00";
      tag = t("첫 회 ", "Start ", "開始 ") + tag;
    }
    el(i, "quantity").textContent = tag;
    el(i, "level").firstElementChild.style.width = amount * 100 + "%";
    value(i, "gain", show(point.delta, true));
    value(i, "used", n(point.a / info.factor) + " → " + show(point.b));
    value(
      i,
      "dayTotal",
      t("하루 결과 ", "Full day ", "1日合計 ") + show(r.delta, true),
    );
    el(i, "town").setAttribute(
      "aria-label",
      name(r.id) + " · " + point.clock + " · " + reading,
    );
    if (s.view === "scene" && !failed) stages[i]?.set(r, h, dark, s.scenario);
    for (const dot of $("times").querySelectorAll(".cursor" + i)) {
      dot.setAttribute("cx", (720 * h) / 23);
      dot.setAttribute("cy", dot.dataset.ys.split(",")[h]);
    }
  }
  label();
  urls();
}
function chart() {
  const values = timelines.flat().map((x) => x.delta);
  const min = Math.min(0, ...values),
    max = Math.max(0, ...values),
    height = Math.max(1, max - min);
  const y = (v) => Number((66 - ((v - min) * 58) / height).toFixed(2));
  const paths = [
    `<path d="M0,${y(0)} H720" fill="none" stroke="var(--muted)" stroke-width="1" vector-effect="non-scaling-stroke"/>`,
  ];
  for (let i = 0; i < 2; i++) {
    const ys = timelines[i].map((x) => y(x.delta)),
      color = i ? "var(--b)" : "var(--a)";
    const coords = ys
      .map((dy, h) => " " + ((720 * h) / 23).toFixed(2) + "," + dy)
      .join("");
    paths.push(
      `<path d="M${coords}" fill="none" stroke="${color}" stroke-width="${i ? 2.4 : 3.2}" stroke-linejoin="round" stroke-linecap="round" ${i ? 'stroke-dasharray="5 5"' : ""} vector-effect="non-scaling-stroke"/><circle class="cursor${i}" data-ys="${ys.join(",")}" r="${i ? 4 : 6}" fill="${color}" stroke="white" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`,
    );
  }
  $("times").innerHTML = paths.join("");
}
function opposite() {
  if (day.margin > 0 && run.minus.margin < 0) return run.minus;
  if (day.margin < 0 && run.plus.margin > 0) return run.plus;
  if (day.d === run.far.d)
    return day.d === run.near.d ? run.days[(day.d + 1) % 56] : run.near;
  return run.far;
}
function conclusion() {
  const diff = Math.abs(day.margin);
  const who = name(day.margin >= 0 ? s.left : s.right);
  const verb = {
    solar: t("구매 전력 절감", "More grid energy saved", "買電削減量の差"),
    water: t("수돗물 절약", "More tap water saved", "節水量の差"),
    courier: t(
      "최대 대기량 감소",
      "Larger cut in peak queue",
      "最大待ち件数の削減差",
    ),
    cinema: t(
      "상영 가능 시간 변화",
      "Difference in suitable-hour change",
      "適した時間の増減差",
    ),
  }[s.topic];
  const label = when(s.d) + " · ";
  const gap = t(
    {
      solar: who + " 쪽에서 전기를 " + show(diff) + " 더 아낍니다.",
      water: who + " 쪽에서 수돗물을 " + show(diff) + " 더 아낍니다.",
      courier: who + " 쪽에서 최대 대기량이 " + show(diff) + " 더 줄어듭니다.",
      cinema: "상영 조건에 맞는 시간의 변화가 " + show(diff) + " 차이 납니다.",
    }[s.topic],
    (s.topic === "cinema" ? "" : who + " · ") + verb + " · " + show(diff),
    (s.topic === "cinema" ? "" : who + " · ") + verb + " " + show(diff),
  );
  put(
    "dayHeadline",
    label +
      (diff
        ? gap
        : t(
            "두 도시의 변화량이 같습니다.",
            "Both cities change by the same amount.",
            "2都市で変化量が同じです。",
          )),
  );
  put("rationale", explain(day));
  const v = opposite();
  const reversed = day.margin * v.margin < 0;
  const caption = reversed
    ? t("결과가 뒤집힌 날", "See the reversal", "逆転した日")
    : t("다른 날 비교", "Compare a day", "別の日と比較");
  put("counter", caption + " · " + when(v.d) + " →");
  $("counter").onclick = () => move(v.d, true);
}
function calendar() {
  const root = $("seasonRows");
  root.replaceChildren();
  const title = t(
    "변화가 더 큰 도시를 색으로 표시했습니다. 날짜를 눌러 확인하세요.",
    "Colour shows the greater benefit. Pick a day to inspect it.",
    "効果が大きい方の色で表示しています。日付を選んでください。",
  );
  put(
    "lookBack",
    t(
      "56일 내내 결과가 같을까요?",
      "Does this hold across 56 days?",
      "56日間、結果は同じ？",
    ),
  );
  put("population", title);
  put("maxGap", t("차이 최대", "Widest gap", "最大の差"));
  put("minGap", t("차이 최소", "Closest", "最小の差"));
  put("swap", t("좌우 교체", "Swap sides", "左右交換"));
  const same = t("같음", "Tie", "同じ");
  for (let i = 0; i < 4; i++) {
    const box = document.createElement("div");
    box.className = "monthRow";
    const m = document.createElement("span");
    m.className = "period";
    m.textContent = when(i * 14, true) + " – " + when(i * 14 + 13);
    box.append(m);
    for (const r of run.days.slice(i * 14, i * 14 + 14)) {
      const b = button(
        String(Number(dates[r.d].slice(8))),
        () => move(r.d, true),
        s.d === r.d,
      );
      b.dataset.team = r.margin === 0 ? "tie" : r.margin > 0 ? "a" : "b";
      b.id = "sample" + r.d;
      b.title =
        when(r.d, true) +
        " · " +
        name(s.left) +
        " " +
        show(r.left.delta, true) +
        " / " +
        name(s.right) +
        " " +
        show(r.right.delta, true);
      b.setAttribute("aria-label", b.title);
      box.append(b);
    }
    root.append(box);
  }
  const key = $("countKey");
  key.replaceChildren();
  for (const [id, text, qty] of [
    ["a", name(s.left), run.ahead],
    ["b", name(s.right), run.behind],
    ["tie", same, run.ties],
  ]) {
    const badge = document.createElement("b");
    badge.dataset.team = id;
    badge.textContent = text + " · " + dayCount(qty);
    key.append(badge);
  }
}

function overview() {
  if (!$("helpPanel").open || !info) return;
  const grid = $("matrix");
  const key = [s.left, s.right, s.topic, s.choice, s.d, lang].join("/");
  if (grid.dataset.key === key) {
    for (const row of grid.querySelectorAll("tr[data-hour]"))
      row.classList.toggle("now", Number(row.dataset.hour) === s.h);
    return;
  }
  grid.dataset.key = key;
  grid.replaceChildren();
  for (const [i, r] of [day.left, day.right].entries()) {
    const table = document.createElement("table");
    const caption = table.createCaption();
    caption.textContent =
      name(r.id) +
      " · " +
      when(s.d, true) +
      " · " +
      consumption(s.topic) +
      " (" +
      info.unit +
      ")";
    const tr = table.createTHead().insertRow();
    for (const text of [
      t("현지 시각", "Local", "現地"),
      "mm",
      "Wh/m²",
      t("기본", "Base", "元"),
      t("변경", "Plan", "変更"),
      "Δ",
    ]) {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = text;
      tr.append(th);
    }
    const body = table.createTBody();
    for (const [h, row] of timelines[i].entries()) {
      const f = r.frames[h];
      const tr = body.insertRow();
      tr.dataset.hour = h;
      tr.classList.toggle("now", h === s.h);
      for (const text of [
        row.clock,
        n(f.rain),
        n(f.sun),
        n(row.a / info.factor),
        n(row.b / info.factor),
        n(row.delta / info.factor),
      ])
        tr.insertCell().textContent = text;
    }
    grid.append(table);
  }
}
function text() {
  chrome("navPair", () => update(false));
  const question = title(s.topic),
    intro = t("도시 비교", "Compare", "都市比較");
  document.title =
    name(s.left) +
    " / " +
    name(s.right) +
    " · " +
    question +
    " · Parallel Cities";
  put("navPair", intro);
  put("challenge", question);
  put(
    "identifier",
    t(
      "36개 도시 · 같은 조건",
      "36 cities · Matched conditions",
      "36都市・同じ条件",
    ),
  );
  for (const id of ["originLink", "backStories"]) {
    put(id, t("← 해외 사례", "← City stories", "← 海外事例"));
    $(id).href = "guide.html" + args() + "#explore";
  }
  if (
    raw.get("from") === "guide" &&
    /^[a-z]{2,12}-[a-z]{2,26}$/.test(raw.get("story") || "")
  ) {
    const kept = new URLSearchParams({ story: raw.get("story") });
    for (const [key, pattern] of Object.entries({
      side: /^[01]$/,
      at: /^\d{1,3}$/,
      trip: /^[a-z]{3,12}$/,
      picks: /^[abc-]{6}$/,
      details: /^1$/,
    })) {
      if (pattern.test(raw.get(key) || "")) kept.set(key, raw.get(key));
    }
    for (const id of ["originLink", "backStories", "navGuide"])
      $(id).href = "guide.html" + args() + "&" + kept + "#explore";
  }
  const choice = matchRoute(s);
  select(
    $("tour"),
    [
      ...(choice >= 0
        ? []
        : [[-1, t("직접 고른 도시", "Your city pair", "選んだ都市")]]),
      ...journeys.map((j, i) => [
        i,
        two(i + 1) + ". " + name(j.left) + " / " + name(j.right),
      ]),
    ],
    choice,
    (i) => tour(Number(i)),
  );
  $("questions").replaceChildren(
    ...types.map((k) => {
      const b = button(
        {
          solar: t("태양광", "Solar", "太陽光"),
          water: t("빗물 저장", "Rainwater", "雨水"),
          courier: t("배송", "Parcels", "配送"),
          cinema: t("야외 영화", "Cinema", "屋外上映"),
        }[k],
        () => {
          if (k !== s.topic)
            change({ topic: k, choice: k === "cinema" ? 2 : 1, scenario: "b" });
        },
        s.topic === k,
      );
      b.dataset.study = k;
      b.id = "choice-" + k;
      b.insertAdjacentHTML("afterbegin", badges[k]);
      return b;
    }),
  );
  put("choiceLabel", preference(s.topic));
  select(
    $("capacity"),
    info.options.map((text, i) => [i, text]),
    s.choice,
    (x) => change({ choice: Number(x) }, false),
  );
  select(
    $("day"),
    dates.map((_, d) => [d, when(d, true)]),
    s.d,
    (v) => move(Number(v)),
  );
  let common = t("기본", "Base", "基本");
  const plan = {
    solar: t("태양광 우선", "Solar first", "太陽光優先"),
    water: t("빗물 우선", "Use rain", "雨水優先"),
    courier: t("지원팀 투입", "Backup", "応援あり"),
    cinema: t("변경 후", "New time", "変更後"),
  }[s.topic];
  put("plain", common);
  put("test", plan);
  pressed($("plain"), s.scenario === "a");
  pressed($("test"), s.scenario === "b");
  announce("plain", info.a);
  announce("test", info.b);
  for (const [id, text] of Object.entries({
    tour: t("추천 비교 18개", "18 featured pairs", "おすすめの18組"),
    earlier: t("이전 비교", "Previous pair", "前の組"),
    later: t("다음 비교", "Next pair", "次の組"),
    variant: t(
      "모형에 표시할 운영 방식",
      "Plan shown on both models",
      "模型に表示する運用方法",
    ),
    questions: t("비교 주제", "Topic", "比較テーマ"),
    day: t("표본 날짜", "Sample date", "日付"),
    speed: t("재생 속도", "Playback speed", "再生速度"),
    in: t("두 모형 확대", "Zoom in on both models", "両方を拡大"),
    out: t("두 모형 축소", "Zoom out on both models", "両方を縮小"),
    reset: t("두 모형 시점 초기화", "Reset both views", "視点を戻す"),
    scrub: t(
      "각 도시의 현지 시각",
      "Local hour in each city",
      "各都市の現地時間",
    ),
    shortcuts: t("비교 날짜와 배치", "Date and order", "日付と配置"),
  }))
    announce(id, text);
  for (const i of [0, 1]) {
    const current = i ? s.right : s.left,
      other = i ? s.left : s.right;
    select(
      el(i, "place"),
      cities
        .slice()
        .sort((a, b) => a[lang].localeCompare(b[lang], lang))
        .map((c) => [c.id, c[lang]]),
      current,
      (v) => {
        if (v === other) swap();
        else change(i ? { right: v } : { left: v }, false);
      },
    );
    el(i, "place").setAttribute(
      "aria-label",
      i
        ? t("오른쪽 도시", "Right city", "右の都市")
        : t("왼쪽 도시", "Left city", "左の都市"),
    );
    value(i, "inspect", t("상세 실험 →", "Explore →", "詳細 →"));
    value(i, "axis", metric(s.topic));
    value(
      i,
      "given",
      consumption(s.topic) +
        " · " +
        t("기본 → 변경", "Base → plan", "基本 → 変更"),
    );
  }
  put("localTag", t("현지 시각", "Local", "現地時間"));
  put(
    "metric",
    t(
      "시간별 변화 · 실선은 왼쪽, 점선은 오른쪽",
      "Through the day · Solid left, dashed right",
      "時間別の推移・実線は左、破線は右",
    ),
  );
  put("bestHour", t("차이 큰 시각", "Key hour", "注目時刻"));
  put("endHour", t("하루 끝", "Day end", "1日の終わり"));
  put(
    "motion",
    motion
      ? t("모형 정지", "Pause scene", "模型を止める")
      : t("모형 재생", "Animate scene", "模型を動かす"),
  );
  put("data", t("시간별 CSV", "Hourly CSV", "時間別CSV"));
  put("explain", t("계산 내역", "See calculations", "計算の内訳"));
  put(
    "methods",
    t(
      "현지 시각과 변화량은 어떻게 계산하나요?",
      "How do local hours and totals work?",
      "現地時刻と変化量の計算方法",
    ),
  );
  put(
    "truth",
    t(
      "2025년 격자 기상 자료 · 운영 결과와 3D 모형은 가상입니다.",
      "2025 gridded weather · Operational outcomes and 3D scenes are simulated.",
      "2025年の格子気象データ。運用結果と3D模型はシミュレーションです。",
    ),
  );
  const details = [
    info.why,
    scope(s.topic),
    t(
      "기본과 변경 버튼은 두 모형에 표시할 운영 방식을 바꿉니다. 수치는 두 방식의 차이를 같은 조건에서 계속 비교합니다. 모형 한쪽을 움직이면 다른 쪽도 함께 돌아갑니다.",
      "The plan buttons switch both scenes. Figures keep comparing both rules. Rotate either model to turn the other.",
      "ボタンで両方の模型の運用方法を切り替えます。数値は常に2つの方法を比較します。片方を回すともう片方も動きます。",
    ),
    t(
      "2·5·8·11월에 각 14일씩 뽑았습니다. 추천 비교는 변화량의 차이가 가장 큰 날부터 보여줍니다. 1년 전체를 대표하지 않습니다. 날짜를 직접 고르면 두 도시의 조건을 바꿔도 유지됩니다.",
      "Each sample covers 14 days in February, May, August or November. Featured pairs open on the largest absolute gap. These are examples, not annual rankings. Changing a city preserves the date.",
      "2・5・8・11月から各14日分を使います。おすすめは差が最大の日から表示し、年間の順位を示すものではありません。都市を変えても選んだ日付は維持されます。",
    ),
    t(
      "시각은 각 도시 현지 시간입니다. 두 화면의 절대 시각은 다를 수 있습니다. 뭄바이는 UTC 정각의 자료를 현지 시각으로 바꾸면 매시 30분입니다. 변화량은 그 시간까지 누적한 결과입니다. 배송은 각 방식의 최대 대기량을 비교합니다.",
      "Clocks are local and may represent different instants. Mumbai’s UTC samples fall at half past each hour. Totals include the labelled hour. Deliveries compare the two running maxima.",
      "各都市の現地時刻を使うため、同時刻とは限りません。ムンバイの観測枠は現地の毎時30分です。表示時刻を含む累計を使い、配送では各方式の最大待ち件数を比べます。",
    ),
    info.details,
    t(
      "강수량과 일사량은 해당 시간의 값입니다. 지도는 Natural Earth 지역도입니다. 3D는 실제 주소를 재현하지 않습니다.",
      "Rain and solar exposure are hourly. Maps use Natural Earth. 3D scenes illustrate the rule without reproducing actual addresses.",
      "降水量と日射量は各時間の値です。地図にNatural Earthを使用し、3D模型は仕組みを表します。",
    ),
  ];
  $("helpText").replaceChildren(
    ...details.map((d) => {
      const e = document.createElement("p");
      e.textContent = d;
      return e;
    }),
  );
}
function refresh(resetHour = true) {
  stop();
  day = run.days[s.d];
  if (resetHour) s.h = focal(day);
  $("day").value = s.d;
  timelines = [timeline(day.left), timeline(day.right)];
  chart();
  conclusion();
  calendar();
  tick();
  overview();
}
function update(reset = false) {
  const focus = document.activeElement?.id;
  stop();
  info = describe(t)[s.topic];
  run = compare(s.left, s.right, s.topic, s.choice);
  if (reset) s.d = run.far.d;
  text();
  visibility();
  refresh(reset);
  if (focus && $(focus) && $(focus) !== document.activeElement)
    $(focus).focus({ preventScroll: true });
}
update(false);
