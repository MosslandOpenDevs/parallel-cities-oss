import assert from "node:assert/strict";
import { cityCodes, shifts, schedule } from "../bike-model.js";
import { routes, advise, summarize, dispatch } from "../bike-advice.js";
import {
  dates,
  modes,
  prices,
  study,
  stateFrom,
  ledger,
  amount,
  decide,
} from "../bike-trade-model.js";
import { verify, parseMoc } from "../sdk/moc-spend/index.js";

const defaults = stateFrom(new URLSearchParams());
assert.deepEqual(defaults, {
  city: "montreal",
  day: 28,
  shift: 16,
  fee: "0.300",
  mode: "buy",
});
assert.deepEqual(
  stateFrom(
    new URLSearchParams(
      "city=constructor&shift=7&fee=-0.1&day=32&mode=__proto__",
    ),
  ),
  defaults,
);
const plus = await study(defaults);
const minus = await study({
  ...defaults,
  city: "buenosaires",
  day: 21,
  shift: 6,
});
assert.deepEqual(
  [
    plus.free.direction,
    plus.choice.direction,
    plus.base.gap,
    plus.plan.gap,
    amount(plus.net),
  ],
  ["AC", "AB", 26, 18, "+0.500"],
);
assert.deepEqual(
  [
    minus.free.direction,
    minus.choice.direction,
    minus.base.gap,
    minus.plan.gap,
    amount(minus.net),
  ],
  ["BA", null, 13, 25, "−1.500"],
);
assert.deepEqual(plus.choice.tied, ["AB", "AC"]);
assert.deepEqual(minus.choice.tied, routes);
for (const [day, base, plan] of [
  [20, 6, 12],
  [21, 8, 2],
]) {
  const x = await study({ ...defaults, city: "oslo", day });
  assert.deepEqual(
    [x.free.tied, x.choice.tied, x.base.high, x.plan.high],
    [["AB"], ["CB"], base, plan],
  );
  assert.equal(x.base.low + x.plan.low, 0);
}
assert.equal(verify(plus.policy, minus.receipt).ok, false);
assert.equal(
  verify(plus.policy, plus.receipt.replace("sale-", "foo-")).ok,
  false,
);
const served = new Map();
function event(k) {
  served.set(k, (served.get(k) || 0) + 1);
}
const guard = {
  past: (s, d) => {
    event("history");
    assert.ok(s.day - 14 <= d && d < s.day);
    return schedule(s.city, d, s.shift);
  },
  summary: (s) => {
    event("summary");
    return schedule(s.city, s.day, s.shift)[0].map((v) => [v.rent, v.back]);
  },
  later: () => {
    throw Error("later data seen in the decision");
  },
};
const early = await decide(defaults, guard);
assert.deepEqual(Object.fromEntries(served), { history: 14, summary: 1 });
assert.deepEqual(early.choice, plus.choice);
await decide({ ...defaults, mode: "skip" }, guard);
await decide({ ...defaults, mode: "select" }, guard);
assert.equal(served.get("summary"), 1);
const altered = await study(defaults, {
  ...guard,
  later: () =>
    Array.from({ length: 5 }, () =>
      Array.from({ length: 3 }, () => ({ rent: 0, back: 0 })),
    ),
});
assert.equal(altered.plan.gap, 0);
assert.equal(altered.receipt, plus.receipt);
assert.equal(altered.net, -300000n);
assert.deepEqual(altered.choice, plus.choice);
const last = Array.from({ length: 7 }, (_, i) =>
  summarize(i + 21, schedule("montreal", i + 21, 16)),
);
assert.throws(() => advise(28, last.slice(0, -1)));
assert.throws(() =>
  advise(28, [...last.slice(1), { ...last.at(-1), day: 28 }]),
);
for (const initial of [
  [
    [-1, 2],
    [1, 0],
    [0, 1],
  ],
  [
    [1, "2"],
    [1, 2],
    [1, 2],
  ],
  [],
  [
    [1, 2],
    [0, 1],
    [0, Infinity],
  ],
])
  assert.throws(() => advise(28, last, initial));
assert.throws(() => dispatch([], null));
assert.throws(() => dispatch(schedule("oslo", 29, 6).slice(1), "AA"));
assert.deepEqual(
  advise(
    28,
    last.map((v) => ({
      ...v,
      signal: [
        [0, 0],
        [0, 0],
        [0, 0],
      ],
    })),
    [
      [0, 0],
      [0, 0],
      [0, 0],
    ],
  ).days,
  [27, 26, 25],
);
const totals = [];
let n = 0;
for (const fee of prices) {
  const rows = [];
  for (const city of cityCodes)
    for (const shift of shifts) {
      const m = ledger(city, shift, fee);
      rows.push(...m.rows);
      assert.deepEqual(
        m.rows.map((v) => v.day),
        dates,
      );
      for (const row of m.rows)
        for (const mode of modes) {
          const s = { fee, city, shift, mode, day: row.day };
          const x = await study(s);
          n++;
          const skipped =
            mode === "skip" || (mode === "select" && row.gate <= 0n);
          const expected = skipped
            ? "skip"
            : fee === "0.600"
              ? "price"
              : {
                  buy: "paid",
                  select: "paid",
                  repeat: "duplicate",
                  late: "stale",
                  changed: "content",
                }[mode];
          assert.equal(x.code, expected);
          const valid = expected === "paid" || expected === "duplicate";
          assert.equal(x.spent, valid ? fee : "0.000");
          assert.equal(parseMoc(x.available) + parseMoc(x.spent), 500000n);
          assert.equal(
            x.steps.filter((e) => e.code === "paid").length,
            valid ? 1 : 0,
          );
          if (skipped) assert.equal(x.receipt, null);
          else {
            const proof = verify(x.policy, x.receipt);
            assert.equal(proof.ok, true);
            assert.equal(proof.snapshot.held, "0.000");
            assert.equal(proof.snapshot.spent, x.spent);
          }
          assert.equal(x.prior, row.gate);
          assert.equal(
            x.net,
            mode === "select"
              ? row.select
              : ["repeat", "buy"].includes(mode)
                ? row.always
                : 0n,
          );
          assert.equal(x.free.direction, row.free);
          assert.equal(x.base.gap, row.before);
          assert.equal(x.plan.gap, valid ? row.after : row.before);
          assert.equal(x.choice.direction, valid ? row.paid : row.free);
          assert.equal(x.choice.days.length, valid ? 3 : 7);
          assert.ok(x.choice.days.every((d) => d >= s.day - 7 && d < s.day));
          for (const a of [x.plan, x.base]) {
            assert.equal(
              a.frames[0].values.reduce((p, v) => p + v.stock, 0),
              36,
            );
            let lo = 0,
              hi = 0;
            for (const f of a.frames) {
              for (const v of f.values) {
                assert.equal(
                  v.before + v.back - v.rent + v.low - v.high,
                  v.stock,
                );
                assert.ok(v.stock >= 0 && v.stock <= 24);
                lo += v.low;
                hi += v.high;
              }
              assert.deepEqual([f.gap, f.low, f.high], [lo + hi, lo, hi]);
            }
          }
        }
    }
  assert.equal(rows.length, 224);
  const sum = (k) => rows.reduce((n, r) => n + r[k], 0n);
  totals.push([
    rows.filter((r) => r.always > 0n).length,
    rows.filter((r) => r.always === 0n).length,
    sum("always"),
    rows.filter((r) => r.buy).length,
    sum("select"),
  ]);
  if (fee === "0.300") {
    assert.equal(
      rows.filter((r) => r.freeTies === 1 && r.paidTies === 1).length,
      112,
    );
    assert.equal(rows.filter((r) => r.stayWithFree).length, 21);
    assert.equal(sum("stable"), -63300000n);
  }
}
assert.deepEqual(totals, [
  [11, 1, -19900000n, 12, -600000n],
  [9, 2, -64700000n, 0, 0n],
  [0, 224, 0n, 0, 0n],
]);
assert.equal(n, 4032);
console.log(
  n,
  "station orders, prior-only dispatch, six modes and three fee levels verified.",
);
