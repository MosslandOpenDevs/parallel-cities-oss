import { shortest, dist } from "./han-model.js";
export const cities = {
  newyork:{
    name:"뉴욕",label:"NEW YORK",river:"미드타운",span:1840,walk:true,
    center:[0,0],origins:[-850,-620,-390,640],ends:[350,-630,810,600],
    gates:[["자동차 없는 미드타운",[]]], question:"미드타운에서 차 대신 걷는다면?"
  },
  tokyo:{
    name:"도쿄",label:"TOKYO",river:"시부야",span:1580,
    center:[-70,0],origins:[-680,-550,-260,560],ends:[180,-570,640,560],
    gates:[["시부야 교차로",[578,876,877,878,1264,1312].map(n=>[1705,n])]],
    question:"시부야 교차로가 보행자 전용이라면?"
  },
  paris:{
    name:"파리",label:"PARIS",river:"센강",span:1770,
    center:[0,-30],origins:[-590,-596,730,-315],ends:[-720,340,510,590],
    gates:[["퐁루아얄",[[654,656]]],["콩코르드교",[[254,1343]]]],
    question:"센강의 두 다리 중 하나가 닫힌다면?"
  },
  dubai:{
    name:"두바이",label:"DUBAI",river:"다운타운",span:2370,sky:true,
    center:[0,0],question:"다운타운 건물 높이를 24m로 제한하면?"
  },
  london: {
    name:"런던", river:"템스강", label:"LONDON", span:1700,
    center:[0,0], origins:[-665,-735,-235,700], ends:[85,-120,720,720],
    gates:[
      ["웨스트민스터교",[[1656,3687]]],
      ["워털루교",[[681,3735],[1311,2543]]]
    ]
  },
  seoul: {
    name:"서울", river:"한강", label:"SEOUL", span:4400,
    center:[-700,0], origins:[-2350,-1920,-730,-910], ends:[-1800,910,1050,1900],
    gates:[
      ["잠실대교",[[7304,9350],[8383,9352]]],
      ["잠실철교 구간",[[5378,5399]]]
    ]
  }
};
const next=state=>(Math.imul(state,1664525)+1013904223)>>>0;
// The start and end areas are assumptions. Size 1 keeps the published ones.
export function inside(nodes,[left,top,right,bottom],size=1) {
  const x=(left+right)/2,z=(top+bottom)/2;
  if(size!==1)[left,top,right,bottom]=
    [x+(left-x)*size,z+(top-z)*size,x+(right-x)*size,z+(bottom-z)*size];
  return nodes.map((_,i)=>i).filter(i=>{
    const [x,z]=nodes[i];
    return left<=x && x<=right && top<=z && z<=bottom;
  });
}
// Draw 1 is the published sample. Later draws continue the same number sequence.
export function* draws(starts,ends) {
  let state=1977;
  const points=(all,count)=>{
    const ids=all.slice();
    if (ids.length<count)throw Error("Insufficient sample");
    return Array.from({length:count},()=>{
      state=next(state);
      return ids.splice(Math.floor(state/4294967296*ids.length),1)[0];
    });
  };
  while(true)yield [points(starts,12),points(ends,20)];
}
export function experiment(nodes,city,index,{size=1,draw=1}={}) {
  const edges = city.gates[index][1];
  const blocked = nodes.map(([x,z,...ids],a)=>[x,z,...ids.filter(b=>
    !edges.some(([u,v])=>a===u && b===v || b===u && a===v))]);
  const samples=draws(inside(nodes,city.origins,size),inside(nodes,city.ends,size));
  for(let i=1;i<draw;i++)samples.next();
  const [origins,ends]=samples.next().value;
  let id=0;
  return origins.flatMap(a=>{
    const open=shortest(nodes,a), closed=shortest(blocked,a);
    return ends.map(b=>{
      const paths=[open(b),closed(b)];
      for(const route of paths) {
        route.lengths=[0];
        for(let i=1;i<route.path.length;i++)
          route.lengths.push(route.lengths.at(-1)+dist(route.path[i-1],route.path[i]));
      }
      const extra=paths[1].meters-paths[0].meters;
      if(!Number.isFinite(extra))throw Error("Disconnected "+city.label+" "+a+" "+b);
      return {id:++id,paths,extra:extra<1e-6?0:extra};
    });
  }).sort((a,b)=>city.walk?b.paths[0].meters-a.paths[0].meters:b.extra-a.extra || a.id-b.id);
}
export function position(route,meters) {
  const {path,lengths}=route;
  if(meters>=route.meters) return path.at(-1);
  let lo=0, hi=path.length-1;
  while(hi-lo>1) {
    const mid=(lo+hi)>>1;
    if(lengths[mid]<=meters) lo=mid;
    else hi=mid;
  }
  const t=(meters-lengths[lo])/(lengths[hi]-lengths[lo]);
  return path[lo].map((x,i)=>x+(path[hi][i]-x)*t);
}

// Both cameras use the same simulation time. A completed trip stays at its end.
export function journeyMeters(base,seconds,speed) {
  const approach=Math.min(64,base*.75);
  if(seconds>=15) return base-approach+(seconds-15)*speed;
  const t=Math.max(0,(seconds-8.5)/6.5);
  return (base-approach)*t*t*(3-2*t);
}
