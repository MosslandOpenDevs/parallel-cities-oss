import { shortest, dist } from "./han-model.js";
export const cellSize = 500,
  seed = 1977;
// Coordinates in the Seoul snapshot's local east/south frame, not administrative areas.
export function population(nodes) {
  let state = seed;
  const random = () =>
    (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  const pick = (a) => a[Math.floor(random() * a.length)];
  const zones = [];
  for (const bank of [-1, 1])
    for (let j = 1; j <= 3; j++)
      for (let i = -5; i <= 1; i++) {
        const x = i * 500,
          y = (bank === 1 ? j : -j - 1) * 500;
        const options = [];
        nodes.forEach(([a, b], k) => {
          if (a < x || a >= x + 500 || b < y || b >= y + 500) return;
          if (
            (bank < 0 && b < Math.min(-390, -a - 1660)) ||
            (bank > 0 && b > Math.min(990, 400 - a * 0.45))
          )
            options.push(k);
        });
        if (options.length >= 12)
          zones.push({
            id:
              (bank < 0 ? "N" : "S") +
              String(zones.length + 1).padStart(2, "0"),
            bank,
            x,
            y,
            options,
          });
      }
  const people = [];
  zones.forEach((zone, i) => {
    const destinations = zones.filter((z) => z.bank !== zone.bank);
    const origins = Array.from({ length: 3 }, () => pick(zone.options));
    for (let n = 0; n < 20; n++) {
      const target = pick(destinations);
      people.push({
        id: people.length + 1,
        zone: i,
        start: pick(origins),
        end: pick(target.options),
        speed: 22 + random() * 16,
        depart: random() * 90,
      });
    }
  });
  return { zones, people };
}
export function solve(nodes, people, edge) {
  const cache = new Map();
  return people.map((p) => {
    if (!cache.has(p.start)) cache.set(p.start, shortest(nodes, p.start, edge));
    const { ids, meters } = cache.get(p.start)(p.end);
    const at = [p.depart];
    for (let i = 1; i < ids.length; i++)
      at.push(
        at.at(-1) + (dist(nodes[ids[i - 1]], nodes[ids[i]]) * 3.6) / p.speed,
      );
    return { ids, at, meters, seconds: at.at(-1) - p.depart };
  });
}
export function position(nodes, r, t) {
  if (t < r.at[0] || t >= r.at.at(-1)) return null;
  let lo = 0,
    hi = r.at.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (r.at[mid] <= t) lo = mid;
    else hi = mid;
  }
  const a = nodes[r.ids[lo]],
    b = nodes[r.ids[hi]],
    u = (t - r.at[lo]) / (r.at[hi] - r.at[lo]);
  return [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])];
}
export function measure({ people, zones }, base, routes) {
  const counts = new Map(),
    cells = zones.map((z) => ({
      id: z.id,
      x: z.x,
      y: z.y,
      count: 0,
      saved: 0,
    }));
  let sum = 0,
    gain = 0;
  routes.forEach((r, i) => {
    const saved = base[i].seconds - r.seconds,
      cell = cells[people[i].zone];
    cell.count++;
    cell.saved += saved;
    sum += saved;
    if (saved > 0.001) gain++;
    for (let j = 1; j < r.ids.length; j++) {
      const u = r.ids[j - 1],
        v = r.ids[j],
        a = Math.min(u, v),
        b = Math.max(u, v),
        key = a * 100000 + b;
      if (!counts.has(key)) counts.set(key, { a, b, count: 0 });
      counts.get(key).count++;
    }
  });
  for (const c of cells) c.saved /= c.count;
  return {
    cells,
    counts: [...counts.values()].sort((a, b) => a.count - b.count),
    sum,
    gain,
    routes,
  };
}
