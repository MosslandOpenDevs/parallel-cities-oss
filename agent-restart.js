// One demo job, two fixed quotes. Receipt matching identifies a reproducible
// example, not the sender. No private input or signing key is required.
import { offer, invoice, equalRecord } from "./agent-gate.js";
import { sharedBudget, services } from "./agent-pool.js";

// SHA-256 of JSON.stringify(record) for seven exports of g1-review-v1.
// Pin both the expected content and verdict. An embedded checksum alone
// could also describe a different run, an archive or a different policy.
const jobDigests = Object.freeze({
  clean: "db12dbcf6aab6fbcb22ed227a9adad60063723fafe71b003fa99e8354dae1286",
  load: "9ef33317a10e112d0ac63b0c3aeb71c67735c31af24625b2354f52e9f9433069",
  outcome: "51fff15324c64525b12d062fc7e5506ad42952375b0a3ecdf9198bc4ebd9c2fa",
  phase: "3e034ad7d6c754129dd38f55fbe7930279364e7066479b840304559f71e2c1cc",
  unit: "aa8317096224ec33dcaceaec579dc6b526678e202de1c1425dbfbb30eb343bfb",
  version: "ed71c3df24722d017b601b56b55182973c1ed9ef29dfd8ba3caf0cee8c417342",
  missing: "93fb601e2093be99562c984e07d2b8d425691669c7a7e64a07ad99c5f94ff2e0",
});
export const restartFormat = "parallel-cities/restart@1";
export const restartLimit = 16384;
export const restartCases = Object.freeze(["pending", "pass", "decline"]);

function decode(text) {
  if (
    typeof text !== "string" ||
    text.length > restartLimit ||
    new TextEncoder().encode(text).length > restartLimit
  )
    throw Error("File size");
  const doc = JSON.parse(text);
  // Preserve whitespace inside strings and reject duplicate object keys,
  // rounded numbers and alternative escape sequences in this compact format.
  const min = text.replace(/"(?:[^"\\]|\\.)*"|[ \r\n\t]+/g, (token) =>
    token[0] === '"' ? token : "",
  );
  if (JSON.stringify(doc) !== min) throw Error("Noncanonical JSON");
  return doc;
}
export async function readJob(text) {
  try {
    const doc = decode(text),
      record = doc.record;
    const s = record.scenario;
    if (
      typeof s !== "string" ||
      !Object.hasOwn(jobDigests, s) ||
      doc.sha256 !== jobDigests[s] ||
      !equalRecord(doc, { record, sha256: doc.sha256 }) ||
      record.schema !== "g1-review-v1" ||
      record.mode !== "job" ||
      record.approved !== (s === "clean") ||
      record.points !== (s === "clean" ? 100 : 0)
    )
      return null;
    const data = new TextEncoder().encode(JSON.stringify(record));
    const hash = Array.from(
      new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", data)),
      (v) => v.toString(16).padStart(2, "0"),
    ).join("");
    return hash === jobDigests[s]
      ? { scenario: s, verdict: s === "clean" ? "pass" : "pending" }
      : null;
  } catch {
    return null;
  }
}

// The two requests immediately after the restart may arrive in either order.
// Only a separate decline from the simulated provider can unlock a hold.
const routeA = [
  "reserve",
  "retry",
  "calendar",
  "answer",
  "again",
  "pay",
  "repeat",
];
const routeB = [
  "reserve",
  "calendar",
  "retry",
  "answer",
  "again",
  "pay",
  "repeat",
];
export function restartPrefix(cap, verdict, actions) {
  if (
    ![6, 7].includes(cap) ||
    !restartCases.includes(verdict) ||
    !Array.isArray(actions) ||
    actions.length > routeA.length ||
    ![routeA, routeB].some((shape) =>
      equalRecord(actions, shape.slice(0, actions.length)),
    )
  )
    throw Error("Invalid sequence");
  const pool = sharedBudget(cap),
    accepted = new Map();
  function ask(name) {
    const item = services[name];
    const response = pool.authorize(name, offer(name, item.id, item.price));
    if (response.payload) accepted.set(name, response.payload);
  }
  const answer = () =>
    pool.confirm(
      "assay",
      verdict === "pending"
        ? null
        : invoice(accepted.get("assay"), verdict === "pass"),
    );
  const events = [];
  for (const action of actions) {
    if (action === "reserve" || action === "retry") ask("assay");
    else if (action === "calendar" || action === "again") ask("calendar");
    else if (action === "pay") {
      if (accepted.has("calendar"))
        pool.confirm("calendar", invoice(accepted.get("calendar")));
      else {
        events.push({
          action,
          service: "calendar",
          code: "skipped",
          ...pool.totals(),
        });
        continue;
      }
    } else answer();
    const event = pool.events().at(-1);
    events.push({ action, ...event });
  }
  return {
    format: restartFormat,
    cap,
    verdict,
    events,
    summary: pool.totals(),
  };
}
export function restartTrace(
  cap = 6,
  verdict = "pending",
  calendarFirst = false,
) {
  if (typeof calendarFirst !== "boolean") throw Error("Invalid order");
  return restartPrefix(cap, verdict, calendarFirst ? routeB : routeA);
}
export function checkRestart(text) {
  try {
    const doc = decode(text);
    const expected = restartTrace(
      doc.cap,
      doc.verdict,
      doc.events[1].action === "calendar",
    );
    return equalRecord(doc, expected) ? expected : null;
  } catch {
    return null;
  }
}
