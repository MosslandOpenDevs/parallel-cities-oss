import { grouped } from "../examples/groups.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fork } from "node:child_process";
import { once } from "node:events";
import { DatabaseSync } from "node:sqlite";
import {
  policy,
  quoteAi,
  quoteRobot,
  ai,
  asset,
  packet,
} from "../examples/policy.js";
import { hashData, restore } from "../index.js";
import { openBook } from "../sqlite.js";

async function race(path, actions, cap) {
  const clients = actions.map((name) => {
    const child = fork(
      new URL("./writer.js", import.meta.url),
      [path, name, cap],
      { silent: true, timeout: 12000, execArgv: [] },
    );
    const closed = once(child, "close");
    let err = "";
    child.stderr.on("data", (d) => {
      err += d.toString().slice(-650);
    });
    child.stdout.resume();
    const msg = () =>
      Promise.race([
        once(child, "message").then(([val]) => val),
        closed.then(() => {
          throw Error("Worker exited " + err);
        }),
      ]);
    return { child, closed, msg, ready: msg() };
  });
  try {
    for (const m of await Promise.all(clients.map((c) => c.ready)))
      assert.equal(m, "ready");
    const replies = clients.map((c) => c.msg());
    for (const c of clients) c.child.send("go");
    const result = await Promise.all(replies);
    for (const [code] of await Promise.all(clients.map((c) => c.closed)))
      assert.equal(code, 0);
    return result;
  } finally {
    for (const { child } of clients)
      if (child.exitCode === null && child.signalCode === null) child.kill();
    await Promise.allSettled(clients.map((c) => c.closed));
  }
}
function folder(t) {
  const dir = mkdtempSync(join(tmpdir(), "moc-spend-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, "demo.sqlite");
}
test("reopened checkpoint, separate processes, repeated settlement and a real file replay", async (t) => {
  const path = folder(t),
    cfg = await policy("1.500");
  let b = openBook(path, cfg, { create: true });
  b.submit(quoteAi);
  b.close();
  assert.throws(() => openBook(path, cfg, { create: true }));
  assert.throws(() => openBook(path, { ...cfg, budget: "7" }));
  const results = await race(
    path,
    ["quoteRobot", "quoteAi", "quoteAi", "quoteRobot"],
    "1.500",
  );
  assert.equal(results.filter((x) => x.replayed).length, 3);
  b = openBook(path, cfg);
  assert.equal(b.snapshot().held, "1.500");
  assert.equal(b.snapshot().revision, 2);
  b.close();
  for (const name of ["deliver", "confirm"]) {
    const set = await race(path, Array(5).fill(name), "1.500");
    assert.equal(set.filter((x) => x.replayed).length, 4);
  }
  b = openBook(path, cfg);
  try {
    const value = b.snapshot();
    assert.equal(value.spent, "0.300");
    assert.equal(value.held, "1.200");
    assert.equal(value.revision, 4);
    assert.deepEqual(restore(cfg, b.exportLog()).snapshot(), value);
  } finally {
    b.close();
  }
});
test("a real quote race cannot reserve more than the shared cap", async (t) => {
  const path = folder(t),
    cfg = await policy("1.200");
  openBook(path, cfg, { create: true }).close();
  const results = await race(path, ["quoteRobot", "quoteAi"], "1.200");
  assert.deepEqual(results.map((r) => r.code).sort(), ["budget", "reserved"]);
  const b = openBook(path, cfg);
  assert.ok(["0.300", "1.200"].includes(b.snapshot().held));
  b.close();
});
test("failed operation is atomic. Uncommitted writes, invalid checkpoints and history edits", async (t) => {
  const path = folder(t),
    cfg = await policy();
  let b = openBook(path, cfg, { create: true });
  b.submit(quoteAi);
  assert.throws(() => b.submit({ ...quoteAi, unitPrice: "0.301" }));
  const backup = b.exportLog();
  b.close();
  let db = new DatabaseSync(path);
  db.exec("BEGIN IMMEDIATE; UPDATE moc_book_v1 SET checkpoint='{}'");
  db.close();
  b = openBook(path, cfg);
  assert.equal(b.exportLog(), backup);
  b.close();
  db = new DatabaseSync(path);
  db.exec("UPDATE moc_book_v1 SET revision=4");
  db.close();
  assert.throws(() => openBook(path, cfg), /bad_revision/);
  db = new DatabaseSync(path);
  db.prepare("UPDATE moc_book_v1 SET revision=1,checkpoint=?").run(
    backup.replace('"reserved"', '"paid"'),
  );
  db.close();
  assert.throws(() => openBook(path, cfg), /different_replay/);
});
test("sibling workers cannot exceed a team limit even with enough unallocated funds", async (t) => {
  const path = folder(t),
    cfg = await grouped();
  openBook(path, cfg, { create: true }).close();
  const result = await race(
    path,
    ["quoteRobot", "quoteAi", "quoteRobot", "quoteAi"],
    "group",
  );
  assert.deepEqual(
    result
      .filter((r) => !r.replayed)
      .map((r) => r.code)
      .sort(),
    ["group_limit", "reserved"],
  );
  const b = openBook(path, cfg);
  try {
    const v = b.snapshot();
    assert.equal(v.groups[0].held, v.held);
    assert.equal(v.groups[0].spent, "0.000");
    assert.equal(v.revision, 2);
    assert.deepEqual(restore(cfg, b.exportLog()).snapshot(), v);
  } finally {
    b.close();
  }
  assert.throws(
    () =>
      openBook(path, {
        ...cfg,
        groups: cfg.groups.map((g) =>
          g.parent === null ? { ...g, limit: "1.500" } : g,
        ),
      }),
    /policy_mismatch/,
  );
});
