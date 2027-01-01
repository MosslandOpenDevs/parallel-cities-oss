import { recount, recountPairs } from "./agent-recount.js";
import { whole } from "./agent-gate.js";
import { pairedOutcomes } from "./agent-pairs.js";
import { replay } from "./agent-model.js";

// Missing reports conceal attempted tasks. An abstention is declared
// before a result. Neither can be counted as a verified success.
export function evidence(n, correct, deferred, percent) {
  if (
    !whole(n, 4096) ||
    n === 0 ||
    !whole(deferred, n) ||
    !whole(correct, n - deferred) ||
    !whole(percent, 100)
  )
    throw Error("Bad sample");
  const mistakes = n - correct - deferred;
  const missing = Math.round((mistakes * percent) / 100);
  const failures = mistakes - missing;
  const shown = correct + failures;
  return {
    n,
    correct,
    deferred,
    mistakes,
    failures,
    missing,
    shown,
    precision: shown > 0 ? correct / shown : null,
    coverage: shown / n,
    low: correct / n,
    high: (correct + missing) / n,
  };
}

export function robotOutcomes(width = 0, force = 0) {
  if (![0, 100, 200].includes(width) || !whole(force, 32) || force % 4)
    throw Error("Invalid grid");
  const counts = [0, 0, 0, 0];
  for (const [ms, j, ...cells] of pairedOutcomes) {
    if ((width && ms !== width) || (force && j !== force)) continue;
    cells.forEach((x, i) => (counts[i] += x));
  }
  return counts;
}

// Entry A has a publication filter. Entry B files all decisions. The
// intervals are logical bounds over undisclosed entries, not sampling CIs.
export function evaluate(
  p,
  {
    domain = "city",
    omit = 100,
    defer = false,
    width = 0,
    force = 0,
    weeks = 52,
  } = {},
) {
  if (typeof defer !== "boolean" || !["city", "robot"].includes(domain))
    throw Error("Invalid task");
  if (![4, 13, 26, 52].includes(weeks)) throw Error("Invalid interval");
  let a, b, detail;
  if (domain === "city") {
    const full = replay(p);
    const day = full.day.slice(-weeks);
    const matched = recount(p, full).slice(-weeks);
    const net = matched.reduce((sum, x) => sum + x.route, 0);
    const withNoCall = matched.reduce((sum, x) => sum + x.reference, 0);
    const misses = matched
      .flatMap((x, i) => (x.wrong && x.cost > 0 && day[i].ok ? [day[i]] : []))
      .sort((x, y) => x.swing - y.swing || x.i - y.i);
    const won = (d, k) => d.amt[k] >= d.amt[1 - k];
    const absent = (d) => defer && !d.ok;
    a = evidence(day.length, day.filter((d) => won(d, d.ref)).length, 0, omit);
    b = evidence(
      day.length,
      day.filter((d) => !absent(d) && won(d, d.loc)).length,
      day.filter(absent).length,
      0,
    );
    detail = {
      misses,
      from: day[0].d,
      to: day.at(-1).d,
      matched: matched.length,
      ties: day.filter((d) => d.amt[0] === d.amt[1]).length,
      net,
      withNoCall,
    };
  } else {
    const [standing, second, first, both] = robotOutcomes(width, force);
    const n = standing + second + first + both;
    a = evidence(n, standing + first, 0, omit);
    b = evidence(n, standing + (defer ? 0 : both), defer ? first + both : 0, 0);
    detail = {
      ...recountPairs(width, force, [standing, second, first, both]),
      matched: n,
      standing,
      second,
      first,
      both,
      falls: second + both,
      caught: defer ? 0 : both,
    };
  }
  const visible =
    a.shown && b.shown
      ? Math.sign(a.correct * b.shown - b.correct * a.shown)
      : null;
  const verified = Math.sign(a.correct - b.correct);
  const robust =
    a.low > b.high
      ? 1
      : b.low > a.high
        ? -1
        : a.low === a.high && b.low === b.high
          ? 0
          : null;
  // Twenty is an explicit display rule for this exercise, not a
  // significance claim. Never rank an entry on a tiny reported sample.
  const enough = a.shown >= 20 && b.shown >= 20;
  return {
    a,
    b,
    enough,
    visible: enough ? visible : null,
    verified: enough ? verified : null,
    robust: enough ? robust : null,
    detail,
  };
}
