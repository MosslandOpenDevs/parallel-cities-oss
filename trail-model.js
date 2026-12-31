import { places } from "./trail-places.js";
export { places };
export const ids = Object.keys(places);
export const methods = ["near", "pick", "share"];
export const languages = ["ko", "en", "ja"];
export const budgets = ["0.900", "1.200", "1.500"];
export const rate = "0.300";
export const routeSlots = Object.freeze([1, 2, 3, 4, 5]);
export const funding = (n) => ["0.000", "0.300", "0.600", ...budgets][n];
const radians = Math.PI / 180;
const valid = (values, v, def) => (values.includes(v) ? v : def);
const integ = (val, min, max, otherwise) =>
  /^\d{1,6}$/.test(String(val)) && Number(val) >= min && Number(val) <= max
    ? Number(val)
    : otherwise;
const caches = new Map();

// Sum rounded geodesic legs so the displayed totals can be checked by hand.
// Distances are between points on a sphere, independent of the illustrated map.
export function metres(a, b) {
  const u = ((a[1] - b[1]) * radians) / 2,
    v = ((a[0] - b[0]) * radians) / 2;
  const s =
    Math.sin(u) ** 2 +
    Math.cos(a[1] * radians) * Math.cos(b[1] * radians) * Math.sin(v) ** 2;
  return Math.round(12742017.6 * Math.asin(Math.min(1, Math.sqrt(s))));
}
export function bearing(a, b) {
  const x = a[1] * radians,
    y = b[1] * radians,
    d = (b[0] - a[0]) * radians;
  return (
    (Math.atan2(
      Math.sin(d) * Math.cos(y),
      Math.cos(x) * Math.sin(y) - Math.sin(x) * Math.cos(y) * Math.cos(d),
    ) /
      radians +
      360) %
    360
  );
}
export function chain(city, via) {
  const tour = [0, ...via, 0];
  const legs = tour
    .slice(1)
    .map((i, k) => metres(city.sites[tour[k]].xy, city.sites[i].xy));
  return {
    tour,
    via,
    legs,
    code: via.join(""),
    distance: legs.reduce((m, v) => m + v, 0),
    subset: via.slice().sort().join(""),
  };
}
const earlier = (a, b) =>
  a.distance - b.distance || Number(a.code) - Number(b.code);
function summarize(rows, shortest) {
  const visits = [0, 0, 0, 0, 0];
  let total = 0,
    worst = 0,
    byTour = [];
  for (const route of rows) {
    const added = [];
    for (const s of route.via) {
      if (!visits[s - 1]) added.push(s);
      visits[s - 1]++;
    }
    total += route.distance;
    worst = Math.max(worst, route.distance - shortest.distance);
    byTour.push(added);
  }
  const count = visits.filter((x) => x > 0).length;
  return {
    rows,
    visits,
    total,
    byTour,
    count,
    cost: funding(count),
    extra: total - 3 * shortest.distance,
    worst,
    peak: Math.max(...visits),
    squares: visits.reduce((x, y) => x + y * y, 0),
    key: rows.map((s) => s.code).join("-"),
  };
}
const less = (a, b) =>
  a.total - b.total ||
  a.worst - b.worst ||
  (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
const fair = (a, b) =>
  b.count - a.count || a.peak - b.peak || a.squares - b.squares || less(a, b);
export function atlas(id) {
  if (!Object.hasOwn(places, id)) throw RangeError("place");
  if (caches.has(id)) return caches.get(id);
  const city = places[id],
    all = [];
  for (const i of routeSlots)
    for (const j of routeSlots)
      for (const k of routeSlots) {
        if (i !== j && j !== k && k !== i) all.push(chain(city, [i, j, k]));
      }
  all.sort(earlier);
  // A longer permutation of the same three sites cannot improve reach,
  // repeat count, pin coverage or budget. Keep the shortest for each set.
  const routes = all.filter(
    (v, i) => all.findIndex((x) => x.subset === v.subset) === i,
  );
  const base = routes[0],
    pairs = [];
  // The first departure already took the shortest loop. Only the next
  // two are scheduled. Their order has no effect on reach or total cost.
  for (let i = 0; i < routes.length; i++)
    for (let j = i; j < routes.length; j++)
      pairs.push(summarize([base, routes[i], routes[j]], base));
  const gates = [3, 4, 5].map((n) =>
    Math.min(...pairs.filter((p) => p.count >= n).map((p) => p.worst)),
  );
  // Reaching at least four distinct cards may use a loop with two new
  // places at once. A four-card cap excludes that cheaper five-card loop.
  const exact = [3, 4, 5].map((n) =>
    Math.min(...pairs.filter((p) => p.count === n).map((p) => p.worst)),
  );
  const pinCost = routeSlots.map(
    (i) => routes.find((t) => t.via.includes(i)).distance - base.distance,
  );
  const cap = routes.at(-1).distance - base.distance;
  const result = { city, all, routes, base, pairs, gates, exact, pinCost, cap };
  caches.set(id, result);
  return result;
}
export function settings(input = {}) {
  const city = valid(ids, input.city, "kyoto");
  const { cap, gates, pinCost } = atlas(city);
  const pin = integ(input.pin, 1, 5, pinCost.indexOf(Math.max(...pinCost)) + 1);
  const extra = integ(input.extra, 0, cap, gates[2]);
  const pool = valid(budgets, input.pool, "1.500");
  const mode = valid(methods, input.mode, "share");
  const issue = input.issue === "mismatch" ? "mismatch" : "ok";
  return { city, pin, extra, pool, mode, issue };
}
export function plan(input = {}) {
  const config = settings(input);
  const market = atlas(config.city);
  const budget = budgets.indexOf(config.pool) + 3;
  const feasible = market.pairs.filter(
    (p) => p.worst <= config.extra && p.count <= budget,
  );
  const pinIndex = config.pin - 1;
  const sort = {
    near: less,
    pick: (a, b) => b.visits[pinIndex] - a.visits[pinIndex] || less(a, b),
    share: fair,
  };
  const variants = methods.map((m) => feasible.slice().sort(sort[m])[0]);
  const chosen = variants[methods.indexOf(config.mode)];
  const tourIndex = chosen.rows.findIndex((r, i) => i > 0 && r !== market.base);
  const useful = tourIndex < 0 ? 1 : tourIndex;
  return {
    config,
    market,
    budget,
    available: feasible.length,
    variants,
    chosen,
    useful,
    maxUnique: chosen.count === 5,
    seen: routeSlots.filter((k) => chosen.visits[k - 1]),
    missing: routeSlots.filter((k) => !chosen.visits[k - 1]),
  };
}
export function question(id) {
  const { gates, exact } = atlas(id);
  if (exact[1] > exact[2])
    return [
      `네 곳만 소개할 때보다 다섯 곳을 소개할 때 덜 돌아도 될까요?`,
      "Could featuring five shops take less of a detour than four?",
      "4店より5店を紹介するほうが遠回りが少ない？",
    ];
  const n = gates[2];
  if (n === 0)
    return [
      "최단 거리가 같아도 소개할 가게는 달라질까요?",
      "Can equally short tours feature different shops?",
      "同じ最短距離でも紹介する店は変わる？",
    ];
  return [
    `한 팀당 ${n}m까지 더 가면 다섯 곳을 모두 소개할 수 있을까요?`,
    `Can up to ${n} m extra per group include all five shops?`,
    `1組あたり最大${n}mの遠回りで5店すべてを紹介できる？`,
  ];
}
export function routeCsv(input = {}) {
  const { market, config, variants } = plan(input);
  const data = [
    [
      "city",
      "method",
      "guide_pool_moc_simulated",
      "extra_limit_per_trip_m",
      "pin",
      "departure",
      "start_qid",
      "site1_qid",
      "site2_qid",
      "site3_qid",
      "leg1_m",
      "leg2_m",
      "leg3_m",
      "leg4_m",
      "metres",
      "introduced_ids",
      "introduced_count",
      "unique_in_plan",
      "quoted_moc_simulated",
    ],
  ];
  variants.forEach((option, i) =>
    option.rows.forEach((r, k) => {
      data.push([
        config.city,
        methods[i],
        config.pool,
        config.extra,
        config.pin,
        k + 1,
        ...r.tour.slice(0, -1).map((j) => market.city.sites[j].q),
        ...r.legs,
        r.distance,
        option.byTour[k].map((j) => market.city.sites[j].q).join(" "),
        option.byTour[k].length,
        option.count,
        option.cost,
      ]);
    }),
  );
  return data.map((r) => r.join(",")).join("\r\n") + "\r\n";
}
