import { recount } from "./agent-recount.js";
import { book, request, equalRecord, whole, faults } from "./agent-gate.js";
import { comparison } from "./market-model.js";
import { calendarState, consultSignal } from "./market-residents.js";
import { schedule, calendarPeriods } from "./market-observations.js";

export const defaults = Object.freeze({
  year: 2025,
  k: 7,
  rule: 1,
  mode: "each",
  price: 4,
  cap: 260,
  limit: 5,
  end: 52,
  move: 0,
  fault: "none",
  at: 14,
});
export const modes = ["each", "select", "learn", "off"];
export const bounds = {
  price: 20,
  cap: 1040,
  limit: 20,
  end: 52,
  move: 50,
  at: 51,
};
const options = {
  year: [2024, 2025],
  k: [5, 7, 9],
  rule: [0, 1, 2],
  mode: modes,
  fault: faults,
};
export const permitted = (key, value) =>
  Object.hasOwn(bounds, key)
    ? whole(value, bounds[key])
    : Object.hasOwn(options, key) && options[key].includes(value);
const keys = Object.keys(defaults);
function validate(p) {
  if (
    !p ||
    typeof p !== "object" ||
    Object.keys(p).length !== keys.length ||
    !keys.every((key) => Object.hasOwn(p, key) && permitted(key, p[key]))
  )
    throw Error("Invalid rules");
}

const memo = new Map();
function experiment(year, k) {
  const key = year + "-" + k;
  if (!memo.has(key)) {
    const { before, after } = comparison(year, 250);
    const choices = Array.from({ length: 52 }, (_, i) =>
      [-1, 0, 1, 2, 3].map((mask) => {
        const flags = mask < 0 ? null : [Boolean(mask & 1), Boolean(mask & 2)];
        return consultSignal(before.weeks, i, flags, k);
      }),
    );
    // Cross-fit on the previous year. For each historical Saturday, hide it
    // from its own neighbours before measuring the value of the calendar.
    const samples = before.weeks.map(({ i, date, amount }) => {
      const peers = before.weeks.filter((w) => w.i !== i);
      const free = consultSignal(peers, i, null, k).choices;
      const signal = consultSignal(peers, i, calendarState(date), k).choices;
      return { i, free, signal, amount };
    });
    const distance = (i, j) => Math.min(Math.abs(i - j), 52 - Math.abs(i - j));
    const training = choices.map((_, i) =>
      [...samples]
        .sort((a, b) => distance(a.i, i) - distance(b.i, i) || a.i - b.i)
        .slice(0, 13),
    );
    memo.set(key, {
      choices,
      training,
      dates: after.weeks.map((w) => w.date),
      actual: after.weeks,
    });
  }
  return memo.get(key);
}
function maskFor(date) {
  const [baseball, arena] = calendarState(date);
  return Number(baseball) + 2 * Number(arena);
}
export function omissions(date) {
  return (schedule[date] ?? [[], []]).flatMap((ids, venue) =>
    ids.flatMap((id) => {
      const updated = calendarPeriods[id][3];
      return updated >= date ? [{ venue, updated }] : [];
    }),
  );
}

export function referenceDays(policy, index, signal) {
  validate(policy);
  if (!whole(index, 51) || !(signal === null || whole(signal, 3)))
    throw Error("Invalid signal");
  const { choices } = experiment(policy.year, policy.k);
  const report = choices[index][signal === null ? 0 : signal + 1];
  return {
    values: [...report[["wins", "total", "capped"][policy.rule]]],
    dates: report.peers.map((x) => x.week.date),
    choice: report.choices[policy.rule],
  };
}

// The model estimates a one-day marginal benefit, not the value of all
// future moves. The same route history resolves both hypothetical ties.
function predictedValue(samples, rule, previous, move) {
  const value = (a, s) =>
    a.amount[s] - Number(previous >= 0 && previous !== s) * move;
  const tie = Math.max(0, previous);
  return samples.reduce(
    (sum, sample) =>
      sum +
      value(sample, sample.signal[rule] ?? tie) -
      value(sample, sample.free[rule] ?? tie),
    0,
  );
}

function run(p, override = null) {
  validate(p);
  const { year, k, rule, mode, price, cap, limit, end, move } = p;
  const trial = experiment(year, k);
  const gate = book({
    service: "calendar",
    jobs: trial.dates,
    cap,
    limit,
    end,
  });
  let prev = -1,
    ref = -1,
    spend = 0,
    given = 0,
    base = 0,
    switches = 0,
    refMoves = 0,
    seen = 0,
    skips = 0,
    changed = 0,
    plus = 0,
    minus = 0,
    refused = 0,
    paidDiff = 0,
    cumulative = 0;
  const day = trial.dates.map((d, i) => {
    const pick = (n, b) => trial.choices[i][n].choices[rule] ?? (b < 0 ? 0 : b);
    const alt = pick(0, prev),
      fixed = pick(0, ref);
    const couldChange = [1, 2, 3, 4].some((n) => pick(n, prev) !== alt);
    // The spending decision uses all *possible* answers, never today's answer.
    const estimate = predictedValue(trial.training[i], rule, prev, move);
    const skip =
      mode === "off"
        ? "off"
        : mode !== "each" && !couldChange
          ? "skip"
          : mode === "learn" && estimate <= price * 13
            ? "value"
            : null;
    const { state, available: ok } = skip
      ? { state: skip, available: false }
      : request(gate, "calendar", d, i, price, i === p.at ? p.fault : "none");
    const totals = gate.totals();
    const value = totals.charged - spend;
    const m = ok ? (override?.i === i ? override.mask : maskFor(d)) : null;
    const loc = ok ? pick(m + 1, prev) : alt;
    const went = prev >= 0 && prev !== loc;
    const refWent = ref >= 0 && ref !== fixed;
    // Only score after both routes are fixed. Ties keep each route's own history.
    const { amount, counts } = trial.actual[i];
    const diff = amount[loc] - amount[fixed];
    if (ok) {
      seen++;
      if (loc !== alt) paidDiff++;
    } else if (state === "skip" || state === "value") skips++;
    else if (state !== "off") refused++;
    if (loc !== fixed) changed++;
    if (diff > 0) plus++;
    if (diff < 0) minus++;
    spend = totals.charged;
    given += amount[loc];
    base += amount[fixed];
    switches += Number(went);
    refMoves += Number(refWent);
    prev = loc;
    ref = fixed;
    const swing = diff - value - move * (Number(went) - Number(refWent));
    cumulative += swing;
    return {
      i,
      d,
      alt,
      loc,
      m,
      ok,
      state,
      value,
      spent: spend,
      held: totals.held,
      left: totals.available,
      ref: fixed,
      estimate,
      amt: [...amount],
      counts: [...counts],
      swing,
      diff,
      move: went,
      refMove: refWent,
      couldChange,
      cumulative,
    };
  });
  const net = given - switches * move - spend,
    withNoCall = base - refMoves * move;
  return {
    day,
    given,
    base,
    seen,
    skips,
    refused,
    paidDiff,
    changed,
    plus,
    minus,
    switches,
    refMoves,
    spend,
    net,
    withNoCall,
    delta: net - withNoCall,
    ...gate.totals(),
    events: gate.events(),
  };
}
export const replay = (policy) => run(policy);

// A separate counterfactual. This path is never included in a receipt.
export function hindsight(policy, i) {
  if (!whole(i, 51)) throw Error("Invalid week");
  const normal = run(policy);
  const row = normal.day[i],
    late = omissions(row.d);
  if (!late.length || !row.ok) return null;
  const mask = late.reduce((v, x) => v | (1 << x.venue), row.m);
  const alt = run(policy, { i, mask });
  return {
    late,
    mask,
    changed: mask !== row.m,
    loc: alt.day[i].loc,
    delta: alt.delta,
  };
}

// Keep the trial fixed to isolate the price of information. A fixed route
// break-even excludes delays, unconfirmed charges and all budget clipping.
export function costs(p) {
  const observed = run(p);
  const ideal = run({ ...p, price: 0, limit: 20, cap: 1040, fault: "none" });
  const perCall =
    ideal.seen > 0 && p.mode !== "learn" ? ideal.delta / ideal.seen : null;
  return {
    perCall,
    unchanged: observed.seen === ideal.seen && p.fault === "none",
    requests: ideal.seen,
  };
}

// Before the 2025 replay, choose between four acquisition policies
// using 2024 *only*. Ties prefer no purchase, then the selective rule.
export function holdout(p) {
  validate(p);
  const results = ["off", "learn", "select", "each"].map((mode) => {
    const chosen = { ...p, mode, fault: "none" };
    return {
      mode,
      train: run({ ...chosen, year: 2024 }).delta,
      test: run({ ...chosen, year: 2025 }).delta,
    };
  });
  const best = results.reduce((a, b) => (a.train >= b.train ? a : b));
  return { results, best };
}

export const format = "parallel-cities/agent-run@1";
export function receipt(policy) {
  return { format, policy: { ...policy }, result: run(policy) };
}
// A match means "reproducible from these inputs". It cannot establish
// authorship, completeness of a registry or inclusion in any public chain.
export function verify(text) {
  if (typeof text !== "string" || text.length > 131072)
    return { ok: false, code: "file" };
  try {
    // Receipt strings are generated tokens, with no embedded whitespace.
    // Require a lossless JSON round-trip (including duplicate key rejection).
    const data = JSON.parse(text);
    if (JSON.stringify(data) !== text.replace(/[ \t\r\n]/g, ""))
      return { ok: false, code: "file" };
    if (data?.format !== format) return { ok: false, code: "schema" };
    validate(data.policy);
    const record = receipt(data.policy);
    if (!equalRecord(record, data)) {
      const index = record.result.day.findIndex(
        (day, i) => !equalRecord(day, data.result?.day?.[i]),
      );
      const event = record.result.events.findIndex(
        (row, i) => !equalRecord(row, data.result?.events?.[i]),
      );
      return { ok: false, code: "mismatch", index, event };
    }
    recount(record.policy, record.result);
    return { ok: true, code: "same", policy: record.policy };
  } catch {
    return { ok: false, code: "file" };
  }
}
