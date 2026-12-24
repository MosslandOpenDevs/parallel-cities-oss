import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cities,experiment } from "../atlas-model.js";
import { block,greenAt,stopLine,volume } from "../block-model.js";

for (let count=1;count<=240;count++){
  const sample=block(count);
  let previous;
  for(let tick=0;tick<=200;tick++){
    const t=tick/20;
    const {vehicles,hero,stopped}=sample(t);
    assert.equal(vehicles.length,1+Math.floor((count-1)/15));
    assert.equal(stopped,vehicles.filter(c=>c.v<.5).length);
    for(let i=0;i<vehicles.length;i++){
      const q=vehicles[i];
      assert.ok(q.v>=0 && q.v<=30/3.6);
      if(i)assert.ok(vehicles[i-1].x-q.x>=6.79999);
      if(t<=greenAt)assert.ok(q.x<=stopLine);
      if(previous)assert.ok(q.x>=previous[i].x-1e-7);
    }
    assert.equal(hero.id,0);
    previous=vehicles;
  }
  assert.deepEqual(sample(4.15),sample(4.15));
}
// Another assumed speed is the speed of an empty road before the red light.
for(const speed of [10,20,50]){
  const free=block(1,speed/3.6);
  assert.ok(Math.abs(free(1).hero.v*3.6-speed)<1e-9);
  const queue=block(168,speed/3.6);
  for(let t=0;t<=10;t+=.05)
    assert.ok(queue(t).vehicles.every(c=>c.v>=0&&c.v*3.6<=speed+1e-9));
}
for(const [key,city] of Object.entries(cities)){
  if(city.walk||city.sky)continue;
  const {nodes}=JSON.parse(readFileSync(key+".json"));
  const trips=experiment(nodes,city,0);
  const samples=[0,1].map(i=>volume(trips,trips[0],i));
  if(!["seoul","london"].includes(key)){assert.ok(samples.every(n=>n>=1&&n<=240));continue;}
  assert.deepEqual(samples,[12,key==="seoul"?168:100]);
  const [a,b]=samples.map(n=>block(n));
  assert.ok(a(4).hero.v>b(4).hero.v && b(4).stopped>0);
  assert.ok(b(10).hero.v>b(5).hero.v);
  console.log(key,samples,"10s travel",Math.min(64,a(10).hero.x),b(10).hero.x.toFixed(1));
}
