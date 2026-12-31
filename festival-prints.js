import { t, lang } from "./world-ui.js";
import { count, has, moc } from "./festival-model.js";
import { width, step, clamp } from "./festival-surface.js";
const { cos, sin, tan, max, min, round, ceil, floor, PI } = Math;
const font =
  'system-ui,-apple-system,"Apple SD Gothic Neo","Hiragino Kaku Gothic ProN",sans-serif';
const cell = 386;
// A narrow off-axis projection aimed at a single lamp. Project rising terrain
// from near to far, filling only the part of a column not covered yet.
// Visibility is always decided with the full piecewise planar model.
function ridge(ctx, land, ray, h, id, x, y, w) {
  const { from, to, distance, source, target } = ray;
  const u = ((to[0] - from[0]) * step) / distance,
    v = ((to[1] - from[1]) * step) / distance;
  const focal = w * 1.97,
    cx = w * 0.5,
    cy = w * 0.405;
  const tilt = (target + h - source) / distance;
  const horizon = cy + tilt * focal;
  const warm = id % 3 === 0;
  const grad = ctx.createLinearGradient(0, 0, 0, w);
  grad.addColorStop(0, warm ? "#36234d" : "#142244");
  grad.addColorStop(0.27, warm ? "#9e5574" : "#485686");
  grad.addColorStop(0.51, warm ? "#f8ae70" : "#f0a274");
  grad.addColorStop(0.79, "#ffe9b6");
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, w);
  for (let i = 1; i < 44; i++) {
    const m = (i * 521 + id * 37) % w,
      n = round(((i * i * 13 + id * 43) % w) * 0.37);
    ctx.fillStyle = "rgba(247,251,255," + (0.11 + ((i * 11) % 7) * 0.048) + ")";
    ctx.fillRect(x + m, y + n, i % 4 === 0 ? 2 : 1, 2);
  }
  const frame = ctx.getImageData(x, y, w, w),
    a = frame.data;
  for (let i = 0; i < w; i++) {
    const d = (i - cx) / focal;
    const dx = (u - v * d) / step,
      dy = (v + u * d) / step;
    let base = w;
    for (let r = 4; r < 14300 && base > 0; r += min(21, 1 + r * 0.047)) {
      const ex = from[0] + r * dx,
        ey = from[1] + r * dy;
      if (ex < 0 || ex > width || ey < 0 || ey > width) break;
      const z = land.z(ex, ey);
      const hY = max(0, round(horizon - ((z - source) * focal) / r));
      if (hY >= base) continue;
      const haze = 1 - Math.exp(-r / 3450);
      const shade = clamp(
        (land.z(min(ex + 0.29, width), ey) - z) / -34,
        -0.46,
        0.45,
      );
      const rgb = [
        11 + 85 * haze + 23 * shade,
        36 + 73 * haze + 47 * shade,
        57 + 77 * haze + 61 * shade,
      ];
      for (let j = hY; j < base; j++) {
        const at = (j * w + i) * 4;
        a[at] = rgb[0];
        a[at + 1] = rgb[1];
        a[at + 2] = rgb[2];
      }
      base = hY;
    }
  }
  ctx.putImageData(frame, x, y);
  const px = x + cx,
    py = y + cy;
  const halo = ctx.createRadialGradient(px, py, 0, px, py, 39);
  halo.addColorStop(0, "#ffffed");
  halo.addColorStop(0.16, "#ffe78d");
  halo.addColorStop(0.34, "#ffad44aa");
  halo.addColorStop(1, "#ff980000");
  ctx.fillStyle = halo;
  ctx.fillRect(px - 43, py - 43, 86, 86);
  ctx.fillStyle = "#fffeda";
  ctx.beginPath();
  ctx.arc(px, py, 5.4, 0, 2 * PI);
  ctx.fill();
  const thin = ctx.createLinearGradient(0, y + w * 0.66, 0, y + w);
  thin.addColorStop(0, "#0a152000");
  thin.addColorStop(1, "#071629d6");
  ctx.fillStyle = thin;
  ctx.fillRect(x, y + w * 0.66, w, w * 0.34);
}
export function sources(s, receipt) {
  const list = [
    0,
    ...(receipt?.ok
      ? s.bid.keys.filter((k) =>
          receipt.events.some((e) => e.camera === k && e.code === "paid"),
        )
      : []),
  ];
  return Array.from(
    { length: 7 },
    (_, i) => list.find((n) => has(s.masks[n], i)) ?? -1,
  );
}
export function printAlbum(canvas, s, receipt) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const { land, site } = s.r;
  const { height, city } = s.config;
  const slots = sources(s, receipt),
    n = slots.filter((k) => k !== -1).length;
  const paid = receipt?.snapshot.spent ?? moc(0);
  const pad = 66;
  const txt = (
    v,
    x,
    y,
    size = 24,
    color = "#ecf3f9",
    weight = 630,
    bound = 1600,
    align = "left",
  ) => {
    ctx.textAlign = align;
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.fillText(v, x, y, bound);
  };
  ctx.fillStyle = "#0a1f31";
  ctx.fillRect(0, 0, 1800, 1200);
  txt(
    "PARALLEL CITIES    /    " +
      t("가상 빛 축제", "LIGHT FESTIVAL SIMULATION", "架空の光の祭典"),
    pad,
    62,
    25,
    "#8ed9d3",
    670,
  );
  txt(site[lang] + "  ·  " + site.code, pad, 132, 55, "#fff", 710, 855);
  txt(
    t("조명 높이", "Lamp height", "光の高さ") +
      "   " +
      height +
      " m    /    " +
      t("모의 지급", "Simulated payment", "模擬支払") +
      "   " +
      paid +
      " MOC",
    1800 - pad,
    120,
    29,
    "#c6dbe8",
    620,
    750,
    "right",
  );
  const tiles = [];
  for (let i = 0; i < 8; i++) {
    const x = pad + (i % 4) * 427,
      y = 191 + floor(i / 4) * 434;
    if (i === 7) {
      ctx.fillStyle = "#194156";
      ctx.fillRect(x, y, cell, cell);
      txt(
        t("모은 불빛", "LIGHTS FOUND", "集めた光"),
        x + 32,
        y + 69,
        25,
        "#bfe9e4",
      );
      txt(n + " / 7", x + 29, y + 190, 92, "#effdfc", 770);
      for (let j = 0; j < 7; j++) {
        ctx.fillStyle = slots[j] === -1 ? "#54768b" : "#f6d366";
        ctx.beginPath();
        ctx.arc(x + 43 + 49 * j, y + 264, 11, 0, PI * 2);
        ctx.fill();
      }
      txt(
        t("카메라", "Camera", "カメラ") +
          " A   +   " +
          (receipt?.ok
            ? receipt.events
                .filter((e) => e.code === "paid")
                .map((e) => " " + s.cameras[e.camera].name)
                .join(" + ") || "—"
            : "—"),
        x + 30,
        y + 344,
        27,
        "#bfe9e4",
      );
      continue;
    }
    const seller = slots[i],
      letter = seller < 0 ? "—" : s.cameras[seller].name;
    tiles.push(i + 1 + " " + letter);
    if (seller < 0) {
      ctx.fillStyle = "#133047";
      ctx.fillRect(x, y, cell, cell);
      ctx.strokeStyle = "#32526c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + cell / 2, y + cell * 0.405, 49, 0, 2 * PI);
      ctx.stroke();
      txt(
        "·",
        x + cell / 2,
        y + cell * 0.405 + 23,
        62,
        "#66849a",
        660,
        80,
        "center",
      );
      txt(
        t("아직 비어 있음", "Not collected", "未取得"),
        x + 20,
        y + cell - 38,
        27,
        "#98b7cb",
      );
    } else {
      const ray = s.cameras[seller].rays[i];
      ridge(ctx, land, ray, height, i, x, y, cell);
      txt(
        t("카메라 ", "Camera ", "カメラ") +
          letter +
          "   /   " +
          (ray.distance / 1000).toFixed(2) +
          " km",
        x + 22,
        y + cell - 35,
        27,
        "#fff",
        660,
        cell - 44,
      );
    }
    ctx.fillStyle = "#0c223ca8";
    ctx.fillRect(x + 19, y + 19, 62, 49);
    txt("0" + (i + 1), x + 50, y + 54, 26, "#fff", 730, 56, "center");
  }
  const end = t(
    "공개 고도 자료로 그린 가상의 축제 풍경",
    "Illustrated views from elevation data · fictional event",
    "標高データで描いた架空の風景",
  );
  txt(end, pad, 1093, 26, "#c9dbe6");
  txt(
    "Mapzen Terrain Tiles  ·  USGS  ·  NOAA  ·  Natural Earth",
    pad,
    1141,
    22,
    "#9cbac9",
  );
  txt(
    site.xy[1].toFixed(4) + "°  /  " + site.xy[0].toFixed(4) + "°",
    1800 - pad,
    1128,
    25,
    "#bdebe5",
    640,
    480,
    "right",
  );
  canvas.dataset.city = city;
  canvas.dataset.slots = slots.join(",");
  canvas.setAttribute(
    "aria-label",
    site[lang] + " · " + n + "/7 · " + tiles.join(" / "),
  );
  return n;
}
export function exportImage(canvas, city) {
  const a = document.createElement("a");
  a.download = "parallel-cities-" + city + "-" + lang + ".png";
  a.href = canvas.toDataURL("image/png");
  document.body.append(a);
  a.click();
  a.removeAttribute("href");
  a.remove();
}
