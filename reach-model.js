import { grid } from "./reach-grid.js";
import { roofs } from "./reach-roofs.js";

// Every study uses the same square, number of test points and budget choices.
// A point is a synthetic origin, not an observed customer or a building door.
export const names = Object.keys(grid);
export const limits = [350, 550, 750];
export const modes = ["radius", "second", "closed"];
export const placeCount = 5;
export const sampleCount = 48;
const cache = new Map();
const straight = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const edgeKey = (u, v) => Math.min(u, v) * 100000 + Math.max(u, v);

class Heap {
  a = [];
  push(item) {
    const a = this.a;
    let i = a.push(item) - 1;
    while (i) {
      const p = (i - 1) >> 1;
      if (a[p][0] <= item[0]) break;
      a[i] = a[p];
      i = p;
    }
    a[i] = item;
  }
  take() {
    const a = this.a,
      first = a[0],
      last = a.pop();
    if (a.length) {
      let i = 0;
      for (;;) {
        let j = i * 2 + 1;
        if (j >= a.length) break;
        if (j + 1 < a.length && a[j + 1][0] < a[j][0]) j++;
        if (a[j][0] >= last[0]) break;
        a[i] = a[j];
        i = j;
      }
      a[i] = last;
    }
    return first;
  }
}
export function paths(network, site, skip = -1) {
  const { xy, adj } = network;
  if (!Number.isInteger(site) || !xy[site]) throw RangeError("site");
  const distance = new Float64Array(xy.length).fill(Infinity);
  const prev = new Int32Array(xy.length).fill(-1);
  const queue = new Heap();
  distance[site] = 0;
  queue.push([0, site]);
  while (queue.a.length) {
    const [d, u] = queue.take();
    if (d > distance[u]) continue;
    for (const [v, len, idx] of adj[u]) {
      if (idx === skip) continue;
      const step = d + len;
      if (step >= distance[v]) continue;
      distance[v] = step;
      prev[v] = u;
      queue.push([step, v]);
    }
  }
  return { distance, prev, site, skip };
}
export function trace(net, tree, origin) {
  const coords = [];
  let u = origin;
  if (!net.xy[u]) throw RangeError("unknown_origin");
  while (u !== -1 && coords.length <= net.xy.length) {
    coords.push(net.xy[u]);
    if (tree.site === u) return coords;
    u = tree.prev[u];
  }
  throw RangeError("unreachable");
}
function sites(xy, adj) {
  const nodes = xy.flatMap(([x, z], i) =>
    adj[i].length >= 2 && Math.abs(x) <= 527 && Math.abs(z) <= 527 ? [i] : [],
  );
  const candidates = [];
  for (const target of [
    [-175, -28],
    [255, -295],
    [356, 79],
    [92, 341],
    [-345, 312],
  ]) {
    const available = nodes.filter((i) => !candidates.includes(i));
    const cost = (i) =>
      straight(xy[i], target) +
      Math.max(
        0,
        190 - Math.min(...candidates.map((j) => straight(xy[i], xy[j]))),
      ) *
        2;
    const site = available.reduce((a, i) => (cost(i) < cost(a) ? i : a));
    candidates.push(site);
  }
  // Greedy farthest-point sampling avoids letting dense digitisation dominate.
  const pool = xy.flatMap(([x, z], i) =>
    adj[i].length &&
    Math.abs(x) <= 540 &&
    Math.abs(z) <= 540 &&
    !candidates.includes(i)
      ? [i]
      : [],
  );
  const orders = [],
    distances = pool.map((i) => straight(xy[i], [0, 0]));
  if (pool.length < sampleCount) throw RangeError("small_sample");
  while (orders.length < sampleCount) {
    const best = distances.indexOf(Math.max(...distances));
    const picked = pool[best];
    orders.push(picked);
    for (let i = 0; i < pool.length; i++) {
      const d = straight(xy[pool[i]], xy[picked]);
      distances[i] = orders.length === 1 ? d : Math.min(distances[i], d);
    }
  }
  return { candidates, orders };
}
function selectStreets(net) {
  const original = net.to[0],
    traversal = new Map();
  for (const origin of net.orders)
    for (let u = origin; original.prev[u] >= 0; u = original.prev[u]) {
      const idx = net.edgeIds.get(edgeKey(u, original.prev[u]));
      traversal.set(idx, (traversal.get(idx) || 0) + 1);
    }
  const result = [];
  // Sample three distinct scheduled worksites with alternative paths. The
  // effect of a closure is evaluated only after the sample has been chosen.
  for (const landmark of [
    [235, -184],
    [147, 244],
    [-213, 169],
  ]) {
    const cost = (idx) => straight(net.segments[idx].centre, landmark);
    let which;
    for (const floor of [85, 0]) {
      const choices = [...traversal.keys()]
        .filter((idx) => {
          const e = net.segments[idx];
          return !result.some(
            (r) =>
              r.idx === idx ||
              straight(e.centre, net.segments[r.idx].centre) < floor,
          );
        })
        .sort((i, j) => cost(i) - cost(j) || i - j);
      for (const idx of choices) {
        const next = paths(net, original.site, idx);
        if (next.distance.every(Number.isFinite)) {
          which = { idx, tree: next };
          break;
        }
      }
      if (which) break;
    }
    if (!which) throw RangeError("few_alternatives");
    result.push(which);
  }
  return result;
}
export function network(id) {
  if (!names.includes(id)) throw RangeError("unknown_city");
  if (cache.has(id)) return cache.get(id);
  const raw = grid[id];
  const xy = raw.nodes.map(([x, z]) => [x / 10, z / 10]);
  const adj = xy.map(() => []),
    segments = [],
    edgeIds = new Map();
  for (let i = 0; i < raw.edges.length; i += 2) {
    const a = raw.edges[i],
      b = raw.edges[i + 1],
      p = xy[a],
      q = xy[b],
      len = straight(p, q),
      idx = segments.length;
    const centre = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    edgeIds.set(edgeKey(a, b), idx);
    segments.push({ a, b, len, centre });
    adj[a].push([b, len, idx]);
    adj[b].push([a, len, idx]);
  }
  const net = {
    id,
    xy,
    segments,
    adj,
    edgeIds,
    blocks: id === "yaounde" ? roofs : raw.blocks,
    water: raw.water,
    green: raw.green,
    other: raw.other,
    ...sites(xy, adj),
  };
  net.to = net.candidates.map((site) => paths(net, site));
  net.closed = selectStreets(net);
  cache.set(id, net);
  return net;
}
export const choices = (mode) =>
  mode === "radius" ? 5 : mode === "second" ? 4 : mode === "closed" ? 3 : 0;
export function evaluate(id, mode, choice, limit) {
  const net = network(id);
  if (
    !modes.includes(mode) ||
    !Number.isInteger(choice) ||
    choice < 0 ||
    choice >= choices(mode) ||
    !limits.includes(limit)
  )
    throw RangeError("selection");
  const fixed = mode === "radius" ? choice : 0,
    other = mode === "second" ? choice + 1 : fixed;
  const current = net.to[fixed],
    alt = mode === "closed" ? net.closed[choice].tree : net.to[other];
  const pin = net.xy[current.site];
  const rows = net.orders.map((node, i) => {
    const a =
      mode === "radius" ? straight(net.xy[node], pin) : current.distance[node];
    const tree =
      mode === "second" && current.distance[node] <= alt.distance[node]
        ? current
        : alt;
    const b = tree.distance[node];
    return {
      i,
      node,
      tree,
      a,
      b,
      change: b - a,
      first: a <= limit,
      last: b <= limit,
    };
  });
  const before = rows.filter((r) => r.first).length,
    after = rows.filter((r) => r.last).length;
  const diff = rows.filter((r) => Math.abs(r.change) > 0.001);
  const crossing = rows.filter((r) => r.first !== r.last);
  const rank = rows
    .slice()
    .sort(
      (a, b) =>
        Number(b.first !== b.last) - Number(a.first !== a.last) ||
        Math.abs(b.change) - Math.abs(a.change) ||
        a.i - b.i,
    );
  const total = (key) => rows.reduce((n, r) => n + r[key], 0);
  return {
    id,
    mode,
    choice,
    limit,
    net,
    rows,
    current,
    alt,
    fixed,
    other,
    before,
    after,
    changed: diff.length,
    crossing: crossing.length,
    totalA: total("a"),
    totalB: total("b"),
    rank,
    focus: rank[0].i,
  };
}
export function routes(study, i) {
  const { rows, net, current, mode } = study;
  const r = rows[i];
  if (!Number.isInteger(i) || !r) throw RangeError("unknown_sample");
  return {
    a:
      mode === "radius"
        ? [net.xy[r.node], net.xy[current.site]]
        : trace(net, current, r.node),
    b: trace(net, r.tree, r.node),
  };
}
export function parse(search) {
  const q = new URLSearchParams(search);
  const id = names.includes(q.get("city")) ? q.get("city") : "nairobi";
  const mode = modes.includes(q.get("mode")) ? q.get("mode") : "radius";
  const limit = limits.includes(Number(q.get("limit")))
    ? Number(q.get("limit"))
    : 550;
  const choice =
    /^[0-4]$/.test(q.get("choice") || "") &&
    Number(q.get("choice")) < choices(mode)
      ? Number(q.get("choice"))
      : 0;
  const result = evaluate(id, mode, choice, limit);
  const i =
    /^(?:[0-9]|[1-9][0-9])$/.test(q.get("origin") || "") &&
    Number(q.get("origin")) < sampleCount
      ? Number(q.get("origin"))
      : result.focus;
  const view = q.get("view") === "map" ? "map" : "scene";
  return { id, mode, limit, choice, i, view };
}
