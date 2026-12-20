import { prepare, simulateRush } from "./rush-model.js";
export const step = 0.2,
  length = 180,
  stop = 0;
export function demand(nodes, onOpen) {
  const drivers = prepare(nodes);
  return [-1, 0].map((closed) => {
    const {runs} = simulateRush(drivers, closed);
    if (closed === -1) onOpen?.(runs);
    return runs.filter((r) => r.path.edges[r.path.control] === 537805399)
      .map((r) => ({
        id: r.p.id,
        depart: r.p.depart,
        time: r.arrival[r.path.control],
        bus: r.p.id % 19 === 0,
      }))
      .sort((a, b) => a.time - b.time || a.id - b.id);
  });
}
export function signal(t, green) {
  const cycle = green + 32,
    phase = t % cycle,
    red = phase >= green;
  return {
    red,
    phase,
    remaining: Math.ceil((red ? cycle : green) - phase),
    walk: red && phase >= green + 8 && phase < green + 19,
  };
}
// Longitudinal coordinate is the front bumper, in metres.
export function simulateStreet(arrivals, green = 38, lanes = 2) {
  const trips = new Map();
  const road = Array.from({ length: lanes }, () => []),
    frames = [];
  let cursor = 0,
    passed = 0,
    exited = 0,
    waiting = 0,
    maxQueue = 0,
    firstOverflow = null;
  for (let tick = 0; tick <= 40000; tick++) {
    const time = tick / 5,
      { red } = signal(time, green);
    for (const lane of road) {
      let leader;
      for (const vehicle of lane) {
        const { s, v, bus } = vehicle;
        const barrier = Math.min(
          red && s <= stop ? stop : Infinity,
          leader ? leader.s - leader.size - 2 : Infinity,
        );
        const gap = Math.max(0, barrier - s);
        const target = Math.min(bus ? 9 : 11, Math.sqrt(5 * gap), gap / 0.8);
        vehicle.v = Math.min(
          gap / step,
          Math.max(
            v - 3.8 * step,
            Math.min(target, v + step * (bus ? 1.2 : 2.1)),
          ),
        );
        vehicle.s = Math.min(barrier, s + vehicle.v * step);
        if (s <= 0 && vehicle.s > 0) {
          passed++;
          vehicle.crossed = time;
        }
        leader = vehicle;
      }
      while (lane.length && lane[0].s > 95) {
        trips.get(lane.shift().id).exit = time;
        exited++;
      }
    }
    let available = 0;
    while (arrivals[cursor + available]?.time <= time) available++;
    for (let n = 0; n < lanes && available; n++) {
      const free = road.map((l) =>
        l.length ? l.at(-1).s - l.at(-1).size + length : Infinity,
      );
      const best = Math.max(...free);
      if (best < 2.5) break;
      const a = arrivals[cursor++],
        lane = free.indexOf(best);
      trips.set(a.id, { ...a, enter: time });
      road[lane].push({
        ...a,
        size: a.bus ? 11 : 4.6,
        s: -length,
        lane,
        v: Math.min(10, best / 2),
      });
      available--;
    }
    let stopped = 0,
      tail = 0;
    const cars = [];
    for (const lane of road)
      for (const q of lane) {
        if (q.s <= 0 && q.v < 0.5) {
          stopped++;
          tail = Math.max(tail, q.size - q.s);
        }
        cars.push({ s: q.s, v: q.v, id: q.id, lane: q.lane, bus: q.bus });
      }
    waiting += (available + stopped) * step;
    if (available && firstOverflow === null) firstOverflow = time;
    maxQueue = Math.max(maxQueue, available + stopped);
    frames.push({
      cars,
      passed,
      exited,
      stopped,
      tail: Math.min(length, tail),
      outside: available,
      waiting,
      time,
    });
    if (cursor === arrivals.length && !cars.length) break;
  }
  if (exited !== arrivals.length) throw Error("Simulation horizon exceeded");
  return { trips, frames, maxQueue, firstOverflow, waiting, exited, green, lanes };
}

// Keep the same synthetic driver and departure across both experiments.
export function commuters([open, closed]) {
  return [...open.trips.values()]
    .filter(a => !a.bus && closed.trips.has(a.id))
    .map(a => {
      const b = closed.trips.get(a.id);
      if (a.depart !== b.depart) throw Error("Departure mismatch");
      return { id: a.id, pair: [a, b], delta: b.exit - a.exit };
    })
    .sort((a,b) => b.delta - a.delta || a.id - b.id);
}
