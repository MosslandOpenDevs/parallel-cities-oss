import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import {
  current,
  names,
  plans,
  prices,
  seats,
  limits,
  high,
  low,
  count,
  full,
  has,
  digits,
  planChange,
  canMove,
  profileCSV,
  rangeCSV,
  moc,
  nextCity,
} from "../festival-model.js";
import {
  surface,
  mask,
  segment,
  state,
  firstHit,
} from "../festival-surface.js";
import { cells } from "../festival-heights.js";
import { tasks, lessons, chapters } from "../festival-stories.js";
import { album, compare } from "../festival-ledger.js";
const all = process.argv.includes("--full");
const raw = async (name) =>
  readFile(new URL("../" + name, import.meta.url), "utf8");
const close = (a, b, label) =>
  assert.ok(
    Number.isFinite(a) && Math.abs(a - b) < 2e-7,
    label + " " + a + " vs " + b,
  );
assert.equal(names.length, 30);
assert.equal(Object.keys(cells).length, 30);
assert.deepEqual(Object.keys(tasks), names);
assert.equal(chapters.length, 6);
assert.equal(new Set(Object.values(tasks).flat()).size, 90);
assert.deepEqual(
  (await raw("scripts/festival-cities.tsv"))
    .trim()
    .split("\n")
    .map((v) => v.split("\t")[0]),
  names,
);
const lock = JSON.parse(await raw("scripts/festival-tiles.json"));
for (const [k, v] of Object.entries(lock)) {
  assert.match(k, /^12\/\d+\/\d+\.png$/);
  assert.match(v, /^[0-9a-f]{64}$/);
}
// Independent oracle. Intersect the segment with each finite triangle edge
// using integer cross products. No samples from the interpolation routine.
function exact(a, b, values) {
  const at = (x, y) => values[y * 97 + x];
  const sx = b[0] - a[0],
    sy = b[1] - a[1];
  const src = at(...a) + 4,
    dst = at(...b);
  let h = 1;
  const ts = new Map();
  function edge(x, y, i, j) {
    let d = sx * j - sy * i;
    if (!d) return;
    let n = (x - a[0]) * j - (y - a[1]) * i;
    let u = (x - a[0]) * sy - (y - a[1]) * sx;
    if (d < 0) {
      n = -n;
      u = -u;
      d = -d;
    }
    if (n <= 0 || n > d || u < 0 || u > d) return;
    const z = at(x, y) * (d - u) + at(x + i, y + j) * u;
    h = Math.max(h, Math.floor((z - src * (d - n) - dst * n) / n) + 1);
    ts.set(n / d, z / d);
  }
  const x0 = Math.min(a[0], b[0]) - 1,
    x1 = Math.max(a[0], b[0]),
    y0 = Math.min(a[1], b[1]) - 1,
    y1 = Math.max(a[1], b[1]);
  for (let x = x0; x <= x1; x++)
    for (let y = y0; y <= y1; y++) {
      edge(x, y, 1, 0);
      edge(x, y, 0, 1);
      edge(x + 1, y, -1, 1);
    }
  return { h, ts };
}
let rays = 0,
  contacts = 0,
  points = 0,
  combos = 0,
  moves = 0,
  journals = 0,
  audits = 0,
  angles = 0;
function checkRay(land, r) {
  const a = exact(r.from, r.to, land.values);
  assert.equal(a.h, r.minimum, "first whole metre");
  assert.equal(a.ts.size, r.profile.length - 1);
  for (const p of r.profile.slice(1)) {
    close(a.ts.get(p.t), p.z, "surface crossing");
    if (Math.abs(p.needed + 1 - a.h) < 1e-7) contacts++;
    points++;
  }
  for (const h of new Set([Math.max(1, a.h - 1), a.h, 5, 250])) {
    if (h > 1000) continue;
    const v = state(r, h),
      q = firstHit(v);
    assert.equal(v.visible, h >= a.h);
    assert.equal(q === null, v.visible);
    if (q) {
      close(q.z, land.z(q.x, q.y), "obstruction");
      close(q.z, r.source + q.t * (r.target + h - r.source), "ray");
      for (const p of r.profile)
        if (p.t < q.t - 1e-7) assert.ok(p.line + h * p.t >= p.z - 1e-7);
    }
  }
  return a.h;
}
function independently(m, limit) {
  const f = (bits) =>
    Array.from({ length: 7 }, (_, i) => i + 1).filter(
      (i) => Math.floor(bits / 2 ** (i - 1)) % 2 === 1,
    );
  const opts = [[], [1], [2], [1, 2]].map((keys, i) => {
    const list = f(m[0]),
      paid = keys.flatMap((k) => f(m[k]));
    const price = keys.reduce((v, k) => v + [0, 120, 180][k], 0);
    const unique = new Set([...list, ...paid]);
    const valid =
      price <= limit &&
      keys.length > 0 &&
      keys.every((k) =>
        f(m[k]).some(
          (v) =>
            !list.includes(v) &&
            keys.every((i) => i === k || !f(m[i]).includes(v)),
        ),
      );
    return {
      id: ["A", "B", "C", "BC"][i],
      unique,
      price,
      valid,
      delta: unique.size - list.length,
      duplicates: list.length + paid.length - unique.size,
    };
  });
  const best = opts
    .filter((x) => x.price <= limit)
    .sort((a, b) => a.price - b.price)
    .reduce((p, q) => (p.unique.size >= q.unique.size ? p : q));
  return { best, opts };
}
for (const [idx, city] of names.entries()) {
  const s = current({ city });
  const { land, site, show } = s.r;
  const bytes = Buffer.from(cells[city], "base64");
  assert.equal(bytes.length, 97 * 97 * 2);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), site.digest);
  assert.equal(site.id, city);
  assert.equal(Math.max(...land.values), site.hi);
  assert.equal(Math.min(...land.values), site.lo);
  assert.equal(land.z(48, 48), site.mid);
  assert.deepEqual(land.coordinate([48, 48]), site.xy);
  assert.ok(lessons[show.lesson]);
  assert.equal(tasks[city].length, 3);
  assert.equal(nextCity(city, 30), city);
  assert.equal(nextCity(city, -1), names[(idx + 29) % 30]);
  assert.equal(s.custom, false);
  assert.equal(canMove(s.r, show.cameras[0]), true);
  assert.equal(s.test.visible, false);
  for (const p of [...show.cameras, ...show.lamps]) {
    assert.ok(land.local(p));
  }
  for (const p of [
    ...show.cameras.slice(1),
    ...show.lamps,
    [96, 20],
    [4, 0],
    [-1, 0],
    [1.22, 44],
  ])
    assert.equal(canMove(s.r, p), false);
  const arr = s.cameras.map((v) =>
    v.rays.map((r) => {
      rays++;
      return checkRay(land, r);
    }),
  );
  assert.deepEqual(s.masks, show.check);
  assert.equal(count(s.masks[0]), s.rows[0].size);
  const sizes = s.rows.map((e) => e.size),
    [a, b, c] = s.masks;
  switch (show.lesson) {
    case "team":
      assert.ok(sizes[1] < 7 && sizes[2] < 7 && sizes[3] === 7);
      break;
    case "swap":
      assert.ok(count(b) > count(c) && sizes[1] < sizes[2]);
      break;
    case "rise":
      assert.ok(
        s.cameras[0].minimum > show.start && s.cameras[0].minimum <= high,
      );
      break;
    case "cheap":
      assert.ok(sizes[1] === 7 && sizes[2] === 7 && s.best.id === "B");
      break;
    case "dark":
      assert.ok(sizes[3] === 6 && s.target.height > show.start);
      break;
    default:
      assert.fail(city);
  }
  for (const budget of limits) {
    let first = Infinity;
    for (let height = low; height <= high; height++) {
      const v = current({ city, height, limit: budget });
      const m = arr.map((rays) =>
        rays.reduce((sum, z, i) => sum + (z <= height ? 2 ** i : 0), 0),
      );
      assert.deepEqual(v.masks, m);
      const check = independently(m, budget);
      assert.equal(v.best.id, check.best.id);
      assert.equal(v.best.size, check.best.unique.size);
      assert.ok(v.best.id === "A" || v.best.allowed);
      if (v.best.size === 7) first = Math.min(first, height);
      for (let j = 0; j < 4; j++) {
        const r = v.rows[j],
          q = check.opts[j];
        assert.equal(r.fee, q.price);
        assert.equal(r.size, q.unique.size);
        assert.equal(r.add, q.delta);
        assert.equal(r.overlap, q.duplicates);
        assert.equal(r.allowed, q.valid);
      }
      combos++;
    }
    const aim = current({ city, limit: budget }).target;
    assert.equal(Math.max(aim.height, low), first);
  }
  assert.equal(rangeCSV(s).trim().split("\r\n").length, 247);
  for (let i = 0; i < 3; i++)
    for (let light = 1; light <= 7; light++) {
      const st = current({ city, camera: seats[i], light });
      const rows = profileCSV(st).trim().split("\r\n");
      assert.equal(rows.length - 1, st.test.ray.profile.length);
      assert.equal(rows[1].split(",")[1], seats[i]);
      angles++;
    }
  const increment = all ? 6 : 31;
  for (let y = 2; y < 96; y += increment)
    for (let x = 2; x < 96; x += increment) {
      const ok = canMove(s.r, [x, y]);
      const u = current({ city, x, y });
      if (!ok) {
        assert.equal(u.custom, false);
        continue;
      }
      assert.deepEqual(u.cameras[0].position, [x, y]);
      const r = u.cameras[0].rays;
      if (all) for (const line of r) checkRay(land, line);
      assert.equal(u.masks[0], mask(r, show.start));
      moves++;
    }
  for (const choice of plans)
    for (const limit of limits) {
      const v = current({ city, choice, limit, phase: "hold" }),
        { bid } = v;
      if (!bid.allowed) {
        assert.equal(v.config.phase, "none");
        assert.equal((await album({ ...v.config, phase: "hold" })).ok, false);
        continue;
      }
      assert.equal(planChange(v.config, { camera: "C" }).phase, "hold");
      assert.equal(planChange(v.config, { light: 1 }).phase, "hold");
      for (const k of ["choice", "x", "y", "limit", "height", "city"])
        assert.equal(planChange(v.config, { [k]: v.config[k] }).phase, "none");
      let last = "";
      for (const phase of [
        "hold",
        "missing",
        "replace",
        "repeat",
        "confirm",
        "retry",
      ]) {
        const input = { ...v.config, phase };
        const log = await album(input),
          { snapshot, events } = log;
        assert.ok(log.ok);
        const paid =
          phase === "hold"
            ? []
            : phase === "missing"
              ? bid.keys.slice(0, -1)
              : bid.keys;
        assert.deepEqual(
          events.filter((e) => e.code === "paid").map((e) => e.camera),
          paid,
        );
        const cost = paid.reduce((a, b) => a + prices[b], 0);
        assert.equal(snapshot.spent, moc(cost));
        assert.equal(snapshot.held, moc(bid.fee - cost));
        assert.equal(snapshot.available, moc(limit - bid.fee));
        assert.equal(
          log.paidMask,
          paid.reduce((bits, k) => bits | s.masks[k], s.masks[0]),
        );
        if (phase === "missing") assert.equal(events.at(-1).code, "unverified");
        if (["repeat", "retry"].includes(phase))
          assert.equal(events.at(-1).code, "duplicate");
        if (all || ["repeat", "missing"].includes(phase)) {
          const saved = JSON.stringify(log.proof);
          assert.ok(await compare(input, saved));
          if (last) assert.ok(!(await compare(input, last)));
          const bad = { ...log.proof, paidMask: log.paidMask ^ 1 };
          assert.ok(!(await compare(input, JSON.stringify(bad))));
          if (log.proof.files.length) {
            const changed = JSON.parse(saved);
            changed.files[0].lights.push(8);
            assert.ok(!(await compare(input, JSON.stringify(changed))));
          }
          last = saved;
          audits++;
        }
        journals++;
      }
    }
}
assert.ok(contacts > 0);
const v = current({ city: "medellin" });
assert.deepEqual(v.masks.map(count), [3, 5, 4]);
assert.equal(v.target.height, 74);
assert.equal(current({ city: "loja" }).cameras[0].minimum, 81);
assert.equal(current({ city: "kandy" }).cameras[0].minimum, 68);
assert.equal(current({ city: "nagasaki" }).cameras[0].minimum, 120);
assert.ok(current({ city: "keelung", height: 45 }).best.size === 7);
for (const bad of [
  "toString",
  "__proto__",
  "",
  null,
  undefined,
  "none",
  "<x>",
]) {
  const u = current({
    city: bad,
    x: bad,
    mode: bad,
    phase: bad,
    choice: bad,
    height: "1.2",
    limit: "181",
    light: bad,
  });
  assert.deepEqual(u.config, v.config);
}
console.log(
  JSON.stringify({
    cities: names.length,
    tiles: Object.keys(lock).length,
    rays,
    angles,
    points,
    contacts,
    combos,
    moves,
    journals,
    audits,
  }),
);
