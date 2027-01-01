// Deterministic, in-memory exercise. POINT, the merchant and every receipt
// are fictional. Nothing in this file is a signature or a payment adapter.
const services = {
  calendar: "https://calendar.example.invalid/saturdays/",
  assay: "https://review.example.invalid/checks/",
};
const scheme = "demo-points";
const network = "demo:points";
export const whole = (value, max) =>
  Number.isSafeInteger(value) && value >= 0 && value <= max;

function resource(service, id) {
  if (
    !Object.hasOwn(services, service) ||
    typeof id !== "string" ||
    !/^[a-z0-9-]{1,32}$/.test(id)
  )
    throw Error("Unknown task");
  return { url: services[service] + id, mimeType: "application/json" };
}

// No type coercion, inherited keys or permissive subset matches.
export function equalRecord(a, b) {
  if (Object.is(a, b)) return true;
  if (
    !a ||
    !b ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => Object.hasOwn(b, k) && equalRecord(a[k], b[k]))
  );
}

export function offer(service, id, price) {
  const target = resource(service, id);
  if (!whole(price, 20)) throw Error("Bad price");
  return {
    x402Version: 2,
    resource: target,
    accepts: [
      {
        scheme,
        network,
        amount: String(price),
        asset: "POINT",
        payTo: "merchant",
        maxTimeoutSeconds: 30,
      },
    ],
  };
}

export function invoice(payload, success = true) {
  return {
    success,
    network,
    transaction: "trial-" + payload.payload.reference,
    amount: payload.accepted.amount,
  };
}

// Every job has a predetermined date, provider and scope. The approval
// reserves the requested amount before the next task may draw on it.
export function book({ service, jobs, cap, limit, end }) {
  if (
    !Object.hasOwn(services, service) ||
    !Array.isArray(jobs) ||
    !jobs.length ||
    jobs.length > 4096 ||
    new Set(jobs).size !== jobs.length ||
    !whole(cap, 81920) ||
    !whole(limit, 20) ||
    !whole(end, jobs.length)
  )
    throw Error("Invalid delegation");
  const positions = new Map(
    jobs.map((id, i) => {
      resource(service, id);
      return [id, i];
    }),
  );
  const entries = new Map(),
    log = [];
  let charged = 0,
    held = 0,
    latest = -1;
  const totals = () => ({ charged, held, available: cap - charged - held });
  function record(id, code, amount = 0) {
    const event = { id, code, amount, ...totals() };
    log.push(Object.freeze(event));
    return { ...event };
  }
  function authorize(id, quote, tick) {
    if (!positions.has(id)) return record("unknown", "scope");
    const raw = quote?.accepts?.[0]?.amount;
    if (typeof raw !== "string" || !/^(?:0|[1-9]|1[0-9]|20)$/.test(raw))
      return record(id, "quote");
    const cost = Number(raw);
    if (!equalRecord(offer(service, id, cost), quote))
      return record(id, "quote");
    if (
      !whole(tick, positions.size - 1) ||
      tick !== positions.get(id) ||
      tick < latest
    )
      return record(id, "window");
    latest = tick;
    if (tick >= end) return record(id, "expired");
    if (cost > limit) return record(id, "price");
    const prior = entries.get(id);
    if (prior)
      return record(id, prior.cost === cost ? "duplicate" : "conflict");
    if (cost > totals().available) return record(id, "cap");
    const payload = {
      x402Version: 2,
      resource: quote.resource,
      accepted: quote.accepts[0],
      payload: { reference: service + "-" + id, simulation: true },
    };
    entries.set(id, { cost, expected: invoice(payload), status: "held" });
    held += cost;
    return { ...record(id, "held", cost), payload };
  }
  function confirm(id, response) {
    if (!positions.has(id)) return record("unknown", "scope");
    const entry = entries.get(id);
    if (!entry) return record(id, "unknown");
    if (response === null)
      return record(id, entry.status === "held" ? "pending" : "duplicate");
    const { cost, expected } = entry;
    const accepted = equalRecord(expected, response);
    if (!accepted && !equalRecord({ ...expected, success: false }, response))
      return record(id, "mismatch");
    const status = accepted ? "settled" : "released";
    if (entry.status !== "held")
      return record(id, entry.status === status ? "duplicate" : "conflict");
    entry.status = status;
    held -= cost;
    if (accepted) charged += cost;
    return record(id, status, cost);
  }
  return { authorize, confirm, totals, events: () => log.slice() };
}

// A successful confirmation after the decision deadline still costs
// points. The late answer must never change the action already taken.
export const faults = [
  "none",
  "retry",
  "tamper",
  "timeout",
  "late",
  "void",
  "reroute",
];
export function request(gate, service, id, tick, cost, fault = "none") {
  if (!faults.includes(fault)) throw Error("Unknown challenge");
  const quote = offer(service, id, cost);
  if (fault === "reroute") quote.accepts[0].payTo = "other";
  const start = gate.authorize(id, quote, tick);
  if (start.code !== "held") return { state: start.code, available: false };
  const response = invoice(start.payload, fault !== "void");
  if (fault === "tamper") response.amount = String(cost + 1);
  if (fault === "timeout" || fault === "late") {
    gate.confirm(id, null);
    if (fault === "timeout") return { state: "pending", available: false };
  }
  const result = gate.confirm(id, response);
  if (fault === "retry") {
    gate.authorize(id, quote, tick);
    gate.confirm(id, response);
  }
  return {
    state: fault === "late" ? "late" : result.code,
    available: fault !== "late" && result.code === "settled",
  };
}
