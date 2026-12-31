import {
  createBook,
  definePolicy,
  hashData,
  verify,
} from "./sdk/moc-spend/index.js";
import {
  compare,
  reportBody,
  money,
  price,
  deadlines,
  gridLimit,
} from "./moc-depot-model.js";

const asset = { currency: "MOC", network: "simulation" };
const names = ["courier", "patrol"];
const key = (t, i) => names[i] + "-" + (t + 1);
const nameFor = (c) =>
  [
    "depot",
    c.city,
    c.date,
    c.start,
    c.budget,
    c.fee,
    c.margin,
    c.method,
    c.bill,
  ].join("-");
const requireValue = (value, why) => {
  if (!value) throw Error(why);
};
const equality = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Every hourly order has its own meter trace. The two robots share an
// upstream spending envelope and a narrower cap for each hourly grid feed.
export async function orders(input = {}) {
  const { config: c, selected: s } = compare(input);
  const card = c.method === "report" ? reportBody(c) : null;
  const jobs = [],
    groups = [{ id: "fleet", parent: null, limit: c.budget, jobs: [] }];
  if (s.cost) {
    jobs.push({
      id: "sun-card",
      buyer: "dispatch-agent",
      seller: "weather-agent",
      item: "three-day-reference",
      limit: money(s.cost),
      priceCeiling: money(s.cost),
      evidence: {
        kind: "data",
        digest: await hashData(JSON.stringify(card)),
        validFrom: 0,
        validUntil: 9,
      },
    });
    groups[0].jobs.push("sun-card");
  }
  const meterLimit = price * gridLimit;
  for (let t = 0; t < 3; t++) {
    const group = {
      id: "block-" + (t + 1),
      parent: "fleet",
      limit: money(Math.min(s.budget, meterLimit)),
      jobs: [],
    };
    for (const [i, end] of deadlines.entries()) {
      if (t >= end) continue;
      const id = key(t, i);
      jobs.push({
        id,
        buyer: names[i],
        seller: "bay-" + (i + 1),
        item: "grid-wh",
        limit: money(meterLimit),
        priceCeiling: money(price),
        evidence: {
          kind: "meter",
          maxWh: gridLimit,
          maxWatts: gridLimit,
          maxGap: 3600,
        },
      });
      group.jobs.push(id);
    }
    groups.push(group);
  }
  const policy = definePolicy({
    id: nameFor(c),
    budget: c.budget,
    start: 0,
    end: 10900,
    jobs,
    groups,
  });
  const book = createBook(policy);
  const rows = [];
  function reserve(id, at, units, ttl) {
    const job = jobs.find((j) => j.id === id);
    const row = {
      id,
      at,
      units,
      due: job.evidence.kind === "data" ? s.cost : units * price,
      status: "open",
      events: [],
    };
    rows.push(row);
    function act(type, second, extra, expected) {
      const cmd = {
        type,
        at: second,
        id: type + "-" + id + "-" + row.events.length,
        job: id,
        order: "order-" + id,
        seller: job.seller,
        ...extra,
      };
      const r = book.submit(cmd);
      requireValue(r.code === expected, "depot_" + type + "_" + r.code);
      row.events.push({
        code: r.code,
        at: cmd.at,
        spent: r.spent,
        held: r.held,
        available: r.available,
      });
      row.status = r.code;
    }
    act(
      "reserve",
      at,
      {
        ...asset,
        buyer: job.buyer,
        item: job.item,
        unitPrice: job.priceCeiling,
        units,
        expiresAt: at + ttl,
      },
      "reserved",
    );
    function confirm(second) {
      act(
        "confirm",
        second,
        { ...asset, transaction: "sim-" + id, amount: money(row.due) },
        "paid",
      );
    }
    return { act, confirm, row, job };
  }
  if (s.cost) {
    const ticket = reserve("sun-card", 0, 1, 9);
    ticket.act(
      "deliver",
      1,
      { digest: ticket.job.evidence.digest },
      "verified",
    );
    ticket.confirm(2);
  }
  for (const step of s.steps) {
    const start = 10 + 3605 * step.t;
    const queue = [];
    for (const [i, wh] of step.paid.entries()) {
      if (!wh) continue;
      const bill = reserve(key(step.t, i), start, wh, 3604);
      bill.row.t = step.t;
      bill.row.which = i;
      queue.push(bill);
    }
    // Reserve both orders before either is settled. This is why the
    // sibling operations cannot both consume the last available balance.
    for (const { row, act, job } of queue) {
      const over = row.which === step.review;
      const record = {
        format: "mossland/charge-meter@1",
        station: job.seller,
        job: job.id,
        closed: true,
        samples: [
          [0, 0],
          [3600, row.units],
        ],
        claimedWh: row.units + (over ? 10 : 0),
      };
      row.claim = record.claimedWh;
      act(
        "meter",
        start + 3600,
        { record },
        over ? "bill_mismatch" : "verified",
      );
    }
    for (const { row, act, job } of queue) {
      if (row.status !== "bill_mismatch" || c.bill !== "fixed") continue;
      act(
        "meter",
        start + 3601,
        {
          record: {
            format: "mossland/charge-meter@1",
            station: job.seller,
            job: job.id,
            closed: true,
            samples: [
              [0, 0],
              [3600, row.units],
            ],
            claimedWh: row.units,
          },
        },
        "verified",
      );
    }
    for (const { row, confirm } of queue)
      if (row.status === "verified") confirm(start + 3602);
    const check = book.snapshot();
    for (const k of ["available", "spent", "held"])
      requireValue(check[k] === money(step[k]), "depot_conservation_" + k);
  }
  const journal = book.exportLog();
  const audit = verify(policy, journal);
  requireValue(audit.ok, "depot_replay");
  return { policy, card, journal, rows, snapshot: audit.snapshot };
}
// The SDK verifies accounting. This extra comparison also binds those
// events to the allocation produced by the selected public-data scenario.
export async function reconcile(input, policy, journal) {
  const reference = await orders(input);
  if (!equality(reference.policy, policy))
    return { ok: false, reason: "policy" };
  const check = verify(reference.policy, journal);
  if (!check.ok) return { ok: false, reason: "journal" };
  if (!equality(JSON.parse(reference.journal), JSON.parse(journal)))
    return { ok: false, reason: "dispatch" };
  return check;
}
