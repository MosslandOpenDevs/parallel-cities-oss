// The dispatcher only receives completed previous days and, after payment,
// the current one-hour summary. No later count belongs to this interface.
import { advance, directions, stations } from "./bike-model.js";
export const routes = [null, ...directions];
export const cap = 24,
  load = 6;
export function dispatch(hours, route) {
  if (!routes.includes(route) || !Array.isArray(hours) || hours.length !== 5)
    throw new RangeError("invalid_replay");
  const from = stations.indexOf(route?.[0]),
    to = stations.indexOf(route?.[1]);
  let stock = stations.map(
    (_, i) => cap / 2 + (i === from ? -load : i === to ? load : 0),
  );
  const frames = [
    {
      values: stock.map((n) => advance(n, cap, 0, 0, "net")),
      low: 0,
      high: 0,
      gap: 0,
    },
  ];
  let low = 0,
    high = 0;
  for (const rows of hours) {
    if (!Array.isArray(rows) || rows.length !== 3)
      throw new RangeError("expected_three_stations");
    const values = rows.map((s, i) =>
      advance(stock[i], cap, s.rent, s.back, "net"),
    );
    stock = values.map((v) => v.stock);
    for (const value of values) {
      low += value.low;
      high += value.high;
    }
    frames.push({ values, low, high, gap: low + high });
  }
  return { frames, from, to, route, low, high, gap: low + high };
}
export function summarize(day, rows) {
  const history = routes.map(
    (direction) => dispatch(rows.slice(1), direction).gap,
  );
  return { day, signal: rows[0].map((s) => [s.rent, s.back]), history };
}
function distance(a, b) {
  let total = 0;
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) total += Math.abs(a[i][j] - b[i][j]);
  return total;
}
function validate(summary) {
  if (
    !Array.isArray(summary) ||
    summary.length !== 3 ||
    summary.some(
      (p) =>
        !Array.isArray(p) ||
        p.length !== 2 ||
        !p.every((v) => Number.isSafeInteger(v) && v >= 0 && v < 1e7),
    )
  )
    throw new RangeError("bad_reading");
}
export function advise(day, previous, signal = null) {
  if (
    !Number.isInteger(day) ||
    day < 11 ||
    day > 31 ||
    previous.length !== 7 ||
    previous.some(
      (r, i) =>
        r.day !== day - 7 + i ||
        r.history.length !== routes.length ||
        !r.history.every((v) => Number.isSafeInteger(v) && v >= 0 && v < 1e9),
    )
  )
    throw new RangeError("need_last_seven_days");
  for (const r of previous) validate(r.signal);
  if (signal !== null) validate(signal);
  const selected =
    signal === null
      ? previous.map((r) => ({ ...r, d: 0 }))
      : previous
          .map((r) => ({ ...r, d: distance(signal, r.signal) }))
          .sort((a, b) => a.d - b.d || b.day - a.day)
          .slice(0, 3);
  const totals = routes.map((_, k) =>
    selected.reduce((n, s) => n + s.history[k], 0),
  );
  const at = totals.indexOf(Math.min(...totals));
  return {
    direction: routes[at],
    tied: routes.filter((_, i) => totals[i] === totals[at]),
    days: selected.map((r) => r.day),
    distances: selected.map((r) => r.d),
    totals,
  };
}
