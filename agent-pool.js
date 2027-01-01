// The same two simulated services as the loopback HTTP exercise. Admission
// is synchronous: a caller must reserve before it yields to an asynchronous job.
import { book, whole, offer, invoice, equalRecord } from "./agent-gate.js";
export const services = Object.freeze({
  calendar: Object.freeze({ id: "2025-04-12", price: 4 }),
  assay: Object.freeze({ id: "pulse-100-24", price: 3 }),
});
const keys = Object.keys(services);
export const outcomes = Object.freeze([
  "ok",
  "retry",
  "timeout",
  "late",
  "void",
  "mismatch",
  "reroute",
  "conflict",
]);
export const initialPool = Object.freeze({
  cap: 6,
  first: "calendar",
  outcome: "ok",
});
export const poolFormat = "parallel-cities/shared-points@1";

export function sharedBudget(cap) {
  if (!whole(cap, 10)) throw Error("Bad shared allowance");
  const gates = new Map(
    keys.map((name) => {
      const { id, price } = services[name];
      return [
        name,
        book({ service: name, jobs: [id], limit: price, cap: price, end: 1 }),
      ];
    }),
  );
  const totals = () => {
    let charged = 0,
      held = 0;
    for (const account of gates.values()) {
      const x = account.totals();
      charged += x.charged;
      held += x.held;
    }
    if (held < 0 || charged < 0 || held + charged > cap)
      throw Error("Allowance invariant");
    return { charged, held, available: cap - charged - held };
  };
  const open = new Set();
  const journal = [];
  function append(name, code) {
    const row = {
      service: gates.has(name) ? name : "unknown",
      code,
      ...totals(),
    };
    journal.push(Object.freeze(row));
    return { ...row };
  }
  function authorize(name, quote) {
    const account = gates.get(name);
    if (!account) return append(name, "scope");
    const { id, price } = services[name];
    if (!equalRecord(offer(name, id, price), quote))
      return append(name, "quote");
    // Retries retain the first decision even after settlement or release.
    if (!open.has(name) && totals().available < price)
      return append(name, "cap");
    const admission = account.authorize(id, quote, 0);
    if (admission.code === "held") open.add(name);
    const event = append(name, admission.code);
    return admission.payload ? { ...event, payload: admission.payload } : event;
  }
  function confirm(name, reply) {
    const account = gates.get(name);
    return account
      ? append(name, account.confirm(services[name].id, reply).code)
      : append(name, "scope");
  }
  return { authorize, confirm, totals, events: () => journal.slice() };
}

export function poolReplay(policy) {
  if (
    !policy ||
    Object.keys(policy).length !== 3 ||
    !["first", "cap", "outcome"].every((k) => Object.hasOwn(policy, k)) ||
    !keys.includes(policy.first) ||
    !outcomes.includes(policy.outcome)
  )
    throw Error("Bad scenario");
  const { cap, first, outcome } = policy;
  const other = keys.find((k) => k !== first);
  const pool = sharedBudget(cap);
  const ask = (name) => {
    const { id, price } = services[name];
    const quote = offer(name, id, price);
    if (name === first && outcome === "reroute")
      quote.accepts[0].payTo = "other";
    return pool.authorize(name, quote);
  };
  const a = ask(first),
    b = ask(other);
  const successful = new Set();
  function finish(name, approval, reply) {
    if (approval.payload && pool.confirm(name, reply).code === "settled")
      successful.add(name);
  }
  if (a.payload) {
    const reply = invoice(a.payload, outcome !== "void");
    if (outcome === "mismatch") reply.amount = String(+reply.amount + 1);
    if (outcome === "timeout" || outcome === "late") pool.confirm(first, null);
    else finish(first, a, reply);
    if (outcome === "retry") {
      ask(first);
      finish(first, a, reply);
    }
    if (outcome === "conflict") pool.confirm(first, invoice(a.payload, false));
  }
  // A refusal releases the first hold. Only then do we retry a blocked second job.
  const attempt =
    b.code === "cap" && a.payload && outcome === "void" ? ask(other) : b;
  if (attempt.payload) finish(other, attempt, invoice(attempt.payload));
  if (outcome === "late" && a.payload) finish(first, a, invoice(a.payload));
  // This comparison is the total initially admitted, before any replies.
  const separate = keys.reduce(
    (sum, name) =>
      sum +
      (services[name].price <= cap && !(name === first && outcome === "reroute")
        ? services[name].price
        : 0),
    0,
  );
  const events = pool.events(),
    reserved = events[1].held;
  return {
    format: poolFormat,
    policy: { ...policy },
    events,
    summary: {
      separate,
      reserved,
      overshoot: Math.max(0, separate - cap),
      settled: [...successful],
      ...pool.totals(),
    },
  };
}
export function verifyPool(text) {
  if (typeof text !== "string" || text.length > 16384) return null;
  try {
    const raw = JSON.parse(text);
    if (JSON.stringify(raw) !== text.replace(/[ \t\r\n]/g, "")) return null;
    const record = poolReplay(raw.policy);
    return equalRecord(record, raw) ? record : null;
  } catch {
    return null;
  }
}
