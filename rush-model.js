import { population } from "./flow-model.js";
import { network, gate, south } from "./portal-model.js";
import { shortest, dist } from "./han-model.js";

export function prepare(nodes) {
  const { people } = population(nodes);
  const drivers = Array.from({ length: 2040 }, (_, i) => {
    const p = people[i % people.length];
    // Three staggered cohorts; rotate destinations within the same origin bank.
    const peers = people.filter(
      (q) => south(nodes[q.start]) === south(nodes[p.start]),
    );
    return {
      ...p,
      id: i + 1,
      depart: p.depart * 3 + Math.floor(i / 680) * 65,
      end: peers[(peers.indexOf(p) + Math.floor(i / 680) * 83) % peers.length]
        .end,
    };
  });
  const land = network(nodes, 0),
    links = [];
  nodes.forEach((p, a) =>
    p.slice(2).forEach((b) => {
      const k = gate(p, nodes[b]);
      if (k >= 0)
        links.push({ a, b, k, from: shortest(land, a), to: shortest(land, b) });
    }),
  );
  return drivers.map((p) => {
    const choices = [];
    for (const { a, b, k, from, to } of links) {
      if (south(nodes[p.start]) !== south(nodes[a])) continue;
      const l = from(p.start),
        r = to(p.end);
      if (!Number.isFinite(l.meters + r.meters)) continue;
      const ids = l.ids.reverse().concat(r.ids);
      const times = [0],
        edges = [];
      for (let j = 1; j < ids.length; j++) {
        const u = ids[j - 1],
          v = ids[j];
        times.push(times.at(-1) + (dist(nodes[u], nodes[v]) * 3.6) / p.speed);
        edges.push(u * 100000 + v);
      }
      choices.push({
        control: l.ids.length - 1,
        k,
        ids,
        times,
        edges,
        free: times.at(-1),
      });
    }
    choices.sort((a, b) => a.free - b.free);
    return { ...p, choices };
  });
}
// Events enter the queue in time order. Capacity is per directed link.
export function simulateRush(
  drivers,
  closed = -1,
  capacity = 1,
  adaptive = true,
) {
  const buckets = new Map(),
    slots = new Map(),
    runs = [],
    waits = [];
  let next = 0;
  function enqueue(e) {
    const tick = Math.floor(e.time);
    if (!buckets.has(tick)) buckets.set(tick, []);
    buckets.get(tick).push(e);
  }
  for (const p of drivers) enqueue({ p, time: p.depart });
  const delay = (e, t) => Math.max(0, (slots.get(e) || 0) - t);
  while (buckets.size) {
    const list = buckets.get(next);
    if (!list) {
      next++;
      continue;
    }
    list.sort((a, b) => b.time - a.time || b.p.id - a.p.id);
    const { p, time, run, j = 0 } = list.pop();
    if (!list.length) buckets.delete(next);
    let r = run;
    if (!r) {
      const choices = p.choices.filter((c) => c.k !== closed);
      if (!choices.length) throw Error("No crossing");
      const estimate = (c) =>
        c.free +
        (adaptive ? c.edges.reduce((s, e) => s + delay(e, time), 0) : 0);
      let picked = choices[0],
        score = estimate(picked);
      for (const c of choices.slice(1)) {
        const value = estimate(c);
        if (value < score) {
          score = value;
          picked = c;
        }
      }
      r = {
        p,
        path: picked,
        rerouted: picked !== choices[0],
        arrival: [time],
        entry: [],
        wait: 0,
      };
      runs[p.id - 1] = r;
    }
    const path = r.path,
      e = path.edges[j],
      entry = time + delay(e, time);
    const crossing = path.ids[j],
      exit = path.ids[j + 1];
    const isBridge = path.control === j;
    const headway =
      (isBridge ? [1.1, 2.6, 1.65, 1.5][path.k] : 0.62) / capacity;
    slots.set(e, entry + headway);
    if (entry > time + 1e-6) {
      r.wait += entry - time;
      waits.push({
        start: time,
        end: entry,
        e,
        from: crossing,
        to: exit,
        headway,
        bridge: isBridge ? path.k : -1,
      });
    }
    r.entry.push(entry);
    const end = entry + path.times[j + 1] - path.times[j];
    r.arrival.push(end);
    if (j + 1 < path.edges.length) enqueue({ p, time: end, run: r, j: j + 1 });
    else {
      r.finish = end;
      r.seconds = end - p.depart;
    }
  }
  const sum = (f) => runs.reduce((s, r) => s + f(r), 0);
  const duration = Math.ceil(Math.max(...runs.map((r) => r.finish)));
  const series = Array(duration + 1).fill(0);
  for (const w of waits) {
    series[Math.ceil(w.start)]++;
    series[Math.ceil(w.end)]--;
  }
  for (let i = 1; i < series.length; i++) series[i] += series[i - 1];
  return {
    runs,
    waits,
    series,
    duration,
    mean: sum((r) => r.seconds) / runs.length,
    wait: sum((r) => r.wait) / runs.length,
    reroutes: sum((r) => +r.rerouted),
  };
}
export function peak(result) {
  const queues = new Map();
  let best = { count: 0, time: 0 };
  for (const w of result.waits) {
    let q = queues.get(w.e);
    if (!q) {
      q = [];
      queues.set(w.e, q);
    }
    while (q.length && q[0] <= w.start) q.shift();
    q.push(w.end);
    if (q.length > best.count) best = { ...w, count: q.length, time: w.start };
  }
  return best;
}
export function sample(r, t) {
  if (t < r.p.depart || t >= r.finish) return null;
  let lo = 0,
    hi = r.entry.length;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (r.arrival[m] <= t) lo = m;
    else hi = m;
  }
  const wait = Math.max(0, r.entry[lo] - t);
  return {
    j: lo,
    wait,
    f: wait ? 0 : (t - r.entry[lo]) / (r.arrival[lo + 1] - r.entry[lo]),
  };
}

// Both simulations end with a zero sample. End is the first non-positive gap.
export function longestExcess(gaps) {
  let start = null, best = null;
  for (const [second, gap] of gaps.entries()) {
    if (gap > 0) {
      start ??= second;
    } else if (start !== null) {
      if (!best || second - start > best.end - best.start)
        best = { start, end: second };
      start = null;
    }
  }
  return best;
}

// Sum entry waits at each crossing, not time spent driving or waiting upstream.
export function crossingWaits(open, policy, count) {
  const rows = Array.from({length:count}, (_, k) => ({
    k, before:0, after:0, example:null,
  }));
  for (const [side, result] of [["before",open],["after",policy]]) {
    for (const run of result.runs) {
      const {k, control:j} = run.path;
      const start = run.arrival[j], end = run.entry[j];
      if (end - start <= 1e-6) continue;
      const row = rows[k];
      row[side] += end - start;
      if (side === "before") continue;
      const index = run.p.id - 1;
      const baseline = open.runs[index];
      const extra = run.wait - baseline.wait;
      if (extra > 0.05 && (!row.example || extra > row.example.extra)) {
        row.example = {index, extra, time:(start + end)/2, node:run.path.ids[j],
          before:baseline.wait, after:run.wait};
      }
    }
  }
  return rows.sort((a,b) => (b.after-b.before) - (a.after-a.before) || a.k-b.k);
}

// Compare one driver's actual queue intervals on the shared simulation clock.
export function journey(a, b) {
  const split = b.path.edges.findIndex((edge,i) => edge !== a.path.edges[i]);
  const waits = [a,b].map(run => run.entry.flatMap((end,i) =>
    end - run.arrival[i] > 1e-6 ? [{start:run.arrival[i],end}] : []));
  const longest = waits[1].reduce((best,w) =>
    !best || w.end-w.start > best.end-best.start ? w : best, null);
  return {
    start:a.p.depart, end:Math.max(a.finish,b.finish),
    fork:split < 0 ? null : Math.min(a.arrival[split],b.arrival[split]),
    longest, waits,
  };
}

export function waited(intervals, t) {
  let total = 0;
  for (const {start,end} of intervals) {
    if (start >= t) break;
    total += Math.min(t,end)-start;
  }
  return total;
}

// Keep the timeline linear. Only the playback rate changes at the two boundaries.
export function waitWindow(trip, finish) {
  if (!trip.longest) return null;
  const {start,end} = trip.longest;
  return {
    start: Math.max(trip.start,start-15), end: Math.min(finish,end+15),
    stop:start, entry:end,
    baseline:trip.waits.map(list => waited(list,start)),
  };
}

export function windowStep(window, t, seconds) {
  const boundary = t < window.stop ? window.stop : t < window.entry ? window.entry : window.end;
  const rate = boundary === window.entry && t < window.entry
    ? Math.max(1,(window.entry-window.stop)/6) : 5;
  return Math.min(boundary,t+seconds*rate);
}

export function waitImpact(trip, window, t) {
  const at = Math.min(window.entry,Math.max(window.stop,t));
  const [open,policy] = trip.waits.map((list,i) => waited(list,at)-window.baseline[i]);
  return policy-open;
}

// Validate once per selection. Each edge accounts for a queue and a drive.
export function tripParts(run) {
  const {arrival,entry,finish,path,p} = run ?? {};
  if (!Number.isFinite(finish) || !Number.isFinite(p?.depart) ||
      !Array.isArray(entry) || !entry.length || !Array.isArray(arrival) ||
      entry.length !== path?.edges?.length || arrival.length !== entry.length+1 ||
      path.ids?.length !== arrival.length || path.ids.at(-1) !== p.end ||
      arrival[0] !== p.depart || arrival.at(-1) !== finish || finish <= p.depart) return null;
  const parts = {drive:[],wait:[],finish,depart:p.depart};
  for (let i=0;i<entry.length;i++) {
    const a=arrival[i], b=entry[i], c=arrival[i+1];
    if (![a,b,c].every(Number.isFinite) || a>b || b>c) return null;
    if (b-a>1e-6) parts.wait.push({start:a,end:b});
    if (c>b) parts.drive.push({start:b,end:c});
  }
  const sum = waited(parts.wait,finish);
  if (!Number.isFinite(run.wait) || Math.abs(run.wait-sum)>1e-5 ||
      !Number.isFinite(run.seconds) || Math.abs(run.seconds-(finish-p.depart))>1e-5) return null;
  for (const kind of ["drive","wait"]) {
    const longest = parts[kind].reduce((best,w) =>
      !best || w.end-w.start>best.end-best.start ? w : best,null);
    parts[kind+"At"] = longest ? (longest.start+longest.end)/2 : null;
  }
  return parts;
}

// A null budget sets the deadline at the first arrival, without rounding it.
export function arrivalBudget(a,b,minutes=null) {
  if(!a || !b || a.depart!==b.depart || !Number.isFinite(a.depart) ||
    ![a,b].every(p=>Number.isFinite(p.finish)&&p.finish>p.depart) ||
    (minutes!==null && (!Number.isInteger(minutes)||minutes<1)))return null;
  const first=Math.min(a.finish,b.finish);
  const due=minutes===null?first:a.depart+60*minutes;
  if(!Number.isFinite(due))return null;
  const margins=[due-a.finish,due-b.finish];
  return {due,margins,split:(margins[0]>=0)!==(margins[1]>=0)};
}

export function timeSplit(parts,t) {
  if (!parts || !Number.isFinite(t)) return null;
  const drive = waited(parts.drive,t), wait = waited(parts.wait,t);
  return {drive,wait,total:drive+wait,
    state:t<parts.depart ? "pending" : t<parts.finish ? "active" : "arrived"};
}

// Treat opposite directions as separate queues. Integrate actual wait intervals,
// then use the first maximum excess queue as a scene for each leading edge.
export function waitHotspots(open, policy) {
  const edges = new Map();
  for (const [side, result] of [open,policy].entries()) {
    for (const {e,from,to,bridge,start,end} of result.waits) {
      if (!edges.has(e)) edges.set(e,{e,from,to,bridge,seconds:[0,0],events:[]});
      const row = edges.get(e);
      row.seconds[side] += end-start;
      row.events.push([start,side,1],[end,side,-1]);
    }
  }
  const ranked = [...edges.values()].map(row => ({
    ...row, loss:row.seconds[1]-row.seconds[0],
  })).filter(r => r.loss > 1e-6).sort((a,b) => b.loss-a.loss || a.e-b.e);
  const gross = ranked.reduce((sum,r) => sum+r.loss,0);
  const rows = ranked.slice(0,3).map(({events,...row}) => {
    events.sort((a,b) => a[0]-b[0]);
    const counts = [0,0];
    let best = 0;
    for (let i=0;i<events.length;) {
      const time = events[i][0];
      do {
        const [,side,delta] = events[i++];
        counts[side] += delta;
      } while (events[i]?.[0] === time);
      if (counts[1]-counts[0] > best) {
        best = counts[1]-counts[0];
        row.time = time;
        row.counts = [...counts];
      }
    }
    return {...row,share:row.loss/gross};
  });
  return {rows,gross,count:ranked.length};
}

// A snapshot counts vehicles, not vehicle-seconds. Entry ends the wait.
export function queueShift(before, after, edge, time) {
  const roads = new Map(), network = [0,0];
  [before,after].forEach((run,side) => {
    for (const {start,end,e,from,to,bridge} of run.waits) {
      if (!(start <= time && time < end)) continue;
      if (!roads.has(e)) roads.set(e,{e,from,to,bridge,counts:[0,0]});
      roads.get(e).counts[side]++;
      network[side]++;
    }
  });
  const local = roads.get(edge)?.counts ?? [0,0];
  let increases = 0, decreases = 0, spill = null;
  for (const row of roads.values()) {
    if (row.e === edge) continue;
    const delta = row.counts[1]-row.counts[0];
    if (delta <= 0) decreases -= delta;
    else {
      increases += delta;
      if (!spill || delta > spill.delta || (delta === spill.delta && row.e < spill.e))
        spill = {...row,delta};
    }
  }
  return {local,network,increases,decreases,spill};
}

// Compare half-open waits at their actual boundaries. The coincidence of
// opposite changes is not evidence that the same drivers switched roads.
export function shiftEpisode(before, after, selected) {
  const events = [], roads = new Map();
  for (const [run,sign] of [[before,-1],[after,1]]) {
    for (const {e,from,to,bridge,start,end} of run.waits) {
      if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return undefined;
      if (end === start) continue;
      if (!roads.has(e)) roads.set(e,{e,from,to,bridge,delta:0});
      const road = roads.get(e);
      events.push({time:start,road,change:sign},{time:end,road,change:-sign});
    }
  }
  const origin = roads.get(selected);
  if (!origin) return null;
  events.sort((a,b)=>a.time-b.time);
  const positive = new Set();
  let best = null, network = 0;
  for (let i=0;i<events.length;) {
    const time = events[i].time;
    do {
      const {road,change} = events[i++];
      network += change;
      road.delta += change;
      if (road !== origin && road.delta > 0) positive.add(road);
      else positive.delete(road);
    } while (events[i]?.time === time);
    if (origin.delta >= 0 || i === events.length) continue;
    const end = events[i].time, dt = end-time;
    for (const road of positive) {
      const {e,from,to,bridge,delta} = road;
      if (road.span?.end !== time) {
        road.span = {e,from,to,bridge,start:time,peak:0,added:0,local:0,network:0};
      }
      const span = road.span;
      span.end = end;
      span.added += delta*dt;
      span.local += origin.delta*dt;
      span.network += network*dt;
      if (delta > span.peak) {
        span.peak = delta;
        span.time = time;
      }
      if (!best || span.peak > best.peak || (span.peak === best.peak &&
          (span.time < best.time || (span.time === best.time && e < best.e)))) best = span;
    }
  }
  return best;
}
