// Perturb a single landmark at a time. No change to the pinned route,
// guide orders or receipts. Recompute the first departure on each run.
import { atlas, chain, metres } from "./trail-model.js";
export const radii = [20, 50, 100];
export const axes = ["N", "E", "S", "W"];
const alternatives = new Map([
  ["Q3084218", [51.549728, 25.2868]],
  ["Q942713", [-3.195686, 55.950902]],
]);
const deg = Math.PI / 180;
function offset([x, y], r, quarter) {
  const bearing = (quarter * Math.PI) / 2,
    arc = r / 6371008.8,
    lat = y * deg;
  const next = Math.asin(
    Math.sin(lat) * Math.cos(arc) +
      Math.cos(lat) * Math.sin(arc) * Math.cos(bearing),
  );
  const lon = Math.atan2(
    Math.sin(bearing) * Math.sin(arc) * Math.cos(lat),
    Math.cos(arc) - Math.sin(lat) * Math.sin(next),
  );
  return [x + lon / deg, next / deg];
}
function result(guide, site, xy) {
  const shifted = {
    sites: guide.city.sites.map((p, i) => (i === site ? { xy } : p)),
  };
  const routes = guide.all.map((row) => chain(shifted, row.via));
  routes.sort(
    (a, b) => a.distance - b.distance || Number(a.code) - Number(b.code),
  );
  const first = routes[0];
  // Once the first team has visited three shops, two teams remain for
  // the other two. Each can take the shortest trip through one missing
  // shop. If that trip covers both shops, it works for both conditions.
  const reach =
    Math.max(
      ...[1, 2, 3, 4, 5]
        .filter((n) => !first.via.includes(n))
        .map((n) => routes.find((row) => row.via.includes(n)).distance),
    ) - first.distance;
  return {
    xy,
    first: first.distance,
    code: first.code,
    reach,
    delta: reach - guide.exact[2],
  };
}
const cache = new Map();
export function variations(id, radius = 50) {
  if (!radii.includes(radius)) throw RangeError("radius");
  const m = atlas(id),
    key = id + "-" + radius;
  if (cache.has(key)) return cache.get(key);
  let alternative = null;
  const rows = m.city.sites.map((s, i) => {
    const shifts = axes.map((axis, j) => ({
      ...result(m, i, offset(s.xy, radius, j)),
      axis,
    }));
    if (alternatives.has(s.q)) {
      const xy = alternatives.get(s.q);
      alternative = { site: i, step: metres(s.xy, xy), ...result(m, i, xy) };
    }
    const values = shifts.map((v) => v.reach);
    return {
      site: i,
      shifts,
      lo: Math.min(...values),
      hi: Math.max(...values),
      strength: Math.max(...shifts.map((v) => Math.abs(v.delta))),
    };
  });
  const baseline = m.exact[2],
    lo = Math.min(...rows.map((r) => r.lo), baseline),
    hi = Math.max(...rows.map((r) => r.hi), baseline);
  const strongest = rows.reduce((a, b) =>
    a.strength >= b.strength ? a : b,
  ).site;
  const answer = { id, radius, baseline, lo, hi, rows, strongest, alternative };
  cache.set(key, answer);
  return answer;
}
export function variationTable(id, radius) {
  const m = atlas(id),
    v = variations(id, radius);
  const out = [
    [
      "city",
      "site_qid",
      "variant",
      "offset_m",
      "longitude",
      "latitude",
      "first_trip_code",
      "first_loop_m",
      "additional_m_for_all_five",
      "change_in_limit_m",
    ],
  ];
  out.push([
    id,
    "",
    "basis",
    0,
    "",
    "",
    m.base.code,
    m.base.distance,
    v.baseline,
    0,
  ]);
  function row(site, variant, step, r) {
    out.push([
      id,
      m.city.sites[site].q,
      variant,
      step,
      ...r.xy.map((n) => n.toFixed(9)),
      r.code,
      r.first,
      r.reach,
      r.delta,
    ]);
  }
  for (const { site, shifts } of v.rows)
    for (const r of shifts) row(site, r.axis, radius, r);
  if (v.alternative)
    row(
      v.alternative.site,
      "alternate_coordinate",
      v.alternative.step,
      v.alternative,
    );
  return out.map((r) => r.join(",")).join("\r\n") + "\r\n";
}
