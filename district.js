import { tr } from "./site.js";
// Orthographic projection in world coordinates. Cache architecture between camera changes.
const x = (n) => (n - 4.5) * 92;
const bank = (b) => (b === "N" ? -112 : 112);
export function district(city, results, view, day, height = 460) {
  const canvas = document.createElement("canvas");
  canvas.width = 2240;
  canvas.height = height * 2;
  const g = canvas.getContext("2d");
  g.scale(2, 2);
  let seed = city.seed >>> 0;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const a = (view.angle * Math.PI) / 180,
    s = Math.sin(a),
    c = Math.cos(a),
    k = view.zoom;
  const p = ([u, v, h = 0]) => [
    560 + k * (u * c - v * s),
    height / 2 +
      18 +
      k * ((v * c + u * s) * view.tilt - h * Math.sqrt(1 - view.tilt ** 2)),
  ];
  const depth = ([u, v]) => u * s + v * c;
  const path = (pts, col, width = 0) => {
    g.beginPath();
    pts.forEach((pt) => g.lineTo(...p(pt)));
    if (width) {
      g.strokeStyle = col;
      g.lineWidth = width * k;
      g.stroke();
    } else {
      g.fillStyle = col;
      g.fill();
    }
  };
  function plane(u, v, w, d, col, h = 0) {
    path(
      [
        [u, v, h],
        [u + w, v, h],
        [u + w, v + d, h],
        [u, v + d, h],
      ],
      col,
    );
  }
  const palette = day
    ? [
        "#e2ebe4",
        "#f8f8f1",
        "#ccd9df",
        "#88a3b4",
        "#abc3cb",
        "#7ca898",
        "#4d758d",
      ]
    : [
        "#243b4c",
        "#7588ac",
        "#42557c",
        "#152840",
        "#263d5b",
        "#1d615d",
        "#ffc981",
      ];
  const [land, roof, sun, shade, glass, green, windowColor] = palette;
  g.fillStyle = land;
  g.fillRect(0, 0, 1120, height);
  const road = day ? "#a1b1bc" : "#101f38";
  for (let j = -11; j <= 11; j++) plane(x(j) - 8, -1400, 16, 2800, road);
  for (let j = 12; j <= 18; j++) plane(x(j) - 8, -1400, 16, 2800, road);
  const objects = [];
  for (const side of [-1, 1]) {
    for (let row = 0; row < 7; row++) {
      const y = side * (112 + 96 * row);
      plane(-1300, y - 10, 2600, 20, road);
      for (let u = -1100; u < 1100; u += 20) plane(u, y, 11, 1, "#ffffffa1");
      for (let j = -7; j <= 16; j++) {
        const u = x(j) + 13,
          v = y + side * 48 - 34;
        if (rand() < 0.17) {
          plane(u, v, 66, 68, day ? "#b6d7ab" : "#21514d");
          for (let i = 0; i < 9; i++)
            objects.push([
              u + rand() * 60,
              v + rand() * 60,
              0,
              9 + rand() * 10,
            ]);
          continue;
        }
        for (let b = 0; b < 2; b++) {
          const l = u + b * 34,
            w = 22 + rand() * 9,
            h =
              (side > 0 && row === 0 ? 12 : 25) +
              rand() ** 2 * (row === 0 && side > 0 ? 24 : 112);
          plane(l + 5, v + 5, w + 5, 56, "#0c2c4429");
          path(
            [
              [l, v],
              [l + w, v],
              [l + w + h * 0.46, v + 48 + h * 0.27],
              [l + h * 0.46, v + 48 + h * 0.27],
            ],
            "#0a254326",
          );
          objects.push([l, v, w, h, rand(), rand()]);
        }
      }
    }
    plane(-1200, side * 87 - 12, 2400, 24, day ? "#b6d8ae" : "#284b4d");
    for (let u = -1100; u < 1100; u += 13)
      objects.push([u, side * 89, 0, 6 + rand() * 7]);
  }
  plane(-1600, -76, 3200, 152, day ? "#48bcca" : "#0e638a");
  for (let i = 0; i < 1700; i++)
    plane(rand() * 2000 - 1000, rand() * 148 - 74, rand() * 22, 1, "#ffffff35");
  for (const side of [-1, 1]) plane(-1400, side * 75, 2800, 3, roof);
  for (const n of new Set([
    0,
    ...results.map((r) => city.sites[r.election.winner]),
  ])) {
    const u = x(n);
    plane(u - 14, -108, 28, 216, "#0b32494a");
    plane(u - 12, -112, 24, 224, roof, 4);
    plane(u - 9, -112, 18, 224, road, 5);
    for (const dx of [-11, 11])
      for (const v of [-54, 54]) {
        const l = u + dx;
        path(
          [
            [l, v, 4],
            [l, v, 58],
          ],
          shade,
          5,
        );
        path(
          [
            [l, v, 4],
            [l, v, 58],
          ],
          roof,
          3,
        );
        for (let d = -45; d <= 45; d += 9)
          path(
            [
              [l, v, 56],
              [l, v + d, 4],
            ],
            day ? "#f9ffff" : "#aedaf2",
            1,
          );
      }
  }
  objects.sort((a, b) => depth(a) - depth(b));
  for (const [u, v, w, h, t, f] of objects) {
    const [l, m] = p([u, v]);
    if (l < -120 || l > 1230 || m < -100 || m > height + 300) continue;
    if (!w) {
      const [tx, ty] = p([u, v, h]);
      for (const [dy, col] of [
        [3, green],
        [0, day ? "#75ba86" : "#338276"],
      ]) {
        g.fillStyle = col;
        g.beginPath();
        g.arc(tx, ty + dy, k * h * 0.49, 0, 7);
        g.fill();
      }
      continue;
    }
    const d = t > 0.6 ? 33 : 49;
    const fronts = [
      [
        [u, v + d],
        [u + w, v + d],
      ],
      [
        [u + w, v],
        [u, v],
      ],
      [
        [u + w, v + d],
        [u + w, v],
      ],
      [
        [u, v],
        [u, v + d],
      ],
    ];
    fronts.forEach(([[a, b], [e, j]], i) => {
      if ([c, -c, s, -s][i] <= 0) return;
      const col = i < 2 ? (f > 0.45 ? sun : glass) : shade;
      path(
        [
          [a, b],
          [e, j],
          [e, j, h],
          [a, b, h],
        ],
        col,
      );
      for (let z = 5; z < h - 2; z += 7) {
        const inset = 0.09;
        path(
          [
            [a + (e - a) * inset, b + (j - b) * inset, z],
            [e + (a - e) * inset, j + (b - j) * inset, z],
          ],
          day
            ? t > 0.52
              ? "#527892a8"
              : "#ffffffbd"
            : (z + Math.floor(f * 15)) % 3 === 0
              ? windowColor
              : "#6380a1",
          t > 0.5 ? 3 : 1.5,
        );
      }
    });
    plane(u, v, w, d, roof, h);
    plane(u + 3, v + 3, w - 6, d - 6, t > 0.7 ? glass : sun, h + 0.2);
    plane(u + 5, v + 6, 8, 10, roof, h + 2);
  }
  return { canvas, p };
}
export function journey(target, layer, city, results, index, time, day, all) {
  const { canvas, p } = layer,
    g = target.getContext("2d"),
    height = canvas.height / 2,
    // Labels keep at least 12.5 pixels, and routes 4, when the map is small.
    scale = 1120 / (target.clientWidth || 1120),
    size = Math.max(18, 12.5 * scale),
    thick = Math.max(1, 0.6 * scale);
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.drawImage(canvas, 0, 0, 1120, height);
  const colors = day ? ["#da480d", "#004dde"] : ["#ffae54", "#42ffe0"];
  function tag(point, str, bg, dy = 0) {
    g.font = "bold " + size + "px system-ui";
    const [a, b] = p(point),
      w = size * 1.3 + g.measureText(str).width,
      h = size * 1.8;
    const l = Math.max(w / 2, Math.min(1120 - w / 2, a)),
      m = Math.max(h / 2, Math.min(height - h / 2, b + (dy * h) / 2));
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(l - w / 2, m - h / 2, w, h, h / 3);
    g.fill();
    g.textAlign = "center";
    g.fillStyle = "white";
    g.fillText(str, l, m + size * 0.35);
  }
  function line(points, color, width) {
    g.beginPath();
    points.forEach((pt) => g.lineTo(...pt));
    g.lineCap = g.lineJoin = "round";
    g.strokeStyle = color;
    g.lineWidth = width * thick;
    g.stroke();
  }
  function route(u, i, active) {
    const y = bank(u.bank),
      j = (i ? 6 : -6) * thick,
      via = x(u.via) + j;
    const pts = [
      [x(u.home), y + j, 6],
      [via, y + j, 6],
      [via, -y + j, 6],
      [x(u.work), -y + j, 6],
    ].map(p);
    const durations = [
      Math.abs(u.home - u.via) * (y < 0 ? city.roads.north : city.roads.south),
      city.roads.cross,
      Math.abs(u.work - u.via) * (y > 0 ? city.roads.north : city.roads.south),
    ];
    let rest = time;
    const done = [pts[0]];
    durations.forEach((d, n) => {
      if (rest >= 0)
        done.push(
          pts[n].map(
            (v, j) => v + (pts[n + 1][j] - v) * (d ? Math.min(1, rest / d) : 1),
          ),
        );
      rest -= d;
    });
    if (active) {
      line(pts, day ? "#ffffffde" : "#071733", 10);
      line(pts, colors[i] + "9f", 6);
      line(done, colors[i], 7);
      line(done, "#ffffffa1", 1);
    }
    const [l, m] = done.at(-1);
    for (const [r, col] of [
      [active ? 12 : 6, "white"],
      [active ? 9 : 4, colors[i]],
      [active ? 4 : 0, "white"],
    ]) {
      g.fillStyle = col;
      g.beginPath();
      g.arc(l, m, r * thick, 0, 7);
      g.fill();
    }
  }
  if (all)
    results.forEach((r, i) =>
      r.trips.forEach((u, j) => {
        if (j !== index) route(u, i, false);
      }),
    );
  results.forEach((r, i) => route(r.trips[index], i, true));
  for (const key of "ABC") {
    const i = results.findIndex((r) => r.election.winner === key);
    tag(
      [x(city.sites[key]) + 14 + size * 1.2, 0],
      key,
      i < 0 ? "#586984" : day ? colors[i] : i ? "#007769" : "#ae4e0c",
    );
  }
  const u = results[0].trips[index],
    y = bank(u.bank);
  tag([x(u.home), y * 1.25], tr("집", "Home", "家"), "#122847", Math.sign(y));
  tag(
    [x(u.work), -y * 1.25],
    tr("직장", "Work", "職場"),
    "#122847",
    -Math.sign(y),
  );
}
