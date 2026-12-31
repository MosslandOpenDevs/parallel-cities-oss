import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createBook,
  definePolicy,
  verify,
  restore,
  parseMoc,
  formatMoc,
  version,
  groupVersion,
} from "../index.js";
import {
  ai,
  robot,
  asset,
  meter,
  policy,
  quoteRobot,
  quoteAi,
} from "../examples/policy.js";
import { grouped, tryBoth } from "../examples/groups.js";

test("separate branches share a hard limit in both arrival orders", async () => {
  const robotFirst = await tryBoth(),
    aiFirst = await tryBoth(false);
  for (const out of [robotFirst, aiFirst]) {
    assert.deepEqual(out.replies, ["reserved", "group_limit"]);
    assert.equal(out.spent, "0.000");
    assert.equal(out.jobs.filter((line) => line.status === "idle").length, 1);
    assert.equal(out.groups[0].held, out.held);
  }
  assert.equal(robotFirst.available, "0.300");
  assert.equal(robotFirst.groups[2].remaining, "0.300");
  assert.equal(robotFirst.groups[2].available, "0.000");
  assert.equal(aiFirst.groups[1].remaining, "1.200");
  assert.equal(aiFirst.groups[1].available, "0.900");
});
test("at the exact limit a reservation succeeds, one micro-unit short it fails", async () => {
  for (const group of ["1.499999", "1.500"]) {
    const b = createBook(await grouped(group));
    b.submit(quoteAi);
    assert.equal(
      b.submit(quoteRobot).code,
      group === "1.500" ? "reserved" : "group_limit",
    );
  }
  const cfg = await grouped("1.500");
  cfg.groups[1].limit = "1.199999";
  const b = createBook(cfg);
  assert.equal(b.submit(quoteRobot).code, "group_limit");
  assert.equal(b.snapshot().available, "1.500");
  assert.equal(b.submit(quoteAi).code, "reserved");
});
test("separate roots still share the outer policy", async () => {
  const cfg = await grouped();
  cfg.groups = cfg.groups.slice(1).map((g) => ({ ...g, parent: null }));
  cfg.budget = "1.300";
  const b = createBook(cfg);
  b.submit(quoteAi);
  assert.equal(b.snapshot().groups[0].available, "1.000");
  assert.equal(b.submit(quoteRobot).code, "budget");
});
test("the job belongs to exactly one direct group and no executable fields are read", async () => {
  const cfg = await grouped(),
    bad = (mutate, why) => {
      const g = structuredClone(cfg.groups);
      mutate(g);
      assert.throws(() => definePolicy({ ...cfg, groups: g }), why);
    };
  bad((g) => g[0].jobs.push("day"), /group_job/);
  bad((g) => g[1].jobs.push("stowaway"), /group_job/);
  bad((g) => g[1].jobs.push("delivery-01"), /group_job/);
  bad((g) => g.pop(), /ungrouped_job/);
  bad(
    (g) => g.push({ id: "empty", parent: "today", jobs: [], limit: "0.1" }),
    /empty_branch/,
  );
  bad((g) => (g[0].parent = "planning"), /group_parent/);
  bad((g) => (g[1].parent = "delivery"), /group_parent/);
  bad((g) => (g[2].parent = "nothing"), /group_parent/);
  bad((g) => (g[1].limit = "1.200001"), /group_budget/);
  bad((g) => (g[0].limit = "1.500001"), /group_budget/);
  bad((g) => (g[1].limit = "0"), /zero_amount/);
  bad((g) => (g[2].id = "today"), /group_id/);
  bad((g) => (g.length = 129), /bad_list/);
  bad((g) => delete g[0], /bad_list/);
  bad((g) => (g[1].jobs = Array(1)), /bad_list/);
  bad((g) => (g[0].info = 0), /unexpected_fields/);
  bad(
    (g) =>
      Object.defineProperty(g[1], "limit", {
        get() {
          throw Error("read");
        },
      }),
    /unexpected_fields/,
  );
  bad(
    (g) =>
      Object.defineProperty(g[2].jobs, "0", {
        get() {
          throw Error("read");
        },
      }),
    /bad_list/,
  );
  for (const groups of [[], false, null, {}, [null], undefined])
    assert.throws(() => definePolicy({ ...cfg, groups }));
});
test("all eight levels affect a job and the next level is refused", async () => {
  const cfg = await policy("2.000");
  cfg.groups = Array.from({ length: 8 }, (_, i) => ({
    id: "g" + i,
    parent: i ? "g" + (i - 1) : null,
    jobs: i === 0 ? ["day"] : i === 7 ? ["delivery-01"] : [],
    limit: "1.400",
  }));
  const b = createBook(cfg);
  assert.equal(b.submit(quoteAi).code, "reserved");
  assert.equal(b.submit(quoteRobot).code, "group_limit");
  assert.ok(b.snapshot().groups.every((x) => x.available === "1.100"));
  cfg.groups.push({
    id: "g8",
    parent: "g7",
    jobs: ["delivery-01"],
    limit: "1.400",
  });
  cfg.groups[7].jobs = [];
  assert.throws(() => definePolicy(cfg), /group_depth/);
});
test("a lost reply never frees room. A separate decline permits a new quote", async () => {
  const cfg = await grouped();
  const b = createBook(cfg);
  b.submit(quoteAi);
  const second = { ...quoteRobot, at: 300 };
  assert.equal(b.submit(second).code, "group_limit");
  assert.equal(b.snapshot().groups[0].held, "0.300");
  assert.equal(
    b.submit({ ...ai, type: "decline", id: "supplier-cancelled", at: 301 })
      .code,
    "declined",
  );
  assert.equal(b.submit(second).replayed, true);
  assert.equal(b.snapshot().held, "0.000");
  assert.equal(b.submit({ ...second, id: "retry", at: 302 }).code, "reserved");
  assert.equal(b.snapshot().groups[0].held, "1.200");
  assert.deepEqual(restore(cfg, b.exportLog()).snapshot(), b.snapshot());
});
test("partial delivery releases unused energy on confirmation and credits restore all ancestors", async () => {
  const cfg = await grouped();
  cfg.jobs[0].evidence.validUntil = 1000;
  const b = createBook(cfg);
  b.submit(quoteRobot);
  assert.equal(
    b.submit({
      ...robot,
      type: "meter",
      record: meter(120),
      at: 720,
      id: "sample",
    }).code,
    "verified",
  );
  assert.equal(b.snapshot().groups[0].available, "0.000");
  const confirm = {
    ...robot,
    ...asset,
    type: "confirm",
    amount: "0.48",
    at: 721,
    id: "pay",
    transaction: "tx-r",
  };
  assert.ok(b.submit(confirm).paymentRecorded);
  const [root, leaf] = b.snapshot().groups;
  assert.equal(root.spent, "0.480");
  assert.equal(leaf.remaining, "0.720");
  assert.equal(
    b.submit({ ...quoteAi, at: 722, expiresAt: 950 }).code,
    "reserved",
  );
  const refund = {
    ...robot,
    ...asset,
    type: "refund",
    id: "reimburse",
    credit: "cr",
    at: 723,
    transaction: "tx-r",
    amount: "0.18",
  };
  assert.equal(b.submit(refund).code, "refunded");
  assert.equal(b.submit(refund).replayed, true);
  assert.equal(b.submit({ ...refund, id: "dup" }).code, "credit_conflict");
  assert.deepEqual(
    b.snapshot().groups.map((g) => g.available),
    ["0.600", "0.600", "0.000"],
  );
  assert.equal(b.snapshot().spent, "0.300");
  assert.equal(verify(cfg, b.exportLog()).ok, true);
});
test("input mutations, altered group outputs and a downgrade cannot extend authority", async () => {
  const cfg = await grouped(),
    book = createBook(cfg),
    valid = structuredClone(cfg);
  cfg.groups[0].limit = "1.5";
  cfg.groups[1].jobs.splice(0, 1);
  book.submit(quoteAi);
  assert.equal(book.submit(quoteRobot).code, "group_limit");
  const change = book.snapshot();
  change.groups[0].limit = "3";
  assert.equal(book.snapshot().groups[0].limit, "1.200");
  const text = book.exportLog();
  assert.equal(JSON.parse(text).format, groupVersion);
  assert.ok(verify(valid, text).ok);
  assert.equal(verify(await grouped("1.500"), text).ok, false);
  const old = await policy();
  const prior = createBook(old);
  prior.submit(quoteAi);
  assert.equal(JSON.parse(prior.exportLog()).format, version);
  assert.ok(!Object.hasOwn(prior.snapshot(), "groups"));
  assert.equal(verify(old, text).ok, false);
  assert.equal(verify(valid, prior.exportLog()).ok, false);
  for (const change of [
    (r) => (r.format = version),
    (r) => (r.events[1].result.code = "reserved"),
    (r) => (r.final.groups[2].remaining = "9.000"),
    (r) => (r.policy.groups[2].parent = null),
    (r) => delete r.final.groups,
  ]) {
    const r = JSON.parse(text);
    change(r);
    assert.ok(!verify(valid, JSON.stringify(r)).ok);
  }
});

test("64 requests in different orders match a separate integer model with 128 groups", async () => {
  const seedPolicy = await policy();
  const price = (i) => BigInt(((i * 6947) % 35000) + 44000);
  const jobs = Array.from({ length: 64 }, (_, i) => ({
    ...seedPolicy.jobs[0],
    id: "job-" + i,
  }));
  const groups = [];
  // 8 rows of 16 groups. The first 7 jobs share one team cap and
  // reach level 8. The eighth job has its own 2-level branch.
  for (let k = 0; k < 8; k++) {
    for (let l = 0; l < 7; l++)
      groups.push({
        id: "team-" + k + "-" + l,
        parent: l ? "team-" + k + "-" + (l - 1) : null,
        limit: "0.375",
        jobs: [],
      });
    groups.push({ id: "solo-" + k, parent: null, limit: "0.069", jobs: [] });
    for (let j = 0; j < 8; j++)
      groups.push({
        id: "part-" + (k * 8 + j),
        parent: j === 7 ? "solo-" + k : "team-" + k + "-6",
        limit: "0.069",
        jobs: [jobs[k * 8 + j].id],
      });
  }
  const cfg = { ...seedPolicy, jobs, groups, budget: "2.100" };
  for (let z = 0; z < 24; z++) {
    const b = createBook(cfg);
    let global = 2100000n;
    const team = Array(8).fill(375000n);
    for (let k = 0; k < 64; k++) {
      const i = (z * 7 + k * (z * 2 + 1)) % 64,
        row = Math.floor(i / 8),
        cost = price(i),
        shared = i % 8 !== 7;
      const code =
        cost > global
          ? "budget"
          : cost > 69000n || (shared && cost > team[row])
            ? "group_limit"
            : "reserved";
      const reply = b.submit({
        ...quoteAi,
        id: "q-" + i,
        job: jobs[i].id,
        order: "o-" + i,
        unitPrice: formatMoc(cost),
      });
      assert.equal(reply.code, code);
      if (code === "reserved") {
        global -= cost;
        if (shared) team[row] -= cost;
      }
      assert.equal(parseMoc(reply.available), global);
    }
    const snapshot = b.snapshot();
    for (let i = 0; i < 8; i++) {
      const row = snapshot.groups[i * 16];
      assert.equal(parseMoc(row.remaining), team[i]);
      assert.equal(
        parseMoc(row.available),
        global < team[i] ? global : team[i],
      );
    }
    assert.ok(verify(cfg, b.exportLog()).ok);
  }
});
