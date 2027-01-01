// Local protocol exercise, not a payment service. The three V2-shaped
// headers only contain test data. The simulation uses no account or key.
import { createServer } from "node:http";
import { once } from "node:events";
import assert from "node:assert/strict";
import { book, equalRecord, offer, invoice } from "../agent-gate.js";
import { sharedBudget, services } from "../agent-pool.js";
import { calendarState } from "../market-residents.js";
import { robotOutcomes } from "../agent-coverage.js";

const encode = (x) => Buffer.from(JSON.stringify(x)).toString("base64");
function decode(s) {
  if (typeof s !== "string" || !s || s.length > 4096)
    throw Error("Invalid header");
  const bytes = Buffer.from(s, "base64");
  if (bytes.toString("base64") !== s) throw Error("Non-canonical header");
  return JSON.parse(bytes.toString("utf8"));
}

const resources = [
  {
    service: "calendar",
    id: "2025-04-12",
    cost: 4,
    read: () => calendarState("2025-04-12"),
  },
  {
    service: "assay",
    id: "pulse-100-24",
    cost: 3,
    read: () => robotOutcomes(100, 24),
  },
];
const completed = new Map();
function handle(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json");
  const item = resources.find((x) => req.url === "/" + x.service + "/" + x.id);
  if (!item || req.method !== "GET") return res.writeHead(404).end("{}");
  const { service, id, cost } = item;
  const quote = offer(service, id, cost);
  const header = req.headers["payment-signature"];
  if (header === undefined)
    return res.writeHead(402, { "PAYMENT-REQUIRED": encode(quote) }).end("{}");
  try {
    const proposed = decode(header);
    const expected = {
      x402Version: 2,
      resource: quote.resource,
      accepted: quote.accepts[0],
      payload: { reference: service + "-" + id, simulation: true },
    };
    if (!equalRecord(expected, proposed)) return res.writeHead(400).end("{}");
    const entry = service + "/" + id;
    if (!completed.has(entry))
      completed.set(entry, {
        response: invoice(proposed),
        document: item.read(),
      });
    const { response, document } = completed.get(entry);
    return res
      .writeHead(200, { "PAYMENT-RESPONSE": encode(response) })
      .end(JSON.stringify(document));
  } catch {
    return res.writeHead(400).end("{}");
  }
}

const server = createServer(handle);
server.listen(0, "127.0.0.1");
try {
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port + "/";
  const request = (path, headers = {}) =>
    fetch(base + path, {
      headers,
      redirect: "error",
      signal: AbortSignal.timeout(4000),
    });
  for (const { service, id, cost, read } of resources) {
    const path = service + "/" + id;
    const response = await request(path);
    assert.equal(response.status, 402);
    const quote = decode(response.headers.get("PAYMENT-REQUIRED"));
    assert.deepEqual(await response.json(), {});
    const make = (cap) =>
      book({ service, jobs: [id], limit: cost, cap, end: 1 });
    const short = make(cost - 1);
    assert.equal(short.authorize(id, quote, 0).code, "cap");
    const gate = make(cost);
    const approval = gate.authorize(id, quote, 0);
    assert.equal(approval.code, "held");
    const changed = structuredClone(approval.payload);
    changed.accepted.amount = "0";
    for (const value of ["bad", encode(changed)]) {
      const bad = await request(path, { "PAYMENT-SIGNATURE": value });
      assert.equal(bad.status, 400);
      await bad.text();
    }
    const retries = await Promise.all(
      Array.from({ length: 6 }, async () => {
        const attempt = await request(path, {
          "PAYMENT-SIGNATURE": encode(approval.payload),
        });
        assert.equal(attempt.status, 200);
        assert.deepEqual(await attempt.json(), read());
        return gate.confirm(id, decode(attempt.headers.get("PAYMENT-RESPONSE")))
          .code;
      }),
    );
    assert.equal(retries.filter((k) => k === "settled").length, 1);
    assert.equal(retries.filter((k) => k === "duplicate").length, 5);
    assert.deepEqual(gate.totals(), { charged: cost, held: 0, available: 0 });
    console.log(
      service,
      "402 → 200 × 6, one simulated debit of",
      cost,
      "POINT",
    );
  }
  assert.equal(completed.size, resources.length);
  for (const limit of [6, 7]) {
    // Both prices arrive over actual loopback HTTP. Acquire the two reservations
    // in a chosen order before either asynchronous response can clear its hold.
    for (const ordered of [resources, [...resources].reverse()]) {
      completed.clear();
      const gate = sharedBudget(limit);
      const offers = await Promise.all(
        ordered.map(async ({ id, service, cost }) => {
          assert.deepEqual(services[service], { id, price: cost });
          const path = service + "/" + id;
          const result = await request(path);
          assert.equal(result.status, 402);
          const quoted = decode(result.headers.get("PAYMENT-REQUIRED"));
          await result.text();
          return { path, service, quoted };
        }),
      );
      const holds = offers.map(({ path, service, quoted }) => ({
        path,
        service,
        hold: gate.authorize(service, quoted),
      }));
      const allowed = holds.filter((x) => x.hold.payload);
      assert.equal(allowed.length, limit === 6 ? 1 : 2);
      const expected = limit === 6 ? ordered[0].cost : 7;
      assert.equal(gate.totals().held, expected);
      const results = await Promise.all(
        allowed.flatMap(({ service, path, hold }) =>
          Array.from({ length: 4 }, async () => {
            const response = await request(path, {
              "PAYMENT-SIGNATURE": encode(hold.payload),
            });
            assert.equal(response.status, 200);
            await response.json();
            return gate.confirm(
              service,
              decode(response.headers.get("PAYMENT-RESPONSE")),
            ).code;
          }),
        ),
      );
      assert.equal(
        results.filter((x) => x === "settled").length,
        allowed.length,
      );
      assert.equal(
        results.filter((x) => x === "duplicate").length,
        3 * allowed.length,
      );
      assert.deepEqual(gate.totals(), {
        held: 0,
        charged: expected,
        available: limit - expected,
      });
      assert.equal(completed.size, allowed.length);
    }
  }
  console.log(
    "Shared 6/7 POINT limits, both arrival orders and four concurrent attempts per task passed",
  );
} finally {
  server.close();
  server.closeAllConnections();
  await once(server, "close");
}
