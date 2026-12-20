// Fixed geometry is cached so time scrubbing only repaints the route.
export function terrain(city) {
  const c = document.createElement("canvas");
  c.width = 1040;
  c.height = 500;
  const g = c.getContext("2d");
  g.setTransform(2, 0, 0, 2, 0, -220);
  let seed = city.seed >>> 0;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function rect(x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function face(x, y, points, color) {
    g.fillStyle = color;
    g.beginPath();
    points.forEach(([a, b]) => g.lineTo(x + a, y + b));
    g.fill();
  }
  rect(0, 110, 520, 250, "#19263c");
  for (let x = -15; x < 520; x += 50) {
    rect(x - 4, 110, 8, 250, "#0c192b");
    for (let y of [148, 199, 299, 359]) {
      rect(x + 4, y - 39, 42, 38, "#283c51");
      for (let j = 0; j < 2; j++) {
        const a = x + 6 + j * 19,
          b = y - 3 - random() * 9,
          h = 7 + random() * 26;
        if (random() < 0.24) {
          for (let n = 0; n < 6; n++) {
            let l = a + random() * 16,
              k = b - random() * 20;
            for (let [dy, col] of [
              [2, "#102739"],
              [0, "#24605e"],
              [-2, "#388479"],
            ]) {
              g.fillStyle = col;
              g.beginPath();
              g.arc(l, k + dy, 3, 0, Math.PI * 2);
              g.fill();
            }
          }
          continue;
        }
        rect(a, b - h, 13, h, "#203454");
        face(
          a,
          b,
          [
            [13, 0],
            [18, -6],
            [18, -h - 6],
            [13, -h],
          ],
          "#112337",
        );
        face(
          a,
          b - h,
          [
            [0, 0],
            [13, 0],
            [18, -6],
            [5, -6],
          ],
          random() < 0.5 ? "#577995" : "#425e81",
        );
        rect(a + 5, b - h - 4, 6, 2, "#8da7bc");
        for (let d = 3; d < h - 1; d += 4)
          for (let k = 1; k < 12; k += 4)
            rect(
              a + k,
              b - d,
              2.5,
              1.4,
              random() < 0.23 ? "#ffcf8a" : "#466083",
            );
      }
    }
  }
  for (let y of [158, 311]) {
    rect(0, y - 10, 520, 20, "#516175");
    rect(0, y - 8, 520, 16, "#101c2e");
    for (let x = 0; x < 520; x += 14) rect(x, y, 6, 1, "#607387");
  }
  const water = g.createLinearGradient(0, 198, 0, 271);
  ["#073052", "#10648a", "#084467"].forEach((v, i) =>
    water.addColorStop(i / 2, v),
  );
  rect(0, 198, 520, 73, water);
  for (let j = 0; j < 350; j++)
    rect(random() * 520, 198 + random() * 72, random() * 18, 0.8, "#7cd8ff32");
  for (let y of [198, 270]) {
    rect(0, y, 520, 2, "#6998a5");
    for (let x = 4; x < 520; x += 23) {
      rect(x, y, 2, 2, "#ffd99a");
      for (let k = 0; k < 7; k++)
        rect(
          x - random() * 4,
          y + (y === 198 ? 1 : -1) * (3 + k * 2),
          random() * 7,
          1,
          "#ffeea553",
        );
    }
  }
  return c;
}
