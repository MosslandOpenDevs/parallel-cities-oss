// Local, disposable concurrency exercise. Node >=22.13 with built-in SQLite.
// Only the parent creates or removes the temporary directory. No wallet or HTTP.
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync, statSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fork } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { once } from "node:events";
import assert from "node:assert/strict";
import {
  restartPrefix,
  restartLimit,
  readJob,
  restartCases,
  checkRestart,
} from "../agent-restart.js";

const entry = fileURLToPath(import.meta.url);
function connect(path) {
  const db = new DatabaseSync(path);
  db.exec("PRAGMA busy_timeout=7000; PRAGMA synchronous=FULL;");
  return db;
}
function load(db) {
  const entries = db
    .prepare("SELECT seq, operation, snapshot FROM entries ORDER BY seq")
    .all();
  const policy = db
    .prepare("SELECT cap, answer FROM settings WHERE id=1")
    .get();
  const actions = entries.map((row) => row.operation);
  if (!policy || (policy.answer !== null) !== actions.includes("answer"))
    throw Error("Broken checkpoint");
  const run = restartPrefix(policy.cap, policy.answer ?? "pending", actions);
  entries.forEach(({ seq, snapshot }, i) => {
    if (seq !== i + 1 || snapshot !== JSON.stringify(run.events[i]))
      throw Error("Checkpoint does not match replay");
  });
  return run;
}
function append(db, action, reply = null, interrupt = null) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const prior = load(db);
    if ((action === "answer") !== (reply !== null))
      throw Error("Missing or unexpected answer");
    const run = restartPrefix(prior.cap, reply ?? prior.verdict, [
      ...prior.events.map((e) => e.action),
      action,
    ]);
    if (reply !== null)
      db.prepare("UPDATE settings SET answer=? WHERE id=1").run(reply);
    db.prepare("INSERT INTO entries(operation,snapshot) VALUES(?,?)").run(
      action,
      JSON.stringify(run.events.at(-1)),
    );
    // Only the disposable child can exit at the selected boundary.
    if (process.send && interrupt === "before") process.exit(72);
    db.exec("COMMIT");
    if (process.send && interrupt === "after") process.exit(71);
    return run;
  } catch (e) {
    try {
      db.exec("ROLLBACK");
    } catch {
      /* SQLite may already have aborted the transaction. */
    }
    throw e;
  }
}

async function worker() {
  const [path, action, interrupt] = process.argv.slice(3);
  const db = connect(path);
  try {
    const ready = once(process, "message");
    process.send("ready");
    const [signal] = await ready;
    if (signal !== "begin") throw Error("Unexpected message");
    append(db, action, null, interrupt);
  } finally {
    db.close();
    process.disconnect();
  }
}

// Release both children only when both have opened the same on-disk database.
async function concurrent(path, work) {
  const children = work.map(([action, interrupt = ""]) => {
    const proc = fork(entry, ["worker", path, action, interrupt], {
      execArgv: [],
      silent: true,
      timeout: 18000,
    });
    const closed = once(proc, "close");
    let err = "";
    proc.stderr.on("data", (b) => {
      err += b.toString().slice(0, 500);
    });
    proc.stdout.resume();
    const ready = Promise.race([
      once(proc, "message").then(([v]) => assert.equal(v, "ready")),
      closed.then(() => {
        throw Error("Worker stopped before opening ledger: " + err);
      }),
    ]);
    return {
      proc,
      closed,
      ready,
      code: interrupt === "before" ? 72 : interrupt === "after" ? 71 : 0,
      error: () => err,
    };
  });
  try {
    await Promise.all(children.map((c) => c.ready));
    for (const task of children) task.proc.send("begin");
    const codes = await Promise.all(children.map((c) => c.closed));
    codes.forEach(([code], i) =>
      assert.equal(code, children[i].code, children[i].error()),
    );
  } finally {
    for (const { proc } of children)
      if (proc.exitCode === null && proc.signalCode === null) proc.kill();
    await Promise.allSettled(children.map((c) => c.closed));
  }
}

export async function exercise(
  cap = 6,
  answer = "pending",
  checkFaults = false,
) {
  if (![6, 7].includes(cap) || !restartCases.includes(answer))
    throw Error("Unknown policy");
  const dir = mkdtempSync(join(tmpdir(), "pc-budget-"));
  const path = join(dir, "journal.sqlite");
  function inspect(fn) {
    const db = connect(path);
    try {
      return fn(db);
    } finally {
      db.close();
    }
  }
  try {
    inspect((db) => {
      db.exec(
        "CREATE TABLE settings (id INTEGER PRIMARY KEY CHECK (id=1),cap INTEGER NOT NULL,answer TEXT) STRICT; CREATE TABLE entries (seq INTEGER PRIMARY KEY,operation TEXT NOT NULL,snapshot TEXT NOT NULL) STRICT;",
      );
      db.prepare("INSERT INTO settings VALUES (1,?,NULL)").run(cap);
    });
    await concurrent(path, [["reserve", "before"]]);
    assert.equal(inspect(load).events.length, 0);
    await concurrent(path, [["reserve", "after"]]);
    const prior = inspect(load);
    assert.deepEqual(prior.summary, {
      charged: 0,
      held: 3,
      available: cap - 3,
    });
    if (checkFaults)
      inspect((db) => {
        assert.throws(() => append(db, "pay"));
        assert.deepEqual(load(db), prior);
        db.exec(
          "BEGIN IMMEDIATE; UPDATE entries SET snapshot='{}' WHERE seq=1;",
        );
        assert.throws(() => load(db), /Checkpoint/);
        db.exec("ROLLBACK");
        assert.deepEqual(load(db), prior);
      });
    await concurrent(path, [["retry"], ["calendar"]]);
    const race = inspect(load);
    assert.equal(race.events.length, 3);
    assert.equal(
      race.events.find((e) => e.action === "retry").code,
      "duplicate",
    );
    assert.equal(
      race.events.find((e) => e.action === "calendar").code,
      cap === 6 ? "cap" : "held",
    );
    inspect((db) => append(db, "answer", answer));
    for (const name of ["again", "pay", "repeat"])
      inspect((db) => append(db, name));
    const report = inspect(load);
    assert.deepEqual(checkRestart(JSON.stringify(report)), report);
    return report;
  } finally {
    rmSync(dir, { force: true, recursive: true });
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length > 2 || !["6", "7"].includes(args[0] ?? "6"))
    throw Error(
      "Usage: node scripts/agent-restart.js [6|7] [pending|pass|decline|path-to-G1-job.json]",
    );
  let verdict = args[1] ?? "pending";
  if (!restartCases.includes(verdict)) {
    const info = statSync(verdict);
    if (!info.isFile() || info.size > restartLimit)
      throw Error("Expected a small G1 job file");
    const result = await readJob(
      new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(verdict)),
    );
    if (!result) throw Error("G1 job not recognized, no charge simulated");
    verdict = result.verdict;
  }
  console.log(
    JSON.stringify(await exercise(Number(args[0] ?? 6), verdict), null, 2),
  );
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  if (process.send && process.argv[2] === "worker") await worker();
  else await main();
}
