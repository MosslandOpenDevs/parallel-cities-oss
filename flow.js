import { experiment } from "./han-model.js";
import { population, solve, measure, seed } from "./flow-model.js";
import {
  W,
  H,
  basemap,
  fit,
  frame,
  layer,
  projection,
  ramps,
} from "./flow-map.js";
import {
  clock,
  head,
  hold,
  languageMenu,
  load,
  number,
  otherPages,
  room,
  seconds,
  siteLinks,
  touch,
  tr,
  write,
} from "./site.js";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);
const everyone = 680;
const people = (n) => tr(number(n) + "명", number(n), number(n) + "人");
const minutes = (sum) => {
  const text = number(sum / 60, 1);
  return tr(text + "분", text + "\u00a0min", text + "分");
};
/** The new bridge of a city, or none. */
const bridge = (key) =>
  key === "base"
    ? tr("새 다리 없음", "No new bridge", "新しい橋なし").replaceAll(" ", "\u00a0")
    : tr(key + "\u00a0가상교", "Bridge\u00a0" + key, "橋" + key);
const modes = ["flow", "live", "gain", "sky"];
// On a phone the maps are lower. All areas still fit.
const home = () => ({
  x: -650,
  y: 0,
  zoom: matchMedia("(max-width: 759px)").matches ? 0.85 : 1,
});
let view = home(),
  mode = "flow",
  keys = ["A", "B"],
  initial = keys,
  zones = 34,
  stats,
  layers,
  selected = null,
  all = false,
  t = 100,
  running = !reducedMotion,
  day = !matchMedia("(prefers-color-scheme: dark)").matches,
  end,
  request = 0,
  sky = null;

const panels = keys.map((_, i) => {
  const panel = document.createElement("div");
  panel.className = "panel";
  panel.innerHTML = `<header><select></select><p><strong id="total${i}"></strong><small id="rule${i}"></small></p></header><canvas width="${2 * W}" height="${2 * H}" role="img"></canvas><p class="metrics">${["moving", "arrived", "gain"].map((id) => `<span><span id="${id}Label${i}"></span><b id="${id}${i}"></b></span>`).join("")}</p>`;
  $("pair").append(panel);
  panel.querySelector("select").onchange = (e) => {
    keys[i] = e.target.value;
    update();
  };
  return panel;
});
const canvases = panels.map((panel) => panel.querySelector("canvas"));

/** Every text that does not depend on the bridges or the moment. */
function words() {
  const texts = {
    question: tr(
      "다리를 어디에 놓으면 출근 시간이 더 줄어들까?",
      "One new bridge: who gets there sooner?",
      "橋が一本増えると、誰が早く着く？",
    ),
    lede: tr(
      "서울 잠실 도로망을 이용한 모의실험입니다. 실제 교통 예측은 아닙니다.",
      "Simulated on real roads of Seoul. Not a forecast.",
      "仮想実験です。交通の予測ではありません。",
    ),
    flow: tr("통행량", "Traffic volume", "通行量"),
    live: tr("지금 몰린 곳", "Crowded now", "今混んでいる所"),
    gain: tr("지역별 단축 시간", "Time saved by area", "地区ごとの短縮"),
    sky: tr("3D로 보기", "In 3D", "3Dで見る"),
    center: tr("전체 지도", "Whole map", "地図全体"),
    peak: tr("모두 이동 중", "All on the move", "全員が移動中"),
    start: tr("처음부터", "From the start", "最初から"),
    where: tr(
      "어느 지역에서 출근 시간 차이가 가장 클까?",
      "Which areas gain more?",
      "どの地区がより早くなる？",
    ),
    listNote: tr(
      "새 다리가 없을 때보다 한 사람당 평균 몇 초를 아끼는지 비교합니다. 두 조건의 차이가 큰 출발 지역부터 표시합니다. 지역을 누르면 두 지도에서 볼 수 있습니다.",
      "Mean time saved per person, by starting area. Press one to mark it on both maps.",
      "出発地ごとの一人平均の短縮時間です。押すと二つの地図に示します。",
    ),
    csv: tr("지역별 CSV", "Areas as CSV", "地区別CSV"),
    empty: tr(
      "해당하는 지역이 없습니다.",
      "No area fits.",
      "当てはまる地区がありません。",
    ),
    method: tr("조건과 한계", "Assumptions and limits", "条件と限界"),
    note: tr(
      `한 변 500 m인 지역 ${zones}곳에서 가상 시민 20명씩, 모두 ${everyone}명이 출발합니다(시드 ${seed}). 90초 동안 차례로 나서 강 건너편까지 시속 22~38 km로 갑니다. 두 도시에서 출발지, 목적지, 시각, 속도가 같습니다. 지역 코드는 행정구역이 아닙니다. 처음의 A와 B는 시민 9명의 투표 예제에서 뽑힌 다리이고, 이 ${everyone}명은 투표하지 않습니다.`,
      `20 synthetic people start in each of ${zones} areas of 500 m, ${everyone} in all (seed ${seed}). They leave within 90 seconds and cross the river at 22 to 38 km/h. Start, destination, time and speed are the same in both cities. The area codes are not districts. A and B, shown first, won the vote of nine residents. These ${everyone} people do not vote.`,
      `一辺500 mの地区${zones}か所から仮想の市民が20人ずつ、合わせて${everyone}人が出発します(シード${seed})。90秒の間に順に出て、対岸まで時速22~38 kmで進みます。出発地、目的地、時刻、速度は両方の街で同じです。地区の番号は行政区ではありません。最初のAとBは市民9人の投票の例で選ばれた橋で、この${everyone}人は投票しません。`,
    ),
    limits: tr(
      "건물과 도로는 OpenStreetMap 자료입니다. 새 다리, 시민, 속도, 출발 시각은 만든 값입니다. 모두 최단 거리로 가며 신호, 혼잡, 일방통행, 회전 제한은 넣지 않았습니다. 실제 교통량이나 정체를 예측하지 않습니다.",
      "Buildings and roads come from OpenStreetMap. The new bridges, people, speeds and departures are made up. Everyone takes the shortest way. Signals, congestion, one-way streets and turn limits are left out. Not a forecast of traffic.",
      "建物と道路はOpenStreetMapのデータです。新しい橋、市民、速度、出発時刻は作った値です。全員が最短距離を進み、信号、混雑、一方通行、右左折の制限は含みません。実際の交通量や渋滞の予測ではありません。",
    ),
  };
  for (const [id, text] of Object.entries(texts)) $(id).textContent = text;
  head(
    tr("교통 흐름", "Traffic flow", "交通の流れ"),
    texts.question + " " + texts.lede,
  );
  siteLinks($("pages"));
  const names = {
    minus: tr("축소", "Zoom out", "縮小"),
    plus: tr("확대", "Zoom in", "拡大"),
    time: tr("지난 시간", "Elapsed time", "経過時間"),
    rate: tr("재생 속도", "Playback speed", "再生速度"),
    filter: tr("보여 줄 지역", "Areas to show", "表示する地区"),
  };
  for (const [id, text] of Object.entries(names))
    $(id).setAttribute("aria-label", text);
  panels.forEach((panel, i) => {
    const select = panel.querySelector("select");
    select.replaceChildren(
      ...["A", "B", "C", "base"].map((key) => new Option(bridge(key), key)),
    );
    select.value = keys[i];
    select.setAttribute(
      "aria-label",
      i
        ? tr("두 번째 도시의 다리", "Bridge of the second city", "二つ目の街の橋")
        : tr("첫 번째 도시의 다리", "Bridge of the first city", "一つ目の街の橋"),
    );
    $("movingLabel" + i).textContent = tr("이동 중", "Moving", "移動中");
    $("arrivedLabel" + i).textContent = tr("도착", "Arrived", "到着");
    $("gainLabel" + i).textContent = tr("빨라짐", "Sooner", "早くなる");
  });
  otherPages($("more"));
  playLabel();
  themeLabel();
}
const themeLabel = () =>
  ($("theme").textContent = day
    ? tr("☾ 야경", "☾ Night", "☾ 夜")
    : tr("☀ 주간", "☀ Day", "☀ 昼"));
const playLabel = () =>
  ($("play").textContent = running
    ? tr("Ⅱ 정지", "Ⅱ Pause", "Ⅱ 停止")
    : t >= end
      ? tr("↻ 다시", "↻ Again", "↻ 再生")
      : tr("▶ 재생", "▶ Play", "▶ 再生"));

/** What both bridges save in all. */
const sentence = ([a, b], [x, y]) =>
  tr(
    `${everyone}명이 줄이는 시간은 모두 합쳐 ${bridge(a)} **${minutes(x)}**, ${bridge(b)} **${minutes(y)}**입니다.`,
    `In all, ${everyone} people save **${minutes(x)}** (${bridge(a)}) and **${minutes(y)}** (${bridge(b)}).`,
    `${everyone}人が短縮する時間は合わせて、${bridge(a)}が**${minutes(x)}**、${bridge(b)}が**${minutes(y)}**です。`,
  );
const turn = () =>
  touch
    ? tr(
        "두 손가락으로 두 도시를 함께 돌립니다.",
        "Turn both cities with two fingers.",
        "二本の指で二つの街を一緒に回します。",
      )
    : tr(
        "끌면 두 도시가 함께 돕니다.",
        "Drag to turn both cities.",
        "ドラッグすると二つの街が一緒に回ります。",
      );
/** What the colours of the map mean, or the numbers of the chosen area. */
function guide(mode, [left, right, same], area) {
  if (area) return compared(area);
  return {
    sky: tr(
      "길의 색은 지나간 사람 수, 흰 점은 이동 중인 시민입니다. ",
      "The colour of a road is how many use it. White dots are people on the way. ",
      "道の色は通る人数、白い点は移動中の市民です。",
    ) + turn(),
    flow: tr(
      "길의 색은 지나가는 사람 수, 흰 점은 이동 중인 시민입니다.",
      "The colour of a road is how many use it. White dots are people on the way.",
      "道の色は通る人数、白い点は移動中の市民です。",
    ),
    live: tr(
      "한 변 100 m인 칸마다 지금 이동 중인 사람 수입니다.",
      "People on the way right now, in squares of 100 m.",
      "一辺100 mのマスごとに、今移動中の人数です。",
    ),
    gain: tr(
      `출근 시간이 더 짧은 지역 수: ${bridge(keys[0])} ${left}, ${bridge(keys[1])} ${right}, 같음 ${same}. 지역을 눌러 보세요.`,
      `Areas that gain more: ${bridge(keys[0])} ${left}, ${bridge(keys[1])} ${right}, equal ${same}. Press an area.`,
      `より早い地区の数: ${bridge(keys[0])} ${left}、${bridge(keys[1])} ${right}、同じ ${same}。地区を押してください。`,
    ),
  }[mode];
}
const compared = ({ id, l, r }) =>
  tr(
    `${id}에서 출발하면 ${bridge(keys[0])} **${seconds(l, 1)}**, ${bridge(keys[1])} **${seconds(r, 1)}** 단축`,
    `From ${id}: **${seconds(l, 1)}** saved with ${bridge(keys[0])}, **${seconds(r, 1)}** with ${bridge(keys[1])}`,
    `${id}からは${bridge(keys[0])}で**${seconds(l, 1)}**、${bridge(keys[1])}で**${seconds(r, 1)}**短縮`,
  );
const largest = (area) =>
  tr("가장 큰 차이: ", "Largest difference: ", "一番大きな差: ") +
  compared(area).replaceAll("**", "");
/** Room for every choice, so that the maps and the controls hold still. */
function keep() {
  room($("answer"), [
    sentence(["base", "base"], [99999, 99999]),
    working(),
  ]);
  room($("verdict"), [
    ...modes.map((mode) => guide(mode, [34, 34, 34])),
    compared({ id: "S21", l: 188.8, r: 188.8 }),
  ]);
  room($("summary"), [largest({ id: "S21", l: 188.8, r: 188.8 })]);
}
const working = () =>
  tr(
    `시민 ${everyone}명의 길을 계산하는 중…`,
    `Working out the routes of ${everyone} people…`,
    `市民${everyone}人の道を計算中…`,
  );

// The question and the labels do not wait for the map, the largest part.
const release = hold("modes", "pair", "track", "views", "sort");
words();
keep();
$("answer").textContent = working();
languageMenu($("language"), () => {
  words();
  keep();
  if (!stats) return ($("answer").textContent = working());
  report();
  table();
  rebuild();
});
const [d, city] = await Promise.all(
  ["seoul", "city"].map((k) => load(k + ".json", $("answer"), words)),
);
// Let the page show its question before the routes are solved.
await new Promise((done) => setTimeout(done));
const exp = experiment(d, city),
  { edges, votes } = exp,
  pop = population(d.nodes),
  base = solve(d.nodes, pop.people);
keys = votes.map((v) => v.winner);
initial = keys.slice();
zones = pop.zones.length;
const cache = new Map();
function get(key) {
  if (!cache.has(key))
    cache.set(
      key,
      measure(
        pop,
        base,
        key === "base" ? base : solve(d.nodes, pop.people, edges[key]),
      ),
    );
  return cache.get(key);
}
function paint() {
  const active3d = mode === "sky" ? sky.paint(t, true) : null;
  canvases.forEach((c, i) => {
    const { moving, arrived } = active3d
      ? active3d[i]
      : frame(
          c,
          layers[i],
          d,
          stats[i],
          pop.people,
          t,
          view,
          mode,
          selected,
          day,
          fit(c),
        );
    $("moving" + i).textContent = people(moving);
    $("arrived" + i).textContent = people(arrived);
  });
  $("clock").textContent = clock(t);
  $("time").value = t;
  playLabel();
}
/** The two flat maps and the 3D one take the same height. */
function size() {
  if (mode !== "sky") return;
  document.body.classList.remove("is3d");
  const flat = $("pair").offsetHeight;
  document.body.classList.add("is3d");
  $("skyline").style.height =
    Math.max(240, flat - $("pair").offsetHeight - 8) + "px";
}
function rebuild() {
  const show = mode === "sky";
  document.body.classList.toggle("is3d", show);
  document.body.classList.toggle("gain", mode === "gain");
  $("skyline").hidden = !show;
  size();
  if (show) sky.configure(stats, day);
  const cap =
    mode === "live"
      ? 12
      : mode === "gain"
        ? Math.max(
            10,
            ...stats.flatMap((r) =>
              r.cells.map((c) => Math.ceil(c.saved / 10) * 10),
            ),
          )
        : Math.max(...stats.map((r) => r.counts.at(-1).count));
  if (!show) {
    const map = basemap(d, view, day);
    layers = stats.map((r, i) =>
      layer(
        map,
        d,
        r,
        edges[keys[i]],
        view,
        mode,
        cap,
        bridge(keys[i]),
        fit(canvases[i]),
      ),
    );
  }
  $("scale").children[1].style.background =
    `linear-gradient(90deg,${(ramps[mode] || ramps.flow).join(",")})`;
  $("cap").textContent =
    mode === "gain"
      ? seconds(cap)
      : tr(
          number(cap) + "명",
          number(cap) + " people",
          number(cap) + "人",
        ) + (mode === "live" ? "+" : "");
  for (const id of modes) $(id).setAttribute("aria-pressed", id === mode);
  canvases.forEach((c, i) =>
    c.setAttribute(
      "aria-label",
      `${bridge(keys[i])}: ${$(mode === "sky" ? "flow" : mode).textContent}`,
    ),
  );
  paint();
}
function highlight(index) {
  selected = selected === index ? null : index;
  if (mode !== "gain" && selected !== null) mode = "gain";
  table();
  rebuild();
}
/** The areas, the largest difference first, and the text under the maps. */
function table() {
  const [a, b] = stats;
  const rows = a.cells.map((c, i) => ({
    i,
    id: c.id,
    l: c.saved,
    r: b.cells[i].saved,
    diff: b.cells[i].saved - c.saved,
  }));
  const max = Math.max(1, ...rows.flatMap((r) => [r.l, r.r]));
  rows.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
  const side = (r) =>
    r.diff < -0.05 ? "left" : r.diff > 0.05 ? "right" : "tie";
  const count = (name) => rows.filter((r) => side(r) === name).length;
  write(
    $("verdict"),
    guide(
      mode,
      ["left", "right", "tie"].map(count),
      rows.find((r) => r.i === selected),
    ),
  );
  write($("summary"), largest(rows[0]));
  const names = {
    all: tr("모든 지역", "All areas", "すべての地区"),
    left: tr("시간을 더 아끼는 곳: ", "Gains more: ", "より早い所: ") + bridge(keys[0]),
    right: tr("시간을 더 아끼는 곳: ", "Gains more: ", "より早い所: ") + bridge(keys[1]),
    tie: tr("단축 시간이 같은 곳", "Equal", "同じ地区"),
  };
  for (const option of $("filter").options)
    option.textContent = names[option.value];
  const wanted = $("filter").value,
    shown = rows.filter((r) => wanted === "all" || side(r) === wanted),
    first = all ? shown : shown.slice(0, 8);
  $("empty").hidden = shown.length > 0;
  $("every").hidden = shown.length <= 8;
  $("every").textContent = all
    ? tr("처음 8곳만", "First 8 only", "最初の8か所だけ")
    : tr(
        `${shown.length}곳 모두 보기`,
        `Show all ${shown.length}`,
        `${shown.length}か所すべて表示`,
      );
  $("zones").replaceChildren(
    ...first.map((r) => {
      const el = document.createElement("button");
      el.setAttribute("aria-pressed", r.i === selected);
      const id = document.createElement("b");
      id.textContent = r.id;
      const cells = [r.l, r.r].flatMap((value) => {
        const bar = document.createElement("i"),
          text = document.createElement("span");
        bar.style.width = (100 * value) / max + "%";
        text.textContent = seconds(value, 1);
        return [bar, text];
      });
      const better = document.createElement("span"),
        gap = seconds(Math.abs(r.diff), 1),
        winner = bridge(keys[r.diff > 0 ? 1 : 0]);
      better.textContent =
        side(r) === "tie"
          ? tr("같음", "Equal", "同じ")
          : tr(
              `${winner} · ${gap} 더 단축`,
              `${winner} by ${gap}`,
              `${winner}が${gap}有利`,
            );
      el.append(id, ...cells, better);
      el.onclick = () => {
        highlight(r.i);
        $("pair").scrollIntoView({ block: "center" });
      };
      return el;
    }),
  );
}
$("every").onclick = () => {
  all = !all;
  table();
};
$("filter").onchange = () => {
  selected = null;
  table();
  paint();
};
/** The sums of both cities. */
function report() {
  write(
    $("answer"),
    sentence(
      keys,
      stats.map((r) => r.sum),
    ),
  );
  stats.forEach((r, i) => {
    $("rule" + i).textContent =
      keys[i] !== initial[i]
        ? tr("직접 선택", "Your choice", "自分で選択")
        : i
          ? tr("결선 투표", "Runoff", "決選投票")
          : tr("최다 득표", "Plurality", "最多得票");
    const saved = minutes(r.sum);
    $("total" + i).textContent = tr(
      saved + " 단축",
      saved + " saved",
      saved + "短縮",
    );
    $("gain" + i).textContent = people(r.gain);
  });
}
function update() {
  $("filter").value = "all";
  stats = keys.map(get);
  end = Math.max(...stats.flatMap((s) => s.routes.map((r) => r.at.at(-1))));
  $("time").max = end;
  t = Math.min(t, end);
  report();
  table();
  rebuild();
}
$("sky").onclick = async () => {
  try {
    if (!sky) {
      $("sky").disabled = true;
      const { sky: create } = await import("./flow-3d.js");
      sky = create($("skyline"), d, exp);
    }
    selected = null;
    mode = "sky";
    table();
    rebuild();
    sky.reset();
    paint();
  } catch (e) {
    mode = "flow";
    table();
    rebuild();
    $("verdict").textContent = tr(
      "이 브라우저에서는 3D 지도를 열 수 없습니다.",
      "This browser cannot open the 3D map.",
      "このブラウザーでは3D地図を開けません。",
    );
    console.error(e);
  } finally {
    $("sky").disabled = false;
  }
};
for (const id of Object.keys(ramps))
  $(id).onclick = () => {
    selected = null;
    mode = id;
    table();
    rebuild();
  };
$("theme").onclick = () => {
  day = !day;
  themeLabel();
  rebuild();
};
$("time").oninput = () => {
  running = false;
  t = +$("time").value;
  paint();
};
$("play").onclick = () => {
  if (t >= end) t = 0;
  running = !running;
  paint();
};
$("peak").onclick = () => {
  t = 90;
  running = false;
  paint();
};
$("start").onclick = () => {
  t = 0;
  running = !reducedMotion;
  paint();
};
$("center").onclick = () => {
  if (mode === "sky") {
    sky.reset();
    paint();
    return;
  }
  view = home();
  selected = null;
  table();
  rebuild();
};
for (const k of ["minus", "plus"])
  $(k).onclick = () => {
    if (mode === "sky") {
      sky.zoom(k === "plus" ? 0.8 : 1.25);
      paint();
      return;
    }
    view.zoom = Math.min(
      3,
      Math.max(0.85, view.zoom * (k === "plus" ? 1.25 : 0.8)),
    );
    rebuild();
  };
for (const canvas of canvases) {
  let drag;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY, view.x, view.y];
    drag.wait = e.pointerType === "touch";
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    // Until a finger goes sideways it may be scrolling past the map.
    if (
      drag.wait &&
      Math.abs(e.clientX - drag[0]) <= Math.abs(e.clientY - drag[1])
    )
      return;
    drag.wait = false;
    const ratio = W / canvas.clientWidth / projection(view).s;
    view.x = Math.max(
      -2500,
      Math.min(1000, drag[2] - (e.clientX - drag[0]) * ratio),
    );
    view.y = Math.max(
      -2000,
      Math.min(2000, drag[3] - (e.clientY - drag[1]) * ratio),
    );
    if (!request)
      request = requestAnimationFrame(() => {
        request = 0;
        rebuild();
      });
  };
  canvas.onpointerup = (e) => {
    if (
      drag &&
      Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 4 &&
      mode === "gain"
    ) {
      // The map may be cut off above and below, but its scale is the same.
      const s = projection(view).s * (canvas.clientWidth / W),
        x = view.x + (e.offsetX - canvas.clientWidth / 2) / s,
        y = view.y + (e.offsetY - canvas.clientHeight / 2) / s;
      const index = pop.zones.findIndex(
        (c) => x >= c.x && x < c.x + 500 && y >= c.y && y < c.y + 500,
      );
      highlight(index < 0 ? null : index);
    }
    drag = null;
  };
  canvas.onpointercancel = () => (drag = null);
}
$("csv").onclick = () => {
  const link = document.createElement("a");
  link.download = "han-zones.csv";
  link.href = URL.createObjectURL(
    new Blob([
      [
        "synthetic,seed,zone,east_m,south_m,n,left,right,left_saved_s,right_saved_s,right_minus_left_s",
        ...stats[0].cells.map((c, i) =>
          [
            true,
            seed,
            c.id,
            c.x,
            c.y,
            c.count,
            ...keys,
            c.saved,
            stats[1].cells[i].saved,
            stats[1].cells[i].saved - c.saved,
          ].join(","),
        ),
      ].join("\n"),
    ]),
  );
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 500);
};
words();
update();
keep();
release();
window.addEventListener("resize", () => {
  keep();
  rebuild();
  if (mode === "sky") sky.reset();
});
let last = performance.now();
function tick(now) {
  if (running && now - last > 32) {
    t = Math.min(end, t + ((now - last) * parseFloat($("rate").value)) / 1000);
    if (t >= end) running = false;
    paint();
  }
  if (!running && mode === "sky") sky.idle();
  if (!running || now - last > 32) last = now;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
if (new URLSearchParams(location.search).has("render"))
  window.seekFlow = (time, layer) => {
    running = false;
    t = time;
    if (layer !== mode) {
      mode = layer;
      table();
      rebuild();
    } else paint();
  };
const initialLayer = new URLSearchParams(location.search).get("layer");
if (["gain", "live", "sky"].includes(initialLayer)) $(initialLayer).click();
