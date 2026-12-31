import { $, lang, t, pressed, announce, dark, motion } from "./world-ui.js";
import { diorama } from "./world-stage.js";
import { trailTown } from "./trail-stage.js";
import { mapFit, labels, segment } from "./trail-layout.js";

const ns = "http://www.w3.org/2000/svg";
function svg(tag, attrs) {
  const node = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attrs))
    node.setAttribute(key, value);
  return node;
}
function flatModel(canvas, city, w, h) {
  const { scale, points } = mapFit(city, w, h);
  canvas.setAttribute("viewBox", `0 0 ${w} ${h}`);
  canvas.replaceChildren();
  const grid = svg("g", { class: "gridArea" });
  const cell =
    [25, 50, 100, 200, 500, 1000, 2000, 5000].find((x) => x * scale >= 38) ??
    5000;
  const unit = cell * scale;
  for (let x = points[0][0] % unit; x < w; x += unit)
    grid.append(svg("path", { d: `M${x},0v${h}` }));
  for (let y = points[0][1] % unit; y < h; y += unit)
    grid.append(svg("path", { d: `M0,${y}h${w}` }));
  const path = svg("g", { class: "journey-lines" });
  const segments = Array.from({ length: 4 }, () => {
    const row = svg("path", { fill: "none" });
    path.append(row);
    return row;
  });
  const scaleText = svg("text", { x: 13, y: h - 14 });
  scaleText.textContent = cell + " m";
  const north = svg("text", { x: w - 23, y: 19 });
  north.textContent = "N";
  canvas.append(
    grid,
    path,
    ...points.map(([x, y]) =>
      svg("circle", { cx: x, cy: y, r: 4, class: "fix" }),
    ),
    svg("path", {
      d: `M14,${h - 9}v4h${unit}v-4 M${w - 19},27v18m-5,-10l5,-8 5,8`,
      class: "ruler",
    }),
    north,
    scaleText,
  );
  const marker = svg("g", {});
  marker.append(
    svg("circle", { r: 9, class: "halo" }),
    svg("circle", { r: 5, class: "current" }),
  );
  canvas.append(marker);
  let last = "";
  function draw(r, p) {
    const { leg, partial } = segment(p);
    if (r.code + leg !== last) {
      last = r.code + leg;
      segments.forEach((row, i) => {
        const a = points[r.tour[i]],
          b = points[r.tour[i + 1]];
        row.setAttribute("d", `M${a}L${b}`);
        row.setAttribute(
          "class",
          i === leg ? "here" : i > leg ? "later" : "done",
        );
      });
      path.append(segments[leg]);
    }
    const a = points[r.tour[leg]],
      b = points[r.tour[leg + 1]];
    marker.setAttribute(
      "transform",
      `translate(${a[0] + (b[0] - a[0]) * partial} ${a[1] + (b[1] - a[1]) * partial})`,
    );
  }
  return { draw, points };
}
export function makeView({ pause, select, change }) {
  const canvas = $("town"),
    box = $("complex"),
    plan = $("traces"),
    lines = $("leaders"),
    pins = $("anchors");
  const buttons = [],
    leads = [];
  for (let i = 0; i < 6; i++) {
    const b = document.createElement("button");
    b.dataset.n = String(i);
    b.textContent = i ? i : "◆";
    b.onclick = () => select(i);
    pins.append(b);
    buttons.push(b);
    const link = svg("line", {});
    lines.append(link);
    leads.push(link);
  }
  let stage = null,
    params = null,
    active = true,
    layout = null,
    oldSpan = "",
    mode = null,
    vis = null,
    moved = null,
    screen = [],
    last = "";
  function place(pts) {
    const w = box.clientWidth,
      h = box.clientHeight,
      r = Math.max(26, buttons[0].offsetWidth || 31);
    if (!w || !h || pts.length !== 6) return;
    // Camera controls occupy the lower edge of the 3D view.
    const positions = labels(pts, w, h, r, mode ? 48 : 0);
    for (let i = 0; i < 6; i++) {
      const p = positions[i],
        b = buttons[i],
        line = leads[i];
      b.hidden = !p;
      line.setAttribute("visibility", p ? "visible" : "hidden");
      if (!p) continue;
      b.style.transform = `translate3d(${p[0]}px,${p[1]}px,0) translate(-50%,-50%)`;
      for (const [attr, x] of Object.entries({
        x1: p[0],
        y1: p[1],
        x2: pts[i][0],
        y2: pts[i][1],
      }))
        line.setAttribute(attr, x);
    }
  }
  const projected = (pts) => {
    screen = pts;
    if (mode) place(pts);
  };
  function init() {
    try {
      if (
        canvas.getContext("webgl2", {
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        })
      )
        stage = diorama(
          canvas,
          trailTown,
          (w) => 0.97 - 0.137 * Math.min(1, Math.max(0, (w - 1.5) / 0.67)),
          [0.165, 0.76, 0.875],
          -0.055,
        );
    } catch {
      stage = null;
    }
    vis = moved = mode = null;
  }
  const frames = [{ hour: 13, sun: 477 }];
  function draw() {
    if (!params) return;
    const { city, tour, progress, selection, map } = params;
    const perspective = !map && !!stage,
      boxW = box.clientWidth,
      boxH = box.clientHeight;
    if (mode !== perspective) {
      mode = perspective;
      box.dataset.mode = mode ? "3d" : "map";
      canvas.hidden = $("camTools").hidden = $("motion").hidden = !mode;
      plan.toggleAttribute("hidden", mode);
      $("perspective").hidden = !stage;
      pressed($("render3d"), mode);
      pressed($("render2d"), !mode);
      if (mode) place(screen);
      else oldSpan = "";
    }
    if (vis !== (mode && active)) {
      vis = mode && active;
      stage?.active(vis);
    }
    const { leg } = segment(progress);
    const marker = [city.id, tour.code, selection, leg, lang].join(".");
    if (marker !== last) {
      last = marker;
      buttons.forEach((b, i) => {
        const state = tour.via.includes(i) ? "in" : "out";
        b.dataset.tone = i === 0 ? "start" : state;
        b.dataset.next = String(i === tour.tour[leg + 1]);
        pressed(b, i === selection);
        const label =
          (i ? i + " · " : t("출발지", "Start", "出発点") + " · ") +
          city.sites[i][lang];
        b.title = label;
        b.setAttribute("aria-label", label);
      });
    }
    if (!active || boxW <= 0 || boxH <= 0) return;
    if (!mode) {
      const span = [city.id, boxW, boxH].join();
      if (span !== oldSpan) {
        oldSpan = span;
        layout = flatModel(plan, city, boxW, boxH);
        place(layout.points);
      }
      layout.draw(tour, progress);
      plan.dataset.city = city.id;
    } else {
      try {
        if (moved !== motion) {
          stage.animate(motion);
          moved = motion;
        }
        stage.set(
          {
            id: city.id,
            topic: "trail",
            date: "local",
            frames,
            tour,
            progress,
            selection,
            onPins: projected,
          },
          0,
          dark,
        );
        canvas.dataset.city = city.id;
      } catch {
        stage.dispose();
        stage = null;
        mode = null;
        draw();
      }
    }
  }
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    stage?.dispose();
    stage = null;
    mode = null;
    canvas.removeAttribute("data-painted");
    draw();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    init();
    draw();
  });
  canvas.onkeydown = (e) => {
    const action = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowUp: "up",
      ArrowDown: "down",
      "+": "in",
      "=": "in",
      "-": "out",
      Home: "reset",
      0: "reset",
    };
    if (!Object.hasOwn(action, e.key)) return;
    e.preventDefault();
    stage?.control(action[e.key]);
  };
  let pointer = null;
  canvas.addEventListener("pointerdown", (e) => {
    pointer =
      e.isPrimary && e.button === 0
        ? { x: e.clientX, y: e.clientY, id: e.pointerId }
        : null;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (
      pointer &&
      (pointer.id !== e.pointerId ||
        Math.hypot(pointer.x - e.clientX, pointer.y - e.clientY) > 6)
    )
      pointer = null;
  });
  canvas.addEventListener("pointercancel", () => {
    pointer = null;
  });
  canvas.addEventListener("pointerup", (e) => {
    const press =
      pointer &&
      pointer.id === e.pointerId &&
      Math.hypot(pointer.x - e.clientX, pointer.y - e.clientY) <= 6;
    pointer = null;
    if (!press) return;
    const i = stage?.pick(e.clientX, e.clientY);
    if (Number.isInteger(i)) select(i);
  });
  $("render3d").onclick = () => change(false);
  $("render2d").onclick = () => change(true);
  for (const id of ["in", "out", "reset"])
    $(id).onclick = () => stage?.control(id);
  new ResizeObserver(draw).observe(box);
  new IntersectionObserver(([e]) => {
    active = e.isIntersecting;
    if (!active) pause();
    draw();
  }).observe(box);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  window.addEventListener("pagehide", (e) => {
    pause();
    if (!e.persisted) stage?.dispose();
  });
  init();
  return (value) => {
    params = value;
    draw();
  };
}
