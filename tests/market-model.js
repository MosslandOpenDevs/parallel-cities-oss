import assert from "node:assert/strict";
import {
  historyByYear,
  stationPoints,
  calendarPeriods,
  schedule,
} from "../market-observations.js";
import { comparisonPairs } from "../market-network.js";
import {
  cards,
  comparison,
  compareNetwork,
  decisionFile,
  fitGroups,
  limits,
  matchRecord,
  route,
  summarize,
  threshold,
  validateRows,
  whatIf,
} from "../market-model.js";
import {
  calendarState,
  consult,
  itinerary,
  learningRoute,
  progress,
  score,
} from "../market-residents.js";
import { sampleVote, voteResult, readVote } from "../market-ballot.js";

const bytes = (value) => new TextEncoder().encode(value).buffer;
const encode = (value) => bytes(JSON.stringify(value));
const gapOf = ([a, b]) => a - b;
assert.deepEqual(stationPoints, [
  [127.086162, 37.511687],
  [127.073704, 37.511022],
]);
assert.equal(cards(19, 100), 0);
assert.equal(cards(20, 100), 1);
assert.equal(cards(8000, 100), 100);
assert.equal(
  fitGroups([
    ["a", 1, 5],
    ["b", 7, 11],
  ]),
  null,
);
assert.deepEqual(
  fitGroups([
    ["a", 0, 0],
    ["b", 1, 3],
    ["c", 1, 13],
    ["d", 1, 15],
  ]),
  { means: [1, 13], boundary: 7 },
);
for (const rows of [
  null,
  [],
  [["day", NaN, 0]],
  [["day", null, 4]],
  [["day", -1, 2]],
  [["day", 0, 2.1]],
])
  assert.throws(() => validateRows(rows));

const totals = {
  2023: [
    [3619, 2476],
    [3619, 3296],
    [3619, 3390],
  ],
  2024: [
    [3752, 2654],
    [3752, 3875],
    [3752, 4073],
  ],
  2025: [
    [3731, 2739],
    [3731, 3610],
    [3731, 3735],
  ],
};
for (const [yearS, records] of Object.entries(historyByYear)) {
  const year = Number(yearS);
  const dates = [];
  for (
    let d = Date.UTC(year, 0, 1);
    d < Date.UTC(year + 1, 0, 1);
    d += 86400000
  )
    if (new Date(d).getUTCDay() === 6)
      dates.push(new Date(d).toISOString().slice(0, 10));
  assert.deepEqual(
    records.map((r) => r[0]),
    dates,
  );
  assert.equal(records.length, 52);
  for (const [j, limit] of limits.entries()) {
    const record = decisionFile(year, limit);
    assert.deepEqual(matchRecord(encode(record)), { year, limit });
    const report = summarize(record.rows, limit);
    assert.deepEqual(report.given, totals[year][j]);
    const n = report.weeks.filter((w, i) => {
      const omitted = summarize(
        record.rows.filter((_, j) => i !== j),
        limit,
      );
      assert.equal(omitted.gap, report.gap - gapOf(w.amount));
      return omitted.winner !== report.winner;
    });
    assert.deepEqual(n, report.unstable);
    const bad = structuredClone(record);
    bad.rows[0][2]++;
    assert.throws(() => matchRecord(encode(bad)));
    assert.notEqual(bad.rows[0][2], records[0][2]);
    for (const invalid of [
      { ...record, year: String(year) },
      { ...record, extra: 1 },
      { ...record, hour: 14 },
      { ...record, limit: 105 },
      { ...record, kind: "ballots" },
      { ...record, stations: [218, 217] },
      { ...record, rows: record.rows.slice(1) },
      { ...record, rows: record.rows.slice().reverse() },
    ])
      assert.throws(() => matchRecord(encode(invalid)));
    for (const wrong of [
      '{"percent":5,' + JSON.stringify(record).slice(1),
      JSON.stringify(record).replace(
        '"hour":13',
        '"hour":13.00000000000000001',
      ),
    ])
      assert.throws(() => matchRecord(bytes(wrong)));
  }
}
assert.throws(() => matchRecord(new Uint8Array([255])));
assert.throws(() => matchRecord(new ArrayBuffer(65537)));
assert.throws(() => comparison(2023, 100));
assert.throws(() => comparison(2024, 10));
assert.deepEqual(route("?year=2024&pick=A&limit=100&date=2024-01-06"), {
  year: 2024,
  limit: 100,
  pick: "A",
  date: "2024-01-06",
});
assert.deepEqual(
  route("?year=2024&year=2025&pick=X&limit=100x&date=2025-01-04"),
  { year: 2025, limit: 250, pick: null, date: null },
);
assert.deepEqual(learningRoute("?mode=roam&policy=1&cost=0&cost=3"), {
  mobile: true,
  policy: 1,
  cost: 0,
  size: 7,
});
assert.deepEqual(learningRoute("?mode=x&policy=3&cost=51"), {
  mobile: false,
  policy: 1,
  cost: 0,
  size: 7,
});
const demo = comparison(2025, 250);
assert.equal(demo.before.gap, -123);
assert.equal(demo.after.gap, 121);
assert.deepEqual(
  demo.before.effects.map((e) => e.size),
  [44, 8],
);
assert.deepEqual(
  demo.after.effects.map((e) => e.size),
  [47, 5],
);
assert.equal(demo.after.effects[1].venueDays, 5);
assert.equal(demo.after.onCalendar, 24);
assert.equal(demo.after.weeks[demo.after.pivot].date, "2025-10-11");
assert.deepEqual(demo.before.recommendations, [0, 1]);
assert.deepEqual(demo.before.total, [75577, 97058]);
assert.deepEqual(demo.before.wins, [37, 15]);
assert.equal(threshold(demo.before), 7);
assert.equal(Math.round(whatIf(demo.before, 7)), 75);
assert.equal(whatIf(demo.before, 8), -123);
assert.equal(whatIf(demo.before, -1), null);
assert.equal(whatIf(demo.before, 8.5), null);
assert.equal(whatIf(demo.before, 53), null);
assert.equal(comparison(2025, 275).after.unstable.length, 13);
assert.equal(comparison(2025, 275).after.gap, -4);
assert.equal(demo.before.unstable.length, 8);

const excluded = new Set();
for (const [date, lists] of Object.entries(schedule)) {
  const flags = calendarState(date);
  for (const [i, venue] of lists.entries()) {
    for (const id of venue)
      if (calendarPeriods[id][3] >= date) excluded.add(date);
    assert.equal(
      flags[i],
      venue.some((id) => calendarPeriods[id][3] < date),
    );
  }
}
assert.deepEqual(
  [...excluded],
  ["2023-06-17", "2024-02-24", "2025-04-12", "2025-04-26"],
);
assert.equal(comparisonPairs.length, 107);
const paired = new Set();
for (const [line, station, a, b, years] of comparisonPairs) {
  assert.notEqual(line, 2);
  for (const name of [a, b])
    assert.ok(!["잠실", "잠실나루", "잠실새내", "종합운동장"].includes(name));
  for (const code of [station, station + 1]) {
    const id = line + "/" + code;
    assert.ok(!paired.has(id));
    paired.add(id);
  }
  assert.equal(years.length, 3);
  for (const both of years)
    for (const weeks of both) {
      assert.equal(weeks.length, 52);
      assert.ok(weeks.every((v) => Number.isInteger(v) && v >= 0));
    }
}

for (const year of [2024, 2025])
  for (const limit of limits) {
    const model = comparison(year, limit);
    const cross = compareNetwork(comparisonPairs, year, limit);
    assert.equal(
      cross.stats.every((r) => r.won + r.lost + r.draw === 107),
      true,
    );
    if (limit === 250)
      assert.equal(
        cross.examples.filter((e) => e.changed).length,
        year === 2024 ? 3 : 1,
      );
    assert.deepEqual(model.groups, fitGroups(historyByYear[year - 1]));
    const result = itinerary(model);
    assert.equal(result.splits.length, year === 2024 ? 6 : 18);
    for (const day of result.weeks) {
      const known = model.before.weeks;
      assert.ok(day.peers.every((r) => r.week.date < year + "-01-01"));
      assert.equal(new Set(day.peers.map((r) => r.week.date)).size, 7);
      // Replacing the observed outcome must not change any choices.
      const changed = {
        ...model.after.weeks[day.i],
        counts: [0, 100000],
        amount: [0, limit],
      };
      assert.deepEqual(consult(known, changed).choices, day.choices);
    }
    for (const [k, r] of result.strategies.entries()) {
      assert.equal(r.stops.length, 52);
      for (const cost of [0, 13, 20, 50]) {
        const series = progress(model, result, k, cost);
        assert.equal(series.at(-1), score(r, cost) - r.baseline);
      }
      assert.throws(() => score(r, -1));
    }
  }
assert.equal(learningRoute("?size=5").size, 5);
assert.equal(learningRoute("?size=9&size=7").size, 7);
assert.equal(learningRoute("?size=1").size, 7);
assert.equal(learningRoute("?size=8").size, 7);
assert.deepEqual(
  itinerary(demo, 5).strategies.map((r) => score(r, 20)),
  [3541, 3809, 3923],
);
assert.deepEqual(
  itinerary(demo, 9).strategies.map((r) => score(r, 20)),
  [3639, 3412, 3647],
);
const replay = itinerary(demo);
assert.deepEqual(
  replay.strategies.map((r) => [r.given, r.moves]),
  [
    [3856, 4],
    [4164, 22],
    [3873, 20],
  ],
);
assert.deepEqual(
  replay.strategies.map((r) => score(r, 20)),
  [3776, 3724, 3473],
);
const vote = sampleVote();
assert.deepEqual(readVote(encode(vote)), vote);
assert.deepEqual(voteResult(vote), {
  totals: [15, 12],
  wins: [1, 2],
  choices: [0, 1],
});
assert.deepEqual(voteResult({ rows: [["G1", 1, 1]] }).choices, [null, null]);
for (const bad of [
  { ...vote, rows: [] },
  { ...vote, rows: [["A1", 1, 5]] },
  { ...vote, rows: [["G1", 5000001, 5]] },
  { ...vote, kind: "stations" },
  { ...vote, extra: true },
])
  assert.throws(() => readVote(encode(bad)));
console.log(
  "Jamsil · 9 annual cases, 468 omissions, 107 pairs and 312 held-out decisions passed",
);
