import {
  fair,
  jobList,
  money,
  parts,
  gridLimit,
  price,
  count,
} from "./moc-fair-model.js";
import {
  hashData,
  createBook,
  definePolicy,
  readRecord,
  verify,
} from "./sdk/moc-spend/index.js";
const asset = { network: "simulation", currency: "MOC" };
const digest = (v) => hashData(JSON.stringify(v));
function assert(v, label) {
  if (!v) throw Error("fair_" + label);
}
const branch = (t) => (t.part === "power" ? "equipment" : "content");
async function authorise(s, tasks) {
  const jobs = [];
  for (const t of tasks) {
    const evidence =
      t.part === "power"
        ? { kind: "meter", maxWh: gridLimit, maxWatts: gridLimit, maxGap: 3600 }
        : {
            kind: "data",
            digest: await digest(t.file),
            validFrom: 0,
            validUntil: 3700,
          };
    jobs.push({
      id: t.id,
      buyer: t.buyer,
      seller: t.seller,
      item: t.item,
      priceCeiling: money(t.rate),
      limit: money(t.units * t.rate),
      evidence,
    });
  }
  const { city, limit, date, start, set, card, wh } = s.config;
  const id = ["fair", city, date, start, limit, set, card, wh].join("-");
  const groups = [
    { id: "exhibition", parent: null, limit: money(limit), jobs: [] },
  ];
  for (const k of ["content", "equipment"]) {
    const nodes = tasks.filter((v) => branch(v) === k);
    if (nodes.length)
      groups.push({
        id: k,
        parent: "exhibition",
        limit: money(Math.min(limit, 600)),
        jobs: nodes.map((t) => t.id),
      });
  }
  return definePolicy({
    id,
    budget: money(limit),
    start: 0,
    end: 3800,
    jobs,
    groups,
  });
}
const invalid = (s, t) =>
  s.review.includes(t.part) &&
  (t.part !== "photo" || t.id === "print-" + s.bid.photo.id.at(-1));
function detail(s) {
  const { f, sun } = s;
  return {
    event: f.city,
    archive: f.record,
    slot: f.selected.choice,
    host: f.host,
    local: sun.view.stamps[0],
    date: sun.view.actual.date,
    sunWhPerM2: sun.view.actual.sunlight[0],
    outputWh: sun.source,
    aim: f.aim,
  };
}
export async function runBook(input) {
  const s = fair(input);
  const { config: c, bid } = s;
  const step = c.step;
  if (step === "draft" || !bid.allowed)
    return { ok: false, reason: bid.issue || "draft" };
  const tasks = jobList(s);
  const policy = await authorise(s, tasks);
  const book = createBook(policy);
  const trail = [],
    copies = [];
  const executed = new Set();
  const occupied = new Set(tasks.map((t) => t.id));
  const blocked = new Set();
  let tick = 1;
  function doIt(t, type, params, expect) {
    const a = {
      type,
      id: "e-" + (trail.length + 1),
      at: tick++,
      job: t.id,
      seller: t.seller,
      order: "cart-" + t.id,
      ...params,
    };
    const r = book.submit(a);
    assert(r.code === expect, t.id + "_" + type + "_" + r.code);
    if (r.code === "paid") {
      executed.add(t.id);
      occupied.delete(t.id);
      blocked.delete(t.id);
    }
    if (r.code === "content" || r.code === "bill_mismatch") blocked.add(t.id);
    trail.push({
      id: a.id,
      at: a.at,
      job: t.id,
      part: t.part,
      code: r.code,
      held: r.held,
      spent: r.spent,
      available: r.available,
    });
  }
  // Keep simultaneous commitments against one budget before paying anyone.
  for (const t of tasks) {
    doIt(
      t,
      "reserve",
      {
        ...asset,
        buyer: t.buyer,
        item: t.item,
        units: t.units,
        unitPrice: money(t.rate),
        expiresAt: 3750,
      },
      "reserved",
    );
  }
  function confirm(t, expect) {
    const amount = money(t.part === "power" ? bid.received * price : t.rate);
    doIt(
      t,
      "confirm",
      { ...asset, transaction: "sim-" + t.id, amount },
      expect,
    );
  }
  async function submit(t, bad) {
    const file = bad ? t.wrong : t.file;
    copies.push({ job: t.id, record: file });
    if (t.part === "power")
      doIt(t, "meter", { record: file }, bad ? "bill_mismatch" : "verified");
    else
      doIt(
        t,
        "deliver",
        { digest: await digest(file) },
        bad ? "content" : "verified",
      );
    confirm(t, bad ? "unverified" : "paid");
  }
  if (step !== "held") {
    tick = 3610;
    for (const t of tasks) await submit(t, invalid(s, t));
    // A receipt describes the resulting set of corrections. Apply them in
    // stable job order so opening a shared URL reproduces the same log.
    for (const t of tasks)
      if (invalid(s, t) && c.fixed & (1 << parts.indexOf(t.part)))
        await submit(t, false);
    if (step === "replay") for (const t of tasks) confirm(t, "duplicate");
  }
  const log = book.exportLog(),
    check = verify(policy, log);
  assert(check.ok, "replay");
  const totals = check.snapshot;
  const pay = tasks.reduce(
    (v, t) =>
      v +
      (executed.has(t.id)
        ? (t.part === "power" ? bid.received : t.units) * t.rate
        : 0),
    0,
  );
  const hold = tasks.reduce(
    (v, t) => v + (occupied.has(t.id) ? t.units * t.rate : 0),
    0,
  );
  for (const [k, n] of Object.entries({
    spent: pay,
    held: hold,
    available: c.limit - pay - hold,
  })) {
    assert(totals[k] === money(n), "total_" + k);
  }
  const shots = s.f.terrain;
  let mask = shots.masks[0];
  for (const n of bid.photo.keys)
    if (executed.has("print-" + shots.cameras[n].name)) mask |= shots.masks[n];
  const complete = [
    count(mask) >= s.f.aim,
    executed.has("record"),
    s.sun.free + (executed.has("charge") ? bid.received : 0) >= 300,
  ];
  const status = parts.map((id, i) =>
    tasks.some((t) => t.part === id && blocked.has(t.id))
      ? "mismatch"
      : complete[i]
        ? "ready"
        : tasks.some((t) => t.part === id && occupied.has(t.id))
          ? "held"
          : tasks.some((t) => t.part === id && executed.has(t.id))
            ? "partial"
            : "off",
  );
  const score = complete.filter(Boolean).length;
  const proof = {
    schema: "parallel-cities/exhibition@1",
    ...detail(s),
    plan: s.plan,
    phase: step,
    fault: c.fault,
    fixed: c.fixed,
    policy,
    records: copies,
    log: JSON.parse(log),
    mask,
    complete,
  };
  return {
    ok: true,
    totals,
    pay,
    hold,
    events: trail,
    copies,
    paid: [...executed],
    blocked: [...blocked],
    mask,
    complete,
    status,
    score,
    proof,
  };
}
export async function matchFile(input, text) {
  if (typeof text !== "string" || text.length > 490000) return false;
  try {
    const fresh = await runBook(input);
    if (!fresh.ok) return false;
    const other = readRecord(text);
    return (
      verify(fresh.proof.policy, JSON.stringify(other.log)).ok &&
      JSON.stringify(other) === JSON.stringify(fresh.proof)
    );
  } catch {
    return false;
  }
}
