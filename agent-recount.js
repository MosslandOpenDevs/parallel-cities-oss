// Second arithmetic path. Consume raw Saturday records and a decision
// ledger, without using the market model, the price gate, or its summaries.
import { historyByYear } from "./market-observations.js";
import { fallMasks } from "./agent-pairs.js";

export function recount(policy, record) {
  const rows = historyByYear[policy.year];
  const errors = [];
  let paid = 0,
    held = 0,
    free = 0,
    net = 0,
    prev = null,
    ref = null;
  const days = rows.map(([date, a, b], i) => {
    const d = record.day[i],
      places = [a, b].map((n) => (n >= 5000 ? 250 : Math.trunc(n * 0.05)));
    const moved = prev !== null && d.loc !== prev;
    const shifted = ref !== null && d.ref !== ref;
    const charge = Number(d.ok || d.state === "late") * policy.price;
    const pending = ["mismatch", "pending"].includes(d.state);
    const used =
      pending || d.ok || d.state === "late" || d.state === "released";
    if (pending) held += policy.price;
    paid += charge;
    const route = places[d.loc] - Number(moved) * policy.move - charge;
    const reference = places[d.ref] - Number(shifted) * policy.move;
    free += reference;
    net += route;
    const match =
      (!used || (i < policy.end && policy.price <= policy.limit)) &&
      paid + held <= policy.cap &&
      d.held === held &&
      d.spent === paid &&
      d.value === charge &&
      d.left === policy.cap - held - paid &&
      d.i === i &&
      d.d === date &&
      d.counts[0] === a &&
      d.counts[1] === b &&
      d.amt[0] === places[0] &&
      d.amt[1] === places[1] &&
      d.swing === route - reference &&
      d.cumulative === net - free &&
      d.move === moved &&
      d.refMove === shifted;
    if (!match) errors.push(i);
    prev = d.loc;
    ref = d.ref;
    return {
      match,
      route,
      reference,
      wrong: places[d.loc] < places[1 - d.loc],
      cost: charge,
      shortfall: Math.max(...places) - places[d.loc],
    };
  });
  if (
    errors.length ||
    record.day.length !== rows.length ||
    record.net !== net ||
    record.withNoCall !== free ||
    record.delta !== net - free ||
    paid !== record.spend ||
    held !== record.held ||
    policy.cap !== paid + held + record.available
  )
    throw Error("Score mismatch");
  return days;
}

// Reconstruct adjacent starting offsets from the 4,096 individual runs.
// These pairs share endpoints. They are not 3,840 independent field trials.
export function recountPairs(width, force, expected) {
  const out = [0, 0, 0, 0];
  const byAngle = Array.from({ length: 16 }, () => [0, 0, 0, 0]);
  const examples = [null, null, null, null],
    perAngle = [];
  for (const [ms, j, ...bits] of fallMasks) {
    if ((width && width !== ms) || (force && force !== j)) continue;
    bits.forEach((mask, i) => {
      for (let k = 0; k < 15; k++) {
        const earlier = (mask >> k) & 1;
        const later = (mask >> (k + 1)) & 1;
        const key = 2 * earlier + later;
        byAngle[i][key]++;
        out[key]++;
        if (!perAngle[i] || (!perAngle[i].changed && earlier !== later))
          perAngle[i] = {
            ms,
            j,
            angle: i * 22.5,
            phase: k * 50,
            changed: earlier !== later,
          };
        if (!examples[key] || (ms === 100 && j === 24 && i === 11 && k === 0))
          examples[key] = { ms, j, angle: i * 22.5, phase: k * 50 };
      }
    });
  }
  if (out.some((x, i) => x !== expected[i])) throw Error("Pair mismatch");
  return { byAngle, examples, perAngle };
}
