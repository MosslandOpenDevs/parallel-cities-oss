import ny from "./budget-ny.js";
import hel from "./budget-hel.js";
import paris from "./budget-paris.js";

export const cities = ["ny", "hel", "paris"];
export const districts = ny.map(([n]) => n);
export const years = [...new Set(paris.map((r) => r[0]))].reverse();
export const rounds = [...new Set(hel.map((r) => r[0]))].reverse();
export const areas = (year) =>
  hel.filter((r) => r[0] === year).map((r) => r[1]);
export const caps = [500000, 750000, 1000000, 1250000, 1500000, 2000000];
export const scopes = [-1, -2, 0]; // all, local, citywide
export const themes = [-1, ...Array.from({ length: 11 }, (_, i) => i)];
export const modes = ["votes", "sum", "own"];

const sum = (items, fn) => items.reduce((s, p) => s + fn(p), 0);
export function proposals(district) {
  const group = ny.find((r) => r[0] === district);
  if (!group) throw new RangeError("district");
  return group[1]
    .map(([id, category, cost, votes, flag]) => ({
      id,
      category,
      cost,
      votes,
      flag,
    }))
    .sort((a, b) => b.votes - a.votes || a.id - b.id);
}
function report(rows, ids) {
  const kept = rows.filter((r) => ids.includes(r.id));
  const votes = sum(kept, (p) => p.votes),
    cost = sum(kept, (p) => p.cost);
  return {
    ids: kept.map((p) => p.id),
    votes,
    cost,
    count: kept.length,
    fields: new Set(kept.map((p) => p.category)).size,
  };
}
// Each proposal can be used at most once. Of equal-cost packages retain the
// one with more marks, then the smaller bit mask in proposal-number order.
// More expensive packages with equal or fewer marks are dominated.
function best(rows, cap) {
  const sorted = [...rows].sort((a, b) => a.id - b.id);
  let table = [{ cost: 0, votes: 0, mask: 0 }];
  for (const [i, p] of sorted.entries()) {
    const next = [...table];
    for (const a of table) {
      if (a.cost + p.cost > cap) break;
      next.push({
        cost: a.cost + p.cost,
        votes: a.votes + p.votes,
        mask: a.mask | (1 << i),
      });
    }
    next.sort(
      (a, b) => a.cost - b.cost || b.votes - a.votes || a.mask - b.mask,
    );
    let hi = -1;
    table = next.filter((row) => {
      if (row.votes <= hi) return false;
      hi = row.votes;
      return true;
    });
  }
  const { mask } = table.at(-1);
  return sorted.filter((p, i) => mask & (1 << i)).map((p) => p.id);
}
export function newYork(district, cap, selection = []) {
  if (!caps.includes(cap)) throw new RangeError("cap");
  const rows = proposals(district);
  const ids = [],
    own = [];
  let used = 0,
    ownCost = 0;
  for (const p of rows)
    if (used + p.cost <= cap) {
      used += p.cost;
      ids.push(p.id);
    }
  for (const id of selection) {
    const p = rows.find((r) => r.id === id);
    if (!p || own.includes(id) || ownCost + p.cost > cap) continue;
    own.push(id);
    ownCost += p.cost;
  }
  return {
    rows,
    district,
    cap,
    votes: report(rows, ids),
    sum: report(rows, best(rows, cap)),
    own: report(rows, own),
    selection: own,
    archive: report(
      rows,
      rows.filter((r) => r.flag).map((r) => r.id),
    ),
  };
}
export function helsinki(round, area, shock) {
  const row = hel.find((r) => r[0] === round && r[1] === area);
  if (!row || !Number.isInteger(shock) || shock < 0 || shock > 15)
    throw new RangeError("budget scenario");
  const [, , id, cap, projects] = row;
  const chosen = projects
    .filter((p) => p[2])
    .map(([pid, price]) => ({ id: pid, price, extra: price * shock }))
    .sort((a, b) => b.price - a.price || a.id - b.id);
  const cost = sum(chosen, (p) => p.price);
  // All scenario arithmetic below is in euro cents. No rounding per item.
  const base = cost * 100,
    delta = sum(chosen, (p) => p.extra),
    limit = cap * 100;
  const balance = limit - base - delta;
  const threshold =
    Array.from({ length: 16 }, (_, i) => i).find(
      (i) => cost * (100 + i) > limit,
    ) ?? null;
  return {
    round,
    area,
    id,
    cap,
    submitted: projects.length,
    chosen,
    cost,
    shock,
    base,
    delta,
    limit,
    balance,
    threshold,
  };
}
export function progress(year, scope, theme) {
  if (
    (year !== 0 && !years.includes(year)) ||
    !scopes.includes(scope) ||
    !themes.includes(theme)
  )
    throw new RangeError("edition filter");
  const bins = Array.from({ length: 7 }, (_, id) => ({
    id,
    count: 0,
    cost: 0,
  }));
  for (const [edition, place, topic, status, qty, amount] of paris) {
    if (
      (year && year !== edition) ||
      (scope === -2 && place === 0) ||
      (scope === 0 && place !== 0) ||
      (theme !== -1 && theme !== topic)
    )
      continue;
    bins[status].count += qty;
    bins[status].cost += amount;
  }
  const count = sum(bins, (x) => x.count),
    cost = sum(bins, (x) => x.cost);
  const done = bins[0];
  const countPct = count ? (100 * done.count) / count : null,
    costPct = cost ? (100 * done.cost) / cost : null;
  return { year, scope, theme, count, cost, bins, countPct, costPct, done };
}
function option(list, str, otherwise) {
  return list.find((v) => String(v) === str) ?? otherwise;
}
export function initial(q) {
  const city = option(cities, q.get("city"), "ny"),
    district = option(districts, q.get("district"), 31),
    cap = option(caps, q.get("cap"), 1000000),
    round = option(rounds, q.get("round"), 2025),
    area = option(areas(round), q.get("area"), 1),
    shock = option(
      Array.from({ length: 16 }, (_, i) => i),
      q.get("shock"),
      5,
    ),
    year = option([0, ...years], q.get("year"), 2023),
    scope = option(scopes, q.get("scope"), -2),
    theme = option(themes, q.get("topic"), -1),
    measure = option(["count", "cost"], q.get("measure"), "count"),
    mode = option(modes, q.get("mode"), "votes");
  const ids = (q.get("chosen") ?? "").slice(0, 79).split(".").map(Number);
  const selection = newYork(district, cap, ids).selection;
  return {
    city,
    district,
    cap,
    round,
    area,
    shock,
    year,
    scope,
    theme,
    measure,
    mode,
    selection,
  };
}
export function serialize(state) {
  const {
    city,
    district,
    cap,
    round,
    area,
    shock,
    year,
    scope,
    theme,
    measure,
    mode,
    selection,
  } = state;
  return {
    city,
    district,
    cap,
    round,
    area,
    shock,
    year,
    scope,
    topic: theme,
    measure,
    mode,
    chosen: selection.join("."),
  };
}
