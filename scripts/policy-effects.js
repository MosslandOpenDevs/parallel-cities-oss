import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {cities,experiment} from "../atlas-model.js";

// Zero is separate. Positive intervals include their lower boundary.
export function histogram(values,cuts){
  if(!cuts.length || cuts.some((v,i)=>!Number.isFinite(v)||v<=0||(i&&v<=cuts[i-1])))
    throw new RangeError("Expected increasing positive boundaries");
  const counts=Array(cuts.length+2).fill(0);
  for(const value of values){
    if(!Number.isFinite(value)||value<0)throw new RangeError("Invalid policy effect");
    if(value===0){counts[0]++;continue;}
    const next=cuts.findIndex(c=>value<c);
    counts[next<0?counts.length-1:next+1]++;
  }
  return {total:values.length,unchanged:counts[0],positiveBins:counts.slice(1)};
}

export function policyEffects(){
  const travel={unit:"added_seconds_per_synthetic_trip",carKmh:30,walkKmh:5,
    boundaries:[60,180,300,600,1200],scenarios:[]};
  const heights={unit:"metres_removed_per_building_shape",boundaries:[12,24,50,100],scenarios:[]};
  for(const [city,model] of Object.entries(cities)){
    const {nodes,buildings}=JSON.parse(readFileSync(new URL("../"+city+".json",import.meta.url)));
    if(model.sky){
      for(const cap of [12,24,48,100]){
        const values=buildings.map(([h])=>Math.max(0,h-cap));
        heights.scenarios.push({city,cap,...histogram(values,heights.boundaries)});
      }
      continue;
    }
    for(const [index,[policy]] of model.gates.entries()){
      const trips=experiment(nodes,model,index);
      const values=trips.map(({extra,paths})=>model.walk
        ? paths[1].meters*3.6/travel.walkKmh-paths[0].meters*3.6/travel.carKmh
        : extra*3.6/travel.carKmh);
      travel.scenarios.push({city,policy,...histogram(values,travel.boundaries)});
    }
  }
  return {synthetic:true,positiveIntervals:"(0,b1), [b1,b2), ... [bn,infinity)",travel,heights};
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(policyEffects(),null,2));
