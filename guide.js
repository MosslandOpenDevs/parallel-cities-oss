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
  dialog,
  group,
  address,
  args,
  icon,
} from "./world-ui.js";
import {
  gallery,
  findStory,
  filterStories,
  sample,
  destination,
  themes,
} from "./guide-model.js";
import { words, topics, regions } from "./guide-words.js";
import { diorama } from "./world-stage.js";
import { streetScene } from "./guide-stage.js";
import { streets3D } from "./reach-stage.js";

import { readRoute, task, courses, routeOf } from "./guide-route-model.js";
import { routePanel, query } from "./guide-route.js";
const q = new URLSearchParams(location.search);
let trip = readRoute(q),
  details = !!trip && q.get("details") === "1";
const previousPicks = new Map();

let story = findStory(q.get("story"), q.get("city")),
  side = Number(q.get("side") === "1");
if (trip) {
  story = trip.story;
  previousPicks.set(trip.route.key, trip.choices);
}
let activeTheme = "",
  activeRegion = -1,
  count = 12,
  units,
  comparison,
  model,
  say,
  index,
  failed = false;
let interval = 0,
  previous = 0,
  elapsed = 0,
  streetRAF = 0,
  visible = true,
  streetKey = "",
  list = gallery;
const engines = new Map();
const pad = (i) => String(i).padStart(2, "0");
const roads = () => story.kind === "streets";
const name = () => story.place[lang];
const format = (v, suffix) =>
  v.toLocaleString(lang, {
    maximumFractionDigits: suffix === "kWh" ? 3 : suffix === "m" ? 0 : 2,
  }) +
  (lang === "en" || /^[A-Za-z]/.test(suffix) ? " " : "") +
  suffix;
const still = (item, i) => "assets/stories/" + item.key + "-" + i + ".jpg";
function sourceLink() {
  const state = trip ? "&" + new URLSearchParams(query(trip, true)) : "";
  return "&from=guide&story=" + story.key + "&side=" + side + state;
}
function save() {
  const origin = sourceLink() + "&at=" + index;
  $("pairStart").href = "pair.html" + args() + origin;
  for (const [target, city] of [
    ["chooseProjects", "ny"],
    ["inspectCosts", "hel"],
    ["followWork", "paris"],
  ])
    $(target).href = "budget.html" + args() + "&city=" + city + origin;
  address({
    story: story.key,
    city: story.id,
    side,
    at: index,
    ...query(trip, details),
  });
  $("cartPurchase").hidden = story.kind !== "cart";
  if (story.kind === "cart") {
    put(
      "cartPurchase",
      t(
        "AI가 통행 정보를 사도 이득일까요? →",
        "Should an AI buy these counts? →",
        "AIは通行集計を買うべき？ →",
      ),
    );
    $("cartPurchase").href =
      "moc-cart.html" +
      args() +
      "&date=" +
      model.date +
      "&slot=" +
      index +
      sourceLink();
  }
}
const notes = dialog("notes", "closeNotes", "method", visibility);
$("method").onclick = () => {
  stop();
  notes();
};
function visibility() {
  for (const [kind, e] of engines)
    e.active(
      visible &&
        kind === (roads() ? "road" : "city") &&
        !failed &&
        !document.hidden &&
        !$("notes").open,
    );
}
function monitor() {
  if (document.hidden) stop();
  visibility();
}
document.addEventListener("visibilitychange", monitor);
if ("IntersectionObserver" in window)
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (!visible) stop();
    visibility();
  }).observe($("visual"));
window.addEventListener("pagehide", (e) => {
  stop();
  if (!e.persisted) for (const engine of engines.values()) engine.dispose();
});
const currentEngine = () => engines.get(roads() ? "road" : "city");
function place() {
  const kind = roads() ? "road" : "city";
  const canvas = $(roads() ? "roadModel" : "model");
  $("model").hidden = roads();
  $("roadModel").hidden = !roads();
  if (!failed && !engines.has(kind)) {
    try {
      if (
        !canvas.getContext("webgl2", {
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        })
      )
        throw Error("No WebGL2");
      const e = roads()
        ? streets3D(
            canvas,
            () => {},
            (i) => point(i),
          )
        : diorama(canvas, streetScene);
      engines.set(kind, e);
    } catch {
      failed = true;
    }
  }
  if (!failed && !canvas.dataset.painted)
    $("sky").style.setProperty(
      "--pending-illustration",
      `url("${still(story, side)}")`,
    );
  $("sceneBox").hidden = failed;
  $("toolbar").hidden = failed;
  $("motion").hidden = failed;
  $("fallback").hidden = !failed;
  if (failed) {
    $("photo").src = still(story, side);
    $("photo").alt = name() + " · " + t(...story.question);
    put(
      "photoLabel",
      t(
        "대표 장면 · 아래 그래프로 비교",
        "Still preview · Explore the chart below",
        "代表画像 · グラフで比較",
      ),
    );
  }
  visibility();
  engines.get("city")?.animate(motion);
  $("sky").classList.toggle("road", roads());
  announce(
    canvas.id,
    t(
      "드래그로 회전 · 방향키, +, −, 0으로 시점 조절",
      "Drag to orbit. Arrows, +, − and 0 control the camera.",
      "ドラッグで回転。矢印、＋、−、0で視点を変更。",
    ),
  );
}
function keyCamera(e) {
  const op = {
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowUp: "up",
    ArrowDown: "down",
    "+": "in",
    "=": "in",
    "-": "out",
    Home: "reset",
    0: "reset",
  }[e.key];
  if (op) {
    e.preventDefault();
    currentEngine()?.control(op);
  }
}
for (const [id, kind] of [
  ["model", "city"],
  ["roadModel", "road"],
]) {
  $(id).onkeydown = keyCamera;
  $(id).addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    failed = true;
    stop();
    place();
    draw();
  });
  $(id).addEventListener("webglcontextrestored", () => {
    engines.get(kind)?.dispose();
    engines.delete(kind);
    failed = false;
    streetKey = "";
    render();
  });
}
for (const id of ["out", "in", "reset"])
  $(id).onclick = () => currentEngine()?.control(id);
function illustrate() {
  const f = model.frames[index],
    h = f.hour ?? f.h;
  $("sky").dataset.sky = roads()
    ? "road"
    : h >= 19 || h < 6
      ? "night"
      : f.rain >= 0.5
        ? "storm"
        : h >= 17 || h < 8
          ? "dusk"
          : "day";
  if (failed) return;
  const e = currentEngine();
  if (roads()) {
    const key = [story.key, side, index, dark].join("/");
    if (key !== streetKey) {
      e.set(model.study, index, dark);
      streetKey = key;
    }
    e.at(motion ? elapsed : Math.round(elapsed * 10) / 10);
  } else e.set(model.row, index, dark);
}
function position(i) {
  return model.id === "taipei" && model.kind === "counts"
    ? model.frames[i].hour
    : i;
}
function plot() {
  const marks = model.frames,
    slots = position(marks.length - 1) + 1;
  const column = 600 / slots;
  const high = Math.max(
    1,
    ...marks.flatMap((f) => [f.a, f.b]),
    roads() ? 550 : 0,
  );
  const bars = marks
    .map((f, i) => {
      const x = column * position(i);
      return ["a", "b"]
        .map((k, j) => {
          const h = (48 * f[k]) / high;
          return `<rect x="${x + column * (0.09 + j * 0.419)}" y="${52 - h}" width="${column * 0.394}" height="${h}" rx=".92" fill="${j ? "var(--line)" : "var(--before)"}"/>`;
        })
        .join("");
    })
    .join("");
  let gap = "";
  if (slots !== marks.length)
    gap = `<rect x="${2 * column}" y="1" width="${3 * column}" height="50" fill="var(--wash)"/><path d="M${column * 2} 1 L${column * 5} 51M${column * 2} 51 L${column * 5} 1" stroke="var(--border)" stroke-width="1.5"/>`;
  $("curve").innerHTML =
    `<path d="M0 1 H600 M0 26 H600 M0 52 H600" stroke="var(--border)"/>${gap}${bars}${roads() ? `<path d="M0 ${52 - (550 * 48) / high}H600" stroke="var(--orange)" stroke-dasharray="4 4"/>` : ""}<rect id="spot" y="0" height="53" fill="var(--ink)" width="${column}" opacity=".09"/><path d="M0 0v53" id="mark" stroke="var(--ink)" stroke-width="1.85"/>`;
  $("slider").max = String(slots - 1);
  $("slider").style.setProperty("--adjust", 50 / slots + "%");
  announce(
    "slider",
    roads()
      ? t("출발점 선택", "Choose origin", "出発点を選択")
      : t("시각 선택", "Select time", "時刻を選択"),
  );
  const points = [
    0,
    Math.floor(marks.length / 4),
    Math.floor(marks.length / 2),
    Math.floor(marks.length * 0.75),
    marks.length - 1,
  ];
  $("ticks").innerHTML = points
    .map(
      (i) =>
        `<span style="left:${((position(i) + 0.5) * 100) / slots}%">${marks[i].label.slice(0, 5)}</span>`,
    )
    .join("");
}
function draw() {
  const f = model.frames[index],
    suffix = say.symbol || say.unit;
  put("clock", (roads() ? say.context + " " : "") + f.label);
  put("sceneInfo", roads() ? say.stamp(f) : say.context + " · " + say.stamp(f));
  put("valueA", format(f.a, suffix));
  put("valueB", format(f.b, suffix));
  $("slider").value = position(index);
  $("slider").setAttribute(
    "aria-valuetext",
    f.label +
      " · " +
      say.a +
      " " +
      format(f.a, suffix) +
      " · " +
      say.b +
      " " +
      format(f.b, suffix),
  );
  const width = 600 / (Number($("slider").max) + 1);
  $("spot").setAttribute("x", position(index) * width);
  $("mark").setAttribute(
    "transform",
    "translate(" + (position(index) + 0.5) * width + ",0)",
  );
  $("try").href =
    destination(model, index) + "&" + args().slice(1) + sourceLink();
  illustrate();
  save();
}
function playLabel() {
  const active = Boolean(interval || streetRAF);
  $("play").innerHTML = icon(
    active
      ? '<path d="M9 5v14m6-14v14" stroke-width="4"/>'
      : '<path d="M7 4 19 12 7 20Z" fill="currentColor" stroke="none"/>',
  );
  pressed($("play"), active);
  announce(
    "play",
    active
      ? t("일시 정지", "Pause", "一時停止")
      : roads() && !failed
        ? t("경로 비교 재생", "Play selected route", "経路を再生")
        : t("그래프 재생", "Play chart", "グラフを再生"),
  );
}
function stop() {
  cancelAnimationFrame(streetRAF);
  streetRAF = 0;
  previous = 0;
  clearInterval(interval);
  interval = 0;
  playLabel();
}
function trace(now) {
  if (!streetRAF) return;
  elapsed = Math.min(
    1,
    elapsed + (previous ? Math.min(100, now - previous) / 6350 : 0),
  );
  previous = now;
  illustrate();
  if (elapsed >= 1) stop();
  else streetRAF = requestAnimationFrame(trace);
}
$("play").onclick = () => {
  if (streetRAF || interval) {
    stop();
    return;
  }
  if (roads() && !failed) {
    if (elapsed >= 1) elapsed = 0;
    streetRAF = requestAnimationFrame(trace);
  } else {
    if (index === model.frames.length - 1) {
      index = 0;
      draw();
    }
    interval = setInterval(
      () => {
        if (index < model.frames.length - 1) {
          index++;
          draw();
        }
        if (index === model.frames.length - 1) stop();
      },
      model.frames.length > 40 ? 290 : 740,
    );
  }
  playLabel();
};
function point(i) {
  stop();
  elapsed = 0;
  index = i;
  draw();
}
$("slider").oninput = () => {
  const p = Number($("slider").value);
  const idx = model.frames.findIndex((_, i) => position(i) === p);
  point(idx !== -1 ? idx : index >= 2 ? 1 : 2);
};

function present(reset = false) {
  if (reset) index = model.point;
  put("city", name());
  put("kind", topics()[story.theme]);
  put(
    "where",
    regions()[story.place.region] + " / " + name() + " · " + story.place.code,
  );
  put("question", t(...story.question));
  document.title = name() + " · " + t(...story.question) + " · Parallel Cities";
  put("metric", say.metric);
  put("scenario", say.prompt);
  put("measure", say.chart);
  $("reason").textContent = t(...story.answer);
  put(
    "try",
    t("직접 조건 바꾸기", "Try it yourself", "条件を変えてみる") + " →",
  );
  put("other", t("다음 사례", "Next story", "次の事例") + " →");
  put("disclaimer", say.caution);
  const pairs = comparison.map((m, i) => {
    const direction = m.kind === "cinema" || m.kind === "streets" ? 1 : -1;
    const level =
      m.kind === "cart" ||
      (m.id === "zurich" && m.kind === "counts") ||
      m.a === m.b
        ? "even"
        : (m.b - m.a) * direction < 0
          ? "loss"
          : "gain";
    const u = units[i],
      numbers = [format(m.a, u.unit), format(m.b, u.unit)];
    return `<span class="radio" aria-hidden="true"></span><span class="scenario"><b>${u.label}</b><small>${u.a} → ${u.b}</small></span><span class="numbers ${level}"><b>${numbers[0]}</b><i>→</i><b>${numbers[1]}</b></span>`;
  });
  group("examples", pairs, side, (i) => {
    choose(story, i);
    $("examples").children[i].focus({ preventScroll: true });
  });
  for (const btn of $("examples").children)
    btn.title = t(
      "이 조건으로 장면과 그래프 보기",
      "Show this scene and chart",
      "この条件でシーンとグラフを表示",
    );
  put("caption", say.source);
  put(
    "notesTitle",
    name() +
      " · " +
      t("자료와 계산 방법", "Sources and methods", "データと計算方法"),
  );
  const extra =
    story.kind === "counts" && story.id === "taipei"
      ? t(
          "공개 기록에 없는 02~04시는 빗금으로 표시하고 재생할 때 건너뜁니다.",
          "The release has no 02:00 through 04:00 bins. The chart marks the gap and skips it during playback.",
          "公開されていない2～4時台は斜線で示し再生時に飛ばします。",
        )
      : roads()
        ? t(
            "주황 점선은 550m 기준입니다. 막대의 번호를 바꾸면 지도에서도 출발점이 달라집니다.",
            "The dashed line marks 550 m. Change the numbered origin in the chart to move the route.",
            "破線は550m。グラフの番号を変えると経路の始点も変わります。",
          )
        : t(
            "그래프는 재생 시점의 값이고 두 선택지는 표시된 날짜의 비교 결과입니다.",
            "Chart values follow the selected interval. The two cards summarise the stated comparison.",
            "グラフは再生位置の値、カードは表示された条件での比較結果です。",
          );
  $("details").innerHTML =
    `<p>${say.caution}</p><h3>${say.metric}</h3><p>${say.method}</p><p>${extra}</p><h3>${t("자료 출처", "Data sources", "データ出典")}</h3><div class="sourceList">${say.credit}</div>`;
  put("fromA", say.a);
  put("toB", say.b);
  $("valueA").title = say.a;
  $("valueB").title = say.b;
  $("valueA").dataset.label = say.a;
  $("valueB").dataset.label = say.b;
  const current = story.id;
  const params = args() + "&city=" + current;
  $("navHome").href = ["yaounde", "addis"].includes(current)
    ? "world.html" + args()
    : "world.html" + params;
  if (gallery.some((r) => r.kind === "counts" && r.id === current))
    $("navCounts").href = "counters.html" + params;
  if (gallery.some((r) => r.kind === "streets" && r.id === current))
    $("navReach").href = "reach.html" + params;
  $("open").href = $("navHome").href;
  if (model.page !== "melbourne")
    $(
      model.page === "world"
        ? "navHome"
        : model.page === "reach"
          ? "navReach"
          : "navCounts",
    ).href = destination(model, model.point) + "&" + args().slice(1);
  $("navGuide").href = "#explore";
  $("book").href = "discover.html" + params + "&study=" + story.key;
  routePanel(trip, story, comparison, units, details, tripAction);
  $("tripExit").hidden = !trip || details;
  plot();
  place();
  draw();
  playLabel();
}
function tile(item) {
  return `<button class="tile" data-card="${item.key}" aria-pressed="${story === item}"><div class="preview"><img alt="" src="${still(item, 0)}" width="568" height="322" loading="lazy" decoding="async"></div><div class="tileInfo"><div class="tag"><b>${item.place[lang]}</b><span>${topics()[item.theme]}</span></div><strong>${t(...item.question)}</strong></div></button>`;
}
function explore() {
  list = filterStories(activeTheme, activeRegion, $("search").value);
  const cityCount = new Set(list.map((s) => s.id)).size;
  const items = list.slice(0, count);
  $("gallery").innerHTML = items.map(tile).join("");
  $("clear").hidden = !activeTheme && activeRegion < 0 && !$("search").value;
  $("load").hidden = items.length === list.length;
  put(
    "load",
    t("더 보기", "Show more", "さらに表示") +
      " · " +
      items.length +
      "/" +
      list.length +
      " ↓",
  );
  put(
    "matched",
    list.length
      ? t(
          `도시 ${cityCount}곳 · 사례 ${list.length}개`,
          `${cityCount} ${cityCount === 1 ? "city" : "cities"} · ${list.length} ${list.length === 1 ? "story" : "stories"}`,
          `${cityCount}都市 · ${list.length}事例`,
        )
      : t(
          "일치하는 사례가 없습니다. 지역이나 주제를 바꿔 보세요.",
          "No matches. Try a different region or topic.",
          "該当する事例がありません。地域やテーマを変えてみてください。",
        ),
  );
  const matched = list.indexOf(story);
  const subset = matched >= 0 && list.length > 1 ? list : gallery;
  put("step", pad(subset.indexOf(story) + 1) + " / " + subset.length);
}
function subjects() {
  const tags = ["", ...themes];
  group(
    "subjects",
    tags.map((key) => (key ? topics()[key] : t("전체", "All", "すべて"))),
    tags.indexOf(activeTheme),
    (i) => {
      count = 12;
      activeTheme = tags[i];
      subjects();
      explore();
      $("subjects").children[i].focus({ preventScroll: true });
    },
  );
}
function filters() {
  put("find", t("관심 있는 사례 찾기", "Explore the collection", "事例を探す"));
  put(
    "help",
    t(
      "도시와 주제를 고른 뒤 두 장면을 비교해 보세요.",
      "Choose a city and topic to compare two scenes.",
      "都市とテーマを選んで2つのシーンを比較。",
    ),
  );
  put("clear", t("필터 지우기", "Clear filters", "絞り込みを解除"));
  announce("subjects", t("주제", "Topic", "テーマ"));
  announce("region", t("지역", "Region", "地域"));
  const search = t("도시·주제 검색", "City or topic", "都市・テーマで検索");
  announce("search", search);
  $("search").placeholder = search;
  $("region").innerHTML = [
    t("모든 지역", "All regions", "すべての地域"),
    ...regions(),
  ]
    .map((v, i) => `<option value="${i - 1}">${v}</option>`)
    .join("");
  $("region").value = activeRegion;
  subjects();
  explore();
}
function render(reset = false) {
  stop();
  chrome("navGuide", render);
  put(
    "pairedTitle",
    t("두 도시 나란히 보기 →", "Compare two cities →", "2都市を並べて比較 →"),
  );
  put(
    "pairedNote",
    t(
      "같은 조건에서 36개 도시를 비교해 보세요.",
      "Test the same plan in 36 cities.",
      "36都市から選んで同じ条件で試せます。",
    ),
  );
  put("civicTitle", t("주민참여예산", "Civic budgets", "参加型予算"));
  put(
    "civicNote",
    t(
      "세 도시의 예산으로 직접 결정해 보세요.",
      "Follow public money through three cities.",
      "3都市の予算を比べてみましょう。",
    ),
  );
  put(
    "chooseProjects",
    t(
      "뉴욕 · 사업 선택 →",
      "New York · Choose projects →",
      "ニューヨーク・事業を選ぶ →",
    ),
  );
  put(
    "inspectCosts",
    t(
      "헬싱키 · 비용 변동 →",
      "Helsinki · Test costs →",
      "ヘルシンキ・費用を試算 →",
    ),
  );
  put(
    "followWork",
    t("파리 · 완료 현황 →", "Paris · Track progress →", "パリ・進捗を見る →"),
  );
  for (const [id, text] of [
    ["next", t("다음 사례", "Next story", "次の事例")],
    ["previous", t("이전 사례", "Previous story", "前の事例")],
    ["closeNotes", t("닫기", "Close", "閉じる")],
    ["in", t("확대", "Zoom in", "拡大")],
    ["out", t("축소", "Zoom out", "縮小")],
    ["reset", t("처음 보기", "Reset view", "初期表示")],
    ["examples", t("장면 비교", "Compare scenes", "シーンを比較")],
    [
      "motion",
      motion
        ? t("장면 움직임 줄이기", "Reduce scene motion", "動きを減らす")
        : t("장면 움직임 켜기", "Animate scene", "動かす"),
    ],
  ])
    announce(id, text);
  $("motion").innerHTML = icon(
    motion
      ? '<path d="M2 12c2-12 6 12 9 0s6 12 10 0"/><path d="M3 3l18 18"/>'
      : '<path d="M2 12c2-12 6 12 9 0s6 12 10 0"/>',
  );
  put(
    "method",
    t("자료와 계산 방법", "Sources & method", "出典と計算方法") + " ↗",
  );
  put("browse", t("사례 모아보기", "All stories", "事例一覧") + " ↓");
  put(
    "open",
    t("36개 도시의 날씨 실험", "Weather in 36 cities", "36都市の天気"),
  );
  put("book", t("지구본에서 찾기", "City globe", "地球儀で選ぶ") + " ↗");
  comparison = [0, 1].map((i) => sample(story, i));
  units = comparison.map((m) => words(story, m));
  if (trip && !details) {
    const info = task(story, comparison);
    side =
      trip.choices[trip.route.stories.indexOf(story)] < 0
        ? info.before
        : info.side;
  }
  model = comparison[side];
  say = units[side];
  if (index === undefined) {
    const initial = q.get("at");
    index =
      /^(?:[0-9]|[1-9][0-9])$/.test(initial || "") &&
      model.frames[Number(initial)]
        ? Number(initial)
        : model.point;
  }
  present(reset);
  filters();
}
function leave() {
  if (!trip) return;
  trip = null;
  details = false;
  try {
    const current = new URL(location.href);
    for (const key of ["trip", "picks", "details"])
      current.searchParams.delete(key);
    history.replaceState(null, "", current);
  } catch {
    /* Some file viewers do not allow history edits. */
  }
}
function tripAction(action, arg) {
  let r = trip?.route,
    at = r?.stories.indexOf(story) ?? 0;
  if (action === "exit") leave();
  else if (
    action === "begin" ||
    action === "another" ||
    action === "change" ||
    action === "restart"
  ) {
    if (action === "begin") {
      r = routeOf(story);
      at = r.stories.indexOf(story);
    } else if (action === "another") {
      r = courses[(courses.indexOf(r) + 1) % courses.length];
      at = 0;
    } else if (action === "change") {
      r = arg;
      at = 0;
    } else {
      previousPicks.delete(r.key);
      at = 0;
    }
    const choices = previousPicks.get(r.key) ?? Array(6).fill(-1);
    previousPicks.set(r.key, choices);
    trip = { route: r, story: r.stories[at], choices };
    details = false;
  } else if (action === "jump") {
    at = arg;
    details = false;
  } else if (action === "pick" && trip.choices[at] < 0) trip.choices[at] = arg;
  else if (action === "forward") {
    for (let n = 1; n <= 6; n++) {
      const slot = (at + n) % 6;
      if (trip.choices[slot] < 0) {
        at = slot;
        break;
      }
    }
  } else if (action === "detail" || action === "resume")
    details = action === "detail";
  if (trip) story = trip.story = trip.route.stories[at];
  if (action !== "pick" && action !== "detail") elapsed = 0;
  render(action !== "detail");
  const target = action === "pick" ? $("tripResult") : $("question");
  target.focus({ preventScroll: true });
  if (action === "pick") {
    const rect = $("tripPanel").getBoundingClientRect();
    if (rect.bottom > innerHeight - 10 && rect.top > 10)
      window.scrollBy({
        top: Math.min(rect.bottom - innerHeight + 10, rect.top - 10),
        behavior: "instant",
      });
  } else if (action !== "jump" || $("question").getBoundingClientRect().top < 0)
    up();
}
function up() {
  const head = $("question").getBoundingClientRect();
  if (head.top < 0 || head.top > innerHeight * 0.6)
    window.scrollTo({ top: 0, behavior: motion ? "smooth" : "instant" });
}
function choose(card, option) {
  const changed = story !== card;
  if (changed) leave();
  story = card;
  side = option;
  elapsed = 0;
  if (changed && location.hash === "#explore") {
    try {
      history.replaceState(null, "", location.href.split("#")[0]);
    } catch {}
  }
  render(true);
  if (changed) up();
}
function advance(d) {
  const subset = list.includes(story) && list.length > 1 ? list : gallery;
  choose(
    subset[(subset.indexOf(story) + d + subset.length) % subset.length],
    0,
  );
}
$("previous").onclick = () => advance(-1);
$("other").onclick = $("next").onclick = () => advance(1);
$("gallery").onclick = (event) => {
  const key = event.target.closest("[data-card]")?.dataset.card;
  if (!key) return;
  leave();
  choose(findStory(key), 0);
  up();
  $("question").focus({ preventScroll: true });
};
$("load").onclick = () => {
  const old = count;
  count += 12;
  explore();
  $("gallery").children[old]?.focus({ preventScroll: true });
};
$("clear").onclick = () => {
  activeTheme = "";
  activeRegion = -1;
  count = 12;
  $("search").value = "";
  filters();
};
$("region").onchange = () => {
  count = 12;
  activeRegion = Number($("region").value);
  explore();
};
$("search").oninput = () => {
  count = 12;
  explore();
};
render();
