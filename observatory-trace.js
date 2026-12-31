import { $, lang, t, put, announce } from "./world-ui.js";
import { clock } from "./observatory-model.js";
import { letter, dayShort, display } from "./observatory-copy.js";
const plotted = (v) => v.active && v.flag === "1" && v.value >= 0;
const values = (f) =>
  f.providers.filter(plotted).sort((a, b) => a.value - b.value);
const delta = (pts) =>
  pts.length < 2 ? null : pts.at(-1).value - pts[0].value;
const number = (x) => x.toLocaleString(lang, { maximumFractionDigits: 1 });
const stores = new WeakMap();
// Largest same-hour range of non-negative, above-limit entries in the
// selected EEA sample. The order book deliberately does not filter this chart.
export function contrast(model) {
  if (stores.has(model)) return stores.get(model);
  let value = -1,
    frame = null;
  for (const f of model.frames) {
    const range = delta(values(f));
    if (range !== null && range > value) {
      value = range;
      frame = f;
    }
  }
  stores.set(model, frame);
  return frame;
}
export function note(model, at) {
  const f = contrast(model);
  if (!f) return null;
  const records = values(f),
    first = records[0],
    last = records.at(-1),
    d = delta(records);
  const time = dayShort(f.day) + " " + clock(f.hour),
    line =
      first && last
        ? letter(first.i) +
          " " +
          number(first.value) +
          " · " +
          letter(last.i) +
          " " +
          number(last.value) +
          " μg/m³"
        : "";
  const check = t(
    "같은 시각의 값 비교",
    "Compare readings",
    "同じ時刻の値を比較",
  );
  if (at !== f.n)
    return {
      heading: t(
        "696시간을 모두 채워도 놓치는 게 있어요",
        "One reading per hour hides differences",
        "696時間を埋めても見えない差があります",
      ),
      body: t(
        "무료 공개 기록에서 같은 시각에 지점마다 값이 가장 달랐던 순간을 찾아보세요.",
        "Look through the free source data for the largest difference between points in the same hour.",
        "公開記録から、同じ時刻に地点間の差が最も大きい場面を探します。",
      ),
      action: check,
      op: "contrast",
      at: f.n,
    };
  return {
    heading:
      time +
      " · " +
      t("최대 차이 ", "Largest gap ", "最大差 ") +
      number(d) +
      " μg/m³",
    body:
      line +
      ". " +
      t(
        "표본의 전체 유효 측정값을 비교했습니다. 한 지점의 값만으로 도시 전체를 설명하기는 어렵습니다.",
        "This comparison uses the full sample. A single point cannot represent the whole city.",
        "資料内の有効な測定値を比較。1地点だけで都市全体を説明するのは困難です。",
      ),
    action: t(
      "이 두 곳을 검수하면?",
      "Check these two points",
      "この2地点を検収する",
    ),
    op: "assign",
    at: f.n,
    add: [first.slot, last.slot],
  };
}
const ns = "http://www.w3.org/2000/svg";
function shape(parent, name, attr, text) {
  const item = document.createElementNS(ns, name);
  for (const [k, val] of Object.entries(attr))
    item.setAttribute(k, String(val));
  if (text !== undefined) item.textContent = text;
  parent.append(item);
  return item;
}
function marker(node, index, attrs, color) {
  const b = shape(node, "g", {
    ...attrs,
    fill: color,
    stroke: "var(--paper)",
    "stroke-width": 1.4,
  });
  if (index === 0) shape(b, "circle", { r: 4.5 });
  else if (index === 1)
    shape(b, "rect", { x: -4, y: -4, width: 8, height: 8, rx: 1 });
  else shape(b, "path", { d: "M 0 -5.4 L 5.4 0 L 0 5.4 L -5.4 0 Z" });
}
export function chart(onPick, onMax) {
  const plot = $("chart"),
    canvas = $("curve");
  let current = null,
    row = [],
    ref = null,
    ord = null,
    bounds = null,
    drag = null;
  function render() {
    if (!current || plot.hidden) return;
    const { clientWidth: w, clientHeight: h } = canvas;
    if (w < 10 || h < 10) return;
    const pts = row.flatMap((f) => values(f).map((v) => v.value));
    const steps = h >= 210 ? 4 : 3;
    const top = Math.max(1, ...pts) / steps,
      base = 10 ** Math.floor(Math.log10(top));
    const step =
      base * ([1, 2, 2.5, 4, 5, 8, 10].find((x) => x >= top / base) || 10);
    const high = step * steps;
    const left = w < 375 ? 31 : 41,
      right = w - 12,
      low = h - 25,
      up = 10;
    const x = (i) => left + ((right - left) * i) / 23,
      y = (n) => low - ((low - up) * n) / high;
    bounds = { left, right, x, y };
    canvas.setAttribute("viewBox", "0 0 " + w + " " + h);
    canvas.replaceChildren();
    for (let k = 0; k <= steps; k++) {
      const v = step * k;
      shape(canvas, "path", {
        d: `M${left} ${y(v)} H${right}`,
        stroke: "var(--border)",
        "stroke-width": 1,
      });
      shape(
        canvas,
        "text",
        { x: left - 6, y: y(v) + 4, "text-anchor": "end" },
        number(v),
      );
    }
    for (const i of [0, 4, 8, 12, 16, 20, 23])
      shape(
        canvas,
        "text",
        { x: x(i), y: h - 6, "text-anchor": "middle" },
        clock(i).slice(0, 2),
      );
    current.source.forEach((item, i) => {
      let d = "",
        pen = false;
      const color = "var(--line" + i + ")";
      const layer = shape(canvas, "g", { "data-curve": i });
      for (const f of row) {
        const point = f.providers[i];
        if (!plotted(point)) {
          pen = false;
          continue;
        }
        d += (pen ? "L" : "M") + x(f.hour) + " " + y(point.value) + " ";
        pen = true;
      }
      if (d)
        shape(layer, "path", {
          d,
          fill: "none",
          stroke: color,
          "stroke-width": 2.15,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        });
      for (const f of row) {
        const point = f.providers[i];
        if (!plotted(point)) continue;
        shape(layer, "circle", {
          cx: x(f.hour),
          cy: y(point.value),
          r: 2.1,
          fill: color,
        });
      }
    });
    ref = shape(canvas, "g", { id: "cursor" });
    move();
  }
  function move() {
    if (!ref || !bounds || !ord) return;
    const { x, y } = bounds,
      f = ord;
    const tx = x(f.hour);
    ref.replaceChildren();
    shape(ref, "path", {
      d: `M${tx} 3 V${y(0)}`,
      stroke: "var(--ink)",
      "stroke-width": 1.4,
      "stroke-dasharray": "3 3",
    });
    const pts = values(f),
      d = delta(pts);
    for (const v of pts)
      marker(
        ref,
        v.i,
        { transform: `translate(${tx},${y(v.value)})` },
        "var(--line" + v.i + ")",
      );
    put("valueGap", clock(f.hour) + " · Δ " + (d === null ? "—" : number(d)));
    const summary =
      dayShort(f.day) +
      " " +
      clock(f.hour) +
      " · " +
      f.providers.map((v) => letter(v.i) + " " + display(v)).join(" · ");
    canvas.setAttribute("aria-label", summary);
    const legend = $("traceLegend");
    legend.replaceChildren();
    for (const v of f.providers) {
      const tag = document.createElement("b");
      tag.className = "point" + v.i;
      tag.textContent =
        ["●", "■", "◆"][v.i] + " " + letter(v.i) + " " + display(v, true);
      legend.append(tag);
    }
  }
  function set(model, f) {
    const refresh =
      !current ||
      current !== model ||
      ord?.day !== f.day ||
      canvas.dataset.lang !== lang ||
      plot.hidden;
    current = model;
    ord = f;
    plot.hidden = false;
    if (refresh) {
      canvas.dataset.lang = lang;
      const left = f.day * 24;
      row = model.frames.slice(left, left + 24);
      put(
        "curveTitle",
        t("전체 원자료", "Full sample", "全記録") + " · NO₂ μg/m³",
      );
      put("maxGap", t("차이 최대", "Widest gap", "最大差") + " ↗");
      announce(
        "maxGap",
        t(
          "2월 중 지점별 차이가 가장 큰 시각",
          "Largest same-hour range in February",
          "2月に地点間の差が最も大きい時刻",
        ),
      );
      $("maxGap").disabled = !contrast(model);
      render();
    } else move();
  }
  function at(e) {
    if (!bounds || !ord) return;
    const { left, right } = bounds;
    const h = Math.max(
      0,
      Math.min(
        23,
        Math.round(
          ((e.clientX - canvas.getBoundingClientRect().left - left) /
            (right - left)) *
            23,
        ),
      ),
    );
    onPick(ord.day * 24 + h);
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || drag !== null) return;
    drag = e.pointerId;
    canvas.setPointerCapture(drag);
    at(e);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerId === drag) at(e);
  });
  canvas.addEventListener("lostpointercapture", () => (drag = null));
  canvas.addEventListener("pointerup", () => (drag = null));
  canvas.addEventListener("pointercancel", () => (drag = null));
  new ResizeObserver(render).observe(canvas);
  $("maxGap").onclick = onMax;
  return { set };
}
