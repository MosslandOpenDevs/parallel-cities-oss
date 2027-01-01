// Keep the agent's internal card penalty at zero. MOC is a separate unit.
import {defaults, replay, referenceDays} from "./agent-model.js";
import {comparison} from "./market-model.js";
import {calendarState, consultSignal} from "./market-residents.js";
import {calendarPeriods, schedule} from "./market-observations.js";

export function study(year=2025,k=7) {
  if(![2024,2025].includes(year)||![5,7,9].includes(k))throw RangeError("Invalid sample");
  const policy={...defaults,year,k,rule:1,price:0,move:0};
  const runs=["off","each","learn"].map(mode=>replay({...policy,mode}));
  const history=comparison(year,250).before.weeks;
  // Out-of-sample check for each prior Saturday. Exclude its own observation.
  const samples=history.map(w=>{
    const peers=history.filter(p=>p.i!==w.i);
    const choose=flags=>consultSignal(peers,w.i,flags,k).choices[1];
    return {...w,free:choose(null),paid:choose(calendarState(w.date))};
  });
  const days=runs[0].day.map(({i,d,counts,amt},index)=>{
    const rows=runs.map(r=>r.day[index]);
    const previous=rows[2].i===0?0:runs[2].day[index-1].loc;
    const distance=j=>Math.min(Math.abs(j-i),52-Math.abs(j-i));
    const training=[...samples].sort((a,b)=>distance(a.i)-distance(b.i)||a.i-b.i)
      .slice(0,13).map(s=>({date:s.date,change:s.amount[s.paid??previous]-s.amount[s.free??previous]}));
    const sum=training.reduce((n,s)=>n+s.change,0);
    if(sum!==rows[2].estimate)throw Error("Inconsistent prior-year estimate");
    const listings=(schedule[d]??[[],[]]).map(ids=>ids.map(id=>calendarPeriods[id][3]).sort());
    const picks=rows.map(r=>({site:r.loc,bought:r.ok,cards:amt[r.loc],
      change:amt[r.loc]-amt[rows[0].loc],miss:amt[r.loc]<Math.max(...amt)}));
    return {date:d,counts,amt,training,sum,listings,picks,canChange:rows[2].couldChange,
      free:referenceDays(policy,i,null),paid:referenceDays(policy,i,rows[1].m)};
  });
  const totals=runs.map((_,m)=>{
    const picks=days.map(d=>d.picks[m]);
    const count=fn=>picks.filter(fn).length;
    return {cards:picks.reduce((n,p)=>n+p.cards,0),calls:count(p=>p.bought),
      misses:count(p=>p.miss),wins:count(p=>p.change>0),losses:count(p=>p.change<0)};
  });
  return {days,totals};
}
