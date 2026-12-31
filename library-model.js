import { bookGrid } from "./library-grid.js";
import { libraryCities } from "./library-cities.js";

export const side = 21,
  total = side * side;
export const epochs = Object.freeze([2000, 2005, 2010, 2015, 2020]);
export const radii = Object.freeze([2000, 3000, 4000]);
export const modes = Object.freeze([
  "base",
  "past",
  "cover",
  "distance",
  "manual",
]);
export const cells = Array.from({ length: total }, (_, i) => i);
export const ids = Object.keys(libraryCities);
const radians = Math.PI / 180;
const R = 6371008.8;
const assert = (ok, key) => {
  if (!ok) throw new RangeError(key);
};
export function cellName(k) {
  assert(Number.isInteger(k) && k >= 0 && k < total, "outside_grid");
  return (
    String.fromCharCode(65 + (k % side)) +
    String(1 + Math.floor(k / side)).padStart(2, "0")
  );
}
const names = cells.map(cellName);
export const cellOf = (label) => names.indexOf(label);
export function separation([a, b], [c, d]) {
  const u = Math.sin(((b - d) * radians) / 2),
    v = Math.sin(((a - c) * radians) / 2);
  const h = u * u + Math.cos(b * radians) * Math.cos(d * radians) * v * v;
  return Math.round(2 * R * Math.asin(Math.sqrt(Math.min(1, h))));
}
export function centre(origin, k) {
  const [west, north, x, y] = origin;
  return [west + (k % side) * x, north - Math.floor(k / side) * y];
}
const LRU = new Map();
export function gridFor(id) {
  assert(Object.hasOwn(bookGrid, id), "unknown_city");
  if (LRU.has(id)) {
    const old = LRU.get(id);
    LRU.delete(id);
    LRU.set(id, old);
    return old;
  }
  const city = libraryCities[id],
    { origin, values, iso } = bookGrid[id];
  const points = cells.map((k) => centre(origin, k));
  const valid = cells.filter((k) => values[0][k] >= 0);
  const land = new Set(valid);
  const distances = Array.from({ length: total }, () => new Uint16Array(total));
  for (const a of valid) {
    for (const b of valid) {
      if (a >= b) continue;
      const d = separation(points[a], points[b]);
      distances[a][b] = distances[b][a] = d;
    }
  }
  const peak = Math.max(...values.flat());
  const stepX = separation(points[220], points[221]),
    stepY = separation(points[220], points[241]);
  const frames = values.map((weights, i) => {
    let population = 0,
      west = 0,
      south = 0;
    for (const k of valid) {
      population += weights[k];
      west += weights[k] * points[k][0];
      south += weights[k] * points[k][1];
    }
    return {
      year: epochs[i],
      weights,
      population,
      mean: [west / population, south / population],
    };
  });
  const grid = {
    id,
    city,
    iso,
    origin,
    points,
    valid,
    land,
    distances,
    stepX,
    stepY,
    peak,
    frames,
  };
  if (LRU.size >= 4) LRU.delete(LRU.keys().next().value);
  LRU.set(id, grid);
  return grid;
}
export function estimate(g, index, radius, a, b = null) {
  assert(
    radii.includes(radius) &&
      Number.isInteger(index) &&
      index >= 0 &&
      index < epochs.length,
    "invalid_window",
  );
  assert(
    g.land.has(a) && (b === null || (g.land.has(b) && a !== b)),
    "invalid_stop",
  );
  const { weights, population, year } = g.frames[index];
  const da = g.distances[a],
    db = b === null ? null : g.distances[b];
  let first = 0,
    added = 0,
    overlap = 0,
    newTotal = 0,
    oldTotal = 0;
  for (const k of g.valid) {
    const w = weights[k],
      x = da[k],
      y = db ? db[k] : Infinity;
    oldTotal += x * w;
    newTotal += Math.min(x, y) * w;
    if (x <= radius) {
      first += w;
      if (y <= radius) overlap += w;
    } else if (y <= radius) added += w;
  }
  const covered = first + added;
  const kmFactor = 1000 * population;
  return {
    a,
    b,
    radius,
    index,
    year,
    population,
    first,
    added,
    overlap,
    covered,
    unserved: population - covered,
    share: covered / population,
    only: first / population,
    mean: newTotal / kmFactor,
    previousMean: oldTotal / kmFactor,
    totalMetres: newTotal,
    savedMetres: oldTotal - newTotal,
  };
}
function best(g, index, radius, a, preferDistance = false) {
  const { weights } = g.frames[index];
  let choice = null;
  for (const k of g.valid) {
    if (k === a || weights[k] <= 0) continue;
    const v =
      a === null
        ? estimate(g, index, radius, k)
        : estimate(g, index, radius, a, k);
    // Resolve an exact tie by the other objective, then north to south and west to east.
    if (
      !choice ||
      (preferDistance
        ? v.totalMetres < choice.totalMetres ||
          (v.totalMetres === choice.totalMetres && v.covered > choice.covered)
        : v.covered > choice.covered ||
          (v.covered === choice.covered && v.totalMetres < choice.totalMetres))
    )
      choice = v;
  }
  assert(choice !== null, "no_candidate");
  return choice;
}
const plans = new WeakMap();
export function options(g, radius) {
  assert(radii.includes(radius), "radius");
  if (!plans.has(g)) plans.set(g, new Map());
  const set = plans.get(g);
  if (!set.has(radius)) {
    const a = best(g, 0, 3000, null).a;
    const past = best(g, 0, radius, a).b;
    const cover = best(g, 4, radius, a).b;
    const distance = best(g, 4, radius, a, true).b;
    set.set(radius, { a, base: null, past, cover, distance });
  }
  return set.get(radius);
}
export function second(g, mode, radius, manual) {
  assert(modes.includes(mode), "unknown_rule");
  const rules = options(g, radius);
  if (mode !== "manual") return rules[mode];
  assert(
    g.land.has(manual) && manual !== rules.a && g.frames[4].weights[manual] > 0,
    "bad_manual_stop",
  );
  return manual;
}
export function replay(g, radius, mode, manual = null) {
  const a = options(g, radius).a,
    b = second(g, mode, radius, manual);
  return epochs.map((_, i) => estimate(g, i, radius, a, b));
}
export function ownership(g, k, v) {
  if (!g.land.has(k)) return "absent";
  const a = g.distances[v.a][k] <= v.radius,
    b = v.b !== null && g.distances[v.b][k] <= v.radius;
  return a ? (b ? "both" : "first") : b ? "new" : "out";
}
export function compare(g, radius) {
  const { a, cover, distance, past } = options(g, radius);
  const now = estimate(g, 4, radius, a, cover),
    short = estimate(g, 4, radius, a, distance),
    then = estimate(g, 4, radius, a, past);
  const initial = estimate(g, 0, radius, a, past);
  return {
    now,
    short,
    then,
    initial,
    change: now.population - initial.population,
    shareChange: now.only - initial.only,
    shift: separation(g.frames[0].mean, g.frames[4].mean),
    gain: now.added - then.added,
    travel: now.mean - short.mean,
    exchange: now.added - short.added,
    move: g.distances[past][cover],
  };
}
export function csv(g, radius, mode, manual) {
  const rows = replay(g, radius, mode, manual);
  const header = [
    "city",
    "country",
    "year",
    "rule",
    "radius_metres",
    "first_stop",
    "second_stop",
    "cell",
    "longitude",
    "latitude",
    "estimated_people",
    "coverage",
    "distance_A_m",
    "distance_B_m",
    "closest_m",
    "cell_status",
  ];
  const all = [header.join(",")];
  for (const v of rows) {
    for (const k of cells) {
      const xy = g.points[k],
        actual = g.land.has(k);
      const d = actual ? g.distances[v.a][k] : null,
        e = actual && v.b !== null ? g.distances[v.b][k] : null;
      const nearest = actual ? Math.min(d, e ?? Infinity) : "";
      all.push(
        [
          g.id,
          g.iso,
          v.year,
          mode,
          radius,
          cellName(v.a),
          v.b === null ? "" : cellName(v.b),
          cellName(k),
          xy[0].toFixed(7),
          xy[1].toFixed(7),
          actual ? g.frames[v.index].weights[k] : "",
          ownership(g, k, v),
          d ?? "",
          e ?? "",
          nearest,
          actual ? "estimate" : "no_data",
        ].join(","),
      );
    }
  }
  return all.join("\r\n") + "\r\n";
}
export function parse(q) {
  const match = (key, allowed, def) =>
    allowed.find((v) => String(v) === q.get(key)) ?? def;
  const id = match("city", ids, "kigali"),
    g = gridFor(id),
    radius = match("r", radii, 3000);
  const year = match("year", epochs, 2020);
  let mode = match("mode", modes, "cover");
  const manual = cellOf(q.get("stop"));
  if (
    mode === "manual" &&
    (!g.land.has(manual) ||
      manual === options(g, radius).a ||
      g.frames[4].weights[manual] <= 0)
  )
    mode = "cover";
  return {
    id,
    radius,
    year,
    mode,
    manual: mode === "manual" ? manual : null,
    flat: q.get("view") === "2d",
  };
}
