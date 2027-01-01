import {
  createBook,
  definePolicy,
  hashData,
  inspectRefresh,
  verify,
  formatMoc,
  parseMoc,
} from "./sdk/moc-spend/index.js";
import { getStudy } from "./moc-model.js";

export const offsets = [14, 7, 3, 1];
export const price = "0.300";
export const amount = (n) => formatMoc(parseMoc(price) * BigInt(n));
const iso = (at) => new Date(at).toISOString().slice(0, 10);
export function series(day) {
  let previous;
  return offsets.map((lead, i) => {
    const cutoff = iso(Date.parse(day.date) - lead * 86400000);
    // Each check uses only listings registered by the end of that day.
    const flags = day.listings.map((group) => group.some((d) => d <= cutoff));
    const payload = JSON.stringify({
      date: day.date,
      baseball: flags[0],
      arena: flags[1],
    });
    const changed = previous !== payload;
    previous = payload;
    return { lead, cutoff, flags, payload, changed, index: i };
  });
}
export const days = [2024, 2025]
  .flatMap((year) => getStudy(year).days)
  .map((day) => {
    const checks = series(day);
    return {
      date: day.date,
      checks,
      versions: checks.filter((x) => x.changed).length,
    };
  });
export const summary = {
  queries: days.length * offsets.length,
  versions: days.reduce((n, d) => n + d.versions, 0),
  unchanged: days.filter((d) => d.versions === 1).length,
  triple: days.filter((d) => d.versions === 3).length,
};
export async function replayVersions(date, mode = "changes", limit = 4) {
  const day = days.find((x) => x.date === date);
  if (
    !day ||
    !["changes", "each"].includes(mode) ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 4
  )
    throw RangeError("unknown_check");
  // This historical replay precomputes a trusted digest per query window. No
  // future version or passenger count is consulted when choosing an action.
  const slots = day.checks.slice(0, limit);
  const jobs = await Promise.all(
    slots.map(async (row) => ({
      id: "lookup-" + row.lead,
      buyer: "stand-ai",
      seller: "schedule-ai",
      item: "jamsil-" + date,
      limit: price,
      priceCeiling: price,
      evidence: {
        kind: "data",
        digest: await hashData(row.payload),
        validFrom: row.index * 10,
        validUntil: 40,
      },
    })),
  );
  const policy = definePolicy({
    id: "calendar-" + date + "-" + mode,
    start: 0,
    end: 40,
    budget: amount(4),
    jobs,
  });
  const book = createBook(policy),
    copies = new Map(),
    rows = [];
  for (const [i, job] of jobs.entries()) {
    const at = i * 10,
      row = slots[i],
      identity = { job: job.id, order: "request-" + i, seller: job.seller };
    const advice = inspectRefresh(policy, book.exportLog(), {
      at,
      job: job.id,
    });
    const reuse = mode === "changes" && advice.action === "reuse";
    if (advice.action === "review") throw Error("review_required");
    if (reuse) {
      const original = copies.get(advice.source);
      if (!original || (await hashData(original)) !== job.evidence.digest)
        throw Error("missing_copy");
    } else {
      const sim = { currency: "MOC", network: "simulation" };
      const expect = (event, code) => {
        const verdict = book.submit({ ...identity, ...event });
        if (verdict.code !== code) throw Error(verdict.code);
      };
      expect(
        {
          ...sim,
          at,
          type: "reserve",
          buyer: job.buyer,
          item: job.item,
          id: "offer-" + i,
          units: 1,
          unitPrice: price,
          expiresAt: at + 8,
        },
        "reserved",
      );
      expect(
        {
          type: "deliver",
          at: at + 1,
          id: "response-" + i,
          digest: await hashData(row.payload),
        },
        "verified",
      );
      expect(
        {
          ...sim,
          at: at + 2,
          type: "confirm",
          transaction: "bill-" + i,
          amount: price,
          id: "payment-" + i,
        },
        "paid",
      );
      copies.set(job.id, row.payload);
    }
    rows.push({ ...row, advice, reuse, spent: book.snapshot().spent });
  }
  const log = book.exportLog(),
    snapshot = book.snapshot();
  if (!verify(policy, log).ok) throw Error("replay_failed");
  return { policy, log, snapshot, rows };
}
