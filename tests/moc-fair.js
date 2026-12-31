import assert from "node:assert/strict";
import {
  routes,
  parts,
  plans,
  limits,
  shifts,
  names,
  days,
  jobList,
  fair,
  next,
  settingsFor,
  exposure,
  daily,
  room,
} from "../moc-fair-model.js";
import { runBook, matchFile } from "../moc-fair-ledger.js";
import { presentation } from "../moc-fair-stage.js";
import { verify } from "../sdk/moc-spend/index.js";
import {
  sequence,
  storyText,
  duration,
  beats,
  sceneNumber,
} from "../moc-fair-story.js";
const faultCounts = { photo: 0, clock: 0, power: 0 };
let captions = 0;
assert.equal(duration, 32000);
assert.equal(sceneNumber(-1), 0);
assert.equal(sceneNumber(duration), 7);
assert.equal(sceneNumber(duration + 1), 7);
for (const city of names) {
  const story = await sequence(city);
  const { initial, scenes, fault, error } = story;
  faultCounts[fault]++;
  assert.equal(scenes.length, 8);
  for (const [i, scene] of scenes.entries()) {
    assert.equal(scene.s.f.city, city);
    assert.equal(scene.from, beats[i]);
    assert.equal(scene.to, beats[i + 1]);
    assert.equal(sceneNumber(scene.from), i);
    assert.equal(sceneNumber(scene.to - 1), i);
    assert.equal(
      scene.s.bid.total,
      i === 0 ? initial.raw.total : initial.best.total,
    );
  }
  assert.equal(scenes[4].order.pay, 0);
  assert.equal(scenes[4].order.hold, initial.best.total);
  const reviewed = scenes[5].order;
  assert.deepEqual(reviewed.blocked, [error.id]);
  assert.equal(reviewed.hold + reviewed.pay, initial.best.total);
  assert.equal(reviewed.hold, error.units * error.rate);
  assert.equal(error.part, fault);
  assert.equal(scenes[6].order.pay, initial.best.total);
  assert.equal(scenes[7].order.pay, scenes[6].order.pay);
  assert.equal(scenes[7].order.hold, 0);
  if (fault === "photo") {
    const missing = error.file.lights.filter(
      (x) => !error.wrong.lights.includes(x),
    );
    assert.equal(missing.length, 1);
    const bit = 1 << (missing[0] - 1);
    assert.equal(reviewed.mask & bit, 0);
    assert.equal(scenes[6].order.mask & bit, bit);
  }
  for (const language of ["ko", "en", "ja"]) {
    const text = storyText(story, language);
    assert.equal(text.length, 8);
    for (const row of text) {
      assert.equal(row.length, 4);
      assert.ok(
        row.every(
          (field) =>
            typeof field === "string" &&
            field.trim().length > 0 &&
            !/undefined|NaN|Infinity|\[object/.test(field),
        ),
      );
      assert.ok(row[3].includes("MOC"));
      captions++;
    }
    const fee = (v) => (v / 1000).toFixed(3) + " MOC";
    assert.ok(text[0][3].includes(fee(initial.raw.total)));
    assert.ok(text[4][3].endsWith(fee(initial.best.total)));
    assert.ok(text[5][3].includes(fee(reviewed.hold)));
    assert.ok(text[5][3].includes(fee(reviewed.pay)));
    assert.ok(text[6][3].includes(fee(initial.best.total)));
    assert.ok(text[6][3].includes(fee(1000 - initial.best.total)));
    assert.ok(text[7][3].endsWith(fee(0)));
  }
}
assert.deepEqual(faultCounts, { photo: 10, clock: 10, power: 10 });
assert.equal(captions, 720);
const all = process.argv.includes("--all");
assert.equal(names.length, 30);
assert.equal(new Set(routes.flatMap((r) => r.slice(0, 3))).size, 90);
assert.equal(days.length, 44);
assert.equal(exposure(fair()).trim().split("\r\n").length, 31);
assert.equal(fair().raw.total, 1088);
assert.equal(fair().best.total, 968);
assert.equal(fair().best.set, "C");
assert.equal(fair().bid.shortage, 88);
assert.equal(fair().sun.source, 153);
assert.deepEqual(plans, ["A", "B", "C", "BC"]);
assert.deepEqual(
  fair({
    city: "<x>",
    set: "<b>",
    start: "04",
    date: "../",
    limit: "01500",
    card: "3",
    fault: "onerror",
    step: "replay",
    fixed: "9",
    view: [],
    focus: "error",
    wh: "1.5",
  }).config,
  fair().config,
);
assert.throws(() => room("unknown"));
let experiments = 0,
  comparisons = 0,
  logs = 0,
  over = 0,
  missing = 0,
  solved = 0,
  unreachable = 0,
  unaffordable = 0,
  starter = 0;
const pop = (x) => x.toString(2).replaceAll("0", "").length;
const fmt = (n) => (n / 1000).toFixed(3);
// Enumerate all 151 possible charger orders rather than assuming that
// a winning plan will reserve the exact shortfall.
function brute(s) {
  const { f, sun } = s,
    [a, b, c] = f.terrain.masks;
  const costs = [0, 120, 180, 300],
    masks = [a, a | b, a | c, a | b | c];
  const max = Math.min(300, Math.round(sun.view.actual.sunlight[0] * 0.48));
  assert.equal(max, sun.free);
  const pool = [];
  for (let i = 0; i < 4; i++) {
    if (
      (i !== 0 && masks[i] === a) ||
      (i === 3 && masks.slice(1, 3).includes(masks[i]))
    )
      continue;
    const good = pop(masks[i]) >= f.aim;
    for (const card of [0, 1])
      for (let wh = 0; wh <= (max === 300 ? 0 : 150); wh++) {
        const total =
          costs[i] +
          card * Number(f.request.item.price.replace(".", "")) +
          wh * 4;
        const score = Number(good) + card + Number(max + wh >= 300);
        pool.push({ score, total, card, wh, set: plans[i], i, good });
        comparisons++;
      }
  }
  pool.sort(
    (a, b) =>
      b.score - a.score ||
      a.total - b.total ||
      b.card - a.card ||
      b.good - a.good ||
      a.i - b.i,
  );
  return pool;
}
for (const city of names) {
  const base = fair({ city });
  assert.ok(base.best.allowed && base.best.score === 3);
  assert.equal(base.best.total, base.minimum);
  assert.ok(base.minimum <= 1000);
  assert.equal(base.f.terrain.r.city, city);
  assert.equal(base.f.request.item.a.id, base.f.record);
  assert.equal(base.sun.view.city.id, base.f.host);
  assert.notEqual(base.f.selected.selected.utc, base.f.earlier.utc);
  assert.equal(
    base.f.selected.selected.utc,
    base.f.request.booking.event.stamp + "Z",
  );
  assert.ok(base.f.terrain.r.show.start > 0);
  if (base.raw.shortage) over++;
  if (base.raw.score < 3) missing++;
  if (base.solved) starter++;
  assert.equal(daily(base).length, 44);
  assert.equal({ ...next(base, { date: days[0] }) }.config.date, days[0]);
  assert.equal(next(base, { city }).config.set, base.raw.set);
  const trials = all ? days : [days[0], days[24], days.at(-1), base.f.date];
  for (const date of trials)
    for (const start of shifts) {
      const pool = brute(fair({ city, date, start }));
      for (const limit of limits) {
        const s = fair({ city, date, start, limit });
        const oracle = pool.find((v) => v.total <= limit);
        for (const field of ["total", "score", "set", "card", "wh"])
          assert.equal(
            s.best[field],
            oracle[field],
            city + " " + date + " " + field,
          );
        const price = pool.find((v) => v.score === 3)?.total ?? null;
        assert.equal(s.minimum, price);
        const updated = next(s, settingsFor(s.best));
        assert.equal(updated.solved, oracle.score === 3);
        if (price === null) unreachable++;
        else if (price > limit) unaffordable++;
        else solved++;
        assert.deepEqual(
          fair(Object.fromEntries(new URLSearchParams(updated.config))).config,
          updated.config,
        );
        experiments++;
      }
    }
}
assert.deepEqual([over, missing], [5, 11]);
if (all) assert.equal(experiments, 19800);
assert.equal(experiments, solved + unreachable + unaffordable);

async function validate(s, deep = false) {
  const c = s.config,
    b = s.bid;
  const o = await runBook(c);
  assert.equal(o.ok, b.allowed && c.step !== "draft");
  if (!o.ok) return o;
  logs++;
  const todo = jobList(s);
  let pay = 0,
    hold = 0,
    mask = s.f.terrain.masks[0],
    free = s.sun.free;
  const blocked = [],
    valid = [];
  for (const task of todo) {
    const i = parts.indexOf(task.part);
    const bad =
      (c.fault === "all" || c.fault === task.part) &&
      !(c.fixed & (1 << i)) &&
      !(task.id === "print-B" && c.set === "BC");
    if (c.step === "held" || bad) {
      if (c.step !== "held") blocked.push(task.id);
      hold += task.rate * task.units;
    } else {
      valid.push(task.id);
      if (task.part === "power") {
        const wh = Math.min(300 - free, task.units);
        pay += 4 * wh;
        free += wh;
      } else {
        pay += task.rate;
        if (task.part === "photo")
          mask |= s.f.terrain.masks[task.id === "print-B" ? 1 : 2];
      }
    }
  }
  assert.equal(o.mask, mask);
  assert.deepEqual(o.blocked.sort(), blocked.sort());
  assert.deepEqual(o.paid.sort(), valid.sort());
  assert.equal(o.hold, hold);
  assert.equal(o.pay, pay);
  assert.deepEqual(o.complete, [
    pop(mask) >= s.f.aim,
    valid.includes("record"),
    free === 300,
  ]);
  assert.equal(o.score, o.complete.filter(Boolean).length);
  for (const [field, n] of Object.entries({
    spent: pay,
    held: hold,
    available: c.limit - hold - pay,
  }))
    assert.equal(o.totals[field], fmt(n));
  for (const e of o.events)
    assert.equal(
      [e.spent, e.held, e.available].reduce(
        (n, v) => n + Number(v.replace(".", "")),
        0,
      ),
      c.limit,
    );
  assert.equal(
    o.events.filter((e) => e.code === "duplicate").length,
    c.step === "replay" ? todo.length : 0,
  );
  assert.equal(o.events.filter((e) => e.code === "paid").length, valid.length);
  assert.equal(
    o.events.filter((e) => e.code === "unverified").length,
    c.step === "held" ? 0 : s.review.length,
  );
  const ui = presentation(s, o);
  assert.equal(ui.badPower, blocked.includes("charge"));
  if (ui.badPower) {
    assert.equal(ui.meter, b.received);
    assert.equal(ui.billed, b.received + 10);
  }
  const bad = blocked.find((x) => x.startsWith("print-"));
  if (bad) {
    const entry = todo.find((x) => x.id === bad);
    assert.equal(ui.missingCamera, entry.file.camera);
    assert.ok(entry.file.lights.includes(ui.missingLight));
    assert.ok(!entry.wrong.lights.includes(ui.missingLight));
    assert.equal(mask & (1 << (ui.missingLight - 1)), 0);
  } else assert.equal(ui.missingLight, 0);
  assert.deepEqual(
    [ui.wh, ui.mask, ui.amount, ui.badClock],
    [free, mask, pay, blocked.includes("record")],
  );
  assert.equal(verify(o.proof.policy, JSON.stringify(o.proof.log)).ok, true);
  if (deep) {
    const text = JSON.stringify(o.proof, null, 2);
    assert.ok(await matchFile(c, text));
    assert.ok(!(await matchFile(c, "")));
    for (const key of [
      "policy",
      "records",
      "complete",
      "log",
      "mask",
      "phase",
      "plan",
      "fault",
      "fixed",
    ]) {
      assert.ok(
        !(await matchFile(c, JSON.stringify({ ...o.proof, [key]: null }))),
      );
    }
    const forged = JSON.parse(text);
    forged.records[0].record = {};
    assert.ok(!(await matchFile(c, JSON.stringify(forged))));
    assert.ok(!(await matchFile({ ...c, limit: 1500 }, text)));
    assert.ok(!(await matchFile(c, "x".repeat(490001))));
  }
  return o;
}
for (const city of names) {
  const s = fair({ city }),
    plan = { city, ...settingsFor(s.best) };
  assert.ok(next(s, plan).config.step === "draft");
  const p = fair(plan);
  assert.deepEqual(p.active, parts);
  assert.equal(p.config.set, s.best.set);
  assert.equal(p.config.wh, 300 - p.sun.free);
  const done = await validate(
    fair({ ...plan, step: "fixed" }),
    all || city === names[0],
  );
  const replay = await validate(fair({ ...plan, step: "replay" }));
  assert.equal(done.pay, s.minimum);
  assert.deepEqual(done.complete, [true, true, true]);
  assert.equal(replay.pay, done.pay);
  assert.equal(replay.hold, 0);
  assert.ok(
    !(await matchFile({ ...plan, step: "replay" }, JSON.stringify(done.proof))),
  );
  for (const fault of ["none", "photo", "clock", "power", "all"]) {
    const hold = await validate(fair({ ...plan, step: "held", fault }));
    assert.equal(hold.pay, 0);
    assert.equal(hold.hold, done.pay);
    for (const fixed of fault === "all" ? [0, 1, 2, 3, 4, 5, 6, 7] : [0]) {
      const test = fair({ ...plan, step: "inspect", fault, fixed });
      const record = await validate(test);
      if (city === "cusco" && fixed === 0 && fault === "all")
        assert.deepEqual([record.pay, record.hold], [120, 872]);
      assert.equal(
        next(test, { focus: "photo" }).config.step,
        test.config.step,
      );
      assert.equal(next(test, { limit: 1200 }).config.step, "draft");
      assert.equal(next(test, { step: "draft" }).config.fixed, 0);
    }
  }
  if (all)
    for (const set of plans)
      for (const card of [1, 0])
        for (const wh of [0, 1, 150])
          for (const step of ["inspect", "replay"]) {
            const a = fair({ city, set, card, wh, step, limit: 1500 });
            const res = await validate(a);
            if (res.ok && step === "replay")
              assert.equal(res.pay, a.bid.expected);
          }
}
console.log(
  JSON.stringify({
    routes: names.length,
    experiments,
    comparisons,
    solved,
    unreachable,
    unaffordable,
    over,
    missing,
    starter,
    captions,
    faultCounts,
    logs,
  }),
);
