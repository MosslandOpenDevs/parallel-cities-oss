// Two station records, in Seoul calendar order. No device clock or live traffic.
import {
  historyByYear,
  schedule,
  stationPoints,
} from "./market-observations.js";

export const limits = [100, 250, 275];
export const targetYears = [2024, 2025];
export const points = stationPoints.map(([lon, lat]) => [
  (lon - 127.101) * 88300,
  (37.526 - lat) * 111100,
]);
const side = ([a, b]) => (a === b ? null : a > b ? 0 : 1);
const delta = ([a, b]) => a - b;
export function validateRows(rows) {
  if (
    !Array.isArray(rows) ||
    !rows.length ||
    rows.length > 53 ||
    rows.some(
      (row) =>
        !Array.isArray(row) ||
        row.length !== 3 ||
        typeof row[0] !== "string" ||
        !row
          .slice(1)
          .every((x) => Number.isSafeInteger(x) && x >= 0 && x <= 5000000),
    )
  )
    throw Error("Invalid observation");
}
export function cards(exits, limit) {
  return Math.min(limit, Math.floor(exits / 20));
}

// Exact one-dimensional k-means. Every nonempty two-group optimum can be
// separated at a gap in sorted B−A exit counts. Keep the first minimum.
// Fitting takes place only on the reference year, including on replay.
export function fitGroups(rows) {
  validateRows(rows);
  const sorted = rows.map(([, a, b]) => b - a).sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((a, b) => a + b, 0);
  let best = Infinity,
    cut = null,
    lo = 0;
  for (let k = 1; k < n; k++) {
    lo += sorted[k - 1];
    if (sorted[k - 1] === sorted[k]) continue;
    const means = [lo / k, (sum - lo) / (n - k)];
    let loss = 0;
    for (let i = 0; i < n; i++) loss += (sorted[i] - means[i < k ? 0 : 1]) ** 2;
    if (loss < best) {
      best = loss;
      cut = { means, boundary: (means[0] + means[1]) / 2 };
    }
  }
  return cut;
}

export function summarize(rows, limit, fit = null) {
  validateRows(rows);
  if (!limits.includes(limit)) throw Error("Invalid limit");
  const total = [0, 0],
    wins = [0, 0],
    given = [0, 0],
    short = [0, 0];
  const groups = [[], []];
  let leadChange = -1,
    largest = 0,
    prior = 0;
  const weeks = rows.map(([date, a, b], i) => {
    const counts = [a, b],
      day = side(counts);
    if (day !== null) wins[day]++;
    const group = fit && b - a > fit.boundary ? 1 : 0;
    const amount = counts.map((v, k) => {
      total[k] += v;
      const qty = cards(v, limit);
      given[k] += qty;
      short[k] += Math.floor(v / 20) - qty;
      return qty;
    });
    const gap = delta(given);
    if (Math.abs(a - b) > Math.abs(rows[largest][1] - rows[largest][2]))
      largest = i;
    if (gap && prior * gap < 0) leadChange = i;
    if (gap) prior = gap;
    const result = {
      date,
      i,
      group,
      counts,
      amount,
      gap,
      cumulative: given.slice(),
    };
    groups[group].push(result);
    return result;
  });
  const effects = groups.map((list, k) => {
    const diffs = list.map((r) => r.counts[1] - r.counts[0]);
    const mean = fit?.means[k] ?? 0;
    const rep = list.reduce(
      (pick, item, i) =>
        Math.abs(diffs[i] - mean) < Math.abs(diffs[pick] - mean) ? i : pick,
      0,
    );
    return {
      size: list.length,
      example: list[rep]?.i ?? null,
      exitGap: -diffs.reduce((v, x) => v + x, 0),
      cardGap: list.reduce((n, w) => n + delta(w.amount), 0),
      venueDays: list.filter((w) => schedule[w.date]?.[0].length).length,
    };
  });
  const gap = delta(given);
  const unstable = weeks.filter(
    (w) => Math.sign(gap - delta(w.amount)) !== Math.sign(gap),
  );
  return {
    weeks,
    total,
    wins,
    draws: rows.length - wins[0] - wins[1],
    given,
    short,
    gap,
    unstable,
    peak: largest,
    leadChange,
    pivot: leadChange < 0 ? largest : leadChange,
    effects,
    recommendations: [side(wins), side(total)],
    winner: side(given),
    maxExits: Math.max(...weeks.flatMap((r) => r.counts)),
    onCalendar: weeks.filter((w) => schedule[w.date]?.[0].length).length,
  };
}

// Change the number of high-gap Saturdays at fixed within-group means.
// Integer numerators keep the sign independent of rounding for display.
export function whatIf(report, days) {
  const [normal, peak] = report.effects,
    n = report.weeks.length;
  if (
    !normal.size ||
    !peak.size ||
    !Number.isInteger(days) ||
    days < 0 ||
    days > n
  )
    return null;
  const numerator =
    (n - days) * normal.cardGap * peak.size + days * peak.cardGap * normal.size;
  return numerator / (normal.size * peak.size);
}
export function threshold(report) {
  const current = report.effects[1].size,
    n = report.weeks.length;
  let nearest = null;
  for (let i = 0; i <= n; i++) {
    const gap = whatIf(report, i);
    if (gap === null || !gap || Math.sign(gap) === Math.sign(report.gap))
      continue;
    if (nearest === null || Math.abs(i - current) < Math.abs(nearest - current))
      nearest = i;
  }
  return nearest;
}
export function comparison(year, limit) {
  if (!targetYears.includes(year)) throw Error("Unknown year");
  const reference = historyByYear[year - 1];
  const groups = fitGroups(reference);
  const before = summarize(reference, limit, groups);
  const after = summarize(historyByYear[year], limit, groups);
  return { year, limit, groups, before, after };
}
export function decisionFile(year, limit) {
  if (
    !limits.includes(limit) ||
    !Number.isInteger(year) ||
    !Object.hasOwn(historyByYear, year)
  )
    throw Error("Invalid record");
  return {
    schema: "mossland.decisions.v1",
    kind: "stations",
    source: "OA-12921",
    year,
    stations: [217, 218],
    hour: 13,
    percent: 5,
    limit,
    rows: historyByYear[year].map((r) => r.slice()),
  };
}
// The map is a replay of this particular snapshot. A changed file must
// never inherit its source label, geometry or calendar silently.
export function matchRecord(bytes) {
  if (!bytes.byteLength || bytes.byteLength > 65536) throw Error("File size");
  const raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const data = JSON.parse(raw);
  const known = decisionFile(data.year, data.limit);
  // Reject duplicate keys or non-integral spellings even when JSON.parse
  // would round the number back to one of the expected observations.
  const tokens = raw.replace(/"(?:[^"\\]|\\.)*"/g, "");
  if (
    tokens.split(":").length !== Object.keys(known).length + 1 ||
    /[.eE]/.test(tokens) ||
    Object.keys(data).length !== Object.keys(known).length ||
    Object.keys(known).some(
      (key) =>
        !Object.hasOwn(data, key) ||
        JSON.stringify(data[key]) !== JSON.stringify(known[key]),
    )
  )
    throw Error("Record mismatch");
  return { year: data.year, limit: data.limit };
}
export function route(search) {
  const p = new URLSearchParams(search);
  const allowed = (key, choices, fallback) =>
    p.getAll(key).length === 1 && choices.includes(p.get(key))
      ? p.get(key)
      : fallback;
  const year = +allowed("year", targetYears.map(String), "2025");
  const limit = +allowed("limit", limits.map(String), "250");
  const pick = allowed("pick", ["A", "B", "wait"], null);
  const date = allowed(
    "date",
    historyByYear[pick ? year : year - 1].map((r) => r[0]),
    null,
  );
  return { year, limit, pick, date };
}
export function compareNetwork(pairs, year, limit) {
  if (!targetYears.includes(year) || !limits.includes(limit))
    throw Error("Unknown conditions");
  const stats = ["total", "wins", "given"].map((key) => ({
    key,
    won: 0,
    lost: 0,
    draw: 0,
    missed: 0,
  }));
  const examples = pairs.map(([line, station, a, b, years]) => {
    const summaries = years.slice(year - 2024, year - 2022).map((pair, j) => {
      const rows = historyByYear[year - 1 + j].map(([date], i) => [
        date,
        pair[0][i],
        pair[1][i],
      ]);
      return summarize(rows, limit);
    });
    const [from, to] = summaries;
    for (const rule of stats) {
      const pick = side(from[rule.key]);
      if (pick === null || to.winner === null) rule.draw++;
      else if (pick === to.winner) rule.won++;
      else {
        rule.lost++;
        rule.missed += Math.abs(to.gap);
      }
    }
    return {
      line,
      station,
      names: [a, b],
      previous: from.given,
      current: to.given,
      unstable: to.unstable.length,
      changed: from.gap * to.gap < 0,
    };
  });
  return { stats, examples };
}
