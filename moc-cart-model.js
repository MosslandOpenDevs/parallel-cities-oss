// Prices and profit per unit are controlled lab inputs. Counts are historical.
// Compare a paid summary with one prespecified site. No current pair or
// subsequent observation is passed to the seven-day gate.
import { records } from "./melbourne-data.js";
import { pick, trial } from "./melbourne-model.js";
import {
  createBook,
  definePolicy,
  formatMoc,
  hashData,
  parseMoc,
  verify,
} from "./sdk/moc-spend/index.js";

export const days = Object.freeze(Object.keys(records).sort());
export const fees = Object.freeze(["0.100", "0.300", "0.600"]);
export const modes = Object.freeze([
  "buy",
  "repeat",
  "altered",
  "late",
  "skip",
]);
export const margin = "0.100",
  ceiling = "0.300",
  budget = "0.500";
export const initial = Object.freeze({
  date: days[0],
  slot: 5,
  lag: 1,
  rate: 2,
  base: 0,
  fee: "0.300",
  mode: "buy",
});
const asset = { currency: "MOC", network: "simulation" };
const pad = (n) => String(n).padStart(2, "0");
const check = (ok, msg) => {
  if (!ok) throw RangeError(msg);
};
export const clock = (slot) => pad(slot + 8) + ":00";
const profit = parseMoc(margin);
const asText = (q) => String(q);
export function amount(x) {
  const n = BigInt(x);
  return (n < 0n ? "−" : n > 0n ? "+" : "") + formatMoc(n < 0n ? -n : n);
}
export function selection(query) {
  const p = new URLSearchParams(query);
  const match = (key, list) =>
    list.find((x) => String(x) === p.get(key)) ?? initial[key];
  const lag = match("lag", [1, 2, 3]);
  const slot = match(
    "slot",
    Array.from({ length: 14 - lag }, (_, i) => i),
  );
  return {
    date: match("date", days),
    slot,
    lag,
    rate: match("rate", [1, 2, 3]),
    base: match("base", [0, 1]),
    fee: match("fee", fees),
    mode: match("mode", modes),
  };
}
function valid(c) {
  check(
    [0, 1].includes(c.base) &&
      [1, 2, 3].includes(c.lag) &&
      [1, 2, 3].includes(c.rate) &&
      fees.includes(c.fee),
    "invalid_rules",
  );
  check(
    days.includes(c.date) &&
      Number.isInteger(c.slot) &&
      c.slot >= 0 &&
      c.slot + c.lag < records[c.date].length &&
      modes.includes(c.mode),
    "invalid_case",
  );
}
// A quote covers a summary of a single *completed* Melbourne hour.
export function packet(date, slot, pair) {
  check(
    days.includes(date) &&
      Number.isInteger(slot) &&
      slot >= 0 &&
      slot < 14 &&
      pick(pair) !== null,
    "invalid_pair",
  );
  return JSON.stringify({
    dataset: "melbourne-pedestrians-2025-02",
    schema: "cart-summary@1",
    date,
    hourBeginning: clock(slot),
    sites: ["bourke-street-mall", "princes-bridge"],
    passes: pair,
  });
}
const id = (c) => c.date.replaceAll("-", "") + "-" + pad(c.slot + 8);
export async function policy(c) {
  valid(c);
  const stamp = id(c),
    approved = packet(c.date, c.slot, records[c.date][c.slot]);
  return definePolicy({
    id: "cart-" + stamp,
    start: 0,
    end: 120,
    budget,
    jobs: [
      {
        id: "report",
        buyer: "cart-ai",
        seller: "counts-ai",
        item: "counts-" + stamp,
        limit: ceiling,
        priceCeiling: ceiling,
        evidence: {
          kind: "data",
          digest: await hashData(approved),
          validFrom: 0,
          validUntil: 60,
        },
      },
    ],
  });
}
// This buyer cannot inspect a later bin. The venue is committed before scoring.
export async function order(c) {
  const config = { ...c };
  const envelope = await policy(config);
  const { date, slot, base, mode, fee } = config;
  const pair = records[date][slot];
  const book = createBook(envelope),
    steps = [];
  const common = {
    job: "report",
    order: "cart-" + id(config),
    seller: "counts-ai",
  };
  function apply(input) {
    const result = book.submit({ ...common, ...input });
    const { held, spent, available } = book.snapshot();
    steps.push({
      at: input.at,
      action: input.type,
      code: result.code,
      held,
      spent,
      available,
      paid: result.paymentRecorded,
    });
    return result.code;
  }
  let advice = null,
    reason = mode === "skip" ? "skip" : "price",
    received = null;
  if (
    mode !== "skip" &&
    apply({
      type: "reserve",
      id: "quote",
      ...asset,
      buyer: "cart-ai",
      item: "counts-" + id(config),
      units: 1,
      unitPrice: fee,
      at: 0,
      expiresAt: 90,
    }) === "reserved"
  ) {
    const at = mode === "late" ? 60 : 5;
    const reply = mode === "altered" ? [pair[0] + 1, pair[1]] : pair;
    received = packet(date, slot, reply);
    reason = apply({
      type: "deliver",
      id: "report-arrived",
      at,
      digest: await hashData(received),
    });
    if (reason === "verified") {
      const charge = {
        type: "confirm",
        ...asset,
        amount: fee,
        at: at + 1,
        transaction: "sale-" + id(config),
      };
      check(apply({ ...charge, id: "bill" }) === "paid", "settlement_failed");
      if (mode === "repeat")
        check(
          apply({ ...charge, id: "bill-again", at: at + 2 }) === "duplicate",
          "repeat_not_ignored",
        );
      advice = pick(reply);
      reason = mode === "repeat" ? "duplicate" : "paid";
    } else {
      check(
        apply({ type: "decline", id: "decline", at: at + 1 }) === "declined",
        "release_failed",
      );
    }
  }
  const journal = book.exportLog(),
    verified = verify(envelope, journal),
    balances = book.snapshot();
  check(
    verified.ok &&
      balances.held === "0.000" &&
      verified.snapshot.spent === (advice === null ? "0.000" : fee),
    "receipt_mismatch",
  );
  return {
    date,
    slot,
    site: advice ?? base,
    advice,
    reason,
    received,
    price: balances.spent,
    steps,
    journal,
    envelope,
  };
}
function outcome(rows, c, site, price) {
  const scored = trial(rows, c.slot, c.lag, c.rate, site);
  check(scored !== null, "incomplete_bin");
  const units = scored.units,
    extra = units[site] - units[c.base];
  const gross = BigInt(extra) * profit;
  return {
    actual: [...scored.counts],
    units,
    extra,
    gross: asText(gross),
    net: asText(gross - parseMoc(price)),
  };
}
export async function replay(input) {
  const c = { ...input };
  const decision = await order(c);
  const outcomeData = outcome(
    records[c.date],
    c,
    decision.site,
    decision.price,
  );
  return { decision, score: outcomeData };
}
// All inputs to this rule have arrived by the time the buyer sees a quote.
// A completed day supplies both counts later even if the live summary was skipped.
function advantage(history) {
  check(Array.isArray(history) && history.length === 7, "needs_seven_days");
  return history.reduce((s, v) => s + BigInt(v), 0n);
}
export function gate(history) {
  return advantage(history) > 0n;
}
export function priorChoice(prior, slot, lag) {
  check(
    prior.length === 7 &&
      Number.isInteger(slot) &&
      slot >= 0 &&
      [1, 2, 3].includes(lag),
    "bad_history",
  );
  const total = [0, 0];
  for (const day of prior) {
    const pair = day[slot + lag];
    check(pick(pair) !== null, "incomplete_archive");
    total[0] += pair[0];
    total[1] += pair[1];
  }
  return pick(total);
}
// Days 1–7 seed hourly site estimates. On days 8–14 the model can measure
// the value of a paid choice over that free estimate. Only days 15–28 score
// all three policies. Each opportunity is a separate one-hour experiment.
export function audit(c, source = records) {
  valid(c);
  const payable = parseMoc(c.fee) <= parseMoc(ceiling);
  const fee = parseMoc(c.fee);
  let sum = 0n,
    wins = 0,
    losses = 0;
  let always = 0n,
    free = 0n,
    adaptive = 0n,
    bought = 0,
    compared = 0;
  const cases = [],
    history = Array.from({ length: 14 - c.lag }, () => []);
  const dates = days.map((date, no) => {
    const day = source[date];
    check(day?.length === 14, "missing_date");
    const start = no >= 7 ? days.slice(no - 7, no).map((d) => source[d]) : null;
    let dayNet = 0n,
      dayFree = 0n,
      daySmart = 0n,
      dayBuys = 0;
    const cells = history.map((prior, slot) => {
      const heldOut = no >= 14;
      // The gate and free site are fixed before reading today's source pair.
      const edge = heldOut && payable ? advantage(prior.slice(-7)) : null;
      const ask = edge !== null && edge > 0n;
      const freeSite = start ? priorChoice(start, slot, c.lag) : null;
      const proposal = pick(day[slot]);
      check(proposal !== null, "incomplete_source");
      const choice = payable ? proposal : c.base;
      const r = outcome(day, { ...c, slot }, choice, payable ? c.fee : "0.000");
      const gross = BigInt(r.gross),
        net = BigInt(r.net);
      const gratis =
        freeSite === null
          ? null
          : BigInt(r.units[freeSite] - r.units[c.base]) * profit;
      if (gratis !== null) prior.push(net - gratis);
      dayNet += net;
      wins += Number(net > 0n);
      losses += Number(net < 0n);
      if (heldOut) {
        always += net;
        free += gratis;
        adaptive += ask ? net : gratis;
        compared++;
        dayFree += gratis;
        daySmart += ask ? net : gratis;
        if (ask) {
          bought++;
          dayBuys++;
        }
      }
      const cell = {
        date,
        slot,
        net: String(net),
        gross: String(gross),
        site: choice,
        extra: r.extra,
        freeSite,
        free: gratis === null ? null : String(gratis),
        priorNetAdvantage: edge === null ? null : String(edge),
        ask: heldOut ? ask : null,
        adaptive: heldOut ? String(ask ? net : gratis) : null,
        payable,
      };
      cases.push(cell);
      return cell;
    });
    sum += dayNet;
    const score =
      no < 14
        ? null
        : {
            always: String(dayNet),
            free: String(dayFree),
            adaptive: String(daySmart),
            bought: dayBuys,
          };
    const cumulative =
      no < 14
        ? null
        : {
            always: String(always),
            free: String(free),
            adaptive: String(adaptive),
          };
    return { date, net: String(dayNet), score, cumulative, cells };
  });
  return {
    dates,
    cases,
    payable,
    wins,
    losses,
    ties: cases.length - wins - losses,
    net: String(sum),
    amountPaid: formatMoc(payable ? fee * BigInt(cases.length) : 0n),
    check: {
      total: compared,
      bought,
      always: String(always),
      free: String(free),
      adaptive: String(adaptive),
      saved: formatMoc(payable ? fee * BigInt(compared - bought) : 0n),
    },
  };
}
function decimal(n) {
  return n === null
    ? ""
    : (BigInt(n) < 0n ? "-" : "") +
        formatMoc(BigInt(n) < 0n ? -BigInt(n) : BigInt(n));
}
export function exportMonth(c) {
  const agg = audit(c);
  const lines = [
    "source_date,source_start_local,target_start_local,assumed_sales_percent,default_site,quote_moc,policy_result,chosen_site,extra_units,gross_moc,net_moc,free_site,free_net_moc,adaptive_rule,adaptive_net_moc,prior_seven_day_advantage_moc,adaptive_site",
  ];
  for (const row of agg.cases) {
    const decision = row.ask === null ? "warmup" : row.ask ? "buy" : "free";
    lines.push(
      [
        row.date,
        clock(row.slot),
        clock(row.slot + c.lag),
        c.rate,
        "AB"[c.base],
        c.fee,
        row.payable ? "paid" : "price",
        "AB"[row.site],
        row.extra,
        decimal(row.gross),
        decimal(row.net),
        row.freeSite === null ? "" : "AB"[row.freeSite],
        decimal(row.free),
        decision,
        decimal(row.adaptive),
        decimal(row.priorNetAdvantage),
        row.ask === null ? "" : "AB"[row.ask ? row.site : row.freeSite],
      ].join(","),
    );
  }
  return lines.join("\n") + "\n";
}
