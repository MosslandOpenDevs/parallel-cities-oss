// One simulated receipt per run. A civil time alone never reserves money.
// The local decision is resolved before a job reaches the spending SDK.
import { current, states } from "./clock-model.js";
import {
  createBook,
  definePolicy,
  hashData,
  verify,
  readRecord,
} from "./sdk/moc-spend/index.js";
const asset = { network: "simulation", currency: "MOC" };
const budget = "0.500";
const zero = "0.000";
const asBody = (r, event) => ({
  format: "parallel-cities/local-record@1",
  record: r.view,
  origin: r.city,
  destination: r.other,
  release: "2026f",
  utc: event.stamp + "Z",
  source: { zone: r.a.zone, local: event.left.wall, offset: event.left.offset },
  buyer: {
    zone: r.b.zone,
    local: event.right.wall,
    offset: event.right.offset,
  },
});
export function requestInfo(s) {
  const r = s.item;
  return {
    city: r.id,
    wall: r.stamp,
    source: r.a.zone,
    buyer: r.b.zone,
    instants: r.options.map((f) => f.stamp + "Z"),
    choice: s.booking?.id ?? null,
    selected: s.booking ? asBody(r, s.booking.event) : null,
  };
}
export function conflict(s) {
  const { item: r, booking: b } = s;
  if (!b) return null;
  if (r.kind === "fold") return r.options.find((f) => f.x !== b.event.x);
  if (r.kind === "gap") return r.slots.find((k) => k.id !== b.id).event;
  // In a unique hour, try another valid report exactly 60 minutes later.
  return r.at(b.event.x + 60);
}
export async function receipt(input = {}) {
  if (!states.includes(input.bill)) throw Error("case");
  const s = current(input),
    { booking: b, item: r, config: c } = s;
  const request = requestInfo(s);
  if (!b)
    return {
      request,
      ok: false,
      code: !s.solved
        ? "undecided"
        : r.kind === "gap"
          ? "absent"
          : r.kind === "fold"
            ? "offset"
            : "choose",
      snapshot: { held: zero, spent: zero, available: budget },
      steps: [],
    };
  const supplied = request.selected;
  const matching = await hashData(JSON.stringify(supplied));
  const job = "time-card",
    buyer = "reader-" + r.other,
    seller = "writer-" + r.city;
  const id = ["card", r.city, b.id].join("-");
  const policy = definePolicy({
    id,
    budget,
    start: 0,
    end: 300,
    jobs: [
      {
        id: job,
        seller,
        buyer,
        item: r.view,
        limit: r.price,
        priceCeiling: r.price,
        evidence: {
          kind: "data",
          digest: matching,
          validFrom: 1,
          validUntil: 180,
        },
      },
    ],
  });
  const book = createBook(policy),
    steps = [],
    packages = [];
  let paid = 0;
  function submit(type, body, code) {
    const cmd = {
      id: "try-" + steps.length,
      job,
      seller,
      order: id,
      type,
      at: 1 + steps.length,
      ...body,
    };
    const x = book.submit(cmd);
    if (x.code !== code) throw Error("command_" + x.code);
    paid += Number(x.paymentRecorded);
    steps.push({
      at: cmd.at,
      code: x.code,
      spent: x.spent,
      held: x.held,
      available: x.available,
    });
  }
  submit(
    "reserve",
    {
      buyer,
      item: r.view,
      ...asset,
      units: 1,
      unitPrice: r.price,
      expiresAt: 180,
    },
    "reserved",
  );
  if (["wrong", "fixed", "twice"].includes(c.bill)) {
    const wrong = asBody(r, conflict(s));
    packages.push(wrong);
    submit(
      "deliver",
      { digest: await hashData(JSON.stringify(wrong)) },
      "content",
    );
    // A confirmation cannot bypass missing or mismatched evidence.
    submit(
      "confirm",
      { ...asset, transaction: "early", amount: r.price },
      "unverified",
    );
  }
  if (["sent", "fixed", "twice", "retry"].includes(c.bill)) {
    packages.push(supplied);
    submit("deliver", { digest: matching }, "verified");
    const same = {
      ...asset,
      transaction: "simulated-" + r.city,
      amount: r.price,
    };
    submit("confirm", same, "paid");
    if (c.bill === "twice" || c.bill === "retry")
      submit("confirm", same, "duplicate");
  }
  const log = book.exportLog(),
    audit = verify(policy, log);
  if (!audit.ok) throw Error("check_log");
  const done = ["fixed", "twice", "sent", "retry"].includes(c.bill);
  const { snapshot } = audit;
  if (
    paid !== Number(done) ||
    snapshot.spent !== (done ? r.price : zero) ||
    snapshot.held !== (done ? zero : r.price)
  )
    throw Error("payment_count");
  const proof = {
    format: "parallel-cities/local-order@1",
    request,
    policy,
    log: JSON.parse(log),
    packages,
  };
  return {
    ok: true,
    request,
    policy,
    log,
    proof,
    steps,
    packages,
    snapshot,
    paid,
  };
}
export async function inspect(input, file) {
  if (!input || typeof file !== "string") return { ok: false, why: "input" };
  try {
    const ref = await receipt(input);
    if (!ref.ok) return { ok: false, why: "choice" };
    const parsed = readRecord(file);
    if (!verify(ref.policy, JSON.stringify(parsed.log)).ok)
      return { ok: false, why: "entries" };
    if (JSON.stringify(ref.proof) !== JSON.stringify(parsed))
      return { ok: false, why: "selection" };
    return { ok: true, snapshot: ref.snapshot, paid: ref.paid };
  } catch {
    return { ok: false, why: "record" };
  }
}
