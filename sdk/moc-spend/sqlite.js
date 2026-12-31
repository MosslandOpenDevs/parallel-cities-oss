import { DatabaseSync } from "node:sqlite";
import { openSync, closeSync, lstatSync } from "node:fs";
import { createBook, restore, definePolicy } from "./index.js";

// One dedicated file per simulation. A checkpoint is replaced atomically
// under a write lock. Never point this adapter at an unrelated database.
export function openBook(filename, config, { create = false } = {}) {
  const policy = definePolicy(config);
  if (
    typeof filename !== "string" ||
    !filename ||
    filename === ":memory:" ||
    typeof create !== "boolean"
  )
    throw new TypeError("invalid_path");
  if (create) {
    const fd = openSync(filename, "wx", 0o600);
    closeSync(fd);
  } else if (!lstatSync(filename).isFile()) throw new Error("missing_journal");
  const db = new DatabaseSync(filename);
  function locked(write, fn) {
    db.exec(write ? "BEGIN IMMEDIATE" : "BEGIN");
    try {
      const value = fn();
      db.exec("COMMIT");
      return value;
    } catch (error) {
      try {
        db.exec("ROLLBACK");
      } catch {
        /* the engine already aborted */
      }
      throw error;
    }
  }
  function read() {
    const row = db
      .prepare("SELECT revision,checkpoint FROM moc_book_v1 WHERE id=1")
      .get();
    if (!row) throw new Error("empty_journal");
    const b = restore(policy, row.checkpoint);
    if (b.snapshot().revision !== row.revision) throw new Error("bad_revision");
    return b;
  }
  try {
    db.exec(
      "PRAGMA busy_timeout=10000; PRAGMA synchronous=FULL; PRAGMA trusted_schema=OFF;",
    );
    if (create)
      locked(true, () => {
        db.exec(
          "CREATE TABLE moc_book_v1 (id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL,checkpoint TEXT NOT NULL) STRICT",
        );
        db.prepare("INSERT INTO moc_book_v1 VALUES(1,0,?)").run(
          createBook(policy).exportLog(),
        );
      });
    locked(false, read);
  } catch (e) {
    db.close();
    throw e;
  }
  function submit(command) {
    return locked(true, () => {
      const book = read();
      const result = book.submit(command);
      if (!result.replayed) {
        const saved = db
          .prepare(
            "UPDATE moc_book_v1 SET revision=?,checkpoint=? WHERE id=1 AND revision=?",
          )
          .run(result.revision, book.exportLog(), result.revision - 1);
        if (saved.changes !== 1) throw new Error("stale_write");
      }
      return result;
    });
  }
  return Object.freeze({
    submit,
    snapshot: () => locked(false, () => read().snapshot()),
    exportLog: () => locked(false, () => read().exportLog()),
    close: () => db.close(),
  });
}
