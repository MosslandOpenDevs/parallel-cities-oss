import { readJamsil, example } from "../open-city.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const data = JSON.parse(readFileSync("seoul.json","utf8"));
const original = data.buildings.slice(0,data.openCityCount);
assert.deepEqual(readJamsil(example(original)),original);
for (const bad of [null,{},example([]),{map:{b:[null]}}])
  assert.throws(()=>readJamsil(bad));
for (const [col,value] of [[4,-1],[5,Infinity],[6,"0"],[7,[0,1,1,1,2,1]],[7,[0,0,2,1,1300,0]]]) {
  const sample = example(original);
  sample.map.b[0][col] = value;
  assert.throws(()=>readJamsil(sample));
}
// The page may show its own buildings at twice their height, a file may not.
const double = example(original.map(([h,b,...rest])=>[h*2,b*2,...rest]));
assert.throws(()=>readJamsil(double));
assert.equal(Math.max(...readJamsil(double,2000).map(([h])=>h)),1109);
console.log("Jamsil round trip",original.length);
