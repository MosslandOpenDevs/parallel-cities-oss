import { position } from "./flow-model.js";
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
function text(g, str, u, v, color, bg, size = 12) {
  g.font = "700 " + size + "px system-ui";
  g.textAlign = "center";
  if (bg) {
    const w = g.measureText(str).width + 14;
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(u - w / 2, v - size - 4, w, size + 10, 5);
    g.fill();
  }
  g.fillStyle = color;
  g.fillText(str, u, v);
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
export function layer(map, d, stat, edge, view, mode, cap, name) {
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
      const ink = c.saved > cap * 0.33 ? "#09233b" : "white";
      text(g, c.id, u + w / 2, v + w / 2 - 6, ink, null, 10);
      text(
        g,
        Math.round(c.saved) + "초",
        u + w / 2,
        v + w / 2 + 14,
        ink,
        null,
        14,
      );
    }
  }
  const labels = [
    ["잠실대교", -740, 220],
    ["올림픽대교", 310, -787],
    ["한   강", -1400, 315],
  ];
  if (edge) {
    const [u, v] = edge.map((i) => d.nodes[i]);
    labels.push([
      name + " 가상교",
      (u[0] + v[0]) / 2 - 95,
      (u[1] + v[1]) / 2 - 60,
    ]);
  }
  for (const [str, a, b] of labels) {
    if (str.includes("가상")) continue;
    if (mode === "gain" && str.includes("올림픽")) continue;
    text(
      g,
      str,
      x(a),
      y(b),
      str.includes("강") ? "#a4efff" : "#ebf7ff",
      str.includes("강") ? null : "#081e35cb",
      11,
    );
  }
  if (edge) {
    const [str, a, b] = labels.at(-1);
    text(g, str, x(a) - 18, y(b), "white", "#6151bb", 12);
  }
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
  text(
    g,
    "© OpenStreetMap contributors · ODbL",
    112,
    H - 12,
    "#edf6ff",
    "#0a1a2ddd",
    10,
  );
  g.fillStyle = "#0a1a2ddd";
  g.fillRect(W - 90, H - 29, 86, 25);
  g.fillStyle = "white";
  const len = (s > 0.16 ? 200 : 500) * s;
  g.fillRect(W - 47 - len / 2, H - 10, len, 2);
  text(g, s > 0.16 ? "200 m" : "500 m", W - 47, H - 14, "white", null, 10);
  return { moving: active.length, arrived };
}
