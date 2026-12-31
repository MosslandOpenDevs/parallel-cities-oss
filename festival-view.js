import { $, t, dark, lang } from "./world-ui.js";
import { clamp, has, mid, width, step } from "./festival-surface.js";
const { min, max, round, abs, floor, PI } = Math;
const css = (el) => [el.clientWidth, el.clientHeight];
const between = (a, b, k) => a.map((x, i) => x * (1 - k) + b[i] * k);
const day = [
  [22, 116, 106],
  [126, 191, 140],
  [226, 214, 163],
  [247, 246, 229],
];
const night = [
  [10, 41, 63],
  [25, 80, 97],
  [67, 119, 126],
  [163, 191, 193],
];
let buffer = {};
function relief(land, lines) {
  const { site, z } = land;
  const id = [site.id, dark, lines].join("/");
  if (buffer.id === id) return buffer.canvas;
  const canvas = document.createElement("canvas");
  const n = 576;
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext("2d");
  const im = ctx.createImageData(n, n);
  const range = site.hi - site.lo;
  const band = range > 900 ? 100 : range > 459 ? 50 : 25;
  const palette = dark ? night : day;
  const colors = Array.from({ length: 256 }, (_, k) => {
    const p = (k / 255) * 2.9999;
    return between(palette[floor(p)], palette[floor(p) + 1], p - floor(p));
  });
  const v = width / n;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * v,
        y = (j + 0.5) * v,
        m = z(x, y);
      const u = z(max(x - v, 0), y),
        w = z(x, max(0, y - v));
      const slope = clamp((m - u + (m - w) * 0.63) / (v * 100), -0.8, 0.8);
      const f = clamp((m - site.lo) / range, 0, 1);
      const line =
        lines &&
        m > 0.5 &&
        (floor(m / band) !== floor(u / band) ||
          floor(m / band) !== floor(w / band));
      const sea = m <= 0.5 && site.lo <= 0.5;
      const k = sea
        ? 1
        : (0.97 + slope * 0.52) * (line ? (dark ? 1.27 : 0.79) : 1);
      const rgb = sea
        ? dark
          ? [16, 55, 86]
          : [115, 200, 226]
        : colors[round(f * 255)];
      const index = (j * n + i) * 4;
      for (let c = 0; c < 3; c++) im.data[index + c] = rgb[c] * k;
      im.data[index + 3] = 255;
    }
  ctx.putImageData(im, 0, 0);
  buffer = { id, canvas };
  return canvas;
}
export function planLayout(w, h) {
  const dim = min(w - 10, h - 6),
    k = dim / width,
    left = (w - dim) / 2,
    top = (h - dim) / 2;
  return {
    dim,
    k,
    left,
    top,
    xy: ([x, y]) => [left + x * k, top + y * k],
    pick: (x, y) => [round((x - left) / k), round((y - top) / k)],
  };
}
export function planView(canvas, s, lines) {
  const [w, h] = css(canvas);
  const { dim, k, left, top, xy } = planLayout(w, h);
  if (!w || !h) return;
  const ctx = canvas.getContext("2d"),
    z = min(devicePixelRatio || 1, 2);
  canvas.width = round(w * z);
  canvas.height = round(h * z);
  ctx.setTransform(z, 0, 0, z, 0, 0);
  const { land, show } = s.r;
  ctx.drawImage(relief(land, lines), left, top, dim, dim);
  function stroke(a, b, ink, size, dash = []) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = size;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function dot(p, r, fill, outline, size) {
    ctx.beginPath();
    ctx.arc(...p, r, 0, 2 * PI);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (outline) {
      ctx.lineWidth = size;
      ctx.strokeStyle = outline;
      ctx.stroke();
    }
  }
  for (let i = 1; i < width / 12; i++) {
    stroke(xy([0, i * 12]), xy([width, i * 12]), "#fff3", 0.6);
    stroke(xy([i * 12, 0]), xy([i * 12, width]), "#fff3", 0.6);
  }
  const q = xy(s.shot.position);
  const key = s.config.light - 1;
  const p = xy(show.lamps[key]);
  const end = s.hit ? xy([s.hit.x, s.hit.y]) : p;
  for (const lamp of show.lamps) stroke(xy(lamp), q, "#fff8", 1, [2, 4]);
  stroke(end, q, "#062d42aa", 5);
  stroke(end, q, "#5affe6", 2.4);
  if (s.hit) {
    stroke(end, p, "#7b0729", 3, [4, 3]);
    stroke(end, p, "#ffa177", 1.5, [4, 3]);
    dot(end, 6, "#ff522e", "#fff", 1.6);
    dot(end, 10, null, "#ff522e", 2);
  }
  const locate = ([x, y]) => ({ x, y, inside: true });
  const lamps = show.lamps.map((pt, i) => {
    const a = xy(pt);
    const on = has(s.masks[s.at], i);
    const r = clamp(k * 0.82, 2.5, 5);
    dot(a, r, on ? "#ffec5e" : "#ff6534", on ? "#70491a" : "#741e16", 1);
    if (i === key) dot(a, r + 3, null, "#fff", 1.7);
    return { ...locate(a), on };
  });
  const seats = s.cameras.map((pt, i) => {
    const a = xy(pt.position);
    dot(
      a,
      i === s.at ? 6 : 4,
      ["#006f63", "#91510a", "#345db3"][i],
      "white",
      1.8,
    );
    return locate(a);
  });
  ctx.font = "bold 11px system-ui";
  ctx.textAlign = "center";
  const u = left > 76 ? left / 2 : left + 23;
  ctx.fillStyle = left > 76 ? (dark ? "white" : "#133749") : "#fff";
  ctx.fillText("N", u, top + 53);
  ctx.beginPath();
  ctx.moveTo(u, top + 57);
  ctx.lineTo(u + 5, top + 72);
  ctx.lineTo(u, top + 69);
  ctx.lineTo(u - 5, top + 72);
  ctx.closePath();
  ctx.fill();
  const center = left > 88 ? u : w / 2;
  const a = [center - 5 * k, h - 17],
    b = [center + 5 * k, h - 17];
  const col = left > 88 ? (dark ? "white" : "#132f44") : "white";
  ctx.fillStyle = col;
  stroke(a, b, col, 2);
  ctx.fillText("1 km", center, h - 22);
  return {
    lamps,
    seats,
    where: s.hit ? locate(end) : null,
    width: w,
    height: h,
    eye: false,
    plan: true,
  };
}
const dist = (d) =>
  d < 1000 ? Math.round(d) + " m" : (d / 1000).toFixed(2) + " km";
export function chart(el, s) {
  const { ray, visible } = s.test;
  const { source, target, profile, eye, distance } = ray;
  const [w, h] = css(el);
  if (!w || !h) return;
  const { height, camera, light } = s.config;
  const course = profile.map((p) => p.z),
    low = min(...course),
    high = max(...course, target + height, source);
  const unit =
    high - low > 480
      ? 100
      : high - low > 200
        ? 50
        : high - low > 92
          ? 25
          : high - low > 46
            ? 10
            : 5;
  const bottom = floor(low / unit) * unit,
    top = Math.ceil(high / unit) * unit;
  const left = 43,
    right = w - 30,
    head = 46,
    foot = h - 43;
  const X = (t) => left + (right - left) * t;
  const Y = (a) => foot - ((a - bottom) / (top - bottom)) * (foot - head);
  const xy = (x, y) => x.toFixed(1) + "," + y.toFixed(1);
  const dot = (x, y, r, color) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="var(--paper)" stroke-width="1.6"/>`;
  const text = (
    x,
    y,
    what,
    anchor = "middle",
    color = "var(--sub)",
    bold = 600,
  ) =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-weight="${bold}">${what}</text>`;
  const path = (v, c, w = 1, dash = "") =>
    `<path d="${v}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}" fill="none" />`;
  const wave = profile.map((p) => xy(X(p.t), Y(p.z))).join(" L");
  const ground =
    `<path d="M${left},${foot} L${wave} L${right},${foot} Z" fill="url(#hill)"/>` +
    path("M" + wave, "var(--accent)", 2);
  const Y0 = Y(source),
    Y1 = Y(target + height);
  const end = s.hit ? [X(s.hit.t), Y(s.hit.z)] : [right, Y1];
  const line = "M" + xy(left, Y0) + " L" + xy(...end);
  const label0 = t("해발", "Elevation", "標高") + " · m";
  const d = dist(distance);
  const step = max(
    1,
    Math.ceil((top - bottom) / unit / Math.floor(max(2, (foot - head) / 30))),
  );
  let grid = "";
  for (let k = bottom; k <= top; k += unit * step) {
    grid += text(left - 7, Y(k) + 4, k, "end");
    grid += path(
      "M" + left + "," + Y(k) + " H" + right,
      "var(--border)",
      1,
      "3 4",
    );
  }
  const ax = t("카메라 ", "Camera ", "カメラ") + camera;
  const bx = t("조명 ", "Light ", "光") + light;
  const topLine =
    text(12, 21, label0, "start") +
    text(
      w - 12,
      21,
      s.hit
        ? t("가려지는 지점 ", "First obstruction ", "遮る地点 ") +
            dist(s.hit.t * distance)
        : t("가려짐 없음", "Clear sight line", "遮るものなし"),
      "end",
      s.hit ? "var(--orange)" : "var(--accent)",
      740,
    );
  const xAxis =
    text(12, h - 14, ax, "start", "var(--ink)", 740) +
    text(w / 2, h - 14, d) +
    text(w - 10, h - 14, bx, "end", "var(--ink)", 740);
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs>
  <linearGradient id="hill" x2="0" y2="1"><stop stop-color="var(--value)" stop-opacity=".52"/><stop offset="1" stop-color="var(--value)" stop-opacity=".08"/></linearGradient></defs>
  ${grid}${ground}${topLine}${xAxis}
  ${path(`M${left},${Y(source - eye)} V${Y0}`, "var(--ink)", 3)}
  ${path(`M${right},${Y(target)} V${Y1}`, "#ea9e3a", 3, "3 2")}
  ${path(line, dark ? "#a7f8ff" : "#0961a5", 2.6)}
  ${visible ? "" : path("M" + xy(...end) + " L" + xy(right, Y1), "var(--orange)", 2.3, "6 4")}
  ${dot(left, Y0, 5.4, "var(--ink)") + dot(right, Y1, 6.5, "#eb9b00")}
  ${visible ? "" : dot(...end, 5, "var(--orange)")}
 </svg>`;
}
export function markers(el, o, s) {
  if (!o) return;
  const { lamps, seats, eye, width: w, height: h, plan } = o;
  const boxes = [];
  const clash = (x, y, b, a) =>
    boxes.some((r) => abs(r.x - x) < b + r.b + 2 && abs(r.y - y) < a + r.a + 1);
  const add = (x, y, b, a) => boxes.push({ x, y, b, a });
  for (const p of eye
    ? lamps.filter((x) => x.on)
    : [...lamps, ...seats, ...(o.where ? [o.where] : [])])
    if (p.inside) add(p.x, p.y, 5, 6);
  if (!plan) add(w - 25, h - 85, 25, 84);
  if (!eye) add(69, h - 27, 69, 25);
  add(90, 15, 90, 18);
  const wires = [],
    bits = [];
  function mark(p, str, type, offsets) {
    if (!p || !p.inside) return;
    const [b, a] = type.includes("camera") ? [13, 12] : [9, 9];
    let best = Infinity,
      chosen;
    const extra = [];
    for (const r of [27, 36, 48, 60, 74, 90, 114, 135])
      for (let j = 0; j < 16; j++)
        extra.push([Math.sin((PI / 8) * j) * r, Math.cos((PI / 8) * j) * r]);
    for (const [dx, dy] of [...offsets, ...extra]) {
      const x = p.x + dx,
        y = p.y + dy;
      if (
        x < b + 2 ||
        x > w - b - 2 ||
        y < a + 2 ||
        y > h - a - 2 ||
        clash(x, y, b, a)
      )
        continue;
      const d = Math.hypot(dx, dy);
      if (d >= best) continue;
      let cost = d + Math.abs(dx) * 0.12;
      for (const q of boxes) {
        const mag = ((q.x - p.x) * dx + (q.y - p.y) * dy) / (d * d);
        if (mag <= 0 || mag >= 1) continue;
        const off = Math.hypot(p.x + dx * mag - q.x, p.y + dy * mag - q.y);
        if (off < Math.min(q.a, q.b) + 1) cost += q.a < 7 ? 30 : 56;
      }
      if (cost < best) {
        best = cost;
        chosen = { x, y, d, dx, dy };
      }
      if (best <= Math.hypot(...offsets[0])) break;
    }
    if (chosen) {
      const { x, y, d, dx, dy } = chosen;
      add(x, y, b, a);
      wires.push(
        `<i class="line" style="left:${p.x}px;top:${p.y}px;width:${d}px;transform:rotate(${Math.atan2(dy, dx)}rad)"></i>`,
      );
      bits.push(
        `<span class="${type}" style="left:${x}px;top:${y}px">${str}</span>`,
      );
    }
  }
  const key = s.config.light - 1;
  if (!eye)
    for (const i of [s.at, ...[0, 1, 2].filter((n) => n !== s.at)])
      mark(
        seats[i],
        s.cameras[i].name,
        "camera k" + i + (s.at === i ? " current" : ""),
        [
          [0, -23],
          [23, 0],
          [-23, 0],
          [0, 23],
          [0, -42],
          [0, 42],
        ],
      );
  const order = [key, ...lamps.map((p, i) => i).filter((j) => j !== key)];
  for (const i of order) {
    const p = lamps[i];
    if (eye && !p.on) continue;
    const a = eye ? 30 : 22;
    const opts = [
      [0, -a],
      [0, a],
      [-a, 0],
      [a, 0],
      [0, -a * 2],
      [0, a * 2],
    ];
    mark(
      p,
      i + 1,
      (p.on ? "lit" : "hidden-lamp") + (i === key ? " current" : ""),
      opts,
    );
  }
  el.innerHTML = wires.join("") + bits.join("");
}
export function mapPoint(canvas, e) {
  const b = canvas.getBoundingClientRect();
  return planLayout(b.width, b.height).pick(
    e.clientX - b.left,
    e.clientY - b.top,
  );
}
