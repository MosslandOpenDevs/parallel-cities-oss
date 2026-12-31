// Separate process for the loopback example. The two fixed services offer
// examples only. They have no access to the buyer's ledger or any wallet.
import { createServer } from "node:http";
import { packet, meter } from "./policy.js";

export function runSupplier() {
  const offers = {
    "/calendar": {
      seller: "events-ai",
      item: "calendar",
      units: 1,
      unitPrice: "0.300",
      order: "order-a",
    },
    "/power": {
      seller: "dock-07",
      item: "power",
      units: 300,
      unitPrice: "0.004",
      order: "order-r",
    },
  };
  const server = createServer((request, response) => {
    const send = (status, value) => {
      response.writeHead(status, {
        "Cache-Control": "no-store",
        "Content-Type": "application/json",
      });
      response.end(typeof value === "string" ? value : JSON.stringify(value));
    };
    const route = request.url;
    if (request.method !== "GET" || !Object.hasOwn(offers, route))
      return send(404, { error: "unknown_fixture" });
    const offer = offers[route];
    if (request.headers["x-simulated-order"] !== offer.order)
      return send(402, { ...offer, currency: "MOC", network: "simulation" });
    const test = request.headers["x-fixture"];
    if (route === "/calendar")
      return send(
        200,
        test === "changed"
          ? packet.replace('"arena":true', '"arena":false')
          : packet,
      );
    const receipt = meter(120);
    if (test === "disputed") receipt.claimedWh = 300;
    if (test === "open") {
      receipt.claimedWh = null;
      receipt.closed = false;
    }
    send(200, receipt);
  });
  server.listen(0, "127.0.0.1", () => process.send?.(server.address().port));
  process.once("disconnect", () => {
    server.close();
    server.closeAllConnections();
  });
}
if (process.argv[2] === "--child" && process.send) runSupplier();
