import { cities,experiment,position,journeyMeters } from "../atlas-model.js";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {concentration} from "../effects-model.js";
import {histogram,policyEffects} from "../scripts/policy-effects.js";

assert.deepEqual(histogram([0,0.1,59.99,60,180,181],[60,180]),
  {total:6,unchanged:1,positiveBins:[2,1,2]});
for(const invalid of [-1,NaN,Infinity])assert.throws(()=>histogram([invalid],[1]),RangeError);
assert.throws(()=>histogram([0],[60,60]),RangeError);

const sample=values=>concentration(values.map((value,id)=>({id,value})));
const tied=sample([10,10,5,0,0]);
assert.equal(tied.top,2);
assert.equal(tied.share,.8);
assert.deepEqual(tied.ranks.get(1),{first:1,last:2,index:1});
assert.equal(sample([0,0]).share,0);
assert.equal(sample([0,0]).top,0);
assert.equal(sample([5,5-1e-10,3]).top,2);

const {travel,heights}=policyEffects();
assert.deepEqual(travel.boundaries,[60,180,300,600,1200]);
assert.deepEqual(heights.boundaries,[12,24,50,100]);
assert.equal(travel.scenarios.length,8);
assert.deepEqual(heights.scenarios.map(s=>s.cap),[12,24,48,100]);

// Cross-check disjoint bins against cumulative counts from the underlying routes or heights.
function checkDistribution(row,values,cuts){
  const sorted=values.slice().sort((a,b)=>b-a);
  const result=sample(sorted);
  const positive=sorted.filter(v=>v>0);
  const limit=positive[Math.floor((positive.length-1)/10)];
  const tail=positive.filter(v=>Number(v.toFixed(6))>=Number(limit.toFixed(6)));
  assert.equal(result.top,tail.length);
  const total=xs=>xs.reduce((a,b)=>a+b,0);
  assert.ok(Math.abs(result.share-total(tail)/total(positive))<1e-10);
  for(const [id,value] of sorted.entries()){
    const {first,last}=result.ranks.get(id);
    assert.ok(first<=id+1&&last>=id+1);
    assert.ok(Math.abs(sorted[first-1]-value)<1e-6&&Math.abs(sorted[last-1]-value)<1e-6);
  }
  assert.equal(row.total,values.length);
  assert.equal(row.unchanged,values.filter(x=>x===0).length);
  const sum=counts=>counts.reduce((a,b)=>a+b,0);
  assert.equal(sum(row.positiveBins)+row.unchanged,row.total);
  cuts.forEach((cut,i)=>assert.equal(sum(row.positiveBins.slice(i+1)),
    values.filter(v=>v>=cut).length));
}

for (const [key,city] of Object.entries(cities)) {
  const {nodes,buildings}=JSON.parse(readFileSync(key+".json"));
  if(city.sky){
    for(const row of heights.scenarios){
      assert.equal(row.city,key);
      checkDistribution(row,buildings.map(([h])=>h-Math.min(h,row.cap)),heights.boundaries);
    }
    assert.equal(buildings.length,1196);
    assert.equal(Math.max(...buildings.map(b=>b[0])),828);
    assert.equal(buildings.filter(b=>b[0]>24).length,189);
    continue;
  }
  for (const [index,[name,edges]] of city.gates.entries()) {
    for (const [a,b] of edges) assert.ok(nodes[a].slice(2).includes(b));
    const trips=experiment(nodes,city,index);
    console.log(name,trips.filter(t=>t.extra>0).length,trips[0].extra,trips.reduce((s,t)=>s+t.extra,0)/240);
    assert.equal(trips.length,240);
    const row=travel.scenarios.find(s=>s.city===key&&s.policy===name);
    const seconds=trips.map(({paths:[a,b]})=>{
      const delta=b.meters/(city.walk?5/3.6:30/3.6)-a.meters/(30/3.6);
      return Math.abs(delta)<1e-6?0:delta;
    });
    checkDistribution(row,seconds,travel.boundaries);
    if(city.walk)assert.ok(trips.every(t=>t.extra===0));
    else assert.ok(trips[0].extra>0);
    for(const {paths:[a,b]} of trips) {
      assert.ok(Number.isFinite(b.meters) && b.meters>=a.meters-1e-6);
      const speed=30/3.6;
      const samples=[8.5,12,14.99,15,18,22,25].map(t=>journeyMeters(a.meters,t,speed));
      assert.equal(samples[0],0);
      assert.ok(samples.every((m,i)=>!i||m>=samples[i-1]));
      assert.ok(Math.abs(samples.at(-1)-samples[3]-speed*10)<1e-6);
      assert.deepEqual(position(a,samples.at(-1)),a.path.at(-1));
      for(const m of samples) assert.ok(position(b,m).every(Number.isFinite));
      assert.deepEqual(position(a,0),position(b,0));
      assert.deepEqual(position(a,a.meters),position(b,b.meters));
      assert.ok(!edges.some(([u,v])=>b.ids.some((x,i)=>x===u&&b.ids[i+1]===v||x===v&&b.ids[i+1]===u)));
    }
  }
}
