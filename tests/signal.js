import assert from "node:assert/strict";
import {study} from "../signal-model.js";
import {calendarState,consultSignal} from "../market-residents.js";
import {comparison} from "../market-model.js";
import {calendarPeriods,schedule} from "../market-observations.js";
for(const year of [2024,2025])for(const k of [5,7,9]){
  const {days,totals}=study(year,k);
  const {before,after}=comparison(year,250);
  assert.equal(days.length,52);
  const previous=[0,0,0];
  for(const [i,d] of days.entries()){
    assert.equal(d.date,after.weeks[i].date);
    assert.deepEqual(d.counts.map(n=>Math.min(250,Math.floor(n/20))),d.amt);
    assert.equal(d.training.length,13);
    for(const date of [...d.training.map(t=>t.date),...d.free.dates,...d.paid.dates])
      assert.equal(+date.slice(0,4),year-1);
    const flags=(schedule[d.date]??[[],[]]).map(ids=>ids.some(id=>calendarPeriods[id][3]<d.date));
    assert.deepEqual(flags,calendarState(d.date));
    const choices=[null,flags].map(f=>consultSignal(before.weeks,i,f,k).choices[1]);
    for(const [m,p] of d.picks.entries()){
      assert.equal(p.bought,m===1||m===2&&d.canChange&&d.sum>0);
      assert.equal(p.site,choices[Number(p.bought)]??previous[m]);
      assert.equal(p.change,d.amt[p.site]-d.amt[d.picks[0].site]);
      assert.equal(p.miss,d.amt[p.site]<d.amt[1-p.site]);
      previous[m]=p.site;
    }
  }
  if(year===2025&&k===7){
    assert.deepEqual(totals.map(t=>[t.cards,t.calls,t.misses]),[[4070,0,25],[4164,52,20],[4003,35,24]]);
    const d=days[14];
    assert.equal(d.date,"2025-04-12");
    assert.deepEqual(d.listings,[["2025-05-16"],["2025-04-01"]]);
    assert.equal(d.sum,69);
    assert.equal(d.picks[1].change,-169);
  }
  console.log(year,k,totals.map(t=>t.cards));
}
assert.throws(()=>study(2023));
assert.throws(()=>study(2025,0));
