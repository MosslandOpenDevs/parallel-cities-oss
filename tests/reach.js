import assert from "node:assert/strict";
import {
  names,
  network,
  choices,
  evaluate,
  modes,
  limits,
  parse,
  routes,
  trace,
} from "../reach-model.js";

const length = (pts) =>
  pts
    .slice(1)
    .reduce(
      (total, [x, z], i) => total + Math.hypot(x - pts[i][0], z - pts[i][1]),
      0,
    );
const same = (a, b) => assert(Math.abs(a - b) < 1e-6, `${a} vs ${b}`);
// An independent scan of unsettled nodes uses neither the route heap nor its edge weights.
function distances(net, target, closed) {
  const { xy } = net,
    links = xy.map(() => []),
    done = new Uint8Array(xy.length),
    d = new Float64Array(xy.length).fill(Infinity);
  net.segments.forEach(({ a, b }, i) => {
    if (i === closed) return;
    links[a].push(b);
    links[b].push(a);
  });
  d[target] = 0;
  for (let steps = 0; steps < xy.length; steps++) {
    let u = -1,
      best = Infinity;
    for (let i = 0; i < d.length; i++)
      if (!done[i] && d[i] < best) {
        best = d[i];
        u = i;
      }
    assert.notEqual(u, -1);
    done[u] = 1;
    for (const v of links[u]) {
      const dx = xy[u][0] - xy[v][0],
        dz = xy[u][1] - xy[v][1];
      d[v] = Math.min(d[v], best + Math.sqrt(dx * dx + dz * dz));
    }
  }
  return d;
}
let nodes = 0,
  segments = 0,
  footprints = 0,
  paths = 0,
  studies = 0,
  items = 0;
assert.equal(names.length, 8);
assert.equal(new Set(names).size, 8);
for (const id of names) {
  const net = network(id),
    { xy, orders, candidates } = net;
  assert.equal(orders.length, 48);
  assert.equal(candidates.length, 5);
  assert.equal(new Set([...orders, ...candidates]).size, 53);
  assert.equal(new Set(net.closed.map((x) => x.idx)).size, 3);
  const indices = new Map(xy.map((pt, i) => [pt, i]));
  for (const point of xy)
    for (const v of point) assert(Number.isFinite(v) && Math.abs(v) <= 600.01);
  for (const polygon of net.blocks)
    assert(
      polygon.length >= 6 &&
        polygon.length % 2 === 0 &&
        polygon.every((v) => Number.isFinite(v) && Math.abs(v) <= 601),
    );
  assert.equal(net.edgeIds.size, net.segments.length);
  const checks = new Map();
  for (const tree of [...net.to, ...net.closed.map((c) => c.tree)]) {
    const actual = distances(net, tree.site, tree.skip);
    checks.set(tree, actual);
    for (let u = 0; u < xy.length; u++) same(tree.distance[u], actual[u]);
    for (const u of orders) {
      const points = trace(net, tree, u);
      assert.equal(points[0], xy[u]);
      assert.equal(points.at(-1), xy[tree.site]);
      assert.equal(new Set(points).size, points.length);
      for (let i = 1; i < points.length; i++) {
        const from = indices.get(points[i - 1]),
          to = indices.get(points[i]);
        assert(
          net.adj[from].some(([v, , idx]) => v === to && idx !== tree.skip),
        );
      }
      same(length(points), actual[u]);
      paths++;
    }
  }
  nodes += xy.length;
  segments += net.segments.length;
  footprints += net.blocks.length;
  for (const mode of modes)
    for (let i = 0; i < choices(mode); i++)
      for (const limit of limits) {
        const result = evaluate(id, mode, i, limit);
        const sel = parse(
          `?city=${id}&mode=${mode}&limit=${limit}&choice=${i}`,
        );
        assert.deepEqual(sel, {
          id,
          mode,
          limit,
          choice: i,
          i: result.focus,
          view: "scene",
        });
        let before = 0,
          after = 0,
          changed = 0,
          both = 0,
          totalA = 0,
          totalB = 0;
        for (const r of result.rows) {
          const route = routes(result, r.i);
          assert.equal(r.node, orders[r.i]);
          const dist = (tree) => checks.get(tree)[r.node];
          const a =
            mode === "radius"
              ? length([xy[r.node], xy[candidates[i]]])
              : dist(net.to[0]);
          const b =
            mode === "second"
              ? Math.min(a, dist(net.to[i + 1]))
              : mode === "radius"
                ? dist(net.to[i])
                : dist(net.closed[i].tree);
          same(a, r.a);
          same(b, r.b);
          same(length(route.a), a);
          same(length(route.b), b);
          if (mode === "second") assert(b <= a + 1e-6);
          else assert(a <= b + 1e-6);
          same(b - a, r.change);
          assert.equal(a <= limit, r.first);
          assert.equal(b <= limit, r.last);
          if (a <= limit) before++;
          if (b <= limit) after++;
          if (a <= limit && b <= limit) both++;
          if (Math.abs(a - b) > 0.001) changed++;
          totalA += a;
          totalB += b;
          items++;
        }
        assert.deepEqual(
          [before, after, changed, before + after - 2 * both],
          [result.before, result.after, result.changed, result.crossing],
        );
        same(totalA, result.totalA);
        same(totalB, result.totalB);
        if (result.crossing)
          assert.notEqual(
            result.rows[result.focus].first,
            result.rows[result.focus].last,
          );
        studies++;
      }
}
const one = evaluate("nairobi", "radius", 0, 550),
  two = evaluate("nairobi", "second", 1, 550);
assert.deepEqual(
  [
    one.before,
    one.after,
    Math.round(one.rank[0].a),
    Math.round(one.rank[0].b),
    two.after,
    two.changed,
  ],
  [32, 18, 488, 879, 30, 18],
);
assert.deepEqual(
  parse(
    "?city=constructor&mode=__proto__&origin=-1&view=none&limit=0&choice=9",
  ),
  parse(""),
);
for (const change of [
  ["x", "radius", 0, 550],
  ["dubai", "radius", 2.5, 550],
  ["tokyo", "second", 4, 350],
  ["london", "closed", 3, 750],
  ["paris", "closed", 0, 0],
  ["addis", "test", 0, 350],
])
  assert.throws(() => evaluate(...change), RangeError);
assert.throws(() => routes(one, 48), RangeError);
assert.deepEqual(
  [nodes, segments, footprints, studies, items, paths],
  [9397, 10220, 9046, 288, 13824, 3072],
);
console.log("Neighbourhoods", {
  nodes,
  segments,
  footprints,
  studies,
  items,
  paths,
});
