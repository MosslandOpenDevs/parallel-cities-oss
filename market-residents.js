// Case-based policies for a mobile stand. Fit on the previous year's
// Saturdays only. A target's exits never enter lookup or voting.
import { calendarPeriods, schedule } from "./market-observations.js";

export function calendarState(isoDate) {
  const listings = schedule[isoDate] || [[], []];
  return listings.map((ids) =>
    ids.some((n) => calendarPeriods[n][3] < isoDate),
  );
}

export function nearbyDays(reference, query, count = 7) {
  return matchingDays(reference, query.i, calendarState(query.date), count);
}

function matchingDays(reference, index, flags, count) {
  if (!Number.isInteger(count) || count < 1 || count > reference.length)
    throw Error("Unknown sample size");
  return reference
    .map((w) => {
      const known = calendarState(w.date);
      const diff = Math.abs(index - w.i);
      const weekDistance = Math.min(diff, 52 - diff);
      return {
        week: w,
        flags: known,
        weekDistance,
        mismatch:
          flags === null
            ? 0
            : flags.reduce((m, x, k) => m + Number(x !== known[k]), 0),
      };
    })
    .sort(
      (x, y) =>
        x.mismatch - y.mismatch ||
        x.weekDistance - y.weekDistance ||
        x.week.i - y.week.i,
    )
    .slice(0, count);
}

const proposal = ([a, b]) => (a === b ? null : a > b ? 0 : 1);
export function consult(reference, query, count = 7) {
  return consultSignal(reference, query.i, calendarState(query.date), count);
}

// Null asks for the seasonal comparison with no event information.
// Enumerate hypothetical signals without requiring any target observations.
export function consultSignal(reference, index, flags, count = 7) {
  const peers = matchingDays(reference, index, flags, count);
  const wins = [0, 0],
    total = [0, 0],
    capped = [0, 0];
  for (const { week: w } of peers) {
    const daily = proposal(w.counts);
    if (daily !== null) wins[daily]++;
    for (let i = 0; i < 2; i++) {
      total[i] += w.counts[i];
      capped[i] += w.amount[i];
    }
  }
  const choices = [wins, total, capped].map(proposal);
  return {
    peers,
    flags,
    wins,
    total,
    capped,
    choices,
    split:
      choices[0] !== null && choices[1] !== null && choices[0] !== choices[1],
  };
}

// A tie keeps the same stand from the prior week, or A on week one.
// The replay compares each station rule on all weeks, including mistakes.
// An itinerary knows only the displayed calendar signals and prior-year data.
export function itinerary(model, count = 7) {
  const weeks = model.after.weeks.map(({ i, date }) => ({
    i,
    date,
    ...consult(model.before.weeks, { i, date }, count),
  }));
  const strategies = [0, 1, 2].map((k) => {
    let previous = null;
    const stops = weeks.map((w) => {
      const pick = w.choices[k] ?? previous ?? 0;
      const changed = previous !== null && previous !== pick;
      previous = pick;
      return { pick, changed };
    });
    let given = 0,
      moves = 0,
      wins = 0,
      ties = 0;
    stops.forEach(({ pick, changed }, i) => {
      const pair = model.after.weeks[i].amount;
      given += pair[pick];
      moves += Number(changed);
      wins += Number(pair[pick] > pair[1 - pick]);
      ties += Number(pair[pick] === pair[1 - pick]);
    });
    return {
      stops,
      given,
      moves,
      wins,
      ties,
      baseline: Math.max(...model.after.given),
    };
  });
  return {
    weeks,
    strategies,
    splits: weeks.filter((x) => x.split).map((x) => x.i),
  };
}

// One point per simulated postcard, with an explicit score deduction
// per site change. This does not change the number of cards or people.
export function score(run, cost) {
  if (!Number.isInteger(cost) || cost < 0 || cost > 50)
    throw Error("Unknown switching cost");
  return run.given - run.moves * cost;
}
export function learningRoute(search) {
  const params = new URLSearchParams(search);
  const int = (key, max, initial) => {
    const raw = params.get(key);
    return params.getAll(key).length === 1 &&
      /^(0|[1-9][0-9]?)$/.test(raw) &&
      +raw <= max
      ? +raw
      : initial;
  };
  return {
    mobile: params.get("mode") === "roam" && params.getAll("mode").length === 1,
    policy: int("policy", 2, 1),
    cost: int("cost", 50, 0),
    size: [5, 7, 9].includes(int("size", 9, 7)) ? int("size", 9, 7) : 7,
  };
}

export function progress(model, run, policy, cost) {
  score(run.strategies[policy], cost);
  const reference = model.after.winner ?? 0;
  let gap = 0;
  return run.strategies[policy].stops.map(({ pick, changed }, i) => {
    const day = model.after.weeks[i];
    gap += day.amount[pick] - day.amount[reference] - (changed ? cost : 0);
    return gap;
  });
}
