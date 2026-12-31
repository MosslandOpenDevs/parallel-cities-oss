// Demonstration adapter for an ordered, fixed-price chain of services.
// The host validates the observations. A receipt covers the normalized
// completion statement. Neither component can attest to a physical delivery.
import {
  createBook,
  definePolicy,
  formatMoc,
  hashData,
  parseMoc,
  verify,
} from "../index.js";
const moc = { currency: "MOC", network: "simulation" };
function requireThat(ok) {
  if (!ok) throw new TypeError("bad_checkpoint_input");
}
const isoToken = (s) =>
  typeof s === "string" && /^[A-Za-z0-9._:-]{1,64}$/.test(s);
const tick = (n) => Number.isSafeInteger(n) && n >= 0 && !Object.is(n, -0);
const makeStamp = (project, n, seller, service) =>
  JSON.stringify([project, n, seller, service]);
/** Each release must match the next requested job. One journal per replay. */
export async function reconcileSteps({ project, owner, plan, end, completed }) {
  requireThat(
    tick(end) &&
      end > 0 &&
      Array.isArray(plan) &&
      plan.length > 0 &&
      plan.length <= 32 &&
      Array.isArray(completed) &&
      completed.length <= plan.length,
  );
  const terms = plan.map(({ seller, service, price }) => ({
    seller,
    service,
    price: formatMoc(parseMoc(price)),
  }));
  const proofs = completed.map(({ seller, service, price, at }) => ({
    seller,
    service,
    price: formatMoc(parseMoc(price)),
    at,
  }));
  const budget = terms.reduce((sum, row) => sum + parseMoc(row.price), 0n);
  const jobs = await Promise.all(
    terms.map(async ({ seller, service, price }, n) => ({
      id: "part-" + (n + 1),
      buyer: owner,
      seller,
      item: service,
      priceCeiling: price,
      limit: price,
      evidence: {
        kind: "data",
        digest: await hashData(makeStamp(project, n, seller, service)),
        validFrom: 0,
        validUntil: end,
      },
    })),
  );
  const policy = definePolicy({
    id: project,
    budget: formatMoc(budget),
    start: 0,
    end,
    jobs,
  });
  const book = createBook(policy);
  const identify = (n, seller) => ({
    job: jobs[n].id,
    seller,
    order: "request-" + n,
  });
  for (const [n, { seller, service, price }] of terms.entries()) {
    const ev = {
      ...moc,
      ...identify(n, seller),
      buyer: owner,
      item: service,
      id: "hold-" + n,
      type: "reserve",
      at: 0,
      expiresAt: end,
      units: 1,
      unitPrice: price,
    };
    requireThat(book.submit(ev).code === "reserved");
  }
  for (const [n, { at, seller, service, price }] of proofs.entries()) {
    requireThat(
      tick(at) &&
        at < end &&
        (!n || at >= proofs[n - 1].at) &&
        isoToken(seller) &&
        isoToken(service),
    );
    const envelope = { ...identify(n, seller), at };
    const proof = {
      ...envelope,
      type: "deliver",
      id: "proof-" + n,
      digest: await hashData(makeStamp(project, n, seller, service)),
    };
    requireThat(book.submit(proof).code === "verified");
    requireThat(
      book.submit({
        ...envelope,
        ...moc,
        type: "confirm",
        transaction: "ref-" + n,
        id: "pay-" + n,
        amount: price,
      }).paymentRecorded,
    );
  }
  const log = book.exportLog(),
    result = verify(policy, log);
  requireThat(result.ok);
  return { policy, log, snapshot: result.snapshot };
}

// Independent reference for a fixed three-robot fixture. The report's legs,
// totals, verification times and display statuses are deliberately ignored.
// Reconcile complete snapshots, never stream transfers from this example.
export function relaySteps(events, time) {
  requireThat(
    Number.isFinite(time) &&
      time >= 0 &&
      time <= 25 &&
      Array.isArray(events) &&
      events.length <= 32,
  );
  const route = ["R1", "R2", "R3", "D4"];
  const plan = ["0.120", "0.180", "0.150"].map((price, n) => ({
    seller: route[n],
    service: "PX-17-to-" + route[n + 1],
    price,
  }));
  const present = [new Map(), new Map(), new Map()],
    inconsistent = new Set();
  let prev = -1;
  for (const e of events) {
    requireThat(
      e &&
        [1, 2, 3].includes(e.leg) &&
        ["send", "receive"].includes(e.type) &&
        tick(e.logged) &&
        e.logged >= prev &&
        e.logged <= 25 &&
        tick(e.observed),
    );
    prev = e.logged;
    if (e.logged > time) continue;
    const i = e.leg - 1;
    if (
      e.from !== route[i] ||
      e.to !== route[i + 1] ||
      e.parcel !== "PX-17" ||
      e.logged < e.observed ||
      e.observed !== 7 * e.leg - (e.type === "send" ? 1 : 0)
    )
      inconsistent.add(i);
    if (!present[i].has(e.type)) present[i].set(e.type, e.logged);
  }
  const completed = [];
  let at = 0;
  for (const [i, row] of present.entries()) {
    if (
      inconsistent.has(i) ||
      row.size !== 2 ||
      row.get("send") > row.get("receive")
    )
      break;
    at = Math.max(at, row.get("receive"));
    completed.push({ ...plan[i], at });
  }
  return { project: "relay-PX-17", owner: "depot", plan, end: 26, completed };
}

// A separate, staged grant example. These are fixed roles in a synthetic
// exercise. Role labels alone do not identify a real reviewer.
export function grantSteps(events, day) {
  requireThat(
    tick(day) && day <= 12 && Array.isArray(events) && events.length <= 32,
  );
  const items = ["implementation", "reproduction", "maintenance"];
  const plan = ["400", "350", "250"].map((price, i) => ({
    seller: "maker",
    service: items[i],
    price,
  }));
  const reports = new Set(),
    artifacts = new Set(),
    completed = [];
  let pending = null,
    prev = 0;
  for (const e of events) {
    requireThat(e && tick(e.day) && e.day > prev && e.day <= 12);
    prev = e.day;
    const i = completed.length;
    if (e.day > day || e.stage !== i || i >= plan.length || !isoToken(e.id))
      continue;
    if (e.type === "report") {
      if (e.actor !== "maker" || pending || reports.has(e.id)) continue;
      reports.add(e.id);
      if (!isoToken(e.evidence) || artifacts.has(e.evidence)) continue;
      artifacts.add(e.evidence);
      pending = e.id;
    } else if (
      e.type === "review" &&
      e.actor === "reviewer" &&
      pending === e.id &&
      e.amount === Number(plan[i].price)
    ) {
      completed.push({ ...plan[i], at: e.day });
      pending = null;
    }
  }
  return {
    project: "shared-project",
    owner: "committee",
    plan,
    end: 13,
    completed,
  };
}
