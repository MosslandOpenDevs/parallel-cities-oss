import assert from "node:assert/strict";
import {sites,records} from "../melbourne-data.js";
import {windowAt,trial,pick,compare,sales} from "../melbourne-model.js";

assert.deepEqual(sites.map(r=>r[0]),[1,5]);
assert.equal(Object.keys(records).length,28);
assert.equal(Object.values(records).flat(2).filter(Number.isSafeInteger).length,784);
const first=records["2025-02-01"];
assert.deepEqual(first[5],[2538,2832]);
assert.deepEqual(trial(first,5,1,2,1),{counts:[2808,2634],units:[56,52],choice:1,delta:-4});
assert.deepEqual(compare(records,1,2),{totals:[11968,11839,13612],usable:364,missed:54,swaps:58,skipped:0});
for(const lag of [1,2,3])for(const rate of [1,2,3]){
  const totals=[0,0,0];
  let n=0,misses=0;
  for(const rows of Object.values(records)){
    assert.equal(rows.length,14);
    for(let i=0;i+lag<14;i++){
      const [a,b]=rows[i],j=a>=b?0:1;
      assert.equal(pick(rows[i]),j);
      const values=rows[i+lag].map(v=>Math.floor(v*rate/100));
      totals[0]+=values[0];totals[1]+=values[1];totals[2]+=values[j];
      if(values[j]<values[1-j])misses++;
      n++;
      for(const side of [0,1])assert.equal(trial(rows,i,lag,rate,side).delta,values[side]-values[1-side]);
    }
  }
  const result=compare(records,lag,rate);
  assert.deepEqual(result.totals,totals);
  assert.equal(n,result.usable);assert.equal(misses,result.missed);
}
assert.equal(pick([0,0]),0);
assert.equal(sales(0,3),0);
assert.equal(pick([null,7]),null);
assert.equal(trial([[1,2],[null,6]],0,1,1,1),null);
assert.equal(trial(first,13,1,2,0),null);
assert.equal(trial(first,1,1,2,null),null);
assert.equal(compare({x:[[1,0],[null,8],[10,20]]},1,2).skipped,2);
assert.equal(compare({x:[[1,0],[null,8],[10,20]]},2,2).usable,1);
console.log("784 observations; 3,024 paired trials; missing and tie cases passed");

const edgeCases=[[0,1],[null,0],[1,0],[4,4]];
assert.equal(windowAt(edgeCases,0,1).kind,"gap");
assert.equal(windowAt(edgeCases,1,1).kind,"gap");
assert.equal(windowAt(edgeCases,2,1).kind,"tie");
assert.deepEqual(windowAt(edgeCases,0,2),{start:0,leads:["B","A"],kind:"switch"});
for(const lag of [1,2,3]){
  const windows=Object.values(records).flatMap(day=>day.slice(lag).map((_,i)=>windowAt(day,i,lag)));
  assert.equal(windows.filter(w=>w.kind==="switch").length,compare(records,lag,1).swaps);
  assert.equal(windows.filter(w=>w.kind==="gap").length,0);
}
