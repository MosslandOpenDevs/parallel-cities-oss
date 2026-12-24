import { position } from "./flow-model.js";
import { number, seconds, titled, tr } from "./site.js";
import { crossings } from "./words.js";
export const ramps = {
  flow: ["#23548b", "#00aaef", "#2cf4db", "#ffe26b", "#ff793f", "#ff3656"],
  live: ["#184695", "#008ad4", "#00d7eb", "#fada43", "#ff662c", "#ff2761"],
  gain: ["#253c5b", "#186e95", "#0bb2a4", "#7fe080", "#ffe25f", "#ff7d39"],
};
export const W = 620,
  H = 500;
export function projection(view) {
  const s = 0.116 * view.zoom;
  return {
    s,
    x: (u) => W / 2 + (u - view.x) * s,
    y: (u) => H / 2 + (u - view.y) * s,
  };
}
function surface(w = W * 2, h = H * 2) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
function path(g, p, x, y) {
  g.beginPath();
  for (let j = 0; j < p.length; j += 2) g.lineTo(x(p[j]), y(p[j + 1]));
}
/**
 * Write a label. `side` is where the text lies from its point: -1 left of it,
 * 1 right of it, 0 around it. Labels that would cover one in `placed` are left
 * out. Returns whether the label was written.
 */
function text(g, str, u, v, color, bg, size = 12, side = 0, placed) {
  g.font = "700 " + size + "px system-ui, sans-serif";
  g.textAlign = "left";
  const pad = size * 0.5,
    w = g.measureText(str).width;
  let left = u + (side ? (side > 0 ? pad : -w - pad) : -w / 2);
  left = Math.max(pad + 2, Math.min(W - w - pad - 2, left));
  const box = [left - pad, v - size * 1.2, w + 2 * pad, size * 1.7];
  if (placed) {
    const [x, y, bw, bh] = box;
    if (
      placed.some(
        ([a, b, c, d]) => x < a + c && a < x + bw && y < b + d && b < y + bh,
      )
    )
      return false;
    placed.push(box);
  }
  if (bg) {
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(...box, 5);
    g.fill();
  }
  g.fillStyle = color;
  g.fillText(str, left, v);
  return true;
}
/** How many units of the drawing are one pixel on the screen, and its edge. */
export function fit(canvas) {
  const unit = W / (canvas.clientWidth || W);
  return {
    unit,
    bottom: H / 2 + Math.min(H, (canvas.clientHeight || H) * unit) / 2,
  };
}
export function basemap(d, view, day) {
  const canvas = surface(),
    g = canvas.getContext("2d"),
    { x, y, s } = projection(view);
  g.scale(2, 2);
  g.lineJoin = g.lineCap = "round";
  g.fillStyle = day ? "#dae3ec" : "#101f34";
  g.fillRect(0, 0, W, H);
  for (const [list, col] of [
    [d.parks, day ? "#adceb7" : "#153d40"],
    [d.water, day ? "#76c2df" : "#073d5d"],
    [d.bridges, day ? "#929fb4" : "#476384"],
  ]) {
    g.fillStyle = col;
    list.forEach((p) => {
      path(g, p, x, y);
      g.fill();
    });
  }
  for (const [h, base, , p] of d.buildings) {
    const a = x(p[0]),
      b = y(p[1]);
    if (a < -50 || a > W + 50 || b < -50 || b > H + 50) continue;
    const offset = Math.min(12, (h - base) * s * 0.37);
    path(g, p, x, y);
    g.fillStyle = day ? "#99aec1" : "#21314a";
    g.fill();
    g.translate(-offset * 0.4, -offset);
    g.fillStyle = day ? "#f8fbff" : h > 40 ? "#415775" : "#2c405a";
    g.fill();
    g.translate(offset * 0.4, offset);
  }
  for (const [w, p] of d.roads) {
    path(g, p, x, y);
    g.strokeStyle = day ? "#ffffff" : "#697e985c";
    g.lineWidth = Math.max(0.6, w * s);
    g.stroke();
  }
  return canvas;
}
export function valueColor(v, cap, mode) {
  const palette = ramps[mode],
    t = Math.min(1, Math.max(0, v / cap)) * (palette.length - 1),
    i = Math.floor(t);
  const a = parseInt(palette[i].slice(1), 16),
    b = parseInt(palette[Math.min(i + 1, palette.length - 1)].slice(1), 16);
  return (
    "rgb(" +
    [16, 8, 0]
      .map((n) =>
        Math.round(((a >> n) & 255) * (1 - t + i) + ((b >> n) & 255) * (t - i)),
      )
      .join(",") +
    ")"
  );
}
export function layer(
  map,
  d,
  stat,
  edge,
  view,
  mode,
  cap,
  name,
  { unit },
) {
  const canvas = surface(),
    g = canvas.getContext("2d"),
    { x, y, s } = projection(view);
  g.drawImage(map, 0, 0);
  g.scale(2, 2);
  g.lineCap = "round";
  if (edge) {
    const [a, b] = edge.map((i) => d.nodes[i]);
    path(g, [...a.slice(0, 2), ...b.slice(0, 2)], x, y);
    g.lineWidth = 9;
    g.strokeStyle = "#040f25";
    g.stroke();
    g.lineWidth = 6;
    g.strokeStyle = "#bac8d8";
    g.stroke();
  }
  if (mode === "flow") {
    for (const blur of [true, false]) {
      g.globalAlpha = blur ? 0.17 : 0.94;
      for (const { a, b, count } of stat.counts) {
        const u = d.nodes[a],
          v = d.nodes[b],
          k = Math.sqrt(count / cap);
        g.strokeStyle = valueColor(k, 1, mode);
        g.lineWidth = (0.7 + k * 6) * (blur ? 2.8 : 1);
        g.beginPath();
        g.moveTo(x(u[0]), y(u[1]));
        g.lineTo(x(v[0]), y(v[1]));
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  }
  if (mode === "gain") {
    for (const c of stat.cells) {
      const w = 500 * s - 3,
        u = x(c.x) + 1.5,
        v = y(c.y) + 1.5;
      g.fillStyle = valueColor(c.saved, cap, mode);
      g.globalAlpha = 0.88;
      g.beginPath();
      g.roundRect(u, v, w, w, 6);
      g.fill();
      g.globalAlpha = 1;
      const ink = c.saved > cap * 0.33 ? "#09233b" : "white",
        size = 12 * unit;
      // On a phone a square has room for one number. The scale has its unit.
      if (w < 52 * unit)
        text(g, number(c.saved), u + w / 2, v + w / 2 + size * 0.36, ink, null, size);
      else {
        text(g, c.id, u + w / 2, v + w / 2 - size * 0.3, ink, null, size);
        text(g, seconds(c.saved), u + w / 2, v + w / 2 + size, ink, null, size);
      }
    }
  }
  const size = 12 * unit,
    placed = [];
  if (edge) {
    const [u, v] = edge.map((i) => d.nodes[i]);
    text(
      g,
      name,
      x((u[0] + v[0]) / 2) - size,
      y((u[1] + v[1]) / 2 - 60),
      "white",
      "#6151bb",
      size,
      -1,
      placed,
    );
  }
  if (mode !== "gain") {
    text(g, titled(crossings[0]), x(-740), y(220), "#ebf7ff", "#081e35cb", size, 1, placed);
    text(g, titled(crossings[2]), x(310), y(-787), "#ebf7ff", "#081e35cb", size, 1, placed);
  }
  // The river has room in several places. Take the first one that is free.
  [
    [-1400, 330],
    [-2300, 480],
    [-150, -270],
  ].some(([a, b]) =>
    text(g, tr("한강", "Han River", "漢江"), x(a), y(b), "#a4efff", null, size, 0, placed),
  );
  return canvas;
}
export function frame(
  canvas,
  background,
  d,
  stat,
  people,
  time,
  view,
  mode,
  selected,
  day,
  { unit, bottom },
) {
  const g = canvas.getContext("2d"),
    { x, y, s } = projection(view);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(background, 0, 0);
  g.scale(2, 2);
  const active = [];
  let arrived = 0;
  for (const [i, r] of stat.routes.entries()) {
    if (r.at.at(-1) <= time) {
      arrived++;
      continue;
    }
    const pt = position(d.nodes, r, time);
    if (pt) active.push([x(pt[0]), y(pt[1]), i]);
  }
  if (mode === "live") {
    const bins = new Map();
    for (const [a, b] of active) {
      const col = Math.floor((a - W / 2) / s / 100 + view.x / 100),
        row = Math.floor((b - H / 2) / s / 100 + view.y / 100);
      const id = col * 1000 + row;
      if (!bins.has(id)) bins.set(id, { col, row, n: 0 });
      bins.get(id).n++;
    }
    for (const { col, row, n } of [...bins.values()].sort(
      (a, b) => a.n - b.n,
    )) {
      const u = x(100 * col + 50),
        v = y(100 * row + 50),
        w = 100 * s;
      const glow = g.createRadialGradient(u, v, 0, u, v, w * 1.65);
      glow.addColorStop(0, valueColor(n, 12, "live"));
      glow.addColorStop(1, "transparent");
      g.fillStyle = glow;
      g.fillRect(u - w * 1.7, v - w * 1.7, w * 3.4, w * 3.4);
      g.fillStyle = valueColor(n, 12, "live");
      g.fillRect(u - w / 2, v - w / 2, w - 1, w - 1);
    }
  }
  if (selected !== null) {
    const c = stat.cells[selected];
    g.lineWidth = 3;
    g.strokeStyle = "#fff";
    g.strokeRect(x(c.x), y(c.y), 500 * s, 500 * s);
  }
  if (mode !== "gain" || selected !== null) {
    g.lineCap = "round";
    for (const [u, v, i] of active) {
      const chosen = selected !== null && people[i].zone === selected;
      if (selected !== null && !chosen) continue;
      const r = stat.routes[i],
        tail = position(d.nodes, r, Math.max(r.at[0], time - 6));
      if (mode === "flow" || chosen) {
        g.strokeStyle = chosen ? "#fff367" : day ? "#001638b0" : "#ffffffa1";
        g.lineWidth = chosen ? 3 : 1.4;
        g.beginPath();
        g.moveTo(x(tail[0]), y(tail[1]));
        g.lineTo(u, v);
        g.stroke();
      }
      const radius = chosen ? 3.6 : mode === "flow" ? 1.85 : 1.15;
      g.beginPath();
      g.arc(u, v, radius, 0, 7);
      g.fillStyle = chosen ? "#fff473" : "white";
      g.fill();
      g.strokeStyle = "#0b1f41";
      g.lineWidth = 0.65;
      g.stroke();
    }
  }
  const meters = s > 0.16 ? 200 : 500,
    size = 12 * unit,
    end = W - 8 * unit;
  text(g, meters + " m", end, bottom - 14 * unit, "white", "#0a1a2ddd", size, -1);
  g.fillStyle = "white";
  g.fillRect(end - meters * s, bottom - 6 * unit, meters * s, 2 * unit);
  return { moving: active.length, arrived };
}
