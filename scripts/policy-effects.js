import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {cities} from "../atlas-model.js";

import {histogram,cases,timeCuts,heightCuts,caps} from "../effects-model.js";
export {histogram};

export function policyEffects(){
  const travel={unit:"added_seconds_per_synthetic_trip",carKmh:30,walkKmh:5,
    boundaries:timeCuts,scenarios:[]};
  const heights={unit:"metres_removed_per_building_shape",boundaries:heightCuts,scenarios:[]};
  for(const [city,model] of Object.entries(cities)){
    const data=JSON.parse(readFileSync(new URL("../"+city+".json",import.meta.url)));
    const group=model.sky?heights:travel;
    const options=model.sky?caps:model.gates;
    for(const [index,option] of options.entries()){
      const values=cases(data,model,index).map(row=>row.value);
      const policy=model.sky?{cap:option}:{policy:option[0]};
      group.scenarios.push({city,...policy,...histogram(values,group.boundaries)});
    }
  }
  return {synthetic:true,positiveIntervals:"(0,b1), [b1,b2), ... [bn,infinity)",travel,heights};
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(policyEffects(),null,2));
