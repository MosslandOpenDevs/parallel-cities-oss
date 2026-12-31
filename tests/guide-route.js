import { tripSuffix, cartSuffix } from "../guide-trace.js";
import assert from "node:assert/strict";
import { gallery, sample } from "../guide-model.js";
import {
  courses,
  task,
  countRight,
  readRoute,
  record,
  routeOf,
} from "../guide-route-model.js";
const wins = [
  "baabbb",
  "babbbb",
  "aabaab",
  "aaabba",
  "abbbbb",
  "aabaab",
  "ccbbbb",
  "abbaba",
  "bbbbba",
];
const set = new Set();
assert.equal(courses.length, 9);
for (const [i, course] of courses.entries()) {
  assert.equal(course.stories.length, 6);
  const result = [];
  for (const s of course.stories) {
    assert(s && gallery.includes(s));
    assert(!set.has(s.key));
    set.add(s.key);
    assert.equal(routeOf(s), course);
    const params = new URLSearchParams({
      trip: course.key,
      story: s.key,
      picks: wins[i],
    });
    const state = readRoute(params);
    assert.equal(state.story, s);
    assert.equal(record(state.choices), wins[i]);
    const x = task(s),
      models = [sample(s, 0), sample(s, 1)];
    assert(
      x.values.length === 2 &&
        x.values.every(
          (k) => typeof k === "number" && Number.isFinite(k) && k >= 0,
        ),
    );
    assert.equal(
      x.winner,
      x.values[0] === x.values[1]
        ? 2
        : x.values.indexOf((x.higher ? Math.max : Math.min)(...x.values)),
    );
    if (x.scope === "shorter")
      for (const [j, m] of models.entries())
        assert.equal(
          x.values[j],
          m.study.rows.filter((f) => f.a > f.b + 1e-6).length,
        );
    if (x.scope === "remaining")
      for (const [j, m] of models.entries())
        assert.equal(x.values[j], m.frames[23][s.id === "bangkok" ? "a" : "b"]);
    if (x.scope === "shortage")
      for (const [j, m] of models.entries())
        assert.equal(
          x.values[j],
          m.row.frames.filter((f) => f.need > f.generated).length,
        );
    result.push(x.winner);
  }
  assert.equal(record(result), wins[i]);
  assert.equal(countRight(course, result), 6);
  assert.equal(countRight(course, Array(6).fill(-1)), 0);
}
assert.equal(set.size, gallery.length);
assert.equal(readRoute(new URLSearchParams("trip=__proto__")), null);
assert.deepEqual(
  readRoute(new URLSearchParams("trip=start&story=counts-taipei&picks=abc!a-"))
    .choices,
  Array(6).fill(-1),
);
assert.throws(() => record([0, 1, 2]));
console.log(set.size, "unique questions in", courses.length, "courses");

const goodTrip = new URLSearchParams(
  "trip=start&story=cart-melbourne&side=1&from=guide&picks=acb---",
);
assert.equal(tripSuffix(goodTrip), "&trip=start&picks=acb---&details=1");
assert.equal(
  cartSuffix(goodTrip),
  "&from=guide&story=cart-melbourne&side=1&trip=start&picks=acb---&details=1",
);
for (const bad of [
  "",
  "trip=start&picks=acb---",
  "from=guide&trip=%26bad&picks=aaaaaa",
  "from=guide&trip=one&picks=%%%%%%",
  "from=guide&trip=start&picks=----",
]) {
  const params = new URLSearchParams(bad);
  assert.equal(tripSuffix(params), "");
  assert.equal(cartSuffix(params), "");
}
