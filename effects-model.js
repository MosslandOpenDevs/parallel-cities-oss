import {experiment} from "./atlas-model.js";
export const timeCuts=[60,180,300,600,1200],heightCuts=[12,24,50,100],caps=[12,24,48,100];
export function bin(value,cuts){
  if(!Number.isFinite(value)||value<0)throw new RangeError("Invalid policy effect");
  if(value===0)return 0;
  let i=0;
  while(i<cuts.length&&value>=cuts[i])i++;
  return i+1;
}
// What the model assumes, and the values a visitor can try instead.
export const base={car:30,walk:5,size:1,draw:1,guess:1};
export const tries={
  car:[10,15,20,25,30,35,40,45,50,55,60],walk:[3,4,5,6,7],size:[.75,1,1.25],
  draw:Array.from({length:1000},(_,i)=>i+1),guess:[.5,.75,1,1.1,1.25,1.5,2,2.5,3]
};
// "#london-1/13&car=20" is one trip of a policy and what differs from the base.
// The policy effects and the city ride read and write the same address.
export function parse(hash){
  const [place,...options]=hash.slice(1).split("&");
  const [scenario,trip]=place.split("/");
  const assumptions={...base};
  for(const option of options){
    const [name,value]=option.split("=");
    if(Object.hasOwn(tries,name)&&tries[name].includes(Number(value)))assumptions[name]=Number(value);
  }
  return {scenario,trip:Number(trip)||null,assumptions};
}
export const address=(scenario,trip,assumptions,names=Object.keys(base))=>
  "#"+scenario+(trip?"/"+trip:"")+names.filter(name=>assumptions[name]!==base[name])
    .map(name=>`&${name}=${assumptions[name]}`).join("");
// Seconds of delay per extra metre, or per metre of the whole trip when it is walked.
export const pace=(city,{car,walk})=>city.walk?3.6/walk-3.6/car:3.6/car;
// Place of a speed in the lists of effects.json.
export const speedIndex=(city,{car,walk})=>tries.car.indexOf(car)+
  (city.walk?tries.walk.indexOf(walk)*tries.car.length:0);
// Times of routed trips at the chosen speeds, in seconds.
export function timed(trips,city,{car,walk}){
  return trips.map(({id,paths,extra})=>{
    const before=paths[0].meters*3.6/car;
    const value=city.walk?paths[1].meters*3.6/walk-before:extra*3.6/car;
    return {id,paths,before,after:before+value,value};
  });
}
export function cases(data,city,index,options){
  const {size,draw,guess,...speeds}={...base,...options};
  if(city.sky)return data.buildings.map(([height,,source],i)=>{
    // Source 0 is a recorded height. The others were estimated.
    const before=source?height*guess:height,after=Math.min(before,caps[index]);
    return {id:i+1,before,after,value:before-after};
  });
  return timed(experiment(data.nodes,city,index,{size,draw}),city,speeds);
}
// Zero is separate. Positive intervals include their lower boundary.
export function histogram(values,cuts){
  if(!cuts.length || cuts.some((v,i)=>!Number.isFinite(v)||v<=0||(i&&v<=cuts[i-1])))
    throw new RangeError("Expected increasing positive boundaries");
  const counts=Array(cuts.length+2).fill(0);
  for(const value of values)counts[bin(value,cuts)]++;
  return {total:values.length,unchanged:counts[0],positiveBins:counts.slice(1)};
}

// Input is sorted by descending effect. Group numerical noise below display precision.
export function concentration(rows){
  const key=r=>Math.round(r.value*1e6);
  const affected=rows.filter(r=>r.value>0);
  const cutoff=affected[Math.ceil(affected.length/10)-1];
  const top=cutoff?affected.filter(r=>key(r)>=key(cutoff)):[];
  const total=items=>items.reduce((sum,r)=>sum+r.value,0);
  const ranks=new Map();
  for(let start=0;start<rows.length;){
    let end=start+1;
    while(end<rows.length&&key(rows[end])===key(rows[start]))end++;
    for(let i=start;i<end;i++)ranks.set(rows[i].id,{first:start+1,last:end,index:i});
    start=end;
  }
  return {affected:affected.length,top:top.length,share:top.length?total(top)/total(rows):0,ranks};
}
