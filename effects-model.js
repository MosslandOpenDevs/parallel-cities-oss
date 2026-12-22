import {experiment} from "./atlas-model.js";
export const timeCuts=[60,180,300,600,1200],heightCuts=[12,24,50,100],caps=[12,24,48,100];
export function bin(value,cuts){
  if(!Number.isFinite(value)||value<0)throw new RangeError("Invalid policy effect");
  if(value===0)return 0;
  return cuts.filter(c=>value>=c).length+1;
}
export function cases(data,city,index){
  if(city.sky)return data.buildings.map(([before],i)=>{
    const after=Math.min(before,caps[index]);
    return {id:i+1,before,after,value:before-after};
  });
  return experiment(data.nodes,city,index).map(({id,paths,extra})=>{
    const before=paths[0].meters*3.6/30;
    const value=city.walk?paths[1].meters*3.6/5-before:extra*3.6/30;
    return {id,paths,before,after:before+value,value};
  });
}
// Zero is separate. Positive intervals include their lower boundary.
export function histogram(values,cuts){
  if(!cuts.length || cuts.some((v,i)=>!Number.isFinite(v)||v<=0||(i&&v<=cuts[i-1])))
    throw new RangeError("Expected increasing positive boundaries");
  const counts=Array(cuts.length+2).fill(0);
  for(const value of values)counts[bin(value,cuts)]++;
  return {total:values.length,unchanged:counts[0],positiveBins:counts.slice(1)};
}
