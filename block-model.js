// Count distinct Atlas trips sharing the directed link under the camera.
export function volume(trips, selected, i) {
  const route=selected.paths[i];
  const meter=selected.paths[0].meters-32;
  const j=Math.max(0,route.lengths.findIndex(d=>d>meter)-1);
  const [a,b]=route.ids.slice(j,j+2);
  return trips.filter(t=>t.paths[i].ids.some((id,k)=>
    id===a && t.paths[i].ids[k+1]===b)).length;
}

const cruise=30/3.6, pitch=6.8, dt=.05;
export const greenAt=5, stopLine=60;

// A synthetic local queue, independent of the free-flow route clock.
export function block(count) {
  const queued=Math.floor((count-1)*12/180);
  const ahead=Math.min(8,queued);
  const cars=Array.from({length:queued},(_,j)=>({
    id:j+1, x:j<ahead ? stopLine-j*pitch : -(j-ahead+1)*pitch, v:0
  }));
  cars.splice(ahead,0,{id:0,x:0,v:Math.min(cruise,Math.sqrt(5*Math.max(0,stopLine-ahead*pitch)))});
  const frames=[];
  for(let tick=0;tick<=200;tick++){
    const time=tick*dt;
    frames.push(cars.map(c=>({...c})));
    let leader=Infinity;
    for(const c of cars){
      const barrier=Math.min(leader,time<greenAt?stopLine:Infinity);
      const gap=Math.max(0,barrier-c.x);
      const target=Math.min(cruise,Math.sqrt(5*gap),gap/.8);
      c.v=Math.min(gap/dt,Math.max(c.v-3.5*dt,Math.min(target,c.v+2.2*dt)));
      c.x+=dt*c.v;
      leader=c.x-pitch;
    }
  }
  return seconds=>{
    const t=Math.max(0,Math.min(10,seconds));
    const j=Math.min(199,Math.floor(t/dt)), f=t/dt-j;
    const vehicles=frames[j].map((c,k)=>{
      const next=frames[j+1][k];
      return {id:c.id,x:c.x+(next.x-c.x)*f,v:c.v+(next.v-c.v)*f};
    });
    const hero=vehicles[ahead];
    return {count,vehicles,hero,t,stopped:vehicles.filter(c=>c.v<.5).length};
  };
}
