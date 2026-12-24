// Art direction only. Time is the film clock, independent of wall time and trip data.
export const seasons={
  seoul:  [["초가을 노을","autumn sunset","初秋の夕焼け"],0xff8045,0xb594eb,3.5,1.28,"#ff7836","#742954"],
  london: [["늦가을 소나기","autumn showers","晩秋のにわか雨"],0xa2c3ea,0xa1c5ff,1.12,1.36,"#88bcea","#10294e"],
  tokyo:  [["봄 꽃비","spring petals","春の花吹雪"],0xffe7ed,0xffd3e5,2.7,2.15,"#ffbedb","#b73a88"],
  paris:  [["초겨울 안개","winter mist","初冬の霧"],0xffd6a1,0xc5dfeb,2.1,1.85,"#fff4d0","#7c9da6"],
  newyork:[["한겨울 눈","winter snow","真冬の雪"],0x7d9ffc,0x8891f3,1.52,1.17,"#6d83fb","#0b1042"],
  dubai:  [["한여름 모래바람","summer sandstorm","真夏の砂ぼこり"],0xffca7c,0xffecbf,3.4,1.8,"#ffdc85","#a2441c"]
};
export function illuminate(key,mat,sun,fill,t,enabled){
  const [,direct,ambient,power,bounce]=seasons[key];
  mat.uniforms.season.value=enabled?Object.keys(seasons).indexOf(key)+1:0;
  mat.uniforms.filmTime.value=t;
  sun.color.setHex(enabled?direct:0xfff1cd);
  fill.color.setHex(enabled?ambient:0xfff8de);
  if(enabled){
    sun.intensity=power;
    fill.intensity=bounce;
  }
}
const fract=x=>x-Math.floor(x);
const rand=i=>fract(Math.sin(i*43.195+1.8)*47613.91);
export function atmosphere(canvas,key,t,split,stack=false){
  const ctx=canvas.getContext("2d");
  const w=innerWidth,h=stack?innerHeight/2:innerHeight;
  if(canvas.width!==w||canvas.height!==innerHeight){canvas.width=w;canvas.height=innerHeight;}
  ctx.clearRect(0,0,w,innerHeight);
  const [, , , , ,glow,shade]=seasons[key];
  const rain=key==="london",snow=key==="newyork",blossom=key==="tokyo";
  const sunset=key==="seoul",dust=key==="dubai",fog=key==="paris";
  const width=stack?w:w*(1-split*.5);
  for(let side=0;side<(split>0?2:1);side++){
    ctx.save();
    ctx.beginPath();
    if(stack)ctx.translate(0,side*h);
    ctx.rect(stack?0:side*w/2,0,split>0&&!stack?w/2:w,h);
    ctx.clip();
    ctx.translate(side*(w-width),0);
    const wash=ctx.createLinearGradient(0,0,0,h);
    wash.addColorStop(0,glow+(rain?"62":"94"));
    wash.addColorStop(.5,shade+(snow?"37":"08"));
    wash.addColorStop(1,shade+(rain||snow||sunset?"7e":"39"));
    ctx.fillStyle=wash;ctx.fillRect(0,0,width,h);
    if(!rain&&!snow){
      const x=width*(sunset?.72:.24)+width*.035*Math.sin(t*.4);
      const y=h*(.14+.04*Math.cos(t*.6));
      const halo=ctx.createRadialGradient(x,y,0,x,y,width*.62);
      halo.addColorStop(0,"#fffadcde");
      halo.addColorStop(.29,glow+"73");
      halo.addColorStop(1,glow+"00");
      ctx.fillStyle=halo;ctx.fillRect(0,0,width,h);
    }
    if(fog||dust){
      for(let i=0;i<7;i++){
        ctx.save();
        ctx.translate(width*fract(rand(i)+t*.043),h*(.15+.51*rand(i+3)));
        ctx.scale(1,.22);
        const mist=ctx.createRadialGradient(0,0,0,0,0,width*.62);
        const color=fog?"#fffdf0":"#ffd48e";
        mist.addColorStop(0,color+(fog?"44":"25"));mist.addColorStop(1,color+"00");
        ctx.fillStyle=mist;ctx.fillRect(-width,-width,2*width,2*width);
        ctx.restore();
      }
    }
    const n=Math.round((rain?680:snow?370:blossom?175:dust?220:48)*Math.min(1,width/840));
    for(let i=0;i<n;i++){
      const depth=.24+.76*rand(i+500),phase=rand(i+1900)*6.28;
      const speed=rain?1.43:snow?.19:blossom?.18:.039;
      const y=h*(1.1*fract(rand(i+60)+t*depth*speed)-.05);
      const wind=rain?-.31:dust?.42:blossom?.105:.026;
      const x=width*(1.1*fract(rand(i+360)+t*depth*wind+.036*Math.sin(phase+t*1.6))-.05);
      ctx.globalAlpha=(.22+.7*depth)*(rain?.57:1);
      if(rain){
        ctx.strokeStyle="#ceeaff";ctx.lineWidth=depth*1.4;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-5*depth,y+24*depth);ctx.stroke();
      }else if(blossom){
        ctx.save();ctx.translate(x,y);ctx.rotate(phase+t*2);
        ctx.scale(1.28*depth*(.42+Math.abs(Math.cos(t+phase))),1.28*depth);
        ctx.fillStyle=["#fff7f4","#ffb1d6","#f975aa"][i%3];
        ctx.beginPath();ctx.moveTo(0,8);ctx.bezierCurveTo(-7,2,-6,-9,-1,-6);
        ctx.lineTo(0,-4);ctx.bezierCurveTo(6,-10,7,1,0,8);ctx.fill();ctx.restore();
      }else{
        ctx.fillStyle=snow?"#f9fdff":sunset?"#ffdc87":"#fff8dc";
        ctx.beginPath();ctx.arc(x,y,depth**2*(snow?4.2:dust?1.7:2.9)+.32,0,Math.PI*2);ctx.fill();
      }
    }
    ctx.restore();
  }
}
