import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { arrivalBudget, shiftEpisode, queueShift, waitHotspots, tripParts, timeSplit, journey, waited, waitWindow, waitImpact, windowStep, prepare, simulateRush, sample, peak, crossingWaits, longestExcess } from "../rush-model.js";
const nodes = JSON.parse(readFileSync("seoul.json", "utf8")).nodes;
const drivers = prepare(nodes);
assert.equal(drivers.length, 2040);
assert.equal(longestExcess([0, -1, 0]), null);
assert.deepEqual(longestExcess([1, 0, 2, -1]), { start: 0, end: 1 });
assert.deepEqual(longestExcess([1, 0, 1, 3, -1]), { start: 2, end: 4 });
const wait = (e,start,end) => ({e,start,end,from:e,to:e+1,bridge:-1});
const fixture = waitHotspots({waits:[wait(3,0,20),wait(2,0,1)]},
  {waits:[wait(2,0,3),wait(1,0,1),wait(1,1,2)]});
assert.equal(fixture.gross,4);
assert.deepEqual(fixture.rows.map(r=>[r.e,r.time,r.share,r.counts]),[
  [1,0,0.5,[0,1]], [2,1,0.5,[0,1]],
]);
const original = simulateRush(drivers);
assert.deepEqual(original.series, simulateRush(drivers).series);
for (const closed of [-1, 0, 1, 2, 3]) {
  const result = closed === -1 ? original : simulateRush(drivers, closed);
  const loss = waitHotspots(original,result);
  if (closed === -1) assert.deepEqual(loss,{rows:[],gross:0,count:0});
  if (closed === 0) {
    assert.deepEqual(loss.rows.map(r=>[r.e,Math.floor(r.time),r.counts]),[
      [537805399,719,[23,541]], [539905378,572,[0,347]], [538605385,521,[0,128]],
    ]);
    assert.equal((loss.rows[0].share*100).toFixed(1),"58.9");
  }
  const balance = new Map();
  for (const [sign,simulation] of [[-1,original],[1,result]]) {
    for (const run of simulation.runs) run.path.edges.forEach((e,j)=>{
      const duration = run.entry[j]-run.arrival[j];
      if (duration>1e-6) balance.set(e,(balance.get(e)||0)+sign*duration);
    });
  }
  const positive = [...balance.values()].filter(v=>v>1e-6);
  assert.equal(loss.count,positive.length);
  assert.ok(Math.abs(loss.gross-positive.reduce((a,b)=>a+b,0))<1e-5);
  for (const r of loss.rows) {
    assert.ok(Math.abs(balance.get(r.e)-r.loss)<1e-5);
    assert.deepEqual(r.counts,[original,result].map(sim=>sim.runs.filter(run=>{
      const pt = sample(run,r.time);
      return pt?.wait && run.path.edges[pt.j]===r.e;
    }).length));
  }
  const rows = crossingWaits(original, result, 4);
  for (const row of rows) {
    for (const [key, simulation] of [["before",original],["after",result]]) {
      const total = simulation.waits.filter(w => w.bridge === row.k)
        .reduce((sum,w) => sum + w.end - w.start, 0);
      assert.ok(Math.abs(total - row[key]) < 1e-6);
    }
    const candidates = result.runs.filter(r => r.path.k === row.k &&
      r.entry[r.path.control] - r.arrival[r.path.control] > 1e-6)
      .map(r => r.wait - original.runs[r.p.id-1].wait);
    const max = Math.max(...candidates);
    assert.equal(row.example?.extra, max > 0.05 ? max : undefined);
    if (row.example) {
      const r = result.runs[row.example.index], pt = sample(r,row.example.time);
      assert.ok(pt.wait > 0 && pt.j === r.path.control);
      assert.equal(r.path.ids[pt.j],row.example.node);
    }
  }
  if (closed === 0) {
    const a = original.runs[580], b = result.runs[580];
    const trip = journey(a,b);
    const early=tripParts(a), late=tripParts(b);
    const boundary=arrivalBudget(early,late);
    assert.equal(boundary.due,a.finish);
    assert.equal(boundary.split,true);
    assert.deepEqual(boundary.margins,[0,a.finish-b.finish]);
    assert.equal(arrivalBudget(late,early).split,true);
    assert.equal(arrivalBudget(early,early).split,false);
    assert.equal(arrivalBudget(early,{...late,depart:early.depart+1}),null);
    for(const m of [0,-1,1.2,Infinity,NaN])assert.equal(arrivalBudget(early,late,m),null);
    for(const m of [1,15,60]){
      const {due,margins}=arrivalBudget(early,late,m);
      assert.equal(due,a.p.depart+60*m);
      assert.deepEqual(margins,[due-a.finish,due-b.finish]);
    }
    const at={depart:7,finish:67};
    assert.equal(arrivalBudget(at,{...at,finish:67.001},1).split,true);
    assert.equal(arrivalBudget(at,{...at,finish:66.999},1).split,false);
    for (const bad of [{finish:null},{finish:NaN},{entry:b.entry.slice(1)},
      {arrival:b.arrival.slice(0,-1)},{entry:[]},{wait:NaN},{seconds:0},
      {entry:[-1,...b.entry.slice(1)]}]) {
      assert.equal(timeSplit(tripParts({...b,...bad}),trip.end),null);
      assert.equal(arrivalBudget(early,tripParts({...b,...bad})),null);
    }
    const parts = tripParts(b);
    assert.equal(timeSplit(parts,b.p.depart-1).state,"pending");
    assert.equal(timeSplit(parts,a.finish).state,"active");
    assert.equal(timeSplit(parts,b.finish).state,"arrived");
    assert.equal(timeSplit(parts,NaN),null);
    for (const r of result.runs) {
      const p = tripParts(r);
      const done = timeSplit(p,r.finish);
      assert.ok(Math.abs(done.drive-r.path.free)<1e-6);
      assert.ok(Math.abs(done.wait-r.wait)<1e-6);
      assert.ok(Math.abs(done.total-r.seconds)<1e-6);
      if (p.waitAt != null) assert.ok(sample(r,p.waitAt).wait>0);
      if (p.driveAt != null) assert.equal(sample(r,p.driveAt).wait,0);
    }
    assert.equal(journey(a,a).fork,null);
    assert.equal(Math.floor(trip.fork),283);
    assert.equal(Math.floor(trip.longest.start),713);
    assert.equal(Math.floor(trip.longest.end),2103);
    assert.equal(Math.floor(trip.end),2506);
    const window = waitWindow(trip,b.finish);
    assert.equal(Math.floor(window.start),698);
    assert.equal(Math.floor(window.end),2118);
    assert.equal(waitImpact(trip,window,window.start),0);
    assert.equal(waitImpact(trip,window,window.end).toFixed(1),"1389.0");
    assert.equal(waitImpact(trip,window,window.entry),waitImpact(trip,window,trip.end));
    assert.equal(windowStep(window,window.stop-0.01,0.5),window.stop);
    assert.equal(windowStep(window,window.entry-0.01,0.5),window.entry);
    assert.equal(windowStep(window,window.end-0.01,0.5),window.end);
    assert.equal(waitWindow({longest:null},1),null);
    const short = waitWindow({start:2,longest:{start:3,end:4},waits:[[],[]]},5);
    assert.deepEqual([short.start,short.end],[2,5]);
    for (const [i,r] of [a,b].entries()) {
      for (const t of [0,trip.fork,trip.longest.start,1408,trip.longest.end,trip.end]) {
        const elapsed = Math.max(0,Math.min(t,r.finish)-r.p.depart);
        const driving = r.entry.reduce((sum,start,j) =>
          sum + Math.max(0,Math.min(t,r.arrival[j+1])-start),0);
        assert.ok(Math.abs(waited(trip.waits[i],t)-(elapsed-driving))<1e-6);
      }
    }
    assert.equal(rows[0].k,1);
    assert.equal(rows[0].example.index,580);
    assert.equal(Math.round(rows[0].example.extra*10),14201);
  }
  const gaps = Array.from({length: Math.max(original.duration, result.duration)+1},
    (_, t) => (result.series[t] ?? 0) - (original.series[t] ?? 0));
  const interval = longestExcess(gaps);
  assert.deepEqual(interval, [
    null, {start:197,end:2133}, {start:363,end:976}, {start:381,end:837}, null,
  ][closed+1]);
  if (interval) {
    assert.ok(gaps[interval.start-1] <= 0 && gaps[interval.end] <= 0);
    assert.ok(gaps.slice(interval.start,interval.end).every(v => v > 0));
    if (closed === 1) assert.equal(result.series[interval.end], 2);
  }
  const p = peak(result);
  let count = 0;
  const entries = new Map();
  for (const r of result.runs) {
    assert.notEqual(r.path.k, closed);
    assert.equal(r.path.ids[0], r.p.start);
    assert.equal(r.path.ids.at(-1), r.p.end);
    assert.ok(Math.abs(r.seconds - r.wait - r.path.free) < 1e-6);
    assert.equal(sample(r, r.finish), null);
    const s = sample(r, p.time);
    if (s?.wait && r.path.edges[s.j] === p.e) count++;
    r.entry.forEach((time, j) => {
      assert.ok(time >= r.arrival[j] && time < r.arrival[j + 1]);
      const key = r.path.edges[j];
      if (!entries.has(key)) entries.set(key, []);
      entries.get(key).push([r.arrival[j], time]);
    });
  }
  for (const times of entries.values()) {
    times.sort((a, b) => a[1] - b[1]);
    for (let i = 1; i < times.length; i++) {
      assert.ok(times[i][0] >= times[i - 1][0]);
      assert.ok(times[i][1] - times[i - 1][1] >= 0.619999);
    }
  }
  assert.equal(count, p.count);
  for (let t = 0; t <= result.duration; t += 40)
    assert.equal(
      result.series[t],
      result.runs.filter((r) => sample(r, t)?.wait > 0).length,
    );
  console.log(closed, (result.mean / 60).toFixed(2), p.count);
}
const fixed = simulateRush(drivers, 0, 1, false),
  more = simulateRush(drivers, 0, 2, false);
assert.equal(fixed.reroutes, 0);
assert.ok(more.mean < fixed.mean);
assert.equal(Math.round(fixed.mean / 6), 268);

const baseline = simulateRush(drivers,0);
const {e,time} = waitHotspots(original,baseline).rows[0];
const capacity = simulateRush(drivers,0,1.5,true);
for (const alternative of [fixed,capacity]) {
  const shift = queueShift(baseline,alternative,e,time);
  assert.deepEqual(shift.network,alternative===fixed ? [968,1409] : [968,883]);
  assert.deepEqual(shift.local,alternative===fixed ? [541,546] : [541,552]);
  assert.equal(shift.spill.delta,alternative===fixed ? 260 : 1);
  assert.equal(shift.network[1]-shift.network[0],
    shift.local[1]-shift.local[0]+shift.increases-shift.decreases);
  for (const [side,run] of [baseline,alternative].entries()) {
    const queued = [];
    for (const r of run.runs) {
      assert.notEqual(r.path.k,0);
      assert.equal(r.p,drivers[r.p.id-1]);
      const pt = sample(r,time);
      if (pt?.wait) queued.push(r.path.edges[pt.j]);
    }
    assert.equal(queued.length,shift.network[side]);
    assert.equal(queued.filter(id=>id===e).length,shift.local[side]);
    assert.equal(queued.filter(id=>id===shift.spill.e).length,shift.spill.counts[side]);
  }
}
const boundary = queueShift({waits:[wait(1,0,1)]},{waits:[wait(1,1,2),wait(3,1,2),wait(2,1,2)]},1,1);
assert.deepEqual(boundary.local,[0,1]);
assert.equal(boundary.spill.e,2);
assert.equal(queueShift(baseline,baseline,e,time).spill,null);

const overlap = shiftEpisode(baseline,capacity,e);
assert.equal(overlap.e,539905378);
assert.equal(overlap.peak,10);
assert.equal(Math.floor(overlap.time),369);
assert.equal((overlap.end-overlap.start).toFixed(2),"27.26");
for (const [edge,value] of [[e,overlap.local],[overlap.e,overlap.added],[null,overlap.network]]) {
  const integrate = r => r.waits.reduce((sum,w)=>sum+(edge===null || w.e===edge ?
    Math.max(0,Math.min(w.end,overlap.end)-Math.max(w.start,overlap.start)):0),0);
  assert.ok(Math.abs(integrate(capacity)-integrate(baseline)-value)<1e-6);
}
assert.equal(shiftEpisode(baseline,baseline,e),null);
assert.equal(shiftEpisode({waits:[wait(1,0,1)]},{waits:[wait(2,1,2)]},1),null);
assert.equal(shiftEpisode({waits:[wait(1,0,1)]},{waits:[wait(2,1,NaN)]},1),undefined);
const tied = shiftEpisode({waits:[wait(1,0,5)]},
  {waits:[wait(3,1,2),wait(2,1,2),wait(2,2,3),wait(2,4,5)]},1);
assert.deepEqual([tied.e,tied.start,tied.end,tied.peak,tied.added],[2,1,3,1,2]);
