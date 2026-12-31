// Offline payment for checking one reporting point and one daily shift.
// The observations are publicly available. Neither data collection nor a
// real fund transfer is simulated as a fact about a city or its providers.
import {
  createBook,
  definePolicy,
  hashData,
  verify,
} from "./sdk/moc-spend/index.js";
import { summary, amount, includes, price, span } from "./observatory-model.js";
const spec = { currency: "MOC", network: "simulation" };
const label = (i) => String.fromCharCode(97 + i);
const demand = (ok, why) => {
  if (!ok) throw Error(why);
};
const buyer = "review-desk";
export const conditions = ["normal", "wrong", "restored"];
export function report(m, slot) {
  const pack = m.cards[slot];
  demand(!!pack, "slot");
  const stream = m.source[pack.i];
  const buckets = Array.from({ length: 29 }, (_, day) => {
    const from = day * 24 + pack.block * span;
    return [
      stream.flags.slice(from, from + span),
      stream.values.slice(from, from + span),
    ];
  });
  return {
    format: "parallel-cities/shift@1",
    city: m.config.city,
    provider: "EEA-E1a",
    point: pack.key,
    pollutant: 8,
    unit: "ug.m-3",
    month: "2024-02",
    offset: "+01:00",
    startHour: pack.block * span,
    endHour: (pack.block + 1) * span,
    accepted: pack.count,
    buckets,
  };
}
export async function receipts(c = {}, state = "normal", errorSlot = null) {
  demand(conditions.includes(state), "case");
  const m = summary(c);
  const { city, n, mask } = m.config;
  const kits = m.cards.filter((v) => includes(mask, v.slot));
  demand(kits.length > 0, "no_orders");
  const focus = kits.find((k) => k.slot === errorSlot) ?? kits[0];
  const jobs = [],
    proofs = [];
  const limit = amount(n);
  const groups = [{ id: "city", parent: null, limit, jobs: [] }];
  const tables = new Map();
  for (const kit of kits) {
    const body = report(m, kit.slot);
    const digest = await hashData(JSON.stringify(body));
    const id = "audit-" + kit.slot,
      seller = "team-" + label(kit.i);
    if (!tables.has(seller))
      tables.set(seller, {
        id: seller,
        parent: "city",
        limit: amount(Math.min(n, 3)),
        jobs: [],
      });
    tables.get(seller).jobs.push(id);
    jobs.push({
      id,
      seller,
      buyer,
      item: "one-shift",
      priceCeiling: price,
      limit: price,
      evidence: { kind: "data", digest, validFrom: 0, validUntil: 360 },
    });
    proofs.push(body);
  }
  const policy = definePolicy({
    id: ["review", city, n, mask, state, focus.slot].join("-"),
    budget: limit,
    start: 0,
    end: 400,
    jobs,
    groups: groups.concat([...tables.values()]),
  });
  const book = createBook(policy),
    rows = [];
  let at = 0;
  function command(row, type, args, code) {
    const job = jobs[row.i];
    const cmd = {
      type,
      id: "step-" + at,
      at: at++,
      job: job.id,
      order: "order-" + job.id,
      seller: job.seller,
      ...args,
    };
    const snap = book.submit(cmd);
    demand(snap.code === code, "unexpected_order_" + snap.code);
    row.status = snap.code;
    row.states.push({
      code,
      spent: snap.spent,
      held: snap.held,
      available: snap.available,
      at: cmd.at,
    });
  }
  for (const [i, k] of kits.entries()) {
    const item = { i, slot: k.slot, status: "created", states: [] };
    rows.push(item);
    command(
      item,
      "reserve",
      {
        ...spec,
        buyer,
        item: "one-shift",
        units: 1,
        unitPrice: price,
        expiresAt: 360,
      },
      "reserved",
    );
  }
  let paidMask = 0;
  for (const row of rows) {
    const order = jobs[row.i];
    const changed = row.slot === focus.slot && state !== "normal";
    if (changed) {
      const other = focus.i * 3 + ((focus.block + 1) % 3);
      row.received = other;
      const wrong = await hashData(JSON.stringify(report(m, other)));
      command(row, "deliver", { digest: wrong }, "content");
      if (state === "wrong") continue;
    }
    command(row, "deliver", { digest: order.evidence.digest }, "verified");
    command(
      row,
      "confirm",
      { ...spec, transaction: "local-" + row.i, amount: price },
      "paid",
    );
    paidMask |= 1 << row.slot;
  }
  const journal = book.exportLog(),
    review = verify(policy, journal);
  demand(review.ok, "ledger_mismatch");
  const paid = summary({ city, n, mask: paidMask, target: "manual" }).r;
  const { snapshot } = review;
  demand(
    snapshot.spent === paid.cost &&
      snapshot.held === amount(kits.length - paid.count) &&
      snapshot.available === amount(n - kits.length),
    "amounts",
  );
  return { policy, journal, snapshot, paid, rows, proofs, focus: focus.slot };
}
export async function check(c, state, slot, policy, log) {
  const expected = await receipts(c, state, slot);
  if (JSON.stringify(expected.policy) !== JSON.stringify(policy))
    return { ok: false, reason: "budget" };
  const audit = verify(expected.policy, log);
  if (!audit.ok) return { ok: false, reason: "book" };
  if (
    JSON.stringify(JSON.parse(log)) !==
    JSON.stringify(JSON.parse(expected.journal))
  )
    return { ok: false, reason: "orders" };
  return audit;
}
