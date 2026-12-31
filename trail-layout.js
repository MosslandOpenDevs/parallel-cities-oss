// One local tangent projection for a north-up coordinate view. The
// separately labelled 3D illustration places six tokens on a board.
export function project(city) {
  const [originX, originY] = city.sites[0].xy;
  return city.sites.map(({ xy: [x, y] }) => [
    (x - originX) * 111195.08 * Math.cos((originY * Math.PI) / 180),
    (originY - y) * 111195.08,
  ]);
}
export function mapFit(city, w, h) {
  const offsets = project(city),
    x = offsets.map((p) => p[0]),
    y = offsets.map((p) => p[1]);
  const u = Math.min(...x),
    v = Math.min(...y),
    ww = Math.max(...x) - u,
    hh = Math.max(...y) - v;
  const scale = Math.min((w - 87) / ww, (h - 79) / hh);
  return {
    scale,
    points: offsets.map(([a, b]) => [
      w / 2 + (a - u - ww * 0.5) * scale,
      h / 2 + (b - v - hh * 0.5) * scale,
    ]),
  };
}
// Nearest non-overlapping numbered marker. A displaced label always has
// a leader back to the original location.
export function labels(pixels, w, h, size, footer = 0, fixedStart = false) {
  const taken = [];
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  return pixels.map((p, index) => {
    if (!p || p[0] < -4 || p[0] > w + 4 || p[1] < -4 || p[1] > h + 4)
      return null;
    if (fixedStart && index === 0) {
      taken.push(p);
      return p;
    }
    let best = null,
      error = Infinity;
    for (let r = size * 0.72; r < size * 4.9; r += size * 0.34) {
      for (let j = 0; j < 16; j++) {
        const angle = (j * Math.PI) / 8;
        const q = [p[0] + Math.sin(angle) * r, p[1] - Math.cos(angle) * r];
        const m = size * 0.55;
        if (q[0] < m || q[1] < m || q[0] > w - m || q[1] > h - m - footer)
          continue;
        if (taken.some((x) => dist(x, q) < size + 3)) continue;
        const over = pixels.filter(
          (x, i) => x && i !== index && dist(x, q) < m + 1,
        ).length;
        // On the clue map, preserve the north mark, origin and all
        // reference dots, including when the card is in landscape.
        if (
          fixedStart &&
          ((q[0] > w - 34 - m && q[1] < 28 + m) ||
            pixels.some((x, i) => i !== index && dist(x, q) < m + 4.5))
        )
          continue;
        const cost = r + (1 - Math.cos(angle)) * 0.11 * size + over * size;
        if (cost < error) {
          best = q;
          error = cost;
        }
      }
      if (best && error <= r + size * 0.26) break;
    }
    if (best) taken.push(best);
    return best;
  });
}
const memo = new Map();
export function boardSites(city) {
  if (memo.has(city.id)) return memo.get(city.id);
  const pts = project(city),
    minX = Math.min(...pts.map((x) => x[0])),
    minY = Math.min(...pts.map((x) => x[1]));
  const w = Math.max(...pts.map((x) => x[0])) - minX,
    h = Math.max(...pts.map((x) => x[1])) - minY;
  const slots = [-1.7, 0, 1.7].flatMap((z) =>
    [-3.72, -1.86, 0, 1.86, 3.72].map((x) => [x, z]),
  );
  const cost = pts.map(([u, v]) => {
    const x = ((u - minX) / w - 0.5) * 7.44,
      z = ((v - minY) / h - 0.5) * 3.4;
    return slots.map(([a, b]) => (a - x) ** 2 + (b - z) ** 2);
  });
  const visited = new Map();
  function assign(i, mask) {
    if (i === cost.length) return [0, []];
    if (visited.has(mask)) return visited.get(mask);
    let best = [Infinity, []];
    for (let n = 0; n < slots.length; n++) {
      if (mask & (1 << n)) continue;
      const [score, path] = assign(i + 1, mask | (1 << n));
      const sum = score + cost[i][n];
      if (sum < best[0]) best = [sum, [n, ...path]];
    }
    visited.set(mask, best);
    return best;
  }
  const result = assign(0, 0)[1].map((i) => slots[i]);
  memo.set(city.id, result);
  return result;
}
export function segment(p) {
  const v = Math.max(0, Math.min(4, p));
  const leg = Math.min(3, Math.floor(v));
  return { leg, partial: v - leg };
}
