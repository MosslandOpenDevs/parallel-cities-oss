import assert from "node:assert/strict";
import {
  simulate,
  byResource,
  rewardLog,
  schedule,
  snapshot,
  restore,
} from "../reservation-model.js";
const base = {
  a: 100,
  b: 100,
  tie: "A",
  delay: 450,
  retry: true,
  notice: "ok",
};
let count = 0;
for (const a of [0, 100, 500])
  for (const b of [0, 100, 119, 120, 121, 500, 1300])
    for (const tie of ["A", "B"])
      for (const delay of [0, 450, 999, 1000, 1001, 2000])
        for (const retry of [false, true])
          for (const notice of ["ok", "failed", "duplicate", "mismatch"])
            for (const separate of [false, true])
              for (const guarded of [true, false]) {
                const config = { a, b, tie, delay, retry, notice, separate };
                const events = simulate(config, guarded);
                const last = events.at(-1);
                const oracle = byResource(config, guarded);
                assert.deepEqual(oracle, {
                  A: last.agents.A.ticket,
                  B: last.agents.B.ticket,
                });
                const rows = schedule(events);
                assert.ok(rows.every((r) => r.start <= r.end));
                assert.equal(
                  rows.reduce((n, r) => n + r.refunds, 0),
                  last.agents.A.refunded + last.agents.B.refunded,
                );
                if (separate) {
                  assert.equal(rows.length, 2);
                  assert.ok(rows.every((r) => r.state !== "busy"));
                }
                let time = 0;
                for (const e of events) {
                  assert.ok(e.time >= time);
                  time = e.time;
                  const tickets = [];
                  for (const [id, s] of Object.entries(e.agents)) {
                    assert.ok(s.refunded <= s.paid);
                    if (s.ticket !== null) {
                      assert.equal(e.ports[s.ticket], id);
                      assert.ok(s.paid > s.refunded);
                      assert.ok(
                        delay < 1000 &&
                          notice !== "failed" &&
                          notice !== "mismatch",
                      );
                      tickets.push(s.ticket);
                    }
                  }
                  assert.equal(new Set(tickets).size, tickets.length);
                  if (e.state === "issued") {
                    assert.ok(
                      events.some(
                        (r) =>
                          r.state === "verified" &&
                          r.time === e.time &&
                          r.id === e.id &&
                          r.port === e.port,
                      ),
                    );
                  }
                }
                for (const s of Object.values(last.agents)) {
                  assert.equal(s.hold, null);
                  assert.equal(s.paid - s.refunded, Number(s.ticket !== null));
                  if (guarded) assert.ok(s.paid <= 1);
                }
                count++;
              }
assert.equal(simulate(base, true).at(-1).agents.A.ticket, 0);
assert.equal(simulate({ ...base, tie: "B" }, true).at(-1).agents.B.ticket, 0);
assert.equal(simulate({ ...base, b: 99 }, true).at(-1).agents.B.ticket, 0);
assert.equal(simulate(base, false).at(-1).agents.B.refunded, 1);
assert.equal(
  simulate({ ...base, retry: false }, true).at(-1).agents.B.ticket,
  null,
);
assert.equal(
  simulate({ ...base, notice: "duplicate" }, false).at(-1).agents.A.paid,
  2,
);
assert.equal(
  simulate({ ...base, delay: 1000 }, true).at(-1).agents.A.ticket,
  null,
);
const wrong = simulate({ ...base, notice: "mismatch" }, true);
assert.ok(
  wrong.some((e) => e.state === "mismatch" && e.port !== e.destination),
);
assert.equal(wrong.at(-1).agents.A.refunded, 1);
assert.equal(wrong.at(-1).agents.B.ticket, null);
assert.throws(() => simulate({ ...base, delay: NaN }, true));
console.log(count, "reservation traces passed");

const record = snapshot({ ...base, separate: true });
assert.deepEqual(restore(JSON.stringify(record)), record.config);
for (const bad of [
  "",
  "null",
  "{}",
  "x".repeat(131073),
  JSON.stringify({ ...record, config: { ...record.config, unknown: true } }),
  JSON.stringify({ ...record, config: { ...record.config, delay: 990 } }),
  JSON.stringify({ ...record, payFirst: record.payFirst.slice(1) }),
])
  assert.throws(() => restore(bad));
assert.deepEqual(
  schedule(simulate(base, false)).map((r) => r.end - r.start),
  [570, 120, 570],
);

for (const notice of ["ok", "duplicate", "failed", "mismatch"])
  for (const delay of [0, 990, 1000, 1100])
    for (const tie of ["A", "B"])
      for (const retry of [true, false]) {
        const summary = rewardLog({ ...base, tie, delay, retry, notice });
        assert.deepEqual(
          summary,
          delay < 1000 &&
            (tie === "A" || retry) &&
            ["ok", "duplicate"].includes(notice)
            ? ["issue", "show"]
            : ["show"],
        );
      }
const ambiguous = JSON.stringify(snapshot(base)).replace(
  '"simulation":true',
  '"simulation":false,"simulation":true',
);
assert.throws(() => restore(ambiguous));
