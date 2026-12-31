// A local host talks to a second process over loopback. It pays no one.
// 402 is an offer in this fixture, not an implementation of a payment protocol.
import { fork } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { definePolicy, hashData, readRecord, verify } from "../index.js";
import { openBook } from "../sqlite.js";
import { policy, ai, robot, asset } from "./policy.js";
const catalog = { calendar: ai, power: robot };
export async function roundTrip({
  file = "as-listed",
  dock = "corrected",
  budget = "1.500",
  first = "calendar",
} = {}) {
  if (
    !["as-listed", "changed"].includes(file) ||
    !["partial", "disputed", "open", "corrected"].includes(dock) ||
    !Object.hasOwn(catalog, first)
  )
    throw new Error("unknown_fixture");
  const manifest = definePolicy(await policy(budget));
  const dir = await mkdtemp(join(tmpdir(), "moc-book-"));
  const path = join(dir, "book.db");
  const trace = [];
  let book, service;
  try {
    book = openBook(path, manifest, { create: true });
    service = fork(new URL("./supplier.js", import.meta.url), ["--child"], {
      execArgv: [],
      env: {},
      stdio: ["ignore", "ignore", "inherit", "ipc"],
    });
    const [port] = await once(service, "message", {
      signal: AbortSignal.timeout(10000),
    });
    if (!Number.isInteger(port) || port < 1 || port > 65535)
      throw Error("port");
    async function request(item, fixture) {
      const headers = fixture
        ? { "x-simulated-order": catalog[item].order, "x-fixture": fixture }
        : {};
      const r = await fetch("http://127.0.0.1:" + port + "/" + item, {
        headers,
        redirect: "error",
        signal: AbortSignal.timeout(4000),
      });
      if (r.status !== (fixture ? 200 : 402)) throw Error("unexpected_status");
      trace.push({ item, status: r.status });
      const value = new Uint8Array(await r.arrayBuffer());
      if (value.byteLength > 8192) throw Error("oversized_example");
      return value;
    }
    const decode = (raw) =>
      readRecord(new TextDecoder("utf-8", { fatal: true }).decode(raw));
    const submit = (c) => {
      const r = book.submit(c);
      trace.push({
        id: c.id,
        code: r.code,
        paymentRecorded: r.paymentRecorded,
        replayed: r.replayed,
      });
      return r;
    };
    const accepted = new Map();
    for (const [index, item] of [
      first,
      first === "power" ? "calendar" : "power",
    ].entries()) {
      const job = catalog[item],
        offer = decode(await request(item)),
        isFile = item === "calendar";
      if (offer.order !== job.order) throw Error("order");
      // Never take a job, buyer, deadline, clock or approval from the offer.
      const r = submit({
        job: job.job,
        id: "hold-" + item,
        type: "reserve",
        at: index,
        order: offer.order,
        seller: offer.seller,
        item: offer.item,
        unitPrice: offer.unitPrice,
        units: offer.units,
        currency: offer.currency,
        network: offer.network,
        buyer: isFile ? "planning-ai" : "robot",
        expiresAt: isFile ? 110 : 2100,
      });
      if (r.code === "reserved") accepted.set(item, index);
    }
    const settle = (item, at) => {
      const line = book.snapshot().jobs.find((r) => r.id === catalog[item].job);
      if (line.status !== "verified") return;
      const confirmation = {
        ...catalog[item],
        ...asset,
        type: "confirm",
        transaction: item + "-01",
        amount: line.due,
        at,
        id: "pay-" + item,
      };
      if (!submit(confirmation).paymentRecorded) throw Error("settlement");
      // Simulate a lost response. Recover a fresh ledger object, retry the
      // identical command, then retry the transaction with a different ID.
      book.close();
      book = null;
      book = openBook(path, manifest);
      if (
        submit(confirmation).paymentRecorded ||
        submit({ ...confirmation, id: "retry-" + item }).paymentRecorded
      )
        throw Error("duplicate_payment");
    };
    if (accepted.has("calendar")) {
      const actual = await request("calendar", file);
      const r = submit({
        ...ai,
        type: "deliver",
        digest: await hashData(actual),
        at: 4,
        id: "calendar-bytes",
      });
      if (r.code === "verified") settle("calendar", 5);
    }
    if (accepted.has("power")) {
      // The meter reports seconds since connection, not the ledger clock.
      const end = accepted.get("power") + 720;
      const report = decode(
        await request("power", dock === "corrected" ? "disputed" : dock),
      );
      const result = submit({
        ...robot,
        type: "meter",
        record: report,
        at: end,
        id: "reading",
      });
      if (dock === "corrected" && result.code === "bill_mismatch") {
        // Recover after the dispute. The original closed reading is retained.
        book.close();
        book = null;
        book = openBook(path, manifest);
        const fresh = decode(await request("power", "partial"));
        submit({
          ...robot,
          type: "meter",
          record: fresh,
          at: end + 1,
          id: "revision",
        });
      }
      settle("power", end + 2);
    }
    const log = book.exportLog(),
      check = verify(manifest, log);
    if (!check.ok) throw Error("replay");
    return { simulated: true, trace, snapshot: check.snapshot, log, manifest };
  } finally {
    try {
      book?.close();
    } finally {
      if (service?.connected) {
        const closed = once(service, "exit", {
          signal: AbortSignal.timeout(2500),
        });
        service.disconnect();
        try {
          await closed;
        } catch {
          service.kill();
        }
      }
      await rm(dir, { force: true, recursive: true });
    }
  }
}
if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  const args = process.argv.slice(2);
  const run = await roundTrip({
    file: args.includes("--changed") ? "changed" : "as-listed",
    dock: args.includes("--disconnect") ? "open" : "corrected",
    first: args.includes("--power-first") ? "power" : "calendar",
    budget: args.includes("--limited") ? "1.200" : "1.500",
  });
  console.log(
    args.includes("--log")
      ? run.log
      : JSON.stringify(
          args.includes("--policy")
            ? run.manifest
            : { simulated: true, trace: run.trace, snapshot: run.snapshot },
          null,
          2,
        ),
  );
}
