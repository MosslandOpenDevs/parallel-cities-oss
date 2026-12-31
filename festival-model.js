import {
  surface,
  mid,
  names,
  seats,
  metres,
  count,
  lights,
  full,
  has,
  digits,
  segment,
  needed,
  mask,
  state,
  firstHit,
} from "./festival-surface.js";
import { shows } from "./festival-shows.js";
export {
  names,
  seats,
  metres,
  count,
  lights,
  full,
  has,
  digits,
  shows,
  firstHit,
};
export const prices = [0, 120, 180],
  limits = [0, 120, 180, 300],
  modes = ["terrain", "eye", "plan", "profile"];
export const phases = [
  "none",
  "hold",
  "missing",
  "replace",
  "confirm",
  "repeat",
  "retry",
];
export const plans = ["A", "B", "C", "BC"];
export const high = 250,
  low = 5;
export const moc = (units) => (units / 1000).toFixed(3);
const base = new Map();
const belongs = (v, range, fallback) => (range.includes(v) ? v : fallback);
const validNumber = (v, lo, hi, f) =>
  /^(?:0|[1-9][0-9]{0,3})$/.test(String(v)) &&
  Number(v) <= hi &&
  Number(v) >= lo
    ? Number(v)
    : f;
const readPoint = (x, y) => [
  validNumber(x, 1, mid * 2 - 1, -1),
  validNumber(y, 1, mid * 2 - 1, -1),
];
function lens(land, show, i, position) {
  const rays = show.lamps.map((t) => segment(land, position, t));
  return {
    i,
    name: seats[i],
    position,
    rays,
    distance: metres(position, show.lamps[3]),
    minimum: needed(rays),
  };
}
export function festival(city) {
  if (!names.includes(city)) throw RangeError("site");
  if (base.has(city)) return base.get(city);
  const land = surface(city),
    site = land.site,
    show = shows[city],
    n = names.indexOf(city);
  const cameras = show.cameras.map((p, i) => lens(land, show, i, p));
  if (cameras.some((c, i) => mask(c.rays, show.start) !== show.check[i]))
    throw Error("unexpected terrain");
  const alt = digits(full ^ show.check[0]);
  const feature =
    alt.find((t) => !has(show.check[1], t) && has(show.check[2], t)) ??
    alt[Math.floor(alt.length / 2)];
  const item = { city, land, site, show, n, cameras, feature };
  base.set(city, item);
  return item;
}
export function canMove(r, point) {
  const place = r.land.local(point);
  if (!place || place.relief > 120) return false;
  for (const p of [...r.show.lamps, ...r.show.cameras.slice(1)])
    if (metres(point, p) < 650) return false;
  return true;
}
export function table(masks, budget) {
  const rows = plans.map((id) => {
    const keys = id === "A" ? [] : id === "BC" ? [1, 2] : [seats.indexOf(id)];
    const fee = keys.reduce((v, i) => v + prices[i], 0);
    const total = keys.reduce((n, i) => n | masks[i], masks[0]);
    const size = count(total),
      extra = total & ~masks[0];
    const within = fee <= budget;
    // Each paid bundle must contribute at least one light that
    // the rest of this selection would not provide on its own.
    const useful = keys.every(
      (k) =>
        keys
          .filter((a) => a !== k)
          .reduce((bits, i) => bits | masks[i], masks[0]) !== total,
    );
    const shots = keys.reduce((n, i) => n + count(masks[i]), 0);
    return {
      id,
      keys,
      total,
      size,
      fee,
      extra,
      add: count(extra),
      shots,
      overlap: shots - count(extra),
      within,
      useful,
      allowed: keys.length > 0 && within && useful,
    };
  });
  const best = rows
    .filter((r) => r.within)
    .sort((p, q) => q.size - p.size || p.fee - q.fee)[0];
  return { rows, best };
}
export function threshold(cameras, budget) {
  const options = plans.map((id, i) => {
    const keys = i === 0 ? [0] : i === 3 ? [0, 1, 2] : [0, i];
    const cost = keys.reduce((v, n) => v + prices[n], 0);
    const height = Math.max(
      ...Array.from({ length: lights }, (_, idx) =>
        Math.min(...keys.map((n) => cameras[n].rays[idx].minimum)),
      ),
    );
    return { id, height, cost };
  });
  return options
    .filter((o) => o.cost <= budget)
    .sort((a, b) => a.height - b.height || a.cost - b.cost)[0];
}
let previousLens = null;
export function current(input = {}) {
  const city = belongs(input.city, names, names[0]),
    r = festival(city),
    { show } = r;
  const height = validNumber(input.height, low, high, show.start);
  const camera = belongs(input.camera, seats, "A"),
    light = validNumber(input.light, 1, lights, r.feature + 1);
  const mode = belongs(input.mode, modes, "terrain");
  const limit = belongs(validNumber(input.limit, 0, 300, 180), limits, 180);
  const pos = readPoint(input.x, input.y);
  const custom = canMove(r, pos) && metres(pos, show.cameras[0]) > 0;
  const cameras = [...r.cameras];
  if (custom) {
    const key = [city, ...pos].join("/");
    if (previousLens?.key !== key)
      previousLens = { key, obj: lens(r.land, show, 0, pos) };
    cameras[0] = previousLens.obj;
  }
  const [x, y] = cameras[0].position;
  const masks = cameras.map((c) => mask(c.rays, height));
  const { rows, best } = table(masks, limit);
  const choice = belongs(input.choice, plans, best.id);
  const bid = rows.find((t) => t.id === choice);
  const phase = bid.allowed ? belongs(input.phase, phases, "none") : "none";
  const at = seats.indexOf(camera);
  const shot = cameras[at],
    test = state(shot.rays[light - 1], height);
  return {
    r,
    cameras,
    masks,
    at,
    shot,
    custom,
    rows,
    best,
    bid,
    test,
    hit: firstHit(test),
    target: threshold(cameras, limit),
    config: { city, x, y, height, camera, light, mode, limit, choice, phase },
  };
}
export function nextCity(city, delta = 1) {
  return names[(names.indexOf(city) + names.length + delta) % names.length];
}
export function planChange(input, fields) {
  const next = { ...input, ...fields };
  if (
    Object.keys(fields).some((k) =>
      ["height", "limit", "x", "y", "city", "choice"].includes(k),
    )
  ) {
    next.phase = "none";
    if (!Object.hasOwn(fields, "choice")) delete next.choice;
  }
  return next;
}
export const round = (v) => Math.round(v * 10) / 10;
export const rangeCSV = (s) =>
  [
    [
      "height_m",
      "A_visible",
      "B_visible",
      "C_visible",
      "budget_milli_moc",
      "chosen",
      "paid_bundles_milli_moc",
      "new_lights",
      "distinct_lights",
      "all_cameras_union",
    ],
    ...Array.from({ length: high - low + 1 }, (_, i) => {
      const h = i + low,
        m = s.cameras.map((p) => mask(p.rays, h)),
        { best } = table(m, s.config.limit);
      return [
        h,
        ...m.map(count),
        s.config.limit,
        best.id,
        best.fee,
        best.add,
        best.size,
        count(m[0] | m[1] | m[2]),
      ];
    }),
  ]
    .map((v) => v.join(","))
    .join("\r\n") + "\r\n";
export const profileCSV = (s) => {
  const { test, config: c } = s;
  return (
    [
      [
        "index",
        "camera",
        "lamp",
        "height_m",
        "distance_m",
        "longitude",
        "latitude",
        "surface_m",
        "line_m",
        "clearance_m",
      ],
      ...test.ray.profile.map((p, i) => {
        const [x, y] = s.r.land.coordinate([p.x, p.y]),
          z = p.line + p.t * test.height;
        return [
          i,
          c.camera,
          c.light,
          test.height,
          (test.ray.distance * p.t).toFixed(3),
          x.toFixed(6),
          y.toFixed(6),
          p.z.toFixed(4),
          z.toFixed(4),
          (z - p.z).toFixed(4),
        ];
      }),
    ]
      .map((v) => v.join(","))
      .join("\r\n") + "\r\n"
  );
};
