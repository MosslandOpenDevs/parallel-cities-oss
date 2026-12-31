import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import {
  clocks,
  orders,
  ids,
  route,
  quiz,
  current,
  states,
  calendarCSV,
  collectionCSV,
  nextCase,
} from "../clock-model.js";
import { receipt, inspect } from "../clock-ledger.js";
const totals = [0, 0, 0];
let minutes = 0,
  cases = 0,
  coincidences = 0,
  journals = 0;
const ticks = (v) => Date.parse(v + "Z") / 60000;
for (const city of ids) {
  const r = route(city),
    q = quiz(r);
  assert.equal(r.a.id, city);
  const tally = createHash("sha256"),
    times = new Map();
  for (let n = -4320; n <= 4320; n++) {
    const frame = r.at(n);
    assert.equal(ticks(frame.stamp), ticks(r.stamp) + n);
    const { left: a, right: b } = frame;
    assert.equal(ticks(a.wall), frame.minute + a.offset);
    assert.equal(ticks(b.wall), frame.minute + b.offset);
    assert.equal(frame.span, b.offset - a.offset);
    assert.equal(
      frame.span,
      frame.dateDelta * 1440 + 60 * (b.hour - a.hour) + b.min - a.min,
    );
    tally.update(n + "," + a.offset + "," + b.offset + "\n");
    const list = times.get(a.wall) || [];
    times.set(a.wall, [...list, frame.minute]);
    minutes++;
  }
  assert.equal(tally.digest("hex"), orders[city].test);
  for (const [wall, candidates] of times) {
    const resolved = r.identify(wall).map((f) => f.minute);
    assert.deepEqual(resolved, candidates);
    if (candidates.length > 1) coincidences++;
  }
  assert.deepEqual(
    r.options.map((f) => f.minute),
    times.get(r.stamp) ?? [],
  );
  totals[r.options.length]++;
  assert.equal(new Set(q.values).size, 3);
  if (r.kind === "one")
    assert.equal(q.values[q.correct], r.options[0].right.wall);
  else assert.equal(q.values[q.correct], r.options.length);
  if (r.kind === "gap") {
    assert.equal(r.slots[0].id, "after");
    assert.equal(r.slots[1].id, "tomorrow");
    const a = r.slots[0].event.left.wall,
      b = r.slots[1].event.left.wall;
    assert.equal(ticks(b) - ticks(r.stamp), 1440);
    assert(ticks(a) > ticks(r.stamp) && ticks(a) <= ticks(b));
    for (let h = ticks(r.stamp); h < ticks(a); h++)
      assert(!times.has(new Date(60000 * h).toISOString().slice(0, 16)));
  }
  if (r.kind === "fold") {
    assert.equal(r.options[1].minute - r.options[0].minute, -r.jump.da);
    assert.notEqual(r.options[1].left.offset, r.options[0].left.offset);
    assert.equal(r.options[1].left.wall, r.options[0].left.wall);
  }
  const common = { city, pick: r.slots[0].id, guess: q.correct, bill: "sent" };
  for (const guess of [-1, 0, 1, 2]) {
    if (guess === q.correct) continue;
    const closed = await receipt({ ...common, guess });
    assert(!closed.ok);
    assert.equal(closed.snapshot.held, "0.000");
    assert.equal(closed.snapshot.spent, "0.000");
  }
  const bare = await receipt({ ...common, pick: "" });
  assert(!bare.ok && bare.steps.length === 0);
  for (const selected of r.slots) {
    cases++;
    const c = { ...common, pick: selected.id };
    for (const bill of states) {
      const input = { ...c, bill };
      const a = await receipt(input),
        done = ["twice", "retry", "fixed", "sent"].includes(bill);
      assert(a.ok);
      assert.equal(a.paid, Number(done));
      assert.equal(a.snapshot.held, done ? "0.000" : r.price);
      assert.equal(a.snapshot.spent, done ? r.price : "0.000");
      assert.equal(a.request.selected.utc, selected.event.stamp + "Z");
      assert.equal(a.request.selected.source.local, selected.event.left.wall);
      if (bill === "wrong") {
        assert.deepEqual(
          a.steps.map((x) => x.code),
          ["reserved", "content", "unverified"],
        );
        assert.notEqual(a.packages[0].utc, a.request.selected.utc);
        if (r.kind === "fold")
          assert.equal(
            a.packages[0].source.local,
            a.request.selected.source.local,
          );
      } else if (bill === "twice" || bill === "retry") {
        assert.equal(a.steps.at(-1).code, "duplicate");
        assert.equal(a.steps.filter((v) => v.code === "paid").length, 1);
      }
      const file = JSON.stringify(a.proof, null, 2);
      assert.equal((await inspect(input, file)).ok, true);
      assert.equal(
        (await inspect({ ...input, city: nextCase(city) }, file)).ok,
        false,
      );
      if (r.slots.length > 1)
        assert.equal(
          (
            await inspect(
              { ...input, pick: r.slots.find((x) => x.id !== selected.id).id },
              file,
            )
          ).ok,
          false,
        );
      const changed = JSON.parse(file);
      changed.request.selected.source.offset += 15;
      assert.equal((await inspect(input, JSON.stringify(changed))).ok, false);
      const broken = JSON.parse(file);
      broken.log = {};
      assert.equal((await inspect(input, JSON.stringify(broken))).ok, false);
      journals++;
    }
    const window = current({ ...c, cursor: selected.event.x, range: "new" });
    assert.equal(window.frame.x, selected.event.x);
    const csv = calendarCSV(window.config).trim().split(/\r\n/);
    assert.equal(csv.length, 242);
    assert.equal(csv.filter((row) => row.endsWith(",1")).length, 1);
    assert(csv.every((r) => r.split(",").length === 7));
  }
  assert.equal(nextCase(nextCase(city), -1), city);
}
assert.deepEqual(totals, [8, 14, 8]);
assert.equal(Object.keys(clocks).length, 55);
assert.equal(ids.length, 30);
assert.equal(collectionCSV().trim().split(/\r\n/).length, cases + 1);
const apia = route("apia");
assert.equal(apia.jump.da, 1440);
assert.equal(apia.jump.before.left.wall, "2011-12-29T23:59");
assert.equal(apia.jump.after.left.wall, "2011-12-31T00:00");
assert.equal(route("pagopago").options[0].span, 1500);
assert.equal(route("tarawa").options[0].right.wall, "2023-12-31T04:15");
assert.equal(route("colombo").jump.da, -30);
assert.equal(route("georgetown").jump.da, 45);
assert.equal(route("thimphu").options[0].right.wall, "2024-03-24T23:50");
assert.equal(route("lapaz").options[0].right.offset, -300);
assert.equal(route("nuuk").jump.db, 60);
assert.equal(route("almaty").options[1].right.wall, "2024-03-01T00:30");
assert.equal(
  current({ city: "constructor", pick: "__proto__", bill: "ok", guess: "1e0" })
    .config.city,
  "apia",
);
assert.throws(() => route("constructor"));
assert.throws(() => apia.at(1.5));
assert.deepEqual(apia.identify("2023-02-30T00:00"), []);
console.log("International clocks", {
  totals,
  minutes,
  coincidences,
  cases,
  journals,
});
