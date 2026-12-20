import { population, solve, position } from "./flow-model.js";
export const crossings = [
  "잠실대교",
  "잠실철교 구간",
  "올림픽대교",
  "동쪽 경계",
];
export const south = ([x, z]) => z > Math.min(375, -x - 510);
export function gate(a, b) {
  if (south(a) === south(b)) return -1;
  const x = (a[0] + b[0]) / 2;
  return x < -600 ? 0 : x < 0 ? 1 : x < 800 ? 2 : 3;
}
export function network(nodes, mask) {
  return nodes.map((p, i) => [
    p[0],
    p[1],
    ...p.slice(2).filter((j) => {
      const k = gate(p, nodes[j]);
      return k < 0 || mask & (1 << k);
    }),
  ]);
}
export function studio(nodes) {
  const pop = population(nodes),
    cache = new Map();
  function run(mask) {
    if (cache.has(mask)) return cache.get(mask);
    const routes = solve(network(nodes, mask), pop.people.slice(0, 680)).map(
      (r) => (Number.isFinite(r.meters) ? r : null),
    );
    const connected = routes.filter(Boolean);
    const result = {
      routes,
      count: connected.length,
      mean: connected.length
        ? connected.reduce((s, r) => s + r.seconds, 0) / connected.length
        : null,
    };
    cache.set(mask, result);
    return result;
  }
  function locate(r, i, t) {
    const p = pop.people[i];
    if (!r || t <= p.depart) return nodes[p.start];
    return position(nodes, r, t) || nodes[p.end];
  }
  function personal(mask, person) {
    const [r] = solve(network(nodes, mask), [person]);
    return Number.isFinite(r.meters) ? r : null;
  }
  return { ...pop, run, locate, personal };
}
