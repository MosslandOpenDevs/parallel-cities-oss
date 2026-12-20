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
console.log("Jamsil round trip",original.length);
