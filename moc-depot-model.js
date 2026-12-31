// Two robots, three hourly blocks. All energy is integer Wh. Money inside
// this model is in thousandths of one simulated MOC. The SDK verifies each
// order again with its own fixed-point representation.
import { cities, cityOf, dates, weather, timeLabel } from "./world-model.js";
export { cities, dates };
export const days = dates.filter((_, i) => i % 14 >= 3);
export const methods = ["now", "last", "guard", "report"];
export const budgets = [
  "0.300",
  "0.600",
  "0.900",
  "1.200",
  "1.500",
  "1.800",
  "1.860",
];
export const fees = ["0.000", "0.060", "0.240"];
export const shifts = [7, 10, 15];
export const bills = ["ok", "over", "fixed"];
export const deadlines = [2, 3];
export const goal = 300,
  gridLimit = 150,
  price = 4;
export const money = (n) =>
  Math.floor(n / 1000) + "." + String(n % 1000).padStart(3, "0");
const amount = (s) => Number(s.replace(".", ""));
const allowed = (list, key, backup) => (list.includes(key) ? key : backup);
export function settings(input = {}) {
  const id = cities.find((c) => c.id === input.city)?.id ?? "mexico";
  return {
    city: id,
    date: allowed(days, input.date, "2025-02-12"),
    start:
      shifts.find((n) => n === input.start || String(n) === input.start) ?? 7,
    budget: allowed(budgets, input.budget, "1.200"),
    margin:
      Number.isInteger(input.margin) && input.margin >= 0 && input.margin <= 150
        ? input.margin || 0
        : typeof input.margin === "string" &&
            /^(?:0|[1-9][0-9]{0,2})$/.test(input.margin) &&
            Number(input.margin) <= 150
          ? Number(input.margin)
          : 0,
    fee: allowed(fees, input.fee, "0.060"),
    method: allowed(methods, input.method, "report"),
    bill: allowed(bills, input.bill, "ok"),
  };
}
const total = (a) => a.reduce((v, n) => v + n, 0);
const median = (xs) => xs.slice().sort((a, b) => a - b)[1];
// Hourly surface irradiance integral * nominal array output * assumed yield.
// Take the median after rounding, before looking at any later block today.
export const output = (sun) => Math.floor((sun * 48 + 50) / 100);
export function samples(raw = {}) {
  const config = settings(raw);
  const city = cityOf(config.city),
    day = dates.indexOf(config.date);
  const stamps = [0, 1, 2, 3].map((i) =>
    timeLabel(city, day, config.start + i),
  );
  const series = [day - 3, day - 2, day - 1, day].map((d) => {
    const sunlight = [0, 1, 2].map(
      (t) => weather(city, d, config.start + t).sun,
    );
    return { date: dates[d], sunlight, wh: sunlight.map(output) };
  });
  const history = series.slice(0, 3);
  const estimate = [0, 1, 2].map((i) =>
    median(history.map((row) => row.wh[i])),
  );
  return { config, city, stamps, history, estimate, actual: series[3] };
}
export function reportBody(input) {
  const { city, config, stamps, history, estimate } = samples(input);
  return {
    schema: "depot-reference@1",
    city: city.id,
    timeZone: city.tz,
    date: config.date,
    stamps,
    history,
    estimate,
  };
}
// The control policy sees only the current block's solar allocation, the
// remaining requests and, for 'report', a card built from three earlier days.
export function request(method, t, left, estimate) {
  const due = left[0],
    all = total(left);
  if (method === "sun") return 0;
  if (method === "now") return all;
  if (method === "last") return t === 0 ? 0 : t === 1 ? due : left[1];
  const credit = (i) => (method === "report" ? estimate[i] : 0);
  const beforeFirst = t === 0 ? gridLimit + credit(1) : 0;
  const future = t === 2 ? 0 : beforeFirst + gridLimit + credit(2);
  return Math.max(0, due - beforeFirst, all - future);
}
function take(want, energy) {
  const a = Math.min(want[0], energy);
  return [a, Math.min(want[1], energy - a)];
}
export function run({ config, estimate, actual }, method) {
  if (!methods.includes(method) && method !== "sun")
    throw new RangeError("method");
  const cost = method === "report" ? amount(config.fee) : 0;
  const budget = amount(config.budget);
  let stored = [0, 0],
    available = budget - cost,
    held = 0,
    grid = 0,
    used = 0,
    first = true;
  const steps = [];
  for (let t = 0; t < 3; t++) {
    const start = stored.slice();
    const need = stored.map((v, i) => (t < deadlines[i] ? goal - v : 0));
    const solar = take(need, actual.wh[t]);
    const left = need.map((n, i) => n - solar[i]);
    const requested = request(
      method,
      t,
      left,
      estimate.map((n) => Math.max(0, n - config.margin)),
    );
    const capacity = Math.floor(available / price);
    const capped = Math.min(requested, gridLimit, capacity);
    const paid = take(left, capped);
    const charge = price * total(paid);
    const review =
      config.bill !== "ok" && total(paid) > 0 && first
        ? paid.findIndex((n) => n > 0)
        : -1;
    if (review >= 0 && config.bill === "over") held += price * paid[review];
    if (charge) first = false;
    available -= charge;
    grid += total(paid);
    used += total(solar);
    stored = start.map((n, i) => n + solar[i] + paid[i]);
    const released = stored.map(
      (wh, i) => t + 1 >= deadlines[i] && wh === goal,
    );
    steps.push({
      t,
      start,
      solar,
      excess: actual.wh[t] - total(solar),
      left,
      requested,
      capacity,
      paid,
      charge,
      review,
      stored,
      grid,
      used,
      available,
      held,
      spent: budget - available - held,
      released,
    });
  }
  const last = steps[2];
  return {
    method,
    steps,
    budget,
    cost,
    available,
    held,
    spent: last.spent,
    committed: budget - available,
    stored,
    grid,
    used,
    complete: last.released.filter(Boolean).length,
    departed: last.released,
  };
}
// Perfect information only for a retrospective lower bound. Both robots
// require a full charge. Grid energy can arrive early and remain on board.
export function hindsight(wh) {
  const early = Math.max(0, goal - wh[0] - wh[1]);
  const both = Math.max(0, 2 * goal - total(wh));
  const minimum = Math.max(early, both);
  return {
    early,
    minimum,
    possible: early <= 2 * gridLimit && minimum <= 3 * gridLimit,
    cost: minimum * price,
  };
}
export function compare(input = {}) {
  const obs = samples(input);
  const scenarios = Object.fromEntries(
    ["sun", ...methods].map((key) => [key, run(obs, key)]),
  );
  const selected = scenarios[obs.config.method];
  return { ...obs, scenarios, selected, lower: hindsight(obs.actual.wh) };
}
export function score(r) {
  // One additional on-time departure comes first. Break equal counts in
  // favour of the delivery robot and then the smaller financial commitment.
  return r.complete * 5000 + Number(r.departed[0]) * 2000 - r.committed;
}
export function leaders({ scenarios }) {
  const best = Math.max(...methods.map((k) => score(scenarios[k])));
  return methods.filter((k) => score(scenarios[k]) === best);
}
export function compareRows(input) {
  const { config } = samples(input);
  return cities.map((c) => compare({ ...config, city: c.id }));
}
export function study(input) {
  const config = settings(input);
  const rows = days.map((date) => compare({ ...config, date }));
  const pair = rows.map(({ scenarios: s }) =>
    Math.sign(score(s.report) - score(s.guard)),
  );
  const better = pair.filter((v) => v > 0).length,
    worse = pair.filter((v) => v < 0).length;
  return { config, rows, better, worse, equal: days.length - better - worse };
}

// Replay the selected day with a fixed reduction applied to each remaining
// reference hour. A retrospective threshold is never fed back into the buyer.
export function smallestMargin(input) {
  const obs = samples(input);
  for (let margin = 0; margin <= 150; margin++) {
    const candidate = run(
      { ...obs, config: { ...obs.config, margin } },
      "report",
    );
    if (candidate.complete === 2)
      return { margin, committed: candidate.committed, grid: candidate.grid };
  }
  return null;
}
export function compareDays(input) {
  const raw = study(input);
  const changed = raw.rows.map((r) => {
    const { report, guard } = r.scenarios;
    const status =
      guard.complete !== report.complete
        ? report.complete > guard.complete
          ? "another"
          : "miss"
        : guard.departed[0] !== report.departed[0]
          ? "swap"
          : guard.complete !== 2
            ? "partial"
            : report.committed < guard.committed
              ? "lower"
              : report.committed > guard.committed
                ? "higher"
                : "equal";
    return {
      date: r.config.date,
      report: report.complete,
      guard: guard.complete,
      delta: report.committed - guard.committed,
      status,
    };
  });
  const keys = [
    "another",
    "miss",
    "swap",
    "partial",
    "lower",
    "higher",
    "equal",
  ];
  const counts = Object.fromEntries(
    keys.map((k) => [k, changed.filter((v) => v.status === k).length]),
  );
  const both = counts.lower + counts.higher + counts.equal;
  return { days: changed, counts, both };
}
export function matrix(input) {
  const config = settings(input);
  const cols = [
    "city",
    "date",
    "time_zone",
    "hour_1",
    "hour_2",
    "hour_3",
    "method",
    "budget_moc_sim",
    "report_fee_moc_sim",
    "margin_wh_per_future_hour",
    "delivery_wh_at_deadline",
    "patrol_wh_at_deadline",
    "departures",
    "grid_wh",
    "solar_used_wh",
    "confirmed_moc_sim",
    "held_moc_sim",
    "uncommitted_moc_sim",
    "irradiation_1_wh_m2",
    "irradiation_2_wh_m2",
    "irradiation_3_wh_m2",
    "reference_1_wh",
    "reference_2_wh",
    "reference_3_wh",
    "solar_1_wh",
    "solar_2_wh",
    "solar_3_wh",
    "grid_1_wh",
    "grid_2_wh",
    "grid_3_wh",
    "post_hoc_min_wh",
    "possible_with_unlimited_budget",
    "invoice_case",
  ];
  const rows = [];
  const items = compareRows(config).concat(
    study(config).rows.filter((r) => r.config.date !== config.date),
  );
  for (const v of items) {
    for (const method of ["sun", ...methods]) {
      const s = v.scenarios[method];
      rows.push([
        v.city.id,
        v.config.date,
        v.city.tz,
        ...v.stamps.slice(0, 3),
        method,
        config.budget,
        money(s.cost),
        method === "report" ? config.margin : 0,
        ...s.stored,
        s.complete,
        s.grid,
        s.used,
        money(s.spent),
        money(s.held),
        money(s.available),
        ...v.actual.sunlight,
        ...v.estimate,
        ...v.actual.wh,
        ...s.steps.map((v) => total(v.paid)),
        v.lower.possible ? v.lower.minimum : "",
        Number(v.lower.possible),
        config.bill,
      ]);
    }
  }
  return [cols, ...rows];
}
export function textTable(input) {
  return (
    matrix(input)
      .map((row) =>
        row
          .map((item) => '"' + String(item).replaceAll('"', '""') + '"')
          .join(","),
      )
      .join("\r\n") + "\r\n"
  );
}
