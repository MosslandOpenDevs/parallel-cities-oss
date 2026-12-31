// Morning, midday and evening use the same archived trips as the transfer
// viewer. The host owns the scenario. The decision rule sees only the public
// schedule, its priors and the reports it actually acquired.
import { ids, periods, bound, settings, simulate } from "./transfer-model.js";
import {
  createBook,
  definePolicy,
  hashData,
  verify,
  parseMoc,
  formatMoc,
} from "./sdk/moc-spend/index.js";

export const strategies = ["arrival", "load", "selective"];
export const incidents = ["ok", "noReply", "wrong", "decline"];
export const prices = { arrival: "0.700", load: "0.600" };
export const defaults = Object.freeze({ late: 0, riders: 30 });
export function scenario(input = {}) {
  const city = ids.includes(input.city) ? input.city : "detroit";
  const slot = periods.includes(input.slot) ? input.slot : "am";
  return {
    ...settings({
      city,
      slot,
      late: bound(input.late, 0, 12, 3),
      riders: bound(input.riders, 0, 65, 42),
      limit: bound(input.limit, 1, 3, 2),
      change: bound(input.change, 1, 16, 4),
    }),
    pool: input.pool === "1.300" ? "1.300" : "1.200",
    first: strategies.includes(input.first) ? input.first : "arrival",
    incident: incidents.includes(input.incident) ? input.incident : "ok",
  };
}
const quoteOrder = (first) =>
  first === "load" ? ["load", "arrival"] : ["arrival", "load"];
const reportKey = (id) => (id === "arrival" ? "late" : "riders");

// Strictly positive passenger-minutes saved. The current load cannot
// influence this calculation without a verified purchase.
export function advise({ city, slot, limit, change }, observations = {}) {
  const known = {
    late: observations.late ?? defaults.late,
    riders: observations.riders ?? defaults.riders,
  };
  const probe = simulate({ city, slot, limit, change, ...known });
  return {
    late: known.late,
    riders: known.riders,
    score: probe.balance,
    hold: probe.balance > 0 ? probe.held : 0,
  };
}
function informative(publicPlan, acquired) {
  if (!Object.hasOwn(acquired, "late")) return false;
  // The count can matter only if the two endpoints lead to different actions.
  const lo = advise(publicPlan, { ...acquired, riders: 0 });
  const hi = advise(publicPlan, { ...acquired, riders: 65 });
  return lo.hold !== hi.hold;
}
function decision(config, acquired) {
  const advice = advise(config, acquired);
  const actual = simulate({ ...config, limit: advice.hold });
  const both = simulate(config);
  const expected = both.balance > 0 ? both.held : 0;
  return {
    acquired: { ...acquired },
    advice,
    actual,
    both,
    expected,
    regret: Math.max(0, both.balance) - actual.balance,
  };
}

// Reference calculation for comparisons across cities. The receipt
// generator below obtains approvals independently from the SDK.
export function preview(input = {}) {
  const config = scenario(input),
    acquired = {},
    status = {};
  let spent = 0n,
    held = 0n;
  const cap = parseMoc(config.pool);
  for (const [i, id] of quoteOrder(config.first).entries()) {
    const price = parseMoc(prices[id]);
    if (i && config.first === "selective" && !informative(config, acquired))
      status[id] = "skip";
    else if (spent + held + price > cap) status[id] = "group_limit";
    else if (!i && config.incident !== "ok") {
      if (config.incident !== "decline") held += price;
      status[id] = config.incident;
    } else {
      spent += price;
      status[id] = "paid";
      const key = reportKey(id);
      acquired[key] = config[key];
    }
  }
  return {
    config,
    status,
    spent: formatMoc(spent),
    held: formatMoc(held),
    ...decision(config, acquired),
  };
}
export function reportRows(config) {
  return ids.map((city) => preview({ ...config, city }));
}

function packet(id, s) {
  const field = reportKey(id),
    { city, slot } = s.config;
  return JSON.stringify({
    format: "bus-report@1",
    simulation: true,
    city,
    slot,
    date: s.date,
    inbound: s.one.id,
    connection: s.two.id,
    report: id,
    unit: field === "late" ? "minutes" : "passengers",
    value: s.config[field],
  });
}
async function policyFor(config) {
  const s = simulate(config);
  const policy = definePolicy({
    id: "connection-" + config.city + "-" + config.slot,
    start: 0,
    end: 120,
    budget: "1.500",
    jobs: await Promise.all(
      ["arrival", "load"].map(async (id) => ({
        id,
        buyer: id + "-agent",
        seller: id + "-service",
        item: config.city + "-" + config.slot + "-" + id,
        limit: prices[id],
        priceCeiling: prices[id],
        evidence: {
          kind: "data",
          digest: await hashData(packet(id, s)),
          validFrom: 0,
          validUntil: 60,
        },
      })),
    ),
    groups: [
      { id: "connection", parent: null, limit: config.pool, jobs: [] },
      ...["arrival", "load"].map((id) => ({
        id: id + "-service-budget",
        parent: "connection",
        limit: prices[id],
        jobs: [id],
      })),
    ],
  });
  return { policy, s };
}
export async function purchase(input = {}) {
  const config = scenario(input);
  const { policy, s } = await policyFor(config);
  const book = createBook(policy);
  const acquired = {},
    status = {},
    orders = [];
  let tick = 0;
  const asset = { currency: "MOC", network: "simulation" };
  for (const [i, id] of quoteOrder(config.first).entries()) {
    const job = policy.jobs.find((j) => j.id === id);
    const issue = !i ? config.incident : "ok";
    const actions = [];
    let value = null;
    function act(type, extra = {}) {
      const command = {
        id: type + "-" + id,
        job: id,
        order: "order-" + id,
        seller: job.seller,
        at: ++tick,
        type,
        ...extra,
      };
      const result = book.submit(command);
      actions.push({ type, code: result.code });
      return result;
    }
    if (i && config.first === "selective" && !informative(config, acquired)) {
      status[id] = "skip";
    } else {
      const answer = act("reserve", {
        ...asset,
        buyer: job.buyer,
        item: job.item,
        expiresAt: 55,
        units: 1,
        unitPrice: job.limit,
      });
      if (!answer.accepted) {
        if (answer.code !== "group_limit") throw Error("unexpected_quote");
        status[id] = answer.code;
      } else if (issue === "decline") {
        if (act("decline").code !== "declined")
          throw Error("unexpected_decline");
        status[id] = issue;
      } else if (issue === "noReply") {
        status[id] = issue;
      } else {
        const payload = packet(id, s);
        const delivery =
          issue === "wrong"
            ? payload.replace('"bus-report@1"', '"wrong-report"')
            : payload;
        const result = act("deliver", { digest: await hashData(delivery) });
        if (result.code === "content") status[id] = "wrong";
        else {
          if (
            !result.accepted ||
            !act("confirm", {
              ...asset,
              transaction: "payment-" + id,
              amount: job.limit,
            }).paymentRecorded
          )
            throw Error("no_confirmation");
          status[id] = "paid";
          value = JSON.parse(delivery).value;
          acquired[reportKey(id)] = value;
        }
      }
    }
    orders.push({
      id,
      value,
      price: job.limit,
      status: status[id],
      actions,
      after: book.snapshot().groups[0],
    });
  }
  const journal = book.exportLog(),
    receipt = verify(policy, journal);
  if (!receipt.ok) throw Error("replay_failed");
  const { snapshot } = receipt;
  const { spent, held } = snapshot;
  return {
    config,
    status,
    spent,
    held,
    orders,
    snapshot,
    policy,
    journal,
    ...decision(config, acquired),
  };
}

export function csv(config) {
  const rows = [
    [
      "city",
      "date",
      "slot",
      "inbound_trip",
      "connecting_trip",
      "strategy",
      "pool_moc",
      "incident",
      "late_min_assumption",
      "through_passengers_assumption",
      "connecting_passengers_assumption",
      "maximum_hold_min",
      "arrival_report",
      "load_report",
      "net_spent_moc",
      "held_moc",
      "delay_used_min",
      "load_used",
      "hold_min",
      "net_passenger_minutes_saved",
      "missed_savings_min",
    ],
  ];
  for (const result of reportRows(config)) {
    const {
      config: c,
      both: s,
      status,
      spent,
      held,
      advice,
      actual,
      regret,
    } = result;
    rows.push([
      c.city,
      s.date,
      c.slot,
      s.one.id,
      s.two.id,
      c.first,
      c.pool,
      c.incident,
      c.late,
      c.riders,
      c.change,
      c.limit,
      status.arrival,
      status.load,
      spent,
      held,
      advice.late,
      advice.riders,
      advice.hold,
      actual.balance,
      regret,
    ]);
  }
  return rows.map((row) => row.join(",")).join("\r\n") + "\r\n";
}
