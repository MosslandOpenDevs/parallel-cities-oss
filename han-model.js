import { vote } from "./model.js";
export const sites = {
  A: [
    [-2080, -245],
    [-2040, 1010],
  ],
  B: [
    [-1500, -395],
    [-1190, 1005],
  ],
  C: [
    [-730, -750],
    [160, 430],
  ],
};
const north = [
  [-2190, -740],
  [-1750, -550],
  [-1300, -840],
  [-1480, -419],
  [-880, -1130],
  [-2040, -690],
  [-660, -990],
  [-1000, -1510],
  [-1130, -700],
];
const south = [
  [-1980, 1320],
  [-1700, 1550],
  [-1040, 1360],
  [-1180, 1015],
  [-640, 1060],
  [-1080, 1210],
  [160, 1440],
  [760, 990],
  [170, 1280],
];
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function shortest(nodes, start, extra) {
  const d = new Float64Array(nodes.length).fill(Infinity),
    parent = new Int32Array(nodes.length).fill(-1);
  const queue = [[0, start]];
  d[start] = 0;
  while (queue.length) {
    const [cost, i] = queue[0],
      last = queue.pop();
    if (queue.length) {
      let j = 0;
      while (2 * j + 1 < queue.length) {
        let c = 2 * j + 1;
        if (c + 1 < queue.length && queue[c + 1][0] < queue[c][0]) c++;
        if (queue[c][0] >= last[0]) break;
        queue[j] = queue[c];
        j = c;
      }
      queue[j] = last;
    }
    if (cost !== d[i]) continue;
    const near = nodes[i].slice(2);
    if (extra?.includes(i)) near.push(extra[0] === i ? extra[1] : extra[0]);
    for (const b of near) {
      const value = cost + dist(nodes[i], nodes[b]);
      if (value >= d[b]) continue;
      d[b] = value;
      parent[b] = i;
      let j = queue.length;
      while (j > 0 && queue[(j - 1) >> 1][0] > value) {
        queue[j] = queue[(j - 1) >> 1];
        j = (j - 1) >> 1;
      }
      queue[j] = [value, b];
    }
  }
  return (end) => {
    const ids = [];
    for (let n = end; n !== -1; n = parent[n]) ids.unshift(n);
    return { meters: d[end], path: ids.map((n) => nodes[n].slice(0, 2)), ids };
  };
}
export function experiment(data, city) {
  const { nodes } = data;
  function snap(p) {
    let best = 0,
      m = Infinity;
    nodes.forEach((n, i) => {
      const v = dist(n, p);
      if (v < m) {
        best = i;
        m = v;
      }
    });
    return best;
  }
  const edges = Object.fromEntries(
    Object.entries(sites).map(([key, pts]) => [key, pts.map(snap)]),
  );
  const trips = north.map((p, i) => {
    const a = snap(p),
      b = snap(south[i]);
    return Object.fromEntries(
      ["base", "A", "B", "C"].map((key) => [
        key,
        shortest(nodes, a, edges[key])(b),
      ]),
    );
  });
  const votes = ["plurality", "runoff"].map((rule) => vote(city, rule));
  return { trips, edges, votes };
}
