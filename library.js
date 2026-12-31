import {
  $,
  put,
  t,
  chrome,
  address,
  args,
  announce,
  pressed,
  icon,
  saveFile,
  dialog,
  lang,
  dark,
  motion,
} from "./world-ui.js";
import { libraryCities } from "./library-cities.js";
import { missions } from "./library-questions.js";
import {
  gridFor,
  side,
  options,
  estimate,
  replay,
  epochs,
  radii,
  modes,
  ids,
  cellName,
  parse,
  csv,
} from "./library-model.js";
import { libraryViewer } from "./library-stage.js";
import {
  captions,
  atYear,
  description,
  unavailable,
  digits,
  pct,
  people,
  dist,
  lesson,
  notes,
} from "./library-copy.js";
import { country } from "./discovery-search.js";
const q = new URLSearchParams(location.search),
  s = parse(q);
let g = gridFor(s.id),
  topic = ["choice", "time"].includes(q.get("compare"))
    ? q.get("compare")
    : missions[s.id][0];
let rows = [],
  timer = null,
  lastWords = "",
  ready = false;
const viewer = libraryViewer($("scene"), pick, () => {
  if (ready) paint();
});
const showMethod = dialog("method", "close", "methodOpen", () => stop());
const showPicker = dialog("pinPicker", "cancel", "custom", () => stop());
const setEntries = (el, entries, selected) => {
  el.replaceChildren(
    ...entries.map(([value, name]) => new Option(name, String(value))),
  );
  el.value = String(selected);
};
const regionNames = () =>
  t(
    ["아시아", "유럽", "북중미", "남미", "아프리카·중동", "오세아니아"],
    [
      "Asia",
      "Europe",
      "North & Central America",
      "South America",
      "Africa & Middle East",
      "Oceania",
    ],
    ["アジア", "ヨーロッパ", "北中米", "南米", "アフリカ・中東", "オセアニア"],
  );
const at = () => epochs.indexOf(s.year);
const title = (id) => libraryCities[id][lang];
const question = (id) => t(...missions[id].slice(1));
const view = () => s.flat || !viewer.has3d();
function url() {
  address({
    city: s.id,
    r: s.radius,
    year: s.year,
    mode: s.mode,
    stop: s.manual == null ? "" : cellName(s.manual),
    view: view() ? "2d" : "3d",
    compare: topic,
  });
}
function controls() {
  chrome("navBook", render);
  document.documentElement.lang = lang;
  const name = title(s.id);
  const national = country(g.city.code, lang);
  put(
    "motion",
    motion
      ? t("전환 효과 끄기", "Motion on", "動きあり")
      : t("전환 효과 켜기", "Motion off", "動きなし"),
  );
  pressed($("motion"), motion);
  announce(
    "motion",
    t(
      "연도 변경 시 막대 높이 애니메이션",
      "Animate height changes between years",
      "年を変えたときの高さのアニメーション",
    ),
  );
  const chapter = t("이동도서관", "Mobile library", "移動図書館");
  const href =
    "discover.html" + args() + "&city=" + s.id + "&study=library-" + s.id;
  $("mapLink").href = $("navDiscover").href = href;
  put("navBook", chapter);
  put("navDiscover", t("도시 지도", "City map", "都市マップ"));
  put("mapLink", t("전체 도시 지도", "All cities", "都市マップへ") + " →");
  put(
    "pretitle",
    chapter +
      " · " +
      t("36개 도시의 가상 실험", "36 city simulations", "36都市の仮想実験"),
  );
  put(
    "prompt",
    t(
      "한 곳을 더 들른다면 어디가 좋을까요?",
      "Where should the library stop next?",
      "もう1か所寄るなら、どこにしますか？",
    ),
  );
  document.title = name + " · " + chapter + " · Parallel Cities";
  put("cityPin", name);
  put(
    "instruction",
    t(
      "칸을 눌러 B를 옮겨 보세요",
      "Pick a cell to move B",
      "マスを選んでBを移動",
    ),
  );
  put("country", national);
  put("older", t("비교 해설 ↓", "Compare plans ↓", "結果を比較 ↓"));
  put("methodOpen", t("계산 방법", "Method", "計算方法"));
  announce("previous", t("이전 도시", "Previous city", "前の都市"));
  announce("following", t("다음 도시", "Next city", "次の都市"));
  announce("city", t("실험 도시", "Choose a city", "都市を選択"));
  $("city").replaceChildren(
    ...regionNames().map((name, i) => {
      const node = document.createElement("optgroup");
      node.label = name;
      for (const id of ids.filter((id) => libraryCities[id].region === i))
        node.append(new Option(title(id), id));
      return node;
    }),
  );
  $("city").value = s.id;
  setEntries(
    $("radius"),
    radii.map((v) => [
      v,
      t("반경 " + v / 1000 + "km", v / 1000 + " km", "半径" + v / 1000 + "km"),
    ]),
    s.radius,
  );
  announce(
    "radius",
    t("정류장별 서비스 반경", "Service radius per stop", "停車場所の利用半径"),
  );
  put("chooseTitle", t("정류장 위치", "Stop locations", "停車場所"));
  announce(
    "choices",
    t("두 번째 정류장 선택 기준", "Choose the second stop", "2か所目の基準"),
  );
  for (const [key, n] of Object.entries(captions()))
    if (key !== "manual") put(key, n);
  announce(
    "columns",
    t(
      "인구 격자. 드래그로 회전, +와 −로 확대·축소, Home으로 원위치. 직접 선택 버튼으로 칸을 정할 수 있습니다.",
      "Population grid. Drag or use arrows to rotate, + or − to zoom, Home to reset. Use the cell picker to position B.",
      "人口分布。ドラッグか矢印で回転、＋と−で拡大縮小、Homeでリセット。マスの入力でBを選べます。",
    ),
  );
  announce(
    "topdown",
    t(
      "인구 격자를 위에서 봅니다. B는 직접 선택 버튼으로 정할 수도 있습니다.",
      "Overhead population grid. An alternative cell picker is available for B.",
      "人口分布の平面図。入力欄でもBを選べます。",
    ),
  );
  announce("in", t("확대", "Zoom in", "拡大"));
  announce("out", t("축소", "Zoom out", "縮小"));
  announce("reset", t("처음 시점", "Reset view", "視点を戻す"));
  $("reset").innerHTML = icon('<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 2v6h6"/>');
  announce(
    "epochs",
    t(
      "같은 위치에서 연도별로 비교",
      "Change year, hold sites fixed",
      "場所を固定して年別比較",
    ),
  );
  put("nearTitle", t("평균 직선거리", "Mean distance", "平均直線距離"));
  put(
    "secondTitle",
    t("B 추가로 가까워진 주민", "Added by B", "Bで増える人数"),
  );
  put("source", t("자료와 한계", "Data & limits", "出典と限界"));
  put(
    "methodTitle",
    t("인구와 거리 계산", "Population and distance", "人口と距離の計算"),
  );
  put(
    "ack",
    t(
      "중심부 표본 · 실제 운영·행정구역 통계와 다릅니다.",
      "Local sample. Simulated service, independent of city boundaries.",
      "中心部の標本による仮想体験。行政統計とは範囲が異なります。",
    ),
  );
  const closing = t("닫기", "Close", "閉じる");
  announce("close", closing);
  announce("cancel", closing);
  put(
    "otherHeading",
    t("다른 도시에서 비교해 보기", "Try a different city", "別の都市で比べる"),
  );
  put(
    "manualTitle",
    t("정류장 B를 놓을 칸", "Choose a cell for B", "Bを置くマス"),
  );
  put(
    "manualHelp",
    t(
      "왼쪽 위가 A01입니다. 2D로 보면 칸의 위치를 확인할 수 있습니다.",
      "A01 is at the upper left. Switch to 2D for the grid labels.",
      "左上はA01です。2Dでマスの位置を確認できます。",
    ),
  );
  put("longitude", t("열 · 서쪽부터", "Column from west", "西からの列"));
  put("latitude", t("행 · 북쪽부터", "Row from north", "北からの行"));
  put("place", t("여기에 정차", "Place this stop", "ここに停める"));
  put("time", t("20년 변화", "20-year change", "20年の変化"));
  put("choice", t("인원과 거리", "Reach vs distance", "人数と距離"));
  announce(
    "saveCsv",
    t(
      "격자별 5개 연도 CSV 저장",
      "Export five years of cell estimates",
      "5年分の推計値をCSVで保存",
    ),
  );
  $("rules").innerHTML = notes(g)
    .map(([h, body]) => `<h3>${h}</h3><p>${body}</p>`)
    .join("");
  const source =
    "https://data.worldpop.org/GIS/Population/Global_2000_2020_1km_UNadj/";
  $("terms").innerHTML =
    `<b>WorldPop &amp; CIESIN (2018) · <a href="https://doi.org/10.5258/SOTON/WP00671" target="_blank" rel="noopener noreferrer">WP00671 ↗</a></b>
 <p>${t("원자료", "Source folders", "原本")} · ${g.iso} · ${epochs.map((y) => `<a href="${source}${y}/${g.iso}/" target="_blank" rel="noopener noreferrer">${y}</a>`).join(" · ")}</p>
 <p><a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · <a href="https://hub.worldpop.org/geodata/summary?id=38449" target="_blank" rel="noopener noreferrer">${t("파생 데이터의 별도 이용 조건", "Source-specific licence notes", "派生データの利用条件")}</a></p>`;
}
function clockLabel() {
  const label = timer ? t("정지", "Pause", "停止") : t("재생", "Play", "再生");
  $("replay").innerHTML =
    icon(
      timer
        ? '<path d="M9 6v12m6-12v12" stroke-width="4"/>'
        : '<path d="m8 5 10 7-10 7z" fill="currentColor"/>',
    ) + `<span>${label}</span>`;
  announce("replay", label + " · 2000–2020");
}
function stop() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  clockLabel();
}
function toggle() {
  if (timer) {
    stop();
    return;
  }
  if (s.year === epochs.at(-1)) {
    s.year = epochs[0];
    paint();
  }
  timer = setInterval(() => {
    s.year = epochs[at() + 1];
    if (s.year === epochs.at(-1)) stop();
    paint();
  }, 1650);
  clockLabel();
}
function apply(x = {}, redraw = true) {
  stop();
  Object.assign(s, x);
  lastWords = "";
  if (s.mode !== "manual") s.manual = null;
  if (redraw) refresh();
  else paint();
}
function loadCity(id) {
  stop();
  g = gridFor(id);
  s.id = id;
  s.year = 2020;
  s.radius = 3000;
  s.mode = "cover";
  s.manual = null;
  lastWords = "";
  topic = missions[id][0];
  render();
}
function turn(delta) {
  loadCity(ids[(ids.indexOf(s.id) + ids.length + delta) % ids.length]);
}
function available(k) {
  return (
    g.land.has(k) && k !== options(g, s.radius).a && g.frames[4].weights[k] > 0
  );
}
function pick(k) {
  stop();
  if (!available(k)) {
    lastWords = unavailable();
    put("hint", lastWords);
    return;
  }
  apply({ mode: "manual", manual: k });
}
function opening() {
  const v = rows[at()],
    k = v.b ?? options(g, s.radius).cover;
  const range = Array.from({ length: side }, (_, i) => i);
  setEntries(
    $("col"),
    range.map((i) => [i, String.fromCharCode(65 + i)]),
    k % side,
  );
  setEntries(
    $("row"),
    range.map((i) => [i, String(i + 1).padStart(2, "0")]),
    Math.floor(k / side),
  );
  updateTrial();
  showPicker();
}
function updateTrial() {
  const k = +$("row").value * side + +$("col").value;
  $("place").disabled = !available(k);
  if (!available(k)) {
    put("gridInfo", unavailable());
    return;
  }
  const v = estimate(g, at(), s.radius, options(g, s.radius).a, k);
  put(
    "gridInfo",
    cellName(k) +
      " · " +
      atYear(s.year) +
      " · +" +
      people(v.added) +
      " · " +
      dist(v.mean),
  );
}
function line() {
  if ($("epochs").children.length) return;
  for (const year of epochs) {
    const b = document.createElement("button");
    b.append(
      document.createTextNode(year),
      document.createElement("i"),
      document.createElement("small"),
    );
    b.onclick = () => apply({ year }, false);
    $("epochs").append(b);
  }
}
function paint() {
  const v = rows[at()];
  for (const [i, b] of [...$("epochs").children].entries()) {
    b.querySelector("small").textContent = pct(rows[i].share);
    b.querySelector("i").style.setProperty("--amount", pct(rows[i].share));
    pressed(b, i === at());
    b.setAttribute(
      "aria-label",
      atYear(rows[i].year) + " · " + pct(rows[i].share),
    );
  }
  $("camera").hidden = view();
  $("viewModes").hidden = !viewer.has3d();
  pressed($("two"), view());
  pressed($("three"), !view());
  put("stamp", String(s.year));
  put(
    "labelHeight",
    view()
      ? t("색 · 이용 범위", "Colour · reach", "色は利用圏")
      : t("높이 · 추정 인구", "Height · population", "高さは推計人口"),
  );
  put(
    "statTitle",
    s.year +
      " · " +
      t("반경 내 주민 비율", "Share within reach", "利用圏内の割合"),
  );
  put("share", pct(v.share));
  put("covered", digits(v.covered) + " / " + people(v.population));
  $("firstBar").style.width = pct(v.only);
  $("addedBar").style.width = pct(v.added / v.population);
  put(
    "summary",
    t("A만 운영 ", "A only · ", "Aのみ ") +
      pct(v.only) +
      " · " +
      t("두 곳 모두 반경 안 ", "Overlap · ", "重複 ") +
      people(v.overlap),
  );
  put("increase", "+" + people(v.added));
  put("average", dist(v.mean));
  const meter = t(
    "위치 고정 · 범위 약 ",
    "Fixed stops · window ≈ ",
    "位置固定 · 範囲 約 ",
  );
  put(
    "scale",
    meter +
      Math.round((g.stepX * side) / 1000) +
      " × " +
      Math.round((g.stepY * side) / 1000) +
      " km",
  );
  for (const btn of $("comparison").children)
    pressed(btn, btn.dataset.rule === s.mode && s.year === 2020);
  viewer.draw(g, v, dark, motion, view());
  url();
}

function detail() {
  const { headline, result, text, pairs } = lesson(g, s.radius, topic);
  put(
    "what",
    title(s.id) +
      " · " +
      s.radius / 1000 +
      " km · " +
      (topic === "time" ? "2000 → 2020" : "2020"),
  );
  put(
    "question",
    s.radius === 3000 && topic === missions[s.id][0]
      ? question(s.id)
      : headline,
  );
  put("insight", result);
  put("lessonNote", text);
  pressed($("choice"), topic === "choice");
  pressed($("time"), topic === "time");
  const legend = t("반경 안", "People in range", "圏内の人口");
  $("comparison").replaceChildren(
    ...pairs.map(([name, v, rule]) => {
      const btn = document.createElement("button");
      pressed(btn, s.mode === rule && s.year === 2020);
      btn.dataset.rule = rule;
      btn.innerHTML = `<span class="pairTitle"><b>${name} · ${cellName(v.b)}</b><small>${t("2020년 배치 보기 ↑", "View in 2020 ↑", "2020年で見る ↑")}</small></span><span class="split"><span><small>${legend}</small><b>${people(v.covered)}</b></span><span><small>${$("nearTitle").textContent}</small><b>${dist(v.mean)}</b></span></span>`;
      btn.onclick = () => {
        apply({ mode: rule, year: 2020 });
        $("study").scrollIntoView({
          behavior: motion ? "smooth" : "instant",
          block: "start",
        });
        $(rule).focus({ preventScroll: true });
      };
      return btn;
    }),
  );
}
const featured = [
  "kigali",
  "bogota",
  "phnompenh",
  "singapore",
  "prague",
  "manila",
  "paramaribo",
  "auckland",
  "sanjose",
  "guatemala",
  "tallinn",
  "tunis",
];
function related() {
  const i = ids.indexOf(s.id);
  const ids2 = [
    ...new Set([
      ids[(i + 1) % ids.length],
      featured[(i + 3) % featured.length],
      featured[(i + 7) % featured.length],
      ...featured,
    ]),
  ]
    .filter((x) => x !== s.id)
    .slice(0, 3);
  $("recommend").replaceChildren(
    ...ids2.map((id) => {
      const a = document.createElement("a");
      a.href =
        "library.html" + args() + "&city=" + id + (view() ? "&view=2d" : "");
      a.innerHTML = `<b>${title(id)} ↗</b><span>${question(id)}</span>`;
      return a;
    }),
  );
}
function setHint() {
  const v = rows[at()];
  $("first").innerHTML =
    `<i>A</i> ${cellName(v.a)} · ${t("고정", "Fixed", "固定")}`;
  $("custom").innerHTML =
    `<i>B</i> ${v.b === null ? "—" : cellName(v.b)} · ${t("직접 지정", "Choose", "指定")} ›`;
  pressed($("custom"), s.mode === "manual");
  put("hint", lastWords || description(s.mode, s.radius));
  put(
    "switch",
    s.mode === "cover"
      ? t("거리 우선과 비교", "Compare shorter trips", "距離優先と比較")
      : t("인원 우선과 비교", "Compare reach", "人数優先と比較"),
  );
  for (const k of modes.slice(0, -1)) pressed($(k), k === s.mode);
}
function refresh() {
  rows = replay(g, s.radius, s.mode, s.manual);
  line();
  clockLabel();
  setHint();
  paint();
  detail();
  related();
}
function render() {
  controls();
  $("key").innerHTML = [
    ["first", t("A만", "A only", "Aのみ")],
    ["new", t("B만", "B only", "Bのみ")],
    ["both", t("중복", "Both", "両方")],
    ["out", t("범위 밖", "Beyond", "圏外")],
    ["absent", t("자료 없음", "No data", "欠損")],
  ]
    .map(([k, name]) => `<span><i class="${k}"></i>${name}</span>`)
    .join("");
  refresh();
  ready = true;
}
$("previous").onclick = () => turn(-1);
$("following").onclick = () => turn(1);
$("city").onchange = () => loadCity($("city").value);
$("radius").onchange = () => apply({ radius: Number($("radius").value) });
$("two").onclick = () => {
  s.flat = true;
  paint();
  related();
};
$("three").onclick = () => {
  s.flat = false;
  paint();
  related();
};
$("replay").onclick = toggle;
$("methodOpen").onclick = showMethod;
$("source").onclick = () => {
  showMethod();
  $("terms").scrollIntoView({ block: "end" });
};
$("custom").onclick = opening;
$("col").onchange = $("row").onchange = updateTrial;
$("place").onclick = () => {
  const k = +$("row").value * side + +$("col").value;
  if (!available(k)) return;
  $("pinPicker").close();
  pick(k);
};
for (const id of ["in", "out", "reset"])
  $(id).onclick = () => viewer.adjust(id);
$("columns").onkeydown = (e) => {
  const key = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    Home: "reset",
    "+": "in",
    "=": "in",
    "-": "out",
  }[e.key];
  if (key) {
    e.preventDefault();
    viewer.adjust(key);
  }
  if (e.key === "Enter") opening();
};
$("topdown").onkeydown = (e) => {
  if (e.key === "Enter") opening();
};
for (const id of ["choice", "time"])
  $(id).onclick = () => {
    topic = id;
    detail();
    url();
  };
for (const id of modes.slice(0, -1)) $(id).onclick = () => apply({ mode: id });
$("switch").onclick = () =>
  apply({ mode: s.mode === "cover" ? "distance" : "cover" });
$("older").onclick = () =>
  $("lesson").scrollIntoView({
    behavior: motion ? "smooth" : "instant",
    block: "start",
  });
$("saveCsv").onclick = () =>
  saveFile(
    "library-" + s.id + "-" + s.radius + "-" + s.mode + ".csv",
    csv(g, s.radius, s.mode, s.manual),
  );
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
window.addEventListener("pagehide", stop);
render();
