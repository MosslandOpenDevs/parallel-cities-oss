// This module regenerates the plots from the transit and terrain models.
import {simulate} from "../transfer-model.js";
import {current} from "../festival-model.js";
import {writeFileSync} from "node:fs";
import {strict as assert} from "node:assert";
const trips = {};
for(const city of ["belfast","detroit"]){
 const base = {city,slot:"am",late:3,riders:42,limit:2};
 const a = simulate({...base,change:4});
 const {date,connection,leave,arrival,end,alternative,held,recovered,onboard} = a;
 trips[city] = {date,connection,leave,arrival,end,alternative,held,recovered,onboard};
 for(let change=1;change<=8;change++){
  const q = simulate({...base,change});
  assert.equal(q.balance, change*recovered-onboard);
  assert.equal(q.held, 2);
 }
}
assert.equal(trips.belfast.recovered,26);
assert.equal(trips.detroit.recovered,18);
const rows=[];
for(let height=65;height<=80;height++){
 const result = current({city:"medellin",camera:"A",height,light:3,choice:"C",mode:"terrain"});
 rows.push(result.masks);
}
const {ray} = current({city:"medellin",camera:"A",height:65,light:3}).test;
assert.equal(ray.minimum,74);
assert.deepEqual(rows[0],[67,79,120]);
assert.equal(rows[8][0]|rows[8][2],123);
assert.equal(rows[9][0]|rows[9][2],127);
const story={trips,rows,profile:ray.profile.map(({t,z})=>[t,z]),source:ray.source,target:ray.target,peak:[ray.block.t,ray.block.z]};
writeFileSync("why-data.js","// Derived from transfer-model.js and festival-model.js. See TRANSFERS.md and FESTIVAL.md.\nwindow.storyData="+JSON.stringify(story)+";\n");
