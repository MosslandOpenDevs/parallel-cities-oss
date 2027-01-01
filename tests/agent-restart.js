import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  readJob,
  restartTrace,
  restartPrefix,
  checkRestart,
} from "../agent-restart.js";

const cases = ["pass", "pending", "decline"];
const expected = [
  [
    { charged: 3, held: 0, available: 3 },
    { charged: 0, held: 3, available: 3 },
    { charged: 4, held: 0, available: 2 },
  ],
  [
    { charged: 7, held: 0, available: 0 },
    { charged: 4, held: 3, available: 0 },
    { charged: 4, held: 0, available: 3 },
  ],
];
let rows = 0;
for (const cap of [6, 7])
  for (const [i, answer] of cases.entries())
    for (const reverse of [false, true]) {
      const log = restartTrace(cap, answer, reverse);
      assert.deepEqual(log.summary, expected[cap - 6][i]);
      assert.equal(
        log.events.find((e) => e.action === "retry").code,
        "duplicate",
      );
      assert.equal(
        log.events.filter((e) => e.action === "answer")[0].code,
        ["settled", "pending", "released"][i],
      );
      assert.equal(
        log.events.filter((e) => e.code === "settled" && e.service === "assay")
          .length,
        answer === "pass" ? 1 : 0,
      );
      assert.deepEqual(checkRestart(JSON.stringify(log, null, 2)), log);
      const raw = JSON.stringify(log);
      for (const text of [
        raw.replace('{"format":', '{"cap":6,"format":'),
        raw.replace('"verdict":', '"extra":true,"verdict":'),
        raw.replace('"charged":0', '"charged":-0'),
        raw.replace('"charged":0', '"charged":0.000000'),
        raw.replace('"held":3', '"held":2'),
        raw.replace('"assay"', '"calendar"'),
        raw.replace('"duplicate"', '"held"'),
        raw.replace('"reserve"', '"answer"'),
        raw + " ".repeat(18000),
      ])
        assert.equal(checkRestart(text), null);
      for (let k = 0; k < log.events.length; k++) {
        const row = log.events[k];
        assert.equal(row.charged + row.held + row.available, cap);
        assert.ok(Math.min(row.charged, row.held, row.available) >= 0);
        const prefix = restartPrefix(
          cap,
          answer,
          log.events.slice(0, k).map((e) => e.action),
        );
        assert.equal(checkRestart(JSON.stringify(prefix)), null);
        const changed = structuredClone(log);
        changed.events[k].available++;
        assert.equal(checkRestart(JSON.stringify(changed)), null);
        rows++;
      }
    }
assert.throws(() => restartPrefix(6, "pending", ["reserve", "reserve"]));
assert.throws(() => restartPrefix(7, "pass", ["reserve", "answer"]));
assert.throws(() => restartTrace(8, "pass"));
assert.throws(() => restartTrace(7, "__proto__"));

// Paired MuJoCo demo output, g1-review-v1, 24 N·s at 247.5 degrees.
// Physical Simulation Lab, /robots/workspace/, reproducible at +864 ms.
const good = {
  record: {
    schema: "g1-review-v1",
    mode: "job",
    scenario: "clean",
    target: "B",
    restore: false,
    times: [0, 100, 864, 892],
    matches: [true, true],
    data: {
      protocol: {
        schema: "g1-review-v1",
        engine: "MuJoCo WASM 4.1.0",
        protocol: "g1-pulse-v1",
        step: 0.002,
        duration: 8,
        command: 1,
        controlSteps: 10,
        baseMs: 2400,
        fallHeight: 0.5,
        supportN: 20,
        modelSha256:
          "83c571f165a5699427072871106827a753b31fbb8e1637e4d54696c18bf89bc3",
        policySha256:
          "77056bd2f7f819cba00d5b6b76eb2ec66d42d8b4a4f5b258aeac8ea655c2875a",
        timesMs: [0, 100, 864, 892],
        units: "ms,deg,N·s,N,m",
        limits: { N: 0.01, m: 0.00001, ms: 0 },
      },
      terms: {
        code: "Apache-2.0",
        modelPolicy: "BSD-3-Clause",
        notice: "robots/g1/UNITREE-LICENSE.txt",
        scope: "simulation",
      },
      A: {
        durationMs: 100,
        directionDeg: 247.5,
        impulseNs: 24,
        phaseMs: 0,
        fallMs: null,
        samples: [
          [0, 205.80816876475728, 0.7640968820229441],
          [266.7691215927542, 0, 0.7510299016209228],
          [346.77051309218734, 0, 0.7539920170254077],
          [261.0259266389004, 0, 0.7575528576788809],
        ],
      },
      B: {
        durationMs: 100,
        directionDeg: 247.5,
        impulseNs: 24,
        phaseMs: 50,
        fallMs: 892,
        samples: [
          [751.1718939776505, 0, 0.75757947359014],
          [282.5262639115651, 0, 0.7508416662831041],
          [0, 0, 0.5475149671074547],
          [0, 0, 0.4983587428860767],
        ],
      },
    },
    issues: [],
    points: 100,
    approved: true,
  },
  sha256: "db12dbcf6aab6fbcb22ed227a9adad60063723fafe71b003fa99e8354dae1286",
};
const body = JSON.stringify(good);
const signRecord = (record) =>
  JSON.stringify({
    record,
    sha256: createHash("sha256").update(JSON.stringify(record)).digest("hex"),
  });
assert.deepEqual(await readJob(body), { scenario: "clean", verdict: "pass" });
const altered = structuredClone(good.record);
altered.data.B.samples[2][0] = 80;
assert.equal(await readJob(signRecord(altered)), null);
Object.assign(altered, {
  approved: false,
  points: 0,
  issues: ["load"],
  scenario: "load",
});
assert.deepEqual(await readJob(signRecord(altered)), {
  scenario: "load",
  verdict: "pending",
});
for (const text of [
  body.replace('"approved":true', '"approved":false,"approved":true'),
  body.replace('"points":100', '"points":10'),
  body.replace('"record":', '"extra":1,"record":'),
  signRecord({ ...altered, approved: true, points: 100 }),
  JSON.stringify({ record: good.record, sha256: "0".repeat(64) }),
  body + " ".repeat(17000),
  "null",
  "{",
  "{}",
])
  assert.equal(await readJob(text), null);
console.log(rows + " restart transitions, G1 record and replay checks passed");
if (process.argv.includes("--workers")) {
  const { exercise } = await import("../scripts/agent-restart.js");
  for (const cap of [6, 7])
    for (const [i, answer] of cases.entries()) {
      const actual = await exercise(cap, answer, true);
      assert.deepEqual(actual.summary, expected[cap - 6][i]);
    }
  console.log(
    "6 SQLite runs with pre-commit exit, post-commit exit, two processes and altered rows passed",
  );
}
