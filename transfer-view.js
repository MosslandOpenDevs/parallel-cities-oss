import { diorama } from "./world-stage.js";
import { stopScene } from "./transfer-stage.js";
import { periods, rider } from "./transfer-model.js";
import { $, t, dark, motion } from "./world-ui.js";

function map(canvas, s, time) {
  const { width: w, height: h } = canvas.getBoundingClientRect();
  if (w < 1 || h < 1) return;
  const dpr = Math.min(devicePixelRatio || 1, 2.5);
  if (
    canvas.width !== Math.round(w * dpr) ||
    canvas.height !== Math.round(h * dpr)
  ) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const p = canvas.getContext("2d");
  p.setTransform(dpr, 0, 0, dpr, 0, 0);
  p.clearRect(0, 0, w, h);
  const ink = dark ? "#d8ecf5" : "#233e4a",
    muted = dark ? "#a9bac4" : "#566d78",
    paper = dark ? "#203b4b" : "#fff",
    a = dark ? "#4cd9bd" : "#00776c",
    b = dark ? "#ffa76e" : "#c05423";
  const xy = new Map(),
    events = [s.one.events, s.two.events],
    ids = [...new Set(events.flatMap((leg) => leg.map((e) => e[0])))];
  const core = s.stops[s.two.events[0][0]],
    cos = Math.cos((core[1] * Math.PI) / 180);
  for (const i of ids) {
    const [, lat, lng] = s.stops[i];
    xy.set(i, [111195 * cos * (lng - core[2]), -111195 * (lat - core[1])]);
  }
  const xs = [...xy.values()].map((v) => v[0]),
    ys = [...xy.values()].map((v) => v[1]);
  const minX = Math.min(...xs),
    maxX = Math.max(...xs),
    minY = Math.min(...ys),
    maxY = Math.max(...ys);
  const scale = Math.min(
    (w - 72) / Math.max(1, maxX - minX),
    (h - 102) / Math.max(1, maxY - minY),
  );
  const tx = w / 2 - ((minX + maxX) * scale) / 2,
    ty = (h - 10) / 2 - ((minY + maxY) * scale) / 2;
  function point(id) {
    const z = xy.get(id);
    return [tx + z[0] * scale, ty + z[1] * scale];
  }
  function circle(x, y, r, fill, line, weight = 1.8) {
    p.beginPath();
    p.arc(x, y, r, 0, 2 * Math.PI);
    p.fillStyle = fill;
    p.fill();
    if (line) {
      p.strokeStyle = line;
      p.lineWidth = weight;
      p.stroke();
    }
  }
  const key =
    [100, 200, 250, 500, 1000, 2000]
      .filter((s) => s * scale < w * 0.22)
      .at(-1) || 100;
  p.lineCap = p.lineJoin = "round";
  p.strokeStyle = dark ? "#496474" : "#d3e0e4";
  p.lineWidth = 0.75;
  const dx = Math.max(17, (key * scale) / 2);
  p.beginPath();
  for (let i = tx % dx; i < w; i += dx) {
    p.moveTo(i, 0);
    p.lineTo(i, h);
  }
  for (let j = ty % dx; j < h; j += dx) {
    p.moveTo(0, j);
    p.lineTo(w, j);
  }
  p.stroke();
  for (let i = 0; i < 2; i++) {
    const color = [a, b][i];
    p.beginPath();
    events[i].forEach(([id], j) =>
      j ? p.lineTo(...point(id)) : p.moveTo(...point(id)),
    );
    p.strokeStyle = paper;
    p.lineWidth = 9;
    p.stroke();
    p.strokeStyle = color;
    p.lineWidth = 5;
    p.stroke();
    for (const [id] of events[i]) circle(...point(id), 3.4, paper, color);
  }
  const text = (label, x, y, size, color, align = "center") => {
    p.fillStyle = color;
    p.font = "bold " + size + "px system-ui, sans-serif";
    p.textAlign = align;
    p.textBaseline = "middle";
    p.fillText(label, x, y);
  };
  const A = s.one.events[0][0],
    B = s.two.events[0][0],
    C = s.two.events.at(-1)[0];
  const occupied = [];
  for (const [id, tag, color] of [
    [B, t("환승", "Change", "乗換"), ink],
    [A, t("출발", "Start", "出発"), a],
    [C, t("도착", "End", "到着"), b],
  ]) {
    const [x, y] = point(id);
    circle(x, y, 7, paper, color, 3.4);
    const width = Math.max(42, tag.length * 8.8 + 14);
    const positions = [
      [0, -28],
      [0, 29],
      [width * 0.5 + 15, 0],
      [-width * 0.5 - 15, 0],
      [0, 46],
      [0, -46],
    ].map(([u, v]) => [
      Math.min(w - width / 2 - 6, Math.max(width / 2 + 6, x + u)),
      Math.max(13, Math.min(h - 42, y + v)),
    ]);
    const [px, py] =
      positions.find(
        ([u, v]) =>
          !occupied.some(
            ([x, y, k]) =>
              Math.abs(u - x) < (k + width) * 0.5 + 3 && Math.abs(v - y) < 25,
          ),
      ) || positions[0];
    occupied.push([px, py, width]);
    p.fillStyle = color;
    p.beginPath();
    p.roundRect(px - width / 2, py - 10.5, width, 21, 6);
    p.fill();
    text(tag, px, py + 0.3, 12, paper);
  }
  const pos = ([from, to, f]) => {
    const x = point(from),
      y = point(to);
    return x.map((v, i) => v + (y[i] - v) * f);
  };
  const ref = pos(rider(s, time, true)),
    trav = pos(rider(s, time));
  circle(...ref, 10, paper, ink, 2);
  p.beginPath();
  p.moveTo(ref[0] - 3, ref[1]);
  p.lineTo(ref[0], ref[1]);
  p.lineTo(ref[0], ref[1] - 4);
  p.lineWidth = 1.5;
  p.strokeStyle = ink;
  p.stroke();
  const hand = Math.hypot(ref[0] - trav[0], ref[1] - trav[1]) < 14;
  circle(...trav, hand ? 5.6 : 8, time >= s.board ? b : a, paper, 2);
  text("N ↑", w - 16, 19, 12, muted, "right");
  p.beginPath();
  p.moveTo(17, h - 29);
  p.lineTo(17, h - 24);
  p.lineTo(17 + key * scale, h - 24);
  p.lineTo(17 + key * scale, h - 29);
  p.strokeStyle = muted;
  p.lineWidth = 1.8;
  p.stroke();
  text(
    key < 1000 ? key + " m" : key / 1000 + " km",
    17,
    h - 13,
    11,
    muted,
    "left",
  );
  text(
    t(
      "○ 예정   ● 선택 조건",
      "○ Scheduled   ● Scenario",
      "○ 定刻   ● 今回の条件",
    ),
    w - 14,
    h - 18,
    w < 310 ? 10 : 12,
    ink,
    "right",
  );
  canvas.dataset.time = String(Math.floor(time));
}
export function viewer(stop, refresh) {
  const view = $("busModel"),
    plan = $("routeMap");
  let stage = null,
    active = true,
    state = null,
    animates = null,
    current = null,
    visible = null;
  const create = () => {
    try {
      if (
        view.getContext("webgl2", {
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        })
      )
        stage = diorama(view, stopScene);
    } catch {
      stage = null;
    }
    animates = current = visible = null;
  };
  function show() {
    if (!state) return;
    const { s, time, flat } = state;
    const full = !!stage && !flat;
    if (current !== full) {
      view.hidden = !full;
      plan.hidden = full;
      $("toScene").hidden = !stage;
      $("camera").hidden = $("motion").hidden = !full;
      $("flip").hidden = !stage;
      $("scene").dataset.mode = full ? "3d" : "2d";
      current = full;
    }
    if (visible !== !!(full && active)) {
      visible = !!(full && active);
      stage?.active(visible);
    }
    if (!active) return;
    if (!full) {
      map(plan, s, time);
      return;
    }
    try {
      const hour = Math.floor(time / 3600);
      if (motion !== animates) {
        stage.animate(motion);
        animates = motion;
      }
      stage.set(
        {
          topic: "transfer",
          id: s.config.city + "!" + periods.indexOf(s.config.slot),
          date: s.date,
          frames: [{ s, time, hour }],
        },
        0,
        dark,
      );
      view.dataset.time = String(Math.floor(time));
      view.dataset.city = s.config.city;
    } catch (error) {
      stage?.dispose();
      stage = null;
      current = null;
      show();
      refresh();
    }
  }
  for (const name of ["in", "out", "reset"])
    $(name).onclick = () => stage?.control(name);
  view.addEventListener("keydown", (e) => {
    const keys = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowDown: "down",
      ArrowUp: "up",
      "+": "in",
      "=": "in",
      "-": "out",
      Home: "reset",
    };
    if (!Object.hasOwn(keys, e.key)) return;
    e.preventDefault();
    stage?.control(keys[e.key]);
  });
  view.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    stage?.dispose();
    stage = null;
    current = null;
    view.removeAttribute("data-painted");
    show();
    refresh();
  });
  view.addEventListener("webglcontextrestored", () => {
    create();
    show();
    refresh();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  window.addEventListener("pagehide", (e) => {
    stop();
    if (!e.persisted) stage?.dispose();
  });
  new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    if (!active) stop();
    show();
  }).observe($("scene"));
  new ResizeObserver(() => {
    if (!current) show();
  }).observe($("scene"));
  create();
  return (s, time, flat) => {
    state = { s, time, flat };
    show();
    return current;
  };
}
