import { experiment } from "./han-model.js";
import { population, solve, measure, seed } from "./flow-model.js";
import { W, H, basemap, layer, frame, ramps, projection } from "./flow-map.js";
const $ = (id) => document.getElementById(id);
const [d, city] = await Promise.all(
  ["seoul", "city"].map((k) => fetch(k + ".json").then((r) => r.json())),
).catch((e) => {
  $("subtitle").textContent = "자료를 불러오지 못했습니다. 새로고침해 주세요.";
  throw e;
});
const exp = experiment(d, city),
  { edges, votes } = exp,
  keys = votes.map((v) => v.winner),
  pop = population(d.nodes),
  base = solve(d.nodes, pop.people);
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
const home = () => ({ x: -650, y: 0, zoom: 1 });
let view = home(),
  mode = "flow",
  stats,
  layers,
  selected = null,
  t = 100,
  running = true,
  day = false,
  end,
  request = 0;
const count = pop.people.length;
const names = {
  A: "A 가상교",
  B: "B 가상교",
  C: "C 가상교",
  base: "기존 도로",
};
$("subtitle").textContent =
  "합성 시민 " +
  count +
  "명 · 같은 출발지와 목적지, 같은 시각에 두 도시에서 출발합니다.";
$("note").textContent =
  "시드 " +
  seed +
  " · 500m 출발 격자 " +
  pop.zones.length +
  "곳에 각 20명. 90초 동안 순차 출발하며 반대편 강변까지 시속 22~38km로 이동합니다. 지역 코드는 행정구역이 아닙니다. 9명의 투표 예제에서 뽑힌 A와 B를 기본으로 비교합니다. 시민 " +
  count +
  "명은 투표에 참여하지 않습니다.";
const initial = keys.slice();
const canvases = keys.map((key, i) => {
  const panel = document.createElement("div");
  panel.className = "panel";
  panel.innerHTML = `<section><select aria-label="도시 ${i + 1}"></select><span id="rule${i}"></span><strong id="total${i}"></strong></section><canvas width="1240" height="1000" aria-label="도시 ${i + 1} 교통 지도"></canvas><div class="metrics"><span>이동 중<b id="moving${i}"></b></span><span>도착<b id="arrived${i}"></b></span><span>시간 단축<b id="gain${i}"></b></span></div>`;
  $("pair").append(panel);
  const s = panel.querySelector("select");
  s.replaceChildren(...Object.entries(names).map(([k, v]) => new Option(v, k)));
  s.value = key;
  s.onchange = () => {
    keys[i] = s.value;
    update();
  };
  return panel.querySelector("canvas");
});
let sky = null;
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
        );
    $("moving" + i).textContent = moving + "명";
    $("arrived" + i).textContent = arrived + "명";
  });
  $("clock").textContent = [Math.floor(t / 60), Math.floor(t % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  $("time").value = t;
  $("play").textContent = running
    ? "일시정지"
    : t >= end
      ? "다시 재생"
      : "재생";
}
function rebuild() {
  const show = mode === "sky";
  document.body.classList.toggle("is3d", show);
  $("skyline").hidden = !show;
  if (show) sky.configure(stats, day);
  const map = basemap(d, view, day);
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
  if (!show)
    layers = stats.map((r, i) =>
      layer(map, d, r, edges[keys[i]], view, mode, cap, keys[i]),
    );
  $("scale").innerHTML =
    `0 <i style="background:linear-gradient(90deg,${(ramps[mode] || ramps.flow).join(",")})"></i> ${cap}${mode === "live" ? "명+" : mode === "gain" ? "초" : "명"}`;
  $("guide").textContent = {
    sky: "통과 인원과 이동 중인 시민 · 드래그로 두 도시 동시 회전",
    flow: "도로 구간별 전체 통과 인원 · 흰 점은 이동 중인 시민",
    live: "지금 이동 중인 인원 · 100m 격자당 12명 이상은 빨강",
    gain: "출발지별 평균 단축 시간 · 구역을 눌러 비교하세요",
  }[mode];
  for (const id of [...Object.keys(ramps), "sky"])
    $(id).classList.toggle("active", id === mode);
  paint();
}
function highlight(index) {
  selected = selected === index ? null : index;
  if (mode !== "gain" && selected !== null) mode = "gain";
  table();
  rebuild();
}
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
  const describe = (r) =>
    r.id +
    "  ·  " +
    names[keys[0]] +
    " " +
    r.l.toFixed(1) +
    "초 / " +
    names[keys[1]] +
    " " +
    r.r.toFixed(1) +
    "초 단축";
  const message =
    (selected === null ? "차이가 가장 큰 구역　" : "선택한 구역　") +
    describe(selected === null ? rows[0] : rows.find((r) => r.i === selected));
  const left = rows.filter((r) => r.diff < -0.05).length,
    right = rows.filter((r) => r.diff > 0.05).length;
  const verdict = $("verdict");
  verdict.textContent = selected === null ? "" : message;
  if (selected === null && mode === "gain") {
    for (const [label, count] of [
      [names[keys[0]] + " 우세", left],
      [names[keys[1]] + " 우세", right],
      ["동일", rows.length - left - right],
    ]) {
      const cell = document.createElement("span");
      const total = document.createElement("strong");
      total.textContent = count + "곳";
      cell.append(label, total);
      verdict.append(cell);
    }
  }
  $("summary").textContent = message;
  $("zones").replaceChildren(
    ...rows
      .filter(
        (r) =>
          $("filter").value === "all" ||
          $("filter").value ===
            (r.diff < -0.05 ? "left" : r.diff > 0.05 ? "right" : "tie"),
      )
      .map((r) => {
        const el = document.createElement("button");
        el.setAttribute("aria-pressed", r.i === selected);
        el.innerHTML = `<span>${r.id}</span><i style="width:${(100 * r.l) / max}%"></i><span>${r.l.toFixed(1)}초</span><i style="width:${(100 * r.r) / max}%"></i><span>${r.r.toFixed(1)}초</span><span>${Math.abs(r.diff) < 0.05 ? "동일" : (r.diff > 0 ? "② " : "① ") + Math.abs(r.diff).toFixed(1) + "초 유리"}</span>`;
        el.onclick = () => {
          highlight(r.i);
          $("pair").scrollIntoView({ block: "center" });
        };
        return el;
      }),
  );
}
$("filter").onchange = () => {
  selected = null;
  table();
  paint();
};
function update() {
  $("filter").value = "all";
  stats = keys.map(get);
  end = Math.max(...stats.flatMap((s) => s.routes.map((r) => r.at.at(-1))));
  $("time").max = end;
  t = Math.min(t, end);
  stats.forEach((r, i) => {
    $("rule" + i).textContent =
      keys[i] === initial[i] ? (i ? "결선" : "최다 득표") : "직접 선택";
    $("total" + i).textContent = "총 " + (r.sum / 60).toFixed(1) + "분 단축";
    $("gain" + i).textContent = r.gain + "명";
  });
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
    $("warning").hidden = false;
    $("warning").textContent =
      "3D 모드에는 WebGL 2와 Three.js 설치가 필요합니다.";
    mode = "flow";
    rebuild();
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
  document.body.classList.toggle("day", day);
  $("theme").textContent = day ? "☾ 다크" : "☀ 라이트";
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
  running = true;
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
      const s = projection(view).s,
        x = view.x + ((e.offsetX / canvas.clientWidth - 0.5) * W) / s,
        y = view.y + ((e.offsetY / canvas.clientHeight - 0.5) * H) / s;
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
update();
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
if (location.search === "?render")
  window.seekFlow = (time, layer) => {
    running = false;
    t = time;
    if (layer !== mode) {
      mode = layer;
      rebuild();
    } else paint();
  };
const initialLayer = new URLSearchParams(location.search).get("layer");
if (["gain", "live", "sky"].includes(initialLayer)) $(initialLayer).click();
