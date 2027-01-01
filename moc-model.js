import {
  createBook,
  definePolicy,
  hashData,
  formatMoc,
  parseMoc,
  readRecord,
  verify,
} from "./sdk/moc-spend/index.js";
import { study } from "./signal-model.js";
import { calendarState } from "./market-residents.js";

export const variants = Object.freeze({
  data: ["complete", "tamper", "stale", "retry", "refund", "limit"],
  robot: ["complete", "partial", "mismatch", "offline", "retry", "corrected"],
  pool: ["robotFirst", "dataFirst", "both", "cancel"],
});
export const featured = "2025-11-22";
const studies = new Map();
export function getStudy(year) {
  if (year !== 2024 && year !== 2025) throw RangeError("year");
  if (!studies.has(year)) studies.set(year, study(year, 7));
  return studies.get(year);
}
export function selectDay(iso) {
  const y = typeof iso === "string" && iso.startsWith("2024-") ? 2024 : 2025;
  return (
    getStudy(y).days.find((x) => x.date === iso) ??
    getStudy(2025).days.find((x) => x.date === featured)
  );
}
export function makeMeter(name) {
  if (!variants.robot.includes(name)) throw Error("unknown_meter_case");
  const complete = name === "complete" || name === "retry";
  const end = complete ? 5 : 2;
  return {
    format: "mossland/charge-meter@1",
    station: "dock-07",
    job: "delivery-01",
    samples: Array.from({ length: end + 1 }, (_, i) => [360 * i, 60 * i]),
    claimedWh:
      name === "offline"
        ? null
        : complete || name === "mismatch" || name === "corrected"
          ? 300
          : 120,
    closed: name !== "offline",
  };
}
export function matchMeter(text) {
  try {
    if (typeof text !== "string" || text.length > 8192) return null;
    const fields = readRecord(text);
    // This display recognizes exactly the four traces in the companion lab.
    // Generic records can be checked programmatically via the SDK.
    const norm = (v) =>
      Array.isArray(v)
        ? v.map(norm)
        : v && typeof v === "object"
          ? Object.fromEntries(
              Object.keys(v)
                .sort()
                .map((k) => [k, norm(v[k])]),
            )
          : v;
    return (
      ["complete", "partial", "mismatch", "offline"].find(
        (key) =>
          JSON.stringify(norm(makeMeter(key))) === JSON.stringify(norm(fields)),
      ) ?? null
    );
  } catch {
    return null;
  }
}

const currency = { currency: "MOC", network: "simulation" };
const charge = { job: "delivery-01", order: "dock-session", seller: "dock-07" };
const info = { job: "plan-01", order: "data-order", seller: "events-ai" };
const reserve = (type, at) =>
  type === "data"
    ? {
        ...info,
        ...currency,
        type: "reserve",
        id: "data-request",
        at,
        expiresAt: 120,
        buyer: "route-ai",
        item: "calendar",
        unitPrice: "0.300",
        units: 1,
      }
    : {
        ...charge,
        ...currency,
        type: "reserve",
        id: "power-request",
        at,
        expiresAt: 2100,
        buyer: "courier",
        item: "electricity",
        unitPrice: "0.004",
        units: 300,
      };
function confirm(data, at, amount, id = "confirm") {
  const k = data ? "data" : "power";
  return {
    ...(data ? info : charge),
    ...currency,
    id: k + "-" + id,
    at,
    type: "confirm",
    transaction: "receipt-" + k,
    amount,
  };
}
const decline = (at) => ({
  ...charge,
  id: "provider-decline",
  at,
  type: "decline",
});

export async function scenario(
  scene = "data",
  choice = variants[scene]?.[0],
  date = featured,
) {
  if (!Object.hasOwn(variants, scene) || !variants[scene].includes(choice))
    throw Error("unknown_scene");
  const day = selectDay(date),
    [baseball, arena] = calendarState(day.date);
  const bytes = JSON.stringify({
    format: "seoul/calendar@1",
    date: day.date,
    baseball,
    arena,
  });
  const expected = await hashData(bytes);
  const got =
    choice === "tamper"
      ? await hashData(JSON.stringify({ ...JSON.parse(bytes), arena: !arena }))
      : expected;
  const cap =
    choice === "limit"
      ? "0.200"
      : scene === "pool" && choice !== "both"
        ? "1.200"
        : "1.500";
  const dataJob = {
    id: info.job,
    buyer: "route-ai",
    seller: info.seller,
    item: "calendar",
    priceCeiling: "0.300",
    limit: "0.300",
    evidence: { kind: "data", digest: expected, validFrom: 0, validUntil: 60 },
  };
  const meterJob = {
    id: charge.job,
    buyer: "courier",
    seller: charge.seller,
    item: "electricity",
    priceCeiling: "0.004",
    limit: "1.200",
    evidence: { kind: "meter", maxWh: 300, maxWatts: 600, maxGap: 360 },
  };
  const jobs =
    scene === "data"
      ? [dataJob]
      : scene === "robot"
        ? [meterJob]
        : [dataJob, meterJob];
  const policy = definePolicy({
    id: "moc-" + scene + (scene === "robot" ? "" : "-" + day.date),
    budget: cap,
    start: 0,
    end: 2400,
    jobs,
  });
  const book = createBook(policy);
  const history = [];
  function step(...inputs) {
    const events = inputs.map((command) => ({
      command,
      result: book.submit(command),
    }));
    history.push({ events, balance: book.snapshot() });
  }
  const deliver = (at) => ({
    ...info,
    id: "received",
    type: "deliver",
    at,
    digest: got,
  });
  const evidence = (record, at, id = "meter") => ({
    ...charge,
    type: "meter",
    id,
    record,
    at,
  });
  let meter = null;
  step();
  if (scene === "data") {
    step(reserve("data", 0));
    const allowed = history[1].events[0].result.accepted;
    if (allowed) step(deliver(choice === "stale" ? 60 : 4));
    else step();
    const ok = history[2].events[0]?.result.code === "verified";
    if (ok) step(confirm(true, 5, "0.300"));
    else step();
    if (choice === "retry") step(confirm(true, 6, "0.300", "duplicate"));
    else if (choice === "refund")
      step({
        ...info,
        ...currency,
        type: "refund",
        id: "refund",
        at: 7,
        transaction: "receipt-data",
        credit: "credit-data",
        amount: "0.300",
      });
    else step();
  } else if (scene === "robot") {
    meter = makeMeter(choice);
    const at = meter.samples.at(-1)[0];
    step(reserve("robot", 0));
    step(evidence(meter, at));
    if (choice === "corrected") {
      step(evidence(makeMeter("partial"), at + 1, "correction"));
      step(confirm(false, at + 2, formatMoc(120n * parseMoc("0.004"))));
    } else {
      if (history[2].events[0].result.code === "verified")
        step(
          confirm(
            false,
            at + 1,
            formatMoc(BigInt(meter.claimedWh) * parseMoc("0.004")),
          ),
        );
      else step();
      if (choice === "retry")
        step(confirm(false, at + 2, "1.200", "duplicate"));
      else step();
    }
  } else {
    const dataFirst = choice === "dataFirst";
    step(reserve(dataFirst ? "data" : "robot", 0));
    step(reserve(dataFirst ? "robot" : "data", 1));
    const enough = choice === "both";
    if (choice === "cancel") {
      step(decline(2), { ...reserve("data", 3), id: "data-retry" });
      step(deliver(4), confirm(true, 5, "0.300"));
    } else {
      if (!dataFirst) meter = makeMeter("complete");
      step(
        ...(dataFirst || enough ? [deliver(4)] : []),
        ...(!dataFirst ? [evidence(meter, 1800)] : []),
      );
      step(
        ...(dataFirst || enough ? [confirm(true, 1801, "0.300")] : []),
        ...(!dataFirst ? [confirm(false, 1801, "1.200")] : []),
      );
    }
  }
  const log = book.exportLog();
  if (history.length !== 5 || !verify(policy, log).ok)
    throw Error("replay_mismatch");
  return {
    scene,
    choice,
    day,
    bytes,
    expected,
    got,
    meter,
    history,
    policy,
    log,
  };
}

export function inspectReceipt(plan, text) {
  const verdict = verify(plan.policy, text);
  if (!verdict.ok) return "unknown";
  return JSON.stringify(readRecord(text)) === plan.log ? "match" : "different";
}
export function meterState(plan, progress) {
  const meter = plan.meter;
  if (!meter) return null;
  const [duration, max] = meter.samples.at(-1);
  const value = Math.min(
    1,
    Math.max(0, progress - (plan.scene === "pool" ? 2 : 1)),
  );
  const wh = Math.round(max * value),
    charge = 180 + 0.9 * wh;
  const amended = plan.choice === "corrected" && progress >= 3;
  return {
    duration,
    seconds: Math.round(value * duration),
    wh,
    stored: Math.round(charge * 10) / 10,
    percent: Math.round(charge) / 10,
    loss: Math.round(0.1 * wh * 10) / 10,
    reading: amended ? 120 : meter.claimedWh,
    closed: meter.closed && value >= 1,
  };
}
