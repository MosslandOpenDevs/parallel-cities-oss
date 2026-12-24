import { tr } from "./site.js";
const colors = ["#ffab57", "#49ffe0"];
const X = (n, y) => 52 + n * 105 + (345 - y) * 0.38;
const white = "#f6fbff",
  dark = "#09162c";
function paint(c) {
  const g = c.getContext("2d");
  g.setTransform(2, 0, 0, 2, 0, 0);
  function rect(x, y, w, h, col) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  }
  function grad(y, z, ...cols) {
    const v = g.createLinearGradient(0, y, 0, z);
    cols.forEach((color, i) => v.addColorStop(i / (cols.length - 1), color));
    rect(0, y, 1120, z - y, v);
  }
  function line(pts, col, w = 1, glow = 0) {
    g.save();
    g.strokeStyle = g.shadowColor = col;
    g.shadowBlur = glow;
    g.lineWidth = w;
    g.lineJoin = g.lineCap = "round";
    g.beginPath();
    pts.forEach((p) => g.lineTo(...p));
    g.stroke();
    g.restore();
  }
  function dot(x, y, r, col) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  }
  return { g, rect, grad, line, dot };
}
export function panorama(city, results) {
  const c = document.createElement("canvas");
  c.width = 2240;
  c.height = 920;
  const { rect, grad, line, dot } = paint(c);
  let seed = city.seed >>> 0;
  const r = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  grad(0, 173, "#162858", "#624e90", "#fc937e", "#ffd595");
  for (let i = 0; i < 160; i++) dot(r() * 1120, r() * 90, r(), "#fff9");
  for (let i = 8; i > 0; i--) dot(816, 102, 41 + i * 8, "#ffb9990c");
  dot(816, 102, 43, "#ffedbe");
  for (let i = 0; i < 100; i++)
    rect(r() * 1120, 65 + r() * 65, r() * 130, 1, "#ffcebf30");
  for (let i = 0; i < 3; i++)
    for (let x = 0; x < 1120; x += 9 + r() * 18)
      rect(
        x,
        105 + i * 16 + r() * 36,
        33,
        70,
        ["#956187", "#614b77", "#303960"][i],
      );
  function tower(x, y, w, h) {
    const roof = y - h;
    rect(x, roof, w, h, "#152442");
    rect(x + w * 0.74, roof, w * 0.26, h, "#344067");
    rect(x, roof, w, 2, "#be8497");
    rect(x + 4, roof - 5, w * 0.5, 5, "#182540");
    if (h > 84) {
      line(
        [
          [x + 9, roof],
          [x + 9, roof - 16],
        ],
        "#1b2445",
        2,
      );
      dot(x + 9, roof - 16, 1.6, "#ff786c");
      line(
        [
          [x + 2, roof + 1],
          [x + 2, y],
        ],
        "#62d7fa",
        1,
        5,
      );
    }
    const col = r() < 0.55 ? "#ffc285" : "#99daff";
    for (let j = roof + 6; j < y; j += 6)
      for (let k = 3; k < w - 2; k += 5)
        rect(x + k, j, 3, 2, r() < 0.31 ? col : "#45547a");
  }
  for (let x = -10; x < 1120;) {
    const w = 17 + r() * 35;
    tower(x, 167, w, 24 + r() * (x < 710 || x > 915 ? 107 : 24));
    x += w + 2;
  }
  grad(158, 460, "#14203a", "#0a1528");
  grad(198, 316, "#183864", "#24628a", "#153864", "#0b2245");
  for (let j = 0; j < 2100; j++) {
    const y = 200 + r() * 114;
    rect(r() * 1120, y, r() * 16, 1, "#89dfff27");
    rect(816 + (r() - 0.5) * (y - 130) * 1.6, y, r() * 16, 1, "#ffbb8c25");
  }
  for (const y of [180, 345]) {
    rect(0, y - 12, 1120, 24, "#263954");
    for (let x = 0; x < 1120; x += 21) rect(x, y, 11, 1, "#97afcd");
    const edge = y === 180 ? 197 : 316;
    line(
      [
        [0, edge],
        [1120, edge],
      ],
      "#ffcd90",
      1,
      5,
    );
    for (let x = 0; x < 1120; x += 27) {
      dot(x, edge, 2, "#fff2af");
      for (let j = 0; j < 13; j++)
        rect(
          x - r() * 6,
          edge + (y === 180 ? 1 : -1) * (2 + j * 2),
          r() * 9,
          1,
          "#ffca8255",
        );
    }
  }
  for (let x = -10; x < 1120; x += 44) tower(x, 438, 39, 25 + r() * 42);
  for (let x = -15; x < 1120; x += 53) tower(x, 476, 48, 25 + r() * 47);
  grad(360, 460, "#06112400", "#061124c9");
  for (const k of ["old", "A", "B", "C"]) {
    const n = k === "old" ? 0 : city.sites[k],
      i = results.findIndex((a) => a.election.winner === k);
    const pt = (y, dx = 0) => [X(n, y) + dx, y];
    const path = [pt(180), pt(345)];
    if (i < 0 && n) {
      for (let y = 200; y < 312; y += 12)
        line([pt(y), pt(y + 5)], "#ffffff65", 2);
      continue;
    }
    const accent = colors[i] || "#baceed";
    line(path, "#091325", 30);
    line(path, "#445578", 23);
    for (const side of [-12, 12]) {
      line([pt(180, side), pt(345, side)], accent, 2, 6);
      for (const y of [214, 306]) {
        const [x] = pt(y, side);
        line(
          [
            [x, y],
            [x, y - 51],
          ],
          "#13243b",
          7,
        );
        line(
          [
            [x, y],
            [x, y - 51],
          ],
          "#b9dded",
          3,
        );
        for (let d = -36; d <= 36; d += 9)
          line([[x, y - 48], pt(y + d, side)], "#d1eeff91");
        dot(x, y - 51, 2, accent);
      }
    }
  }
  return c;
}
export function trace(canvas, layer, city, results, index, time) {
  const { g, line, dot, rect } = paint(canvas);
  g.drawImage(layer, 0, 0, 1120, 460);
  // Labels keep at least 12.5 pixels when the picture is drawn small.
  const least = (12.5 * 1120) / (canvas.clientWidth || 1120);
  function label(x, y, str, col, size = 19) {
    size = Math.max(size, least);
    g.font = "bold " + size + "px system-ui";
    g.textAlign = "center";
    const w = g.measureText(str).width + size * 1.26,
      h = size * 1.9;
    x = Math.max(w / 2 + 3, Math.min(1117 - w / 2, x));
    g.fillStyle = dark;
    g.beginPath();
    g.roundRect(x - w / 2, y - h / 2, w, h, h / 4);
    g.fill();
    g.fillStyle = col;
    g.fillText(str, x, y + size * 0.36);
  }
  const positions = [];
  results.forEach((a, i) => {
    const u = a.trips[index],
      color = colors[i],
      off = i ? 6 : -6;
    const y = u.bank === "N" ? 180 : 345,
      z = 525 - y;
    const path = [
      [X(u.home, y), y + off],
      [X(u.via, y) + off, y + off],
      [X(u.via, z) + off, z + off],
      [X(u.work, z), z + off],
    ];
    const durations = [
      Math.abs(u.home - u.via) *
        (y === 180 ? city.roads.north : city.roads.south),
      city.roads.cross,
      Math.abs(u.work - u.via) *
        (z === 180 ? city.roads.north : city.roads.south),
    ];
    let left = time;
    const trail = [path[0]];
    durations.forEach((d, j) => {
      if (left >= 0)
        trail.push(
          path[j].map(
            (p, k) =>
              p + (path[j + 1][k] - p) * (d ? Math.min(left / d, 1) : 1),
          ),
        );
      left -= d;
    });
    line(path, dark, 10);
    line(path, color + "92", 6);
    line(trail, color, 7, 18);
    line(trail, white, 1.5);
    positions.push(trail.at(-1));
    if (!i) {
      label(X(u.home, y), y === 180 ? 134 : 390, tr("집", "Home", "家"), white);
      label(
        X(u.work, z),
        z === 180 ? 134 : 390,
        tr("직장", "Work", "職場"),
        white,
      );
    }
  });
  for (const k of ["A", "B", "C"]) {
    const i = results.findIndex((a) => a.election.winner === k);
    label(
      X(city.sites[k], 260) + 39,
      258,
      k,
      i < 0 ? "#97a7c8" : colors[i],
      22,
    );
  }
  positions.forEach(([x, y], i) => {
    dot(x, y, 19, colors[i] + "36");
    dot(x, y, 11, dark);
    dot(x, y, 8, colors[i]);
    dot(x, y, 4, white);
  });
}
