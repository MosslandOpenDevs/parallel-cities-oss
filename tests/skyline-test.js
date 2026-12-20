import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {mass, simulateArea} from "../skyline-model.js";
const {nodes, buildings, openCityCount} = JSON.parse(readFileSync("seoul.json","utf8"));
const rows = buildings.slice(0,openCityCount);
assert.equal(mass([[5,1,0,[0,0,2,0,2,3,0,3]]]),24);
assert.equal(mass(rows.map(([h,b,s,p])=>[h/2,b/2,s,p]))/mass(rows),.5);
const run = simulateArea(nodes,{x:147,z:1496,radius:600});
for (const [ratio,sensitivity,closed] of [[.5,1,-1],[2,1,-1],[2,0,-1],[3,1,0]]) {
  const r = run(ratio,sensitivity,closed);
  assert.equal(r.base.vehicles,2040);
  assert.equal(r.changed.vehicles,2040+r.target-r.original);
  assert.equal(r.changed.bridges.reduce((n,b)=>n+b.count,0),r.changed.vehicles);
  if (!sensitivity) assert.deepEqual(r.base,r.changed);
  if (closed === 0) assert.equal(r.changed.bridges[0].count,0);
  if (ratio === 3) assert.equal(r.capped,true);
  console.log(JSON.stringify(r));
}
