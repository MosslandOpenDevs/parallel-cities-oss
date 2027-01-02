import { tripSuffix, cartSuffix } from "./guide-trace.js";
import {lang,tr,languageMenu,number} from "./site.js";
import {records} from "./melbourne-data.js";
import {trial,compare,pick,sales,valid,windowAt} from "./melbourne-model.js";

const $=id=>document.getElementById(id);
const text=(id,v)=>$(id).textContent=v;
const dates=Object.keys(records),query=new URLSearchParams(location.search);
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
let date=query.get("date")??dates[0],slot=/^(?:[0-9]|1[0-2])$/.test(query.get("slot")??"")?Number(query.get("slot")):5,lag=1,rate=2,choice=null;
if(/^[123]$/.test(query.get("lag")||""))lag=Number(query.get("lag"));
if(/^[123]$/.test(query.get("rate")||""))rate=Number(query.get("rate"));
slot=Math.min(slot,13-lag);
let timer=null,motion=!reduced.matches,animation=0,elapsed=0,last=0;
const hour=i=>String(8+i).padStart(2,"0")+":00";
const range=i=>hour(i)+"–"+hour(i+1);
const shortDate=d=>d.slice(5);
const streets=[$("mall"),$("bridge")].map(canvas=>({
  canvas,back:document.createElement("canvas"),people:[]
}));
const seed=n=>Math.abs(Math.sin(n*479.3+37)*7493)%1;

// Layered illustrative streets. All coordinates, silhouettes and walking
// patterns are decorative; only the displayed counters are observations.
function backdrop(street,bridge,h){
  const {back}=street;
  back.width=960;back.height=480;
  const c=back.getContext("2d");
  c.scale(1.6,1.6);
  const night=h>=20,dusk=h>=17&&!night;
  function rect(x,y,w,t,color){c.fillStyle=color;c.fillRect(x,y,w,t);}
  function poly(color,...p){
    c.beginPath();c.fillStyle=color;
    for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.closePath();c.fill();
  }
  function oval(x,y,w,t,color){
    c.beginPath();c.ellipse(x,y,w,t,0,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  function line(color,width,...p){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();
    for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.stroke();
  }
  const sky=c.createLinearGradient(0,0,0,150);
  sky.addColorStop(0,night?"#1b295e":dusk?"#9c86bc":"#6abbd7");
  sky.addColorStop(1,night?"#9d6d99":dusk?"#ffcc89":"#fff5c9");
  rect(0,0,600,300,sky);
  oval(365,night?40:dusk?101:51,22,22,night?"#fffce5":"#fff5bb");
  for(let j=0;j<2;j++)for(let i=0;i<38;i++){
    const x=i*17+j*9,y=137-seed(i+j*121)*(j?56:85);
    rect(x,y,15,148-y,j?"#588497":"#89abb6");
    rect(x,y,4,148-y,"#37597855");
    for(let z=y+4;z<141;z+=6)rect(x+6,z,7,2,night&&seed(z)>.45?"#ffe49e":"#c4e0db80");
  }
  if(bridge){
    // Riverfront, a distant arched crossing and the bridge promenade.
    rect(0,140,600,160,night?"#224868":"#4eabb6");
    for(let i=0;i<280;i++)rect(seed(i)*600,141+seed(i+23)*160,3+seed(i+20)*24,1.6,i%5?"#d8fbff44":"#143b5533");
    for(let i=0;i<7;i++){
      c.strokeStyle="#395467";c.lineWidth=6;c.beginPath();c.ellipse(i*100,167,49,18,0,Math.PI,2*Math.PI);c.stroke();
    }
    rect(0,140,600,7,"#45657b");
    poly("#c7b8a0",265,137,322,137,570,300,-65,300);
    for(let i=0;i<10;i++){
      const f=(i/10)**2;
      line("#998f8366",1,265-330*f,137+163*f,322+248*f,137+163*f);
    }
    for(const side of [-1,1]){
      const x=side<0?265:322,dx=side<0?-330:248;
      for(let i=0;i<=26;i++){
        const f=(i/26)**2;
        rect(x+dx*f,130+106*f,2+6*f,9+58*f,"#2a5260");
      }
      for(const y of [0,4,7])line("#264659",4,x,130+y,x+dx,236+y*8);
      for(const f of [.04,.14,.39,.83]){
        const u=x+dx*f,v=137+163*f,s=.25+f;
        line("#223e50",7*s,u,v,u,v-152*s);
        for(const o of [-1,0,1]){
          const top=v-(o?126:153)*s;
          line("#223e50",4*s,u,v-106*s,u+o*17*s,top);
          oval(u+o*17*s,top,7*s,10*s,"#fff1a3");
        }
      }
    }
    for(let i=0;i<6;i++){
      const x=420+i*31;
      oval(x,137,22,17,"#48765b");
    }
  }else{
    rect(0,143,600,157,"#dbcbaf");
    for(let i=0;i<16;i++)line("#826e6338",1,i*60-150,300,300,140);
    for(let i=0;i<11;i++)rect(0,145+i*i*1.6,600,1,"#796d6630");
    for(const flip of [false,true]){
      c.save();if(flip){c.translate(600,0);c.scale(-1,1);}
      for(let j=0;j<5;j++){
        const x=248-j*61,s=.4+j*.23,y=149+j*j*5;
        const top=y-189*s;
        const face=["#c68b70","#efd5a5","#c36748","#efce96","#bb7959"][j];
        poly(face,x-52,top,x+12,top+23,x+12,y-7,x-52,y+9);
        for(let k=0;k<3;k++){
          const v=top+k*42*s;
          line("#fff0c2",4*s,x-52,v,x+12,v+23);
          for(let a=0;a<3;a++){
            const u=x-48+20*a;
            rect(u,v+9*s+a*7,13,24*s,night?"#ffc169":"#345471");
            rect(u+5,v+9*s+a*7,2,24*s,"#ffffff70");
          }
        }
        poly("#234555",x-52,y+8,x+12,y-8,x+12,y-46*s,x-52,y-43*s);
        for(let k=0;k<8;k++){
          const u=x-52+k*8,v=y-42*s-k*.65;
          poly(k%2?"#fff1d0":flip?"#c75147":"#278879",u,v,u+8,v,u+14,v+14*s,u+6,v+14*s);
        }
      }
      for(const [x,y,s] of [[242,161,.52],[193,198,.85],[89,258,1.25]]){
        rect(x,y-105*s,9*s,105*s,"#644b42");
        for(let j=0;j<20;j++)oval(x+(seed(j)-.5)*81*s,y-(80+seed(j+45)*55)*s,25*s,23*s,["#277660","#40915f","#9db447","#83a948"][j%4]);
      }
      c.restore();
    }
    for(const x of [185,208,295,318])line("#777776",2,292,143,x,300);
    for(const x of [110,490])line("#18364f",1,x,0,302,137);
    // A stylised green tram in the distance.
    poly("#13745d",261,109,287,118,287,158,261,164);
    rect(239,109,30,55,"#147861");rect(241,115,26,27,"#254456");
    rect(239,144,30,5,"#ffeeac");
    for(const x of [245,262])oval(x,155,2.5,2.5,"#fff8bc");
  }
  if(night||dusk)rect(0,0,600,300,night?"#0b154b68":"#ff803c26");
  // The two stands are alternative scenarios, not actual street installations.
  c.save();c.translate(bridge?232:367,240);
  oval(1,5,46,8,"#18364145");
  rect(-26,-32,52,33,"#fff3cd");rect(-26,-24,52,19,bridge?"#dc593d":"#097c70");
  for(const x of [-20,20]){
    oval(x,2,7,7,"#1e3246");oval(x,2,3,3,"#c3d6db");
    rect(x,-66,3,36,"#483e41");
  }
  for(let j=0;j<8;j++){
    const x=-27+j*7;
    poly(j%2?"#fff7cf":"#ea6457",x,-70,x+7,-70,x+9,-55,x-2,-55);
    oval(x+3,-55,4,4,j%2?"#ffe5a8":"#cb473e");
  }
  poly("#e9a858",-7,-19,7,-19,0,-5);oval(0,-21,8,7,"#ffd2e2");
  for(const [i,color] of ["#98e2bd","#ffb1c2","#fee29f"].entries())oval(-10+i*10,-35,6,6,color);
  c.restore();
}
function paint(){
  for(const [j,s] of streets.entries()){
    const c=s.canvas.getContext("2d");
    c.drawImage(s.back,0,0);
    c.save();c.scale(1.6,1.6);
    for(const p of s.people){
      p.depth=(p.phase+p.direction*elapsed*p.speed%1+1)%1;
    }
    s.people.sort((a,b)=>a.depth-b.depth);
    for(const p of s.people){
      const z=p.depth**1.4, y=146+160*z;
      const lane=296+p.lane*(23+z*(j?225:265))-z*(j?36:0);
      // Bend walk lanes smoothly around the illustrated cart.
      const cart=j?232:367, side=p.lane>(j?-.37:.43)?1:-1;
      const blend=Math.max(0,Math.min(1,(y-151)/42,(296-y)/50));
      const x=lane+side*Math.max(0,36-side*(lane-cart))*blend*blend*(3-2*blend);
      const size=.32+z*1.13;
      const step=Math.sin(elapsed*.009+p.phase*32)*3;
      c.save();c.translate(x,y);c.scale(size,size);
      c.fillStyle="#13283540";c.beginPath();c.ellipse(2,0,8,2,0,0,Math.PI*2);c.fill();
      c.strokeStyle="#22344b";c.lineWidth=3;c.lineCap="round";
      for(const side of [-1,1]){
        c.beginPath();c.moveTo(side*2,-11);c.lineTo(side*(3+step*.7),-2+side*step*.4);c.stroke();
      }
      c.fillStyle=p.coat;c.fillRect(-5,-23,10,13);
      c.strokeStyle=p.coat;c.lineWidth=3;
      for(const side of [-1,1]){
        c.beginPath();c.moveTo(4*side,-21);c.lineTo(side*6,-12-side*step);c.stroke();
      }
      c.fillStyle=p.skin;c.beginPath();c.arc(0,-26,4.6,0,Math.PI*2);c.fill();
      c.fillStyle="#432e30";c.fillRect(-4.5,-30,9,p.direction>0?3:7);
      c.restore();
    }
    c.restore();
  }
}
function animate(now){
  if(!motion||document.hidden)return;
  if(now-last>=40){elapsed+=Math.min(80,now-last);last=now;paint();}
  animation=requestAnimationFrame(animate);
}
function scenes(i,counts){
  streets.forEach((s,j)=>{
    backdrop(s,j,i+8);
    const n=valid(counts[j])?Math.round(counts[j]/52):0;
    s.people=Array.from({length:n},(_,k)=>({
      phase:seed(k*4+1+89*j),lane:seed(k*17+4+j*57)*2-1,direction:k%2?1:-1,
      speed:.00007+seed(k+81+j*14)*.00006,
      coat:["#206068","#bb4040","#fff1cf","#344667","#ffaf3b","#3e815d","#985a8d"][k%7],
      skin:["#eaae7e","#975e42","#ffcb9e"][k%3]
    }));
  });
  paint();
}

const bins=()=>records[date];
const qty=n=>valid(n)?number(n):"—";
const units=n=>valid(n)?tr(number(n)+"개",number(n)+" cones",number(n)+"個"):"—";
const name=i=>i?"B":"A";
const maxSlot=()=>13-lag;
let archive=false,review=false,sourceView=false;
function buttons(){
  text("theme",document.documentElement.classList.contains("dark")?tr("☀ 낮","☀ Light","☀ 昼"):tr("☾ 밤","☾ Dark","☾ 夜"));
  text("motion",motion?tr("거리 정지","Still scene","街を停止"):tr("거리 재생","Animate","街を再生"));
  $("motion").setAttribute("aria-pressed",String(motion));
  cancelAnimationFrame(animation);
  if(motion&&!document.hidden)animation=requestAnimationFrame(animate);
}
function stop(){
  clearInterval(timer);timer=null;
  text("play",tr("▶ 재생","▶ Play","▶ 再生"));$("play").setAttribute("aria-pressed","false");
}
function page(){
  $("studyNav").setAttribute("aria-label",tr("도시 실험","City studies","都市の実験"));
  $("allStudies").href="guide.html?lang="+lang;
  text("allStudies",tr("전체 사례","All stories","事例一覧"));
  $("studyPeer").href="signal.html?lang="+lang;
  text("studyPeer",tr("경기장 일정","Event dates","会場の予定"));
  text("currentStudy",tr("멜버른 매대","Melbourne cart","メルボルンの屋台"));
  $("studyPeer").before($("currentStudy"));
  stop();buttons();
  $("home").href="world.html?lang="+lang;
  $("guideLink").href="guide.html?story=cart-melbourne&lang="+lang;
  text("guideLink",tr("다른 도시 사례 53개 보기 →","Browse 53 more city stories →","ほかの53事例を見る →"));
  const words={
    home:tr("← 도시 날씨","← Weather","← 都市の天気"),
    title:tr("다음 시간, 아이스크림은 어디서 팔까?","Where should the ice cream cart go?","次の時間、どこでアイスを売る？"),
    intro:tr("두 곳의 시간별 보행 기록을 보고 A나 B를 고르세요. 선택한 뒤에만 다음 시간대의 기록이 열립니다.",
      "Pick A or B using the recorded crossings. Your choice unlocks the later hour.",
      "時間別の通行記録を見てAかBを選ぶと、次の時間帯の記録が開きます。"),
    key:tr("시간당 통과 건수는 실측이며 거리와 사람은 삽화입니다. 판매량은 모의 값입니다. 재생하면 더 붐빈 곳을 따라갑니다.",
      "Recorded hourly passes, illustrated streets and walkers. Sales are simulated. Play follows the busier site.",
      "通過件数は実測、街と人はイメージ、販売数は仮定です。再生時は通行の多い方を選びます。"),
    chartTitle:tr("시간별 통과 건수","Passes per hour","時間別の通過件数"),
    tableTitle:tr("기록을 표로 보기","Read counts as a table","数値を表で見る"),
    hour:tr("현지 시각","Local hour","現地時刻"),
    compare:tr("한 달 내내 같은 곳에 섰다면?","Stay put or follow the crowd?","同じ場所と移動、どちらが有利？"),
    limits:tr("측정한 것과 가정한 것","What the counters measure","観測値と仮定"),
    caveat:tr("2025년 2월 멜버른 현지 시각 08–21시의 시간별 기록입니다. A는 버크 스트리트 몰 북측, B는 프린시스 브리지입니다. 같은 사람이 여러 번 집계될 수 있습니다. 월별 공개 자료를 한 시간씩 공개하는 모의실험이며 실시간 정보가 아닙니다. 이동 시간·비용·재고·영업 허가는 반영하지 않습니다. 결측은 0으로 바꾸지 않고 비교에서 뺍니다.",
      "February 2025, Melbourne local hours 08–21. A is Bourke Street Mall (North), B is Princes Bridge. Repeat passes count. This replay reveals monthly archive data one hour at a time, not a live feed. Travel, costs, stock and permits are outside the model. Missing pairs are excluded, never zero-filled.",
      "2025年2月の現地時間8〜21時台。Aはバーク・ストリート・モール北側、Bはプリンセス橋です。同じ人の再通過も含みます。月次の公開記録を1時間ずつ再生するもので、リアルタイム情報ではありません。移動時間・費用・在庫・営業許可は考慮せず、欠測はゼロで埋めず除外します。"),
    credit:tr("선별·재구성","Subset and adaptation","抽出・再構成"),
    error:tr("해당 날짜가 없어 2월 1일을 표시합니다.","Date unavailable. Showing 1 February.","対象外の日付のため2月1日を表示します。")
  };
  for(const [id,value] of Object.entries(words))text(id,value);
  document.title=words.title+" · Melbourne";
  const labels={prev:tr("한 시간 전","One hour earlier","1時間前"),next:tr("한 시간 후","One hour later","1時間後"),
    date:tr("날짜","Date","日付"),rate:tr("가상 구매율","Assumed sale rate","仮の購入率"),
    lag:tr("결과 시간","Outcome horizon","結果の時刻"),timeline:tr("기준 시간","Observation hour","基準時刻")};
  for(const [id,value] of Object.entries(labels))$(id).setAttribute("aria-label",value);
  $("date").replaceChildren(...dates.map(d=>new Option(new Intl.DateTimeFormat(lang,{month:"short",day:"numeric",weekday:"short",timeZone:"UTC"}).format(new Date(d)),d,false,date===d)));
  $("lag").replaceChildren(...[1,2,3].map(n=>new Option(tr(n+"시간 뒤","+"+n+" h",n+"時間後"),n,false,n===lag)));
  $("rate").replaceChildren(...[1,2,3].map(n=>new Option(tr("구매율 ","Rate ","購入率 ")+n+"%",n,false,n===rate)));
  render();
}
function plot(lastIndex,current){
  const x=i=>62+i*36,y=n=>179-n*160/4000;
  const rows=bins();
  let svg="";
  for(const tick of [0,1000,2000,3000,4000]){
    svg+='<path d="M55 '+y(tick)+'H546" stroke="var(--edge)"/><text x="49" y="'+(y(tick)+5)+'" text-anchor="end" fill="var(--sub)">'+tick+'</text>';
  }
  if(lastIndex!==slot){
    const other=current===slot?lastIndex:slot;
    svg+='<path d="M'+x(other)+' 10V179" stroke="var(--sub)" stroke-dasharray="5 4" stroke-width="2"/>';
  }
  svg+='<rect x="'+(x(current)-10)+'" y="10" width="20" height="169" rx="7" fill="var(--sea)" opacity=".12"/>';
  for(let i=0;i<14;i++)if(i%2===0||i===13)svg+='<text x="'+x(i)+'" y="202" text-anchor="middle" fill="var(--sub)">'+(i+8)+'</text>';
  for(const side of [0,1]){
    const color=side?"var(--red)":"var(--sea)";
    for(let i=0;i<=lastIndex;i++){
      const v=rows[i][side];
      if(!valid(v)){
        svg+='<text x="'+x(i)+'" y="'+(32+side*22)+'" text-anchor="middle" fill="'+color+'">'+name(side)+'?</text>';
        continue;
      }
      if(i&&valid(rows[i-1][side]))svg+='<path d="M'+x(i-1)+' '+y(rows[i-1][side])+' L'+x(i)+' '+y(v)+'" stroke="'+color+'" stroke-width="3" '+(side?'stroke-dasharray="7 4"':'')+'/>';
      svg+='<g transform="translate('+x(i)+' '+y(v)+')" fill="'+color+'" stroke="var(--card)" stroke-width="1.3">'+(side?'<path d="M0 -7 7 0 0 7 -7 0Z"/>':'<circle r="5.5"/>')+'</g>';
    }
  }
  $("chart").innerHTML=svg;
  text("snapshot",hour(current)+" · ● A "+qty(rows[current][0])+" / ◆ B "+qty(rows[current][1]));
  drawWindows();
  $("rows").replaceChildren(...rows.slice(0,lastIndex+1).map((pair,i)=>{
    const row=document.createElement("tr");
    for(const value of [hour(i),...pair.map(qty)]){
      const td=document.createElement("td");td.textContent=value;row.append(td);
    }
    return row;
  }));
}
function aggregate(){
  const {totals,usable,missed,skipped,swaps}=compare(records,lag,rate);
  text("scope",tr("독립된 모의실험 "+usable+"회 중 "+swaps+"회는 더 붐비는 곳이 바뀌었습니다.",
    "Hindsight · The busier site changed in "+swaps+" of "+usable+" independent trials.",
    "独立した事後比較・"+usable+"回中"+swaps+"回で通行量の多い場所が逆転しました。"));
  const labels=[tr("항상 A","Always A","常にA"),tr("항상 B","Always B","常にB"),tr("직전 관측에서 더 붐빈 곳","Busier at decision time","基準時点で多い方")];
  $("totals").replaceChildren(...totals.map((n,i)=>{
    const box=document.createElement("div"),b=document.createElement("b"),bar=document.createElement("i");
    b.textContent=units(n);
    bar.style.width=100*n/Math.max(1,...totals)+"%";
    box.append(labels[i],b,bar);return box;
  }));
  text("summary",tr("기준 시점에 통과가 더 많았던 곳을 고르면 "+missed+"회는 반대쪽보다 덜 팔립니다. 동률이면 A를 고릅니다. 제외 "+skipped+"회.",
    "Choosing the busier site (A on ties) sells fewer cones than the alternative in "+missed+" trials. Excluded: "+skipped+".",
    "基準時点で通行の多い方（同数ならA）を選ぶと、"+missed+"回は他方より販売数が少なくなります。除外"+skipped+"回。"));
}
function render(){
  const open=choice!==null||review, end=slot+(open?lag:0),i=sourceView?slot:end;
  $("compareTimes").hidden=false;
  $("targetTime").disabled=!open;
  $("sourceTime").disabled=!open;
  for(const [id,h] of [["sourceTime",slot],["targetTime",slot+lag]]){
    if(!open && id==="targetTime"){
      $(id).removeAttribute("title");
      text(id,hour(h)+" · "+tr("선택 후","After pick","選択後"));
      $(id).setAttribute("aria-pressed","false");
      continue;
    }
    const pair=bins()[h];
    const lead=pick(pair)===null?null:pair[0]===pair[1]?"=":name(pick(pair));
    const gap=lead===null?"—":lead==="="?"=":lead+" +"+qty(Math.abs(pair[0]-pair[1]));
    text(id,hour(h)+" · "+gap);
    $(id).title=tr("실측 통과 건수 차이","Observed pass difference","実測通過数の差");
    $(id).setAttribute("aria-pressed",String(h===i));
  }
  const counts=bins()[i], prior=bins()[slot], result=trial(bins(),slot,lag,rate,choice);
  const known=pick(prior)!==null;
  const addr=new URL(location.href);
  addr.searchParams.set("date",date);addr.searchParams.set("lang",lang);
  addr.searchParams.set("slot",slot);addr.searchParams.set("lag",lag);addr.searchParams.set("rate",rate);
  try{history.replaceState(null,"",addr);}catch{/* The local viewer may keep its initial file URL. */}
  const back="guide.html?story=cart-melbourne&lang="+lang+"&at="+slot+"&side="+(query.get("side")==="1"?1:0)+tripSuffix(query);
  $("guideLink").href=back;
  text("mocCart",tr("AI가 이 정보를 산다면? →","What if an AI pays for the report? →","AIが集計を買ったら？ →"));
  $("mocCart").href="moc-cart.html?lang="+lang+"&date="+date+"&slot="+slot+"&lag="+lag+"&rate="+rate+cartSuffix(query);
  if(query.get("from")==="guide"){
    $("home").href=back;
    text("home",tr("← 도시 사례","← Stories","← 都市の事例"));
    if(tripSuffix(query))text("guideLink",tr("미션으로 돌아가기","Return to the trip","旅に戻る"));
  }
  $("date").value=date;
  text("phase",sourceView?tr("기준 · 실제 통과","Start · Recorded","基準・実測"):open?tr("결과 · 실제 보행 기록","Outcome · Recorded","結果・観測値"):tr("선택 전 · 실제 보행 기록","Decision · Recorded","選択前・観測値"));
  text("clock",range(i)+" AEDT");
  ["A","B"].forEach((id,j)=>{
    text("count"+id,qty(counts[j])+tr("건"," passes","件"));
    text("unit"+id,open&&!sourceView?tr("가상 판매 ","Model ","仮の販売 ")+units(sales(counts[j],rate)):
      tr(hour(slot)+" 관측",hour(slot)+" count",hour(slot)+" 観測"));
    const button=$("choose"+id);
    button.setAttribute("aria-pressed",String(choice===j));button.disabled=!known||open;
    text("choose"+id,open?(choice===j?"✓ "+tr("내 선택","Chosen","選択"):"— "+tr("다른 곳","Other","他方")):tr(id+"에 노점 놓기","Pick "+id,id+"に出店"));
  });
  const missing=tr("관측값이 없어 비교할 수 없습니다.","Missing counts. No comparison.","欠測のため比較できません。");
  const delta=result?.delta;
  text("result",!known?missing:!open?
    tr(range(slot+lag)+"에 어디서 더 팔릴까요?", "Where would you sell more in "+range(slot+lag)+"?",range(slot+lag)+"に多く売れるのは？"):
    !result?missing:delta===0?tr("가상 판매량은 같습니다.","Both sell the same amount.","販売数は同じです。"):
    tr(name(choice)+"에서 "+Math.abs(delta)+"개 "+(delta>0?"더":"덜")+" 팔립니다.",
      name(choice)+" sells "+Math.abs(delta)+(delta>0?" more":" fewer")+" than "+name(1-choice)+".",
      name(choice)+"の方が"+Math.abs(delta)+"個"+(delta>0?"多く":"少なく")+"売れます。"));
  if(open){
    if(sourceView&&known&&result)text("result",tr("기준 시간의 통과 건수입니다.","Showing the starting hour.","基準時の通過件数です。"));
    else if(review&&result){
      const win=result.units[0]===result.units[1]?"=":result.units[0]>result.units[1]?"A":"B";
      text("result",tr("가상 판매 우위 ","Model sales lead ","仮の販売数で優位 ")+win+" · "+units(Math.abs(delta)));
    }
    const previous=document.createElement("small");
    const other=sourceView?end:slot;
    previous.textContent=hour(other)+" · A "+qty(bins()[other][0])+" / B "+qty(bins()[other][1]);
    $("result").prepend(previous);
  }
  if(review)for(const id of ["chooseA","chooseB"]){
    $(id).setAttribute("aria-pressed","false");
    const j=id==="chooseA"?0:1;
    const shift=valid(prior[j])&&valid(bins()[end][j])?bins()[end][j]-prior[j]:null;
    text(id,shift===null?tr("기록 없음","Missing","欠測"):
      tr("통과 변화 ","Passes Δ ","通過数の差 ")+(shift>0?"+":shift<0?"−":"")+qty(Math.abs(shift)));
  }
  $("advance").disabled=!open&&!known;
  text("advance",open?tr("다시 선택","Reset pick","選び直す"):tr("붐빈 곳 선택","Pick busier","多い方へ"));
  $("timeline").max=maxSlot();$("timeline").value=slot;
  $("timeline").setAttribute("aria-valuetext",range(slot));
  text("time",tr("기준 ","Start ","基準 ")+hour(slot));
  $("prev").disabled=slot===0;$("next").disabled=slot===maxSlot();
  text("jump",tr("다음 역전 사례","Next reversal","次の逆転例"));
  text("hint",tr("월 전체 · 실측 통과 기준","Full month · recorded passes","月全体・実測通過数"));
  $("summary").hidden=$("scope").hidden=$("totals").hidden=!archive;
  text("archive",archive?tr("월간 결과 숨기기","Hide monthly results","月間結果を隠す"):tr("사후 월간 비교 열기","Show full-month hindsight","月間の事後分析を見る"));
  if(archive)aggregate();
  plot(end,i);scenes(i,counts);
}
function move(i,nextChoice=null){
  stop();$("error").hidden=true;sourceView=false;review=false;
  slot=Math.max(0,Math.min(maxSlot(),i));choice=nextChoice;
  render();
}
$("chooseA").onclick=()=>move(slot,0);
$("chooseB").onclick=()=>move(slot,1);
$("advance").onclick=()=>move(slot,choice===null?pick(bins()[slot]):null);
$("date").onchange=e=>{date=e.target.value;move(slot);};
$("rate").onchange=e=>{stop();rate=+e.target.value;render();};
$("lag").onchange=e=>{lag=+e.target.value;move(slot);};
$("timeline").oninput=e=>move(+e.target.value);
$("prev").onclick=()=>move(slot-1);
$("next").onclick=()=>move(slot+1);
$("archive").onclick=()=>{stop();archive=!archive;render();};
function locate(kind){
  const size=maxSlot()+1;
  for(let step=1;step<=size*dates.length;step++){
    const j=(dates.indexOf(date)*size+slot+step)%(size*dates.length);
    const d=dates[Math.floor(j/size)],i=j%size;
    if(windowAt(records[d],i,lag).kind===kind)return [d,i];
  }
}
function inspect(d,i){
  stop();date=d;slot=i;review=true;sourceView=false;choice=pick(bins()[i]);
  $("error").hidden=true;
  render();
  $("targetTime").focus({preventScroll:true});
  $("controlsAnchor").scrollIntoView({block:"start"});
}
function drawWindows(){
  const expanded=!$("windows").hidden;
  $("scan").setAttribute("aria-expanded",String(expanded));
  text("scan",expanded?tr("시간표 닫기","Close overview","一覧を閉じる"):
    tr("이날 역전·결측 보기 (사후)","Review this day’s shifts & gaps","逆転と欠測を一覧で見る"));
  if(!expanded)return;
  text("explain",date+" · "+tr(lag+"시간 뒤와 비교합니다. 통과가 더 많은 곳은 A 또는 B, 동률은 =, 결측은 ?입니다.",
    "Compare +"+lag+" h. A or B leads in passes, = is tied, ? is missing.",
    lag+"時間後と比較。通過数の多い方をA・B、同数を＝、欠測を？で示します。"));
  const grid=$("hours");
  while(grid.children.length>maxSlot()+1)grid.lastChild.remove();
  for(let i=0;i<=maxSlot();i++){
    const {kind,leads}=windowAt(bins(),i,lag);
    const button=grid.children[i]??document.createElement("button");
    if(!button.parentNode){
      button.onclick=()=>inspect(date,i);
      button.append(document.createElement("span"),document.createElement("b"));
      grid.append(button);
    }
    button.className=kind;
    button.setAttribute("aria-current",String(slot===i));
    button.firstChild.textContent=hour(i).slice(0,2)+"–"+hour(i+lag).slice(0,2);
    button.lastChild.textContent=leads.map(l=>l??"?").join("→");
    button.setAttribute("aria-label",hour(i)+" "+(leads[0]??"?")+" → "+hour(i+lag)+" "+(leads[1]??"?"));
  }
  $("gap").disabled=!locate("gap");
  text("gap",$("gap").disabled?tr("이번 달 결측 없음","No gaps this month","今月は欠測なし"):
    tr("다음 결측 구간","Next missing pair","次の欠測区間"));
}
$("scan").onclick=()=>{
  stop();$("windows").hidden=!$("windows").hidden;drawWindows();
};
for(const [id,kind] of [["jump","switch"],["gap","gap"]]){
  $(id).onclick=()=>{const found=locate(kind);if(found)inspect(...found);};
}
$("sourceTime").onclick=$("targetTime").onclick=e=>{
  stop();sourceView=e.currentTarget.id==="sourceTime";render();
};
$("play").onclick=()=>{
  if(timer){stop();return;}
  if(review||sourceView)move(slot);
  if(slot+lag>maxSlot()&&choice!==null){slot=0;choice=null;render();}
  text("play",tr("Ⅱ 정지","Ⅱ Pause","Ⅱ 停止"));$("play").setAttribute("aria-pressed","true");
  timer=setInterval(()=>{
    if(choice===null&&pick(bins()[slot])!==null)choice=pick(bins()[slot]);
    else if(slot+(choice===null?1:lag)<=maxSlot()){slot+=choice===null?1:lag;choice=null;}
    else {stop();return;}
    render();
    if(slot+lag>maxSlot()&&choice!==null)stop();
  },reduced.matches?2300:1550);
};
$("motion").onclick=()=>{motion=!motion;buttons();};
$("theme").onclick=()=>{document.documentElement.classList.toggle("dark");buttons();};
reduced.addEventListener("change",()=>{motion=!reduced.matches;stop();buttons();});
document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();buttons();});
if(!dates.includes(date)){date=dates[0];$("error").hidden=false;}
languageMenu($("language"),page);
page();
