import {
  schedule,
  dayLabel,
  padHour,
  stationNames,
  cityCodes,
  shifts,
} from "./bike-model.js";
import { bikeRecords } from "./bike-data.js";
import { advise, dispatch, summarize, routes } from "./bike-advice.js";
import {
  createBook,
  definePolicy,
  hashData,
  verify,
  parseMoc,
  formatMoc,
} from "./sdk/moc-spend/index.js";

export const dates = Array.from({ length: 14 }, (_, i) => 18 + i);
export const prices = ["0.100", "0.300", "0.600"];
export const modes = ["buy", "select", "repeat", "late", "changed", "skip"];
export const limit = "0.300",
  wallet = "0.500",
  unit = "0.100";
const ceiling = parseMoc(limit),
  value = parseMoc(unit);
const asset = { currency: "MOC", network: "simulation" };
const assert = (ok, why) => {
  if (!ok) throw new RangeError(why);
};
export const amount = (n) =>
  (n < 0n ? "−" : n > 0n ? "+" : "") + formatMoc(n < 0n ? -n : n);
const exact = (q, key, list, d) =>
  list.find((x) => String(x) === q.get(key)) ?? d;
export function stateFrom(q) {
  return {
    city: exact(q, "city", cityCodes, "montreal"),
    day: exact(q, "day", dates, 28),
    shift: exact(q, "shift", shifts, 16),
    fee: exact(q, "fee", prices, prices[1]),
    mode: exact(q, "mode", modes, "buy"),
  };
}
function scope(s) {
  assert(
    cityCodes.includes(s.city) &&
      shifts.includes(s.shift) &&
      dates.includes(s.day) &&
      modes.includes(s.mode) &&
      prices.includes(s.fee),
    "unsupported_setting",
  );
}
const key = (s) => [s.city, dayLabel(s.day), s.shift].join("-");
function packet(s, signal) {
  return JSON.stringify({
    version: "hourly-bike-counts@1",
    city: s.city,
    stations: stationNames(s.city),
    date: dayLabel(s.day),
    hour: padHour(s.shift),
    checkoutsReturns: signal,
  });
}
const source = {
  past: (s, day) => schedule(s.city, day, s.shift),
  summary: (s) =>
    bikeRecords[s.city].stations.map((r) => {
      const offset = s.shift === 6 ? 0 : 12;
      return r.blocks[s.day - 4].slice(offset, offset + 2);
    }),
  later: (s) => schedule(s.city, s.day, s.shift).slice(1),
};
function history(s, provider) {
  const last = [];
  for (let d = s.day - 14; d < s.day; d++)
    last.push(summarize(d, provider.past(s, d)));
  return last;
}
function valueOfTip(last, price) {
  // Score only the seven prior dates, each using a trailing seven-day window.
  let benefit = 0n;
  for (let at = 7; at < 14; at++) {
    const known = last.slice(at - 7, at),
      r = last[at];
    const free = advise(r.day, known),
      paid = advise(r.day, known, r.signal);
    const gap = (route) => r.history[routes.indexOf(route)];
    benefit +=
      BigInt(gap(free.direction) - gap(paid.direction)) * value - price;
  }
  return benefit;
}
function score(hours, a, b, cost) {
  const base = dispatch(hours, a.direction),
    plan = dispatch(hours, b.direction);
  const avoided = base.gap - plan.gap;
  const gross = BigInt(avoided) * value;
  return { base, plan, avoided, gross, net: gross - cost };
}

// Retrospective table of counterfactuals, kept apart from the purchase code.
// Summaries are always available after the service day closes.
export function ledger(city, shift, fee, provider = source) {
  const s = { city, shift, fee, day: 18, mode: "buy" };
  scope(s);
  const price = parseMoc(fee);
  const recent = history(s, provider);
  const rows = [];
  for (const day of dates) {
    s.day = day;
    const last = recent.slice(-7);
    const gate = valueOfTip(recent.slice(-14), price);
    const free = advise(day, last);
    const one = provider.summary(s),
      paid = advise(day, last, one);
    const later = provider.later(s);
    const { plan, base, avoided, gross, net } = score(later, free, paid, price);
    const allowed = price <= ceiling;
    const buy = allowed && gate > 0n;
    rows.push({
      day,
      free: free.direction,
      paid: paid.direction,
      freeTies: free.tied.length,
      paidTies: paid.tied.length,
      stayWithFree:
        paid.direction !== free.direction && paid.tied.includes(free.direction),
      stable: allowed
        ? paid.tied.includes(free.direction)
          ? -price
          : net
        : 0n,
      before: base.gap,
      after: plan.gap,
      avoided,
      gross,
      net,
      gate,
      buy,
      always: allowed ? net : 0n,
      select: buy ? net : 0n,
    });
    recent.push(
      summarize(day, [one.map(([rent, back]) => ({ rent, back })), ...later]),
    );
  }
  const sum = (field) => rows.reduce((n, r) => n + r[field], 0n);
  return {
    city,
    shift,
    fee,
    rows,
    always: sum("always"),
    select: sum("select"),
    count: rows.filter((r) => r.buy).length,
    changed: rows.filter((r) => r.free !== r.paid).length,
  };
}
async function makePolicy(s, approved) {
  return definePolicy({
    id: "bike-" + key(s),
    start: 0,
    end: 120,
    budget: wallet,
    jobs: [
      {
        id: "readings",
        buyer: "dispatch-ai",
        seller: "station-ai",
        item: "counts-" + key(s),
        limit,
        priceCeiling: limit,
        evidence: {
          kind: "data",
          digest: await hashData(packet(s, approved)),
          validFrom: 0,
          validUntil: 60,
        },
      },
    ],
  });
}
export async function decide(input, provider = source) {
  const s = { ...input };
  scope(s);
  const past = history(s, provider),
    last = past.slice(-7),
    price = parseMoc(s.fee);
  const prior = valueOfTip(past, price),
    free = advise(s.day, last);
  const wants = s.mode !== "skip" && (s.mode !== "select" || prior > 0n);
  if (!wants)
    return {
      free,
      choice: free,
      prior,
      code: "skip",
      spent: "0.000",
      available: wallet,
      steps: [],
      receipt: null,
      approved: null,
      signal: null,
    };
  // The reference digest is provisioned by a lab catalogue. It is not
  // treated as proof of independent data provenance or a live measurement.
  const approved = provider.summary(s);
  const policy = await makePolicy(s, approved),
    book = createBook(policy),
    steps = [];
  const apply = (event) => {
    const answer = book.submit({
      order: "order-" + key(s),
      job: "readings",
      seller: "station-ai",
      ...event,
    });
    const { spent, held, available } = book.snapshot();
    steps.push({
      event: event.type,
      at: event.at,
      code: answer.code,
      spent,
      held,
      available,
    });
    return answer.code;
  };
  let code = apply({
    ...asset,
    type: "reserve",
    id: "quote",
    buyer: "dispatch-ai",
    item: "counts-" + key(s),
    at: 0,
    expiresAt: 90,
    units: 1,
    unitPrice: s.fee,
  });
  let choice = free,
    signal = null;
  if (code === "reserved") {
    const reply = approved.map((pair) => [...pair]);
    if (s.mode === "changed") reply[0][0]++;
    const at = s.mode === "late" ? 60 : 5;
    code = apply({
      type: "deliver",
      id: "received",
      at,
      digest: await hashData(packet(s, reply)),
    });
    if (code === "verified") {
      const bill = {
        type: "confirm",
        at: at + 1,
        ...asset,
        transaction: "sale-" + key(s),
        amount: s.fee,
      };
      code = apply({ ...bill, id: "confirm" });
      assert(code === "paid", "settlement");
      if (s.mode === "repeat") {
        code = apply({ ...bill, id: "repeat", at: at + 2 });
        assert(code === "duplicate", "duplicate_not_recognized");
      }
      signal = reply;
      choice = advise(s.day, last, signal);
    } else {
      assert(
        apply({ type: "decline", id: "cancel", at: at + 1 }) === "declined",
        "release_hold",
      );
    }
  }
  const receipt = book.exportLog(),
    proof = verify(policy, receipt),
    { spent, held, available } = book.snapshot();
  assert(
    proof.ok &&
      proof.snapshot.spent === spent &&
      held === "0.000" &&
      spent === (signal ? s.fee : "0.000"),
    "invalid_journal",
  );
  return {
    free,
    choice,
    prior,
    code,
    spent,
    available,
    steps,
    receipt,
    policy,
    signal,
  };
}
export async function study(input, provider = source) {
  const settings = { ...input };
  const order = await decide(settings, provider);
  const hours = provider.later(settings);
  return {
    ...order,
    ...score(hours, order.free, order.choice, parseMoc(order.spent)),
  };
}
