import {
  cities,
  cityOf,
  dates,
  types,
  series,
  timeLabel,
  focusHour,
  parseSelection,
} from "./world-model.js";
import { maps, globe } from "./world-areas.js";
import { describe } from "./world-text.js";
import { diorama } from "./world-stage.js";
import {
  $,
  put,
  pressed,
  announce,
  lang,
  t,
  chrome,
  address,
  args,
  dark,
  motion,
  badges,
  icon,
  dialog,
  saveFile,
  group,
  jumpTop,
  guideLink,
} from "./world-ui.js";

const s = parseSelection(location.search);
const sourceQuery = new URLSearchParams(location.search);
const paired = sourceQuery.get("from") === "pair";
const fixedSide = sourceQuery.get("right") === sourceQuery.get("city");
let scenario =
  new URLSearchParams(location.search).get("scenario") === "a" ? "a" : "b";
const deep = [
  "seattle",
  "paris",
  "dublin",
  "zurich",
  "mexico",
  "newyork",
  "singapore",
  "taipei",
  "buenosaires",
  "melbourne",
];
const sections = () => [
  t("아시아", "Asia", "アジア"),
  t("유럽", "Europe", "ヨーロッパ"),
  t("북미", "North America", "北米"),
  t("남미", "South America", "南米"),
  t("아프리카·걸프", "Africa & Gulf", "アフリカ・湾岸"),
  t("오세아니아", "Oceania", "オセアニア"),
];
const cls = (n) => (n > 0 ? "good" : n < 0 ? "bad" : "");
const signed = (n) => (n < 0 ? "−" : n > 0 ? "+" : "");
const num = (v, n = 3) => v.toLocaleString(lang, { maximumFractionDigits: n });
let table,
  c,
  data,
  row,
  text,
  stage,
  timer = null,
  failed = false,
  filter = -1,
  tour = 0;
const openAtlas = dialog("atlas", "closeAtlas", "browse", checkVisible);
const openNotes = dialog("notes", "closeNotes", "method", checkVisible);
const qty = (n) => {
  const amount = num(n / text.factor);
  const suffix =
    lang === "en" && n === 1 && text.unit === "parcels" ? "parcel" : text.unit;
  return amount + (text.factor === 1 && lang !== "en" ? "" : " ") + suffix;
};
const shortDate = (d, full = false) =>
  new Date(dates[d] + "T00:00:00Z").toLocaleDateString(lang, {
    month: "short",
    day: "numeric",
    ...(full ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
const compare = (id) => series(id, s.topic, s.choice).rows[s.d];
function save() {
  $("navGuide").href = guideLink(s.topic, s.id, s.h);
  const ref = s.d+Math.max(0,3-(s.d%14));
  const shift = [7,10,15].reduce((a,b)=>Math.abs(b-s.h)<Math.abs(a-s.h)?b:a);
  $("depotLink").href="moc-depot.html"+args()+"&city="+s.id+"&date="+dates[ref]+"&start="+shift;
  $("depotLink").hidden=s.topic!=="solar";
  put("depotLink",t("로봇 충전소 ","Robot depot ","充電所 ")+dates[ref].slice(5)+" →");
  const mate = sourceQuery.get(fixedSide ? "left" : "right");
  const other =
    paired && cities.some((c) => c.id === mate && c.id !== s.id)
      ? mate
      : s.id === "dublin"
        ? "dubai"
        : "dublin";
  const left = fixedSide && paired ? other : s.id;
  const right = fixedSide && paired ? s.id : other;
  $("startPair").href =
    "pair.html" +
    args() +
    "&" +
    new URLSearchParams({
      left,
      right,
      topic: s.topic,
      plan: s.choice,
      date: dates[s.d],
      hour: s.h,
      view: s.view,
      scenario,
    });
  put(
    "startPair",
    paired
      ? t("← 두 도시 비교", "← Back to pair", "← 2都市の比較")
      : t("다른 도시와 비교 →", "Compare cities →", "別の都市と比較 →"),
  );
  address({
    city: s.id,
    topic: s.topic,
    plan: s.choice,
    date: dates[s.d],
    hour: s.h,
    view: s.view,
    scenario,
  });
}
function regionMap(city, small = false) {
  const { land, urban, lakes, rivers } = maps[city.id];
  return `<svg viewBox="0 0 1000 660" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill-rule="evenodd">
 <path d="${land}" fill="var(--land)"/><path d="${urban}" fill="var(--urban)"/>
 <path d="${lakes}" fill="var(--sea)"/><path d="${rivers}" fill="none" stroke="var(--sea)" stroke-width="6"/>
 </g><circle cx="500" cy="330" r="${small ? 52 : 35}" fill="#007165" opacity=".23"/><circle cx="500" cy="330" r="${small ? 20 : 13}" stroke="white" stroke-width="5" fill="#00584f"/></svg>`;
}
function cityList() {
  const query = $("search").value.trim().toLowerCase();
  const matches = cities.filter(
    (city) =>
      (filter === -1 || city.region === filter) &&
      [city.id, city.ko, city.ja, city.en, city.code].some((v) =>
        v.toLowerCase().includes(query),
      ),
  );
  $("worldMap").innerHTML =
    `<svg viewBox="0 0 1080 540" aria-hidden="true"><path d="${globe}" fill="var(--land)" fill-rule="evenodd"/>${matches.map((k) => `<circle data-city="${k.id}" class="${k === c ? "selected" : ""}" cx="${(k.xy[0] + 180) * 3}" cy="${(90 - k.xy[1]) * 3}" r="${k === c ? 11 : 6.7}"><title>${k[lang]}</title></circle>`).join("")}</svg>`;
  $("cityList").innerHTML = matches
    .map(
      (k) =>
        `<button data-city="${k.id}" aria-pressed="${c === k}"><small>${k.code}</small>${k[lang]}</button>`,
    )
    .join("");
  $("empty").hidden = matches.length !== 0;
}
function atlas() {
  stop();
  filter = -1;
  put(
    "pickDate",
    shortDate(s.d, true) + " · " + text.title + " · " + text.options[s.choice],
  );
  $("search").value = "";
  put(
    "atlasTitle",
    t("같은 날, 다른 도시", "Same day, another city", "同じ日の別の都市"),
  );
  put(
    "empty",
    t(
      "조건에 맞는 도시가 없습니다.",
      "No matching cities.",
      "条件に合う都市がありません。",
    ),
  );
  group("regions", [t("전체", "All", "すべて"), ...sections()], 0, (i) => {
    filter = i - 1;
    Array.from($("regions").children).forEach((b, j) => pressed(b, j === i));
    cityList();
  });
  $("search").placeholder = t("도시 검색", "Find a city", "都市を検索");
  announce("search", $("search").placeholder);
  cityList();
  openAtlas();
}
$("search").oninput = cityList;
function pickCity(event) {
  const id = event.target.closest("[data-city]")?.dataset.city;
  if (!id) return;
  $("atlas").close();
  s.id = id;
  render();
  jumpTop();
}
$("cityList").onclick = $("worldMap").onclick = pickCity;
$("browse").onclick = $("allCities").onclick = atlas;

function checkVisible() {
  stage?.active(
    s.view === "scene" &&
      !$("atlas").open &&
      !$("notes").open &&
      !document.hidden,
  );
}
function applyView() {
  if (s.view === "scene" && !stage && !failed) {
    try {
      if (
        !$("model").getContext("webgl2", {
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        })
      )
        throw Error("no WebGL2");
      stage = diorama($("model"));
    } catch {
      failed = true;
    }
  }
  if (failed) s.view = "map";
  const map = s.view === "map";
  $("model").hidden = $("toolbar").hidden = $("projection").hidden = map;
  $("geography").hidden = !map;
  $("scene").disabled = failed;
  pressed($("map"), map);
  pressed($("scene"), !map);
  if (map)
    $("geography").innerHTML =
      regionMap(c) +
      `<div class="caption">Natural Earth<br>↑ N · ${c[lang]}</div>`;
  put(
    "sceneType",
    map
      ? failed
        ? t("3D 미지원 · 지도 보기", "3D unavailable · Map", "3D非対応 · 地図")
        : t("연두색은 시가지", "Urban areas in green", "緑は市街地")
      : t(
          "가상 모형 · 드래그로 회전",
          "Model · Drag to rotate",
          "模型 · ドラッグで回転",
        ),
  );
  stage?.animate(motion);
  checkVisible();
}
for (const mode of ["scene", "map"])
  $(mode).onclick = () => {
    s.view = mode;
    applyView();
    hour();
  };
for (const command of ["out", "in", "reset"])
  $(command).onclick = () => stage?.control(command);
$("model").addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  failed = true;
  stage?.active(false);
  s.view = "map";
  applyView();
  hour();
});
$("model").addEventListener("webglcontextrestored", () => {
  failed = false;
  stage?.dispose();
  stage = null;
  s.view = "scene";
  applyView();
  hour();
});
$("model").onkeydown = (event) => {
  const key = new Map([
    ["ArrowLeft", "left"],
    ["ArrowRight", "right"],
    ["ArrowUp", "up"],
    ["ArrowDown", "down"],
    ["+", "in"],
    ["=", "in"],
    ["-", "out"],
    ["0", "reset"],
    ["Home", "reset"],
  ]).get(event.key);
  if (key) {
    event.preventDefault();
    stage?.control(key);
  }
};
function headline() {
  put("code", c.code);
  put(
    "region",
    sections()[c.region] + " · " + t("도시 선택", "Change", "都市を選択"),
  );
  put("cityName", c[lang]);
  put("question", text.question);
  put("hint", text.hint);
  announce(
    "browse",
    c[lang] +
      " · " +
      t("36개 도시에서 선택", "Choose from 36 cities", "36都市から選ぶ"),
  );
  document.title = `${c[lang]} · ${text.title} · Parallel Cities`;
  group(
    "topics",
    types.map((k) => badges[k] + table[k].title),
    types.indexOf(s.topic),
    (i) => {
      if (types[i] === s.topic) return;
      stop();
      s.topic = types[i];
      s.choice = 1;
      highlight("high");
      render();
      $("topics").children[i].focus({ preventScroll: true });
    },
    "data-topic",
  );
  put("method", t("계산 근거", "How it works", "計算方法"));
  $("random").innerHTML =
    icon(
      '<path d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c2 0 3-2 4-3m4-6 3-3h4m-4-4 4 4-4 4"/>',
    ) + t("다른 사례", "Next story", "別の事例");
  put("map", t("지도", "Map", "地図"));
  put("dateLabel", t("날짜", "Date", "日付"));
  put("chartName", text.chart);
  put("chartKey", text.key);
  const titles = {
    hour: t("현지 시각", "Local time", "現地時刻"),
    backHour: t("한 시간 전", "Previous hour", "1時間前"),
    forward: t("한 시간 뒤", "Next hour", "1時間後"),
    speed: t("재생 속도", "Playback speed", "再生速度"),
    date: t("비교할 날짜", "Sample date", "比較する日"),
    model: t(
      "방향키로 회전, +와 −로 확대·축소, 0으로 초기화",
      "Arrow keys to rotate, + and − to zoom, 0 to reset",
      "矢印で回転、+と−で拡大縮小、0でリセット",
    ),
    reset: t("시점 초기화", "Reset view", "視点を戻す"),
    in: t("확대", "Zoom in", "拡大"),
    out: t("축소", "Zoom out", "縮小"),
    closeNotes: t("닫기", "Close", "閉じる"),
    closeAtlas: t("닫기", "Close", "閉じる"),
  };
  for (const [id, x] of Object.entries(titles)) announce(id, x);
  $("date").replaceChildren(
    ...dates.map((_, i) => new Option(shortDate(i), i, false, i === s.d)),
  );
  $("tickers").replaceChildren(
    ...[0, 6, 12, 18, 23].map((h) => {
      const el = document.createElement("span");
      el.textContent = timeLabel(c, s.d, h);
      el.style.left = (100 * h) / 23 + "%";
      return el;
    }),
  );
  put(
    "sourceText",
    t(
      "2025년 2·5·8·11월, 각 14일 · NASA POWER 격자 추정치 · 운영 결과는 모의실험",
      "14 days each in Feb, May, Aug and Nov 2025 · NASA POWER grid estimates · Simulated operations",
      "2025年2・5・8・11月に各14日 · NASA POWERの格子推定値 · 運用はシミュレーション",
    ),
  );
}

function plot() {
  const water = s.topic === "water",
    cinema = s.topic === "cinema",
    solar = s.topic === "solar";
  const values = row.frames.map((f) =>
    solar ? [f.generated, f.used] : [f.flowA, f.flowB],
  );
  const max = Math.max(...values.flat(), 1);
  const maxHeight = 50,
    baseline = 59;
  $("graph").setAttribute("viewBox", "0 0 920 68");
  $("graph").innerHTML =
    `<path d="M-18 59H938M-18 34H938M-18 9H938" stroke="var(--border)" stroke-width="1" fill="none"/>` +
    values
      .map(([a, b], i) => {
        const x = 40 * i,
          fa = (a / max) * maxHeight,
          fb = (b / max) * maxHeight;
        if (cinema)
          return [a, b]
            .map((slot, j) =>
              slot
                ? `<rect x="${x - 16}" y="${8 + j * 26}" width="32" height="21" rx="4" fill="${row.frames[i].suitable ? (j ? "var(--value)" : "var(--muted)") : "var(--wash)"}" stroke="${j ? "var(--value)" : "var(--muted)"}" stroke-width="2"/>`
                : "",
            )
            .join("");
        return `<rect x="${x - 14}" y="${baseline - fa}" width="${water ? 13 : 28}" height="${fa}" rx="2.4" fill="${solar || water ? "var(--chart)" : "var(--muted)"}"/><rect x="${x + (water ? 1 : -9)}" y="${baseline - fb}" width="${water ? 13 : 18}" height="${fb}" rx="2" fill="var(--value)"/>`;
      })
      .join("") +
    '<g id="cursor"><rect x="-17" y="4" width="34" height="60" rx="5" fill="var(--accent)" opacity=".12"/><path d="M0 6V63" fill="none" stroke="var(--ink)" vector-effect="non-scaling-stroke" stroke-width="1.4"/><path d="M-8 2H8L0 10Z" fill="var(--ink)"/></g>';
}
function projection() {
  const choices = {
    water: [
      t("수돗물만", "Mains", "水道のみ"),
      qty(row.value * 10) + t(" 탱크", " tank", "タンク"),
    ],
    solar: [t("전력망만", "Grid", "買電のみ"), num(row.value / 1000) + " kW"],
    courier: [
      t("기본 배송", "Usual", "通常"),
      t("시간당 +", "Extra +", "毎時 +") + row.value + t("건", "", "件"),
    ],
    cinema:
      s.topic === "cinema"
        ? [timeLabel(c, s.d, 16), timeLabel(c, s.d, row.value)]
        : null,
  }[s.topic];
  $("projection").setAttribute(
    "aria-label",
    t(
      "모형에 표시할 운영 조건",
      "Operating plan shown in the model",
      "模型に表示する運用条件",
    ),
  );
  for (const [i, key] of ["baseCase", "newCase"].entries()) {
    put(key, choices[i]);
    const label =
      t("3D 보기", "3D view", "3D表示") +
      " · " +
      (i ? text.b : text.a) +
      " · " +
      choices[i];
    $(key).setAttribute("aria-label", label);
    $(key).title = label;
    pressed($(key), scenario === (i ? "b" : "a"));
  }
  $("model").setAttribute(
    "aria-label",
    c[lang] +
      " · " +
      choices[scenario === "a" ? 0 : 1] +
      " · " +
      t(
        "드래그나 방향키로 회전, 0으로 초기화",
        "Drag or use arrows to rotate, 0 to reset",
        "ドラッグまたは矢印で回転、0でリセット",
      ),
  );
}
for (const [i, key] of ["baseCase", "newCase"].entries()) {
  $(key).onclick = () => {
    scenario = i ? "b" : "a";
    projection();
    hour();
  };
}
function frameLabel(f) {
  if (s.view === "scene" && scenario === "a") {
    if (s.topic === "solar")
      return t("전력망", "Grid", "買電") + " · " + f.need + " Wh";
    if (s.topic === "water")
      return t("수돗물", "Mains", "水道水") + " · " + qty(f.need);
    if (s.topic === "courier")
      return t(
        "대기 " + f.a + "건 · 배송 " + f.dispatchedA + "건",
        "Queue " + f.a + " · Sent " + f.dispatchedA,
        "待ち" + f.a + "件 · 配送" + f.dispatchedA + "件",
      );
    if (!f.slotA)
      return t(
        "기본안 · 상영 시간 외",
        "Original · Off hours",
        "当初案 · 上映時間外",
      );
    if (f.suitable)
      return t("기본안 · 상영 중", "Original · Playing", "当初案 · 上映中");
  }
  if (s.topic === "water")
    return t(
      `저장 ${qty(f.tank)} · 사용 ${qty(f.draw)}`,
      `${qty(f.tank)} stored · ${qty(f.draw)} used`,
      `残量 ${qty(f.tank)} · 使用 ${qty(f.draw)}`,
    );
  if (s.topic === "courier" && s.view === "scene")
    return t(
      "대기 " + f.b + "건 · 배송 " + f.dispatchedB + "건",
      "Queue " + f.b + " · Sent " + f.dispatchedB,
      "待ち" + f.b + "件 · 配送" + f.dispatchedB + "件",
    );
  if (s.topic === "courier")
    return t(
      `대기 ${f.a}건 → ${f.b}건`,
      `Queue · ${f.a} → ${f.b}`,
      `待ち ${f.a}件 → ${f.b}件`,
    );
  if (s.topic === "solar")
    return t(
      `발전 ${f.generated} Wh · 충전 ${f.used} Wh`,
      `${f.generated} Wh solar · ${f.used} Wh used`,
      `発電 ${f.generated} Wh · 充電 ${f.used} Wh`,
    );
  if (!(s.view === "scene" && scenario === "a") && !f.slotB)
    return t(
      "변경안 · 상영 시간 외",
      "New schedule · Off hours",
      "変更後 · 上映時間外",
    );
  if (f.suitable)
    return t("변경안 · 상영 중", "New schedule · Playing", "変更後 · 上映中");
  return f.rain >= 0.2 && f.sun > 150
    ? t(
        "비와 햇빛으로 상영 보류",
        "On hold · Rain and sun",
        "雨と日差しで見送り",
      )
    : f.rain >= 0.2
      ? t("비로 상영 보류", "On hold · Rain", "雨で見送り")
      : t("햇빛이 강해 상영 보류", "On hold · Too bright", "日差しで見送り");
}
function hour() {
  const f = row.frames[s.h];
  const label = timeLabel(c, s.d, s.h);
  put("time", label);
  put(
    "local",
    shortDate(s.d) + "\n" + t("현지 시각", "Local time", "現地時刻"),
  );
  $("sky").dataset.sky =
    s.view === "map"
      ? "map"
      : f.sun === 0
        ? "night"
        : f.rain >= 0.5
          ? "storm"
          : f.sun < 90
            ? "dusk"
            : "day";
  put("banner", frameLabel(f));
  const readings = [
    [t("기온", "Temp", "気温"), num(f.temp) + " °C"],
    [t("강수량", "Rain", "降水量"), num(f.rain) + " mm"],
    [t("일사량", "Sun", "日射量"), num(f.sun) + " Wh/m²"],
    [t("풍속", "Wind", "風速"), num(f.wind) + " m/s"],
  ];
  $("readings").innerHTML = readings
    .map(([nm, v]) => `<div><span>${nm}</span>${v}</div>`)
    .join("");
  $("hour").value = s.h;
  $("hour").setAttribute("aria-valuetext", label + " · " + frameLabel(f));
  $("cursor").setAttribute("transform", "translate(" + s.h * 40 + ",0)");
  $("backHour").disabled = s.h === 0;
  $("forward").disabled = s.h === 23;
  if (s.view === "scene") stage?.set(row, s.h, dark, scenario);
  if (s.h === 23 && timer) stop();
  save();
}
function playText() {
  put(
    "play",
    timer
      ? t("Ⅱ 정지", "Ⅱ Pause", "Ⅱ 停止")
      : t("▶ 재생", "▶ Play", "▶ 再生"),
  );
  pressed($("play"), timer != null);
}
function stop() {
  clearInterval(timer);
  timer = null;
  playText();
}
function start() {
  stop();
  if (s.h === 23) {
    s.h = 0;
    hour();
  }
  timer = setInterval(
    () => {
      s.h = Math.min(23, s.h + 1);
      hour();
    },
    1200 / Number($("speed").value),
  );
  playText();
}
$("play").onclick = () => (timer ? stop() : start());
$("speed").onchange = () => {
  if (timer) start();
};
$("hour").oninput = () => {
  stop();
  s.h = Number($("hour").value);
  hour();
};
$("backHour").onclick = () => {
  stop();
  s.h = Math.max(0, s.h - 1);
  hour();
};
$("forward").onclick = () => {
  stop();
  s.h = Math.min(23, s.h + 1);
  hour();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
  checkVisible();
});
window.addEventListener("pagehide", (e) => {
  stop();
  if (!e.persisted) stage?.dispose();
});
function highlight(which) {
  row = series(s.id, s.topic, s.choice)[which];
  s.d = row.d;
  s.h = focusHour(row);
}
function explanation() {
  const w = row.frames;
  if (s.topic === "courier") {
    const peak = w.find((f) => f.a === row.a);
    const rain = w.filter((f) => f.capacityA && f.wet).length;
    return rain === 0
      ? t(
          "영업 중에는 비가 기준보다 적게 내려 추가 배송이 필요 없었습니다.",
          "Rain stayed below the threshold during service. Backup was never called.",
          "営業時間内に雨が基準に達せず、応援は不要でした。",
        )
      : t(
          `영업 중 비가 기준을 넘은 시간은 ${rain}시간입니다. 기본 배송의 대기 물량은 ${timeLabel(c, s.d, peak.h)}에 가장 많았습니다.`,
          `Rain triggered backup for ${rain} h. The regular queue peaked at ${timeLabel(c, s.d, peak.h)}.`,
          `雨が基準に達したのは営業中の${rain}時間。通常の待ち件数は${timeLabel(c, s.d, peak.h)}に最大です。`,
        );
  }
  if (s.topic === "water") {
    const spill = w.reduce((n, f) => n + f.overflow, 0);
    return t(
      `전날에서 넘어온 물은 ${qty(w[0].opening)}, 오늘 넘친 물은 ${qty(spill)}입니다.`,
      `${qty(w[0].opening)} carried in from the previous day. Today’s overflow was ${qty(spill)}.`,
      `前日からの持ち越しは${qty(w[0].opening)}、今日あふれた水は${qty(spill)}です。`,
    );
  }
  if (s.topic === "solar") {
    const generated = w.reduce((n, f) => n + f.generated, 0);
    return t(
      `발전량 ${qty(generated)} 중 ${qty(generated - row.delta)}는 바로 쓸 곳이 없어 남았습니다.`,
      `Of ${qty(generated)} generated, ${qty(generated - row.delta)} exceeded simultaneous demand.`,
      `発電量 ${qty(generated)}のうち ${qty(generated - row.delta)}は充電に使い切れませんでした。`,
    );
  }
  const gains = w.filter((f) => f.b && !f.a),
    losses = w.filter((f) => f.a && !f.b);
  const format = (list) =>
    list.map((f) => timeLabel(c, s.d, f.h)).join(", ") || "—";
  return t(
    `새로 상영할 수 있는 시간은 ${format(gains)}. 빠진 시간은 ${format(losses)}.`,
    `Gained · ${format(gains)}. Lost · ${format(losses)}.`,
    `追加された上映枠は${format(gains)}。外れた枠は${format(losses)}。`,
  );
}
const mobile = matchMedia("(max-width:739px)");
function locateControls() {
  const controls = document.querySelector(".controls");
  if (mobile.matches)
    $("stage").insertBefore(controls, document.querySelector(".timeline"));
  else $("decision").insertBefore(controls, $("why"));
}
mobile.addEventListener("change", locateControls);
locateControls();
function decision() {
  put(
    "status",
    t("하루 비교", "One day", "1日の比較") + "  ·  " + shortDate(s.d, true),
  );
  const delta = row.delta;
  $("result").className = cls(delta);
  $("result").innerHTML =
    `<b>${delta === 0 ? t("차이 없음", "No change", "変化なし") : (s.topic === "cinema" ? signed(delta) : "") + qty(Math.abs(delta))}</b><span>${text.label}</span>`;
  const max = Math.max(row.a, row.b, 1);
  const isFilm = s.topic === "cinema";
  $("bars").innerHTML = [row.a, row.b]
    .map((v, i) => {
      const title =
        (i ? text.b : text.a) +
        (isFilm ? " · " + timeLabel(c, s.d, i ? row.value : 16) : "");
      return `<div class="topline"><span>${title}</span><b>${qty(v)}</b></div><div class="rail"><i class="${i ? (delta < 0 ? "neg" : "option") : ""}" style="width:${(v / max) * 100}%"></i></div>`;
    })
    .join("");
  put("knob", text.knob);
  put(
    "quick",
    t("하루", "Day", "1日") + " · " + qty(row.a) + " → " + qty(row.b),
  );
  put("reason", explanation());
  group(
    "plans",
    isFilm ? [13, 17, 19].map((h) => timeLabel(c, s.d, h)) : text.options,
    s.choice,
    (i) => {
      if (i === s.choice) return;
      stop();
      s.choice = i;
      scenario = "b";
      refresh();
      $("plans").children[i].focus({ preventScroll: true });
    },
  );
  put("why", text.why);
  put("spanTitle", t("56일 비교", "56 days", "56日間の比較"));
  put(
    "win",
    t(
      `${data.up}일 개선`,
      `Better on ${data.up} ${data.up === 1 ? "day" : "days"}`,
      `改善 ${data.up}日`,
    ),
  );
  const key = [
    [t("개선", "Better", "改善"), data.up, "good"],
    [t("동일", "Same", "同じ"), data.tie, ""],
    [t("악화", "Worse", "悪化"), data.down, "bad"],
  ];
  $("calendar").innerHTML = [0, 14, 28, 42]
    .map((from) => {
      const name = new Date(dates[from] + "T00:00Z").toLocaleDateString(lang, {
        month: "short",
        timeZone: "UTC",
      });
      return `<div><strong>${name}</strong><div class="strip">${data.rows
        .slice(from, from + 14)
        .map((x) => {
          const msg =
            shortDate(x.d) + " · " + signed(x.delta) + qty(Math.abs(x.delta));
          return `<button type="button" data-day="${x.d}" tabindex="${x.d === s.d ? 0 : -1}" aria-pressed="${x.d === s.d}" aria-label="${msg}" class="dot ${cls(x.delta)} ${x.d === s.d ? "active" : ""}" title="${msg}"></button>`;
        })
        .join("")}</div></div>`;
    })
    .join("");
  $("keyline").innerHTML = key
    .map(([k, v, sign]) => `<span><i class="dot ${sign}"></i>${k} ${v}</span>`)
    .join("");
  const presets = ["high", "middle", "low"];
  const labels = [
    t("가장 큰 효과", "Best day", "最大の効果"),
    t("중간 사례", "Midpoint", "中間の例"),
    data.down
      ? t("반대 결과", "Backfire", "逆効果")
      : t("최소 효과", "Least gain", "最小の効果"),
  ];
  const same = data.high.delta === data.low.delta;
  const indices = same ? [0, 27, 55] : presets.map((k) => data[k].d);
  if (same) labels.splice(0, 3, ...indices.map((i) => shortDate(i)));
  group("jump", labels, indices.indexOf(s.d), (i) => {
    stop();
    s.d = indices[i];
    s.h = focusHour(data.rows[s.d]);
    refresh();
    $("jump").children[i].focus({ preventScroll: true });
  });
}
$("calendar").onclick = (e) => {
  const day = e.target.dataset.day;
  if (day !== undefined) {
    stop();
    s.d = Number(day);
    s.h = focusHour(data.rows[s.d]);
    refresh();
    $("calendar")
      .querySelector('[data-day="' + s.d + '"]')
      .focus({ preventScroll: true });
  }
};
$("calendar").onkeydown = (e) => {
  const delta = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -7,
    ArrowDown: 7,
    Home: -s.d,
    End: 55 - s.d,
  }[e.key];
  if (!Number.isInteger(delta)) return;
  e.preventDefault();
  $("calendar")
    .querySelector(
      '[data-day="' + Math.min(55, Math.max(0, s.d + delta)) + '"]',
    )
    .click();
};
$("date").onchange = () => {
  stop();
  s.d = Number($("date").value);
  refresh();
};

function details() {
  stop();
  put("notesTitle", c[lang] + " · " + text.title);
  const w = row.frames,
    sum = (k) => w.reduce((n, f) => n + f[k], 0);
  const outcome = {
    solar: t(
      `발전 ${qty(sum("generated"))} 중 충전에 ${qty(sum("used"))}를 쓰고 ${qty(sum("unused"))}가 남았습니다.`,
      `Of ${qty(sum("generated"))} generated, ${qty(sum("used"))} went to charging and ${qty(sum("unused"))} was unused.`,
      `発電量 ${qty(sum("generated"))}のうち充電に ${qty(sum("used"))}を使い、残りは ${qty(sum("unused"))}でした。`,
    ),
    water: t(
      `시작 ${qty(w[0].opening)}, 유입 ${qty(sum("inflow"))}, 넘친 물 ${qty(sum("overflow"))}, 사용 ${qty(sum("draw"))}, 남은 물 ${qty(w[23].tank)}`,
      `Start ${qty(w[0].opening)} · Inflow ${qty(sum("inflow"))} · Spill ${qty(sum("overflow"))} · Draw ${qty(sum("draw"))} · End ${qty(w[23].tank)}`,
      `開始時 ${qty(w[0].opening)} · 流入 ${qty(sum("inflow"))} · あふれた量 ${qty(sum("overflow"))} · 使用 ${qty(sum("draw"))} · 残量 ${qty(w[23].tank)}`,
    ),
    courier: t(
      `비가 온 영업 시간은 ${w.filter((f) => f.wet && f.capacityA).length}시간입니다. 마감 때 남은 물량은 기본 ${w[23].a}건, 추가 대응 ${w[23].b}건입니다.`,
      `${w.filter((f) => f.wet && f.capacityA).length} rainy hours during service. Parcels still waiting at closing time · regular ${w[23].a}, backup ${w[23].b}.`,
      `営業中の雨の時間は${w.filter((f) => f.wet && f.capacityA).length}時間。閉店時には通常で${w[23].a}件、応援ありで${w[23].b}件が残ります。`,
    ),
    cinema:
      t(
        "실제로 바뀐 상영 시간",
        "Change in qualifying slots",
        "条件を満たす枠の変化",
      ) +
      " · " +
      (w
        .filter((f) => f.a !== f.b)
        .map((f) => (f.b ? "+" : "−") + timeLabel(c, s.d, f.h))
        .join(" / ") || t("동일", "Same", "同じ")),
  }[s.topic];
  const min = c.offsets[Math.floor(s.d / 14)];
  const local = `${c.tz} (UTC${min < 0 ? "−" : "+"}${Math.floor(Math.abs(min) / 60)}:${String(Math.abs(min) % 60).padStart(2, "0")})`;
  $("details").innerHTML =
    `<h3>${shortDate(s.d, true)} · ${local}</h3><p>${outcome}</p>
 <h3>${text.knob} · ${s.topic === "cinema" ? timeLabel(c, s.d, row.value) : text.options[s.choice]}</h3>
 <p>${text.why}</p><p>${text.details}</p>
 <h3>${t("처음 보이는 날과 시간", "How the opening frame is chosen", "最初の日時の選び方")}</h3>
 <p>${t("처음에는 차이가 가장 큰 날을 보여 줍니다. 각 실험에서 충전에 쓴 태양광, 빗물 유입량, 기본 대기 물량, 상영 차이가 두드러지는 시각을 골랐습니다. 중간 사례는 개선 폭 순서로 28번째 날입니다. 날짜를 바꾸거나 같은 날짜로 다른 도시를 비교해 보세요.", "The default is a day with the greatest improvement. The replay highlights solar use, rain inflow, the baseline queue or a changed film slot. Midpoint is day 28 when sorted by improvement. Change the date or keep it while switching cities.", "初期表示は効果が最も大きい日です。太陽光の利用、雨水の流入、通常の配送待ち、上映枠の変化に注目して時刻を選んでいます。中間の例は改善幅の小さい順で28日目です。日付を変えるか、同じ日の別の都市を比べてください。")}</p>
 <h3>${t("지역 기상과 가상 도시", "Weather and the scene", "地域の気象と仮想の街")}</h3>
 <p>${t("각 도시 중심 부근의 시간별 격자 추정치를 현지 시각으로 표시했습니다. 2·5·8·11월 첫 월요일부터 14일씩 뽑은 표본입니다. 뭄바이는 매시 30분부터 한 시간 단위로 계산합니다. 각 수치는 해당 한 시간을 처리한 뒤의 상태입니다.", "Hourly gridded estimates near the city centre, in local time. Four 14-day samples begin on the first Monday of February, May, August and November. Mumbai’s intervals start at half past the hour. Each frame shows state after the labelled interval.", "都市中心付近の1時間ごとの格子推定値を現地時間で表示します。2・5・8・11月の第1月曜日から各14日を抽出しました。ムンバイは毎時30分からの1時間です。各時刻の値はその1時間を計算した後の状態です。")}</p>
 <p>${t("도시마다 같은 가상 수요와 규칙을 적용합니다. 3D 장면은 설명용 모형입니다. 지도는 Natural Earth의 지형과 시가지를 단순화했습니다. 연간 예측이나 실제 운영 실적을 나타내지 않습니다.", "The same hypothetical demand and rules apply in every city. The 3D scene is illustrative. Maps simplify Natural Earth terrain and urban areas. This sample does not estimate annual performance or describe actual operations.", "各都市で同じ仮想需要とルールを用います。3Dは説明用の模型です。地図はNatural Earthの地形と市街地を簡略化しました。年次予測や実績を示すものではありません。")}</p>
 <p>NASA POWER · MERRA-2 / SYN1deg · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · ${c.xy[1]}°, ${c.xy[0]}°</p>
 <a href="${c.source}" target="_blank" rel="noopener">NASA POWER · JSON ↗</a><a href="https://power.larc.nasa.gov/docs/acknowledgements/" target="_blank" rel="noopener">${t("자료 출처", "Data credits", "データの出典")} ↗</a>
 <div class="presets"><button id="exportDay">${t("시간별 계산표 받기", "Hourly CSV", "1時間ごとのCSV")} ↓</button><button id="exportSample">${t("56일 비교표 받기", "56-day CSV", "56日間のCSV")} ↓</button></div>`;
  $("exportDay").onclick = () => exportData(true);
  $("exportSample").onclick = () => exportData(false);
  openNotes();
}
function exportData(hourly) {
  const unit = { solar: "Wh", water: "dL", courier: "parcels", cinema: "hour" }[
    s.topic
  ];
  const valueUnit = {
    solar: "W",
    water: "L",
    courier: "extra_parcels_h",
    cinema: "first_hour_local",
  }[s.topic];
  const prefix = [
    "city",
    "timezone",
    "date",
    "simulation",
    valueUnit,
    "AB_unit",
    "weather_credit",
    "weather_license",
  ];
  const context = (r) => [
    s.id,
    c.tz,
    r.date,
    s.topic,
    row.value,
    unit,
    "NASA POWER (sampled and rounded)",
    "CC BY 4.0",
  ];
  const columns = Object.keys(row.frames[0]).filter(
    (k) => !["h", "temp", "sun", "rain", "wind"].includes(k),
  );
  const records = hourly
    ? [
        [
          ...prefix,
          "local_start",
          "temp_C",
          "rain_mm",
          "solar_Wh_m2",
          "wind_m_s",
          ...columns,
        ],
        ...row.frames.map((f) => [
          ...context(row),
          timeLabel(c, s.d, f.h),
          f.temp,
          f.rain,
          f.sun,
          f.wind,
          ...columns.map((k) => f[k]),
        ]),
      ]
    : [
        [...prefix, "A", "B", "improvement"],
        ...data.rows.map((r) => [...context(r), r.a, r.b, r.delta]),
      ];
  saveFile(
    `parallel-${s.id}-${s.topic}-${row.value}-${hourly ? row.date : "56d"}.csv`,
    records.map((r) => r.join(",")).join("\r\n") + "\r\n",
  );
}
$("method").onclick = details;

const trail = [
  ["newyork", "cinema", "low"],
  ["cairo", "water", "high"],
  ["santiago", "solar", "high"],
  ["seattle", "courier", "high"],
  ["tokyo", "water", "middle"],
  ["paris", "solar", "low"],
  ["melbourne", "cinema", "low"],
  ["bogota", "courier", "high"],
  ["dubai", "courier", "middle"],
  ["nairobi", "cinema", "high"],
  ["dublin", "solar", "high"],
  ["mumbai", "water", "high"],
  ["singapore", "courier", "high"],
];
$("random").onclick = () => {
  stop();
  let item = trail[tour++ % trail.length];
  if (s.id === item[0] && s.topic === item[1])
    item = trail[tour++ % trail.length];
  [s.id, s.topic] = item;
  s.choice = 1;
  highlight(item[2]);
  render();
};
const cache = new Map();
function allOnDate() {
  // Retain daily summaries only, not every 3D scene or hourly frame.
  const key = [s.topic, s.choice].join("/");
  if (!cache.has(key)) {
    const daily = cities.map((city) =>
      series(city.id, s.topic, s.choice).rows.map(({ id, a, b, delta }) => ({
        id,
        a,
        b,
        delta,
      })),
    );
    cache.set(key, daily);
  }
  return cache.get(key).map((rows) => rows[s.d]);
}
function related() {
  put(
    "otherTitle",
    t(
      "같은 날 다른 도시에선?",
      "Same day, different cities",
      "同じ日の別の都市",
    ),
  );
  put(
    "allCities",
    t("36개 도시 보기", "All 36 cities", "全36都市を見る") + " →",
  );
  const all = allOnDate(),
    others = all.filter((v) => v.id !== s.id).sort((a, b) => b.delta - a.delta);
  const distinct = others.filter(
    (r, i) => i === 0 || r.delta !== others[i - 1].delta,
  );
  const four =
    distinct.length >= 4
      ? [0, 0.33, 0.67, 1].map(
          (n) => distinct[Math.round(n * (distinct.length - 1))],
        )
      : [...new Set([...distinct, ...others.slice().reverse()])].slice(0, 4);
  put(
    "direction",
    shortDate(s.d, true) +
      " · " +
      text.a +
      " → " +
      text.b +
      " · " +
      (s.topic === "cinema"
        ? timeLabel(c, s.d, row.value)
        : text.options[s.choice]),
  );
  put(
    "allLabel",
    t(
      "36개 도시의 하루 결과 비교",
      "Compare all 36 cities on this day",
      "同じ日の全36都市を比較",
    ),
  );
  const sorted = all
    .slice()
    .sort(
      (a, b) =>
        b.delta - a.delta ||
        cityOf(a.id)[lang].localeCompare(cityOf(b.id)[lang], lang),
    );
  $("allOutcomes").innerHTML = sorted
    .map((r) => {
      const city = cityOf(r.id),
        unit = text.factor === 1 && lang !== "en" ? text.unit : " " + text.unit;
      return `<button data-city="${r.id}" aria-pressed="${r.id === s.id}"><span>${city[lang]}</span> <b>${num(r.a / text.factor)} → ${num(r.b / text.factor)}${unit}</b></button>`;
    })
    .join("");
  $("allOutcomes").onclick = (e) => {
    const id = e.target.closest("button")?.dataset.city;
    if (!id) return;
    stop();
    s.id = id;
    render();
    jumpTop();
  };
  $("deck").innerHTML = four
    .map((r) => {
      const city = cityOf(r.id);
      return `<button data-city="${city.id}"><div class="image">${regionMap(city, true)}</div><small>${city.code} · ${city[lang]}</small><b>${qty(r.a)} → ${qty(r.b)}</b></button>`;
    })
    .join("");
  $("deck").onclick = (event) => {
    const id = event.target.closest("button")?.dataset.city;
    if (!id) return;
    stop();
    s.id = id;
    render();
    jumpTop();
  };
  put(
    "deepTitle",
    t(
      "도시가 직접 공개한 통행 기록",
      "Explore local street and transit records",
      "各都市が公開した通行記録",
    ),
  );
  $("cityLinks").innerHTML = deep
    .map((id, i) => {
      const title = [
        t("다리 통행", "Bridge", "橋の通行"),
        t("자전거길", "Cycle routes", "自転車道"),
        t("보행량", "Footfall", "歩行者"),
        t("15분 교통량", "15-min counts", "15分交通量"),
        t("공유 자전거", "Bike share", "シェア自転車"),
        t("지하철", "Subway", "地下鉄"),
        t("빈 택시", "Taxis", "空車タクシー"),
        t("지하철 안내", "Metro sign", "地下鉄案内"),
        t("개찰구", "Turnstiles", "改札"),
        t("이동 매대", "Cart", "移動販売"),
      ][i];
      const href =
        id === "melbourne"
          ? "melbourne.html" + args()
          : "counters.html" + args() + "&city=" + id;
      return `<a href="${href}">${cityOf(id)[lang]} · ${title} →</a>`;
    })
    .join("");
  if (deep.includes(s.id) && s.id !== "melbourne")
    $("navCounts").href += "&city=" + s.id;
}
function refresh() {
  data = series(s.id, s.topic, s.choice);
  row = data.rows[s.d];
  $("date").value = s.d;
  $("navCounts").href = "counters.html" + args();
  $("navReach").href =
    "reach.html" +
    args() +
    (["nairobi", "tokyo", "newyork", "london", "paris", "dubai"].includes(s.id)
      ? "&city=" + s.id
      : "");
  decision();
  projection();
  plot();
  hour();
  related();
  playText();
}
function render() {
  chrome("navHome", render);
  c = cityOf(s.id);
  table = describe(t);
  text = table[s.topic];
  headline();
  applyView();
  refresh();
}
render();
