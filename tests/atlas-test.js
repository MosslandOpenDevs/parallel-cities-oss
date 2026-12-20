import { cities,experiment,position,journeyMeters } from "../atlas-model.js";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
for (const [key,city] of Object.entries(cities)) {
  const {nodes,buildings}=JSON.parse(readFileSync(key+".json"));
  if(city.sky){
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
