import {room,tr} from "./site.js";
// NWS Central Park observations, UTC and km/h. Missing reports are omitted.
const endpoint="https://api.weather.gov/stations/KNYC/observations?limit=24";
const saved=[
  ["2026-12-20T10:51Z",0],["2026-12-20T11:51Z",0],["2026-12-20T17:51Z",14.76],
  ["2026-12-20T20:51Z",12.96],["2026-12-20T21:51Z",5.4],["2026-12-20T22:51Z",11.16],
  ["2026-12-20T23:51Z",12.96],["2026-12-21T00:51Z",9.36],["2026-12-21T02:51Z",7.56],
  ["2026-12-21T03:51Z",16.56]
];
/** Every text of the panel as a function, so that another language can say it again. */
const said=new Map();
function say(node,text,part="textContent"){
  if(!said.has(node))said.set(node,{});
  said.get(node)[part]=text;
  if(part==="textContent")node.textContent=text();
  else node.setAttribute(part,text());
}
function sayAgain(){
  for(const [node,parts] of said){
    if(!node.isConnected){said.delete(node);continue;}
    for(const [part,text] of Object.entries(parts))say(node,text,part);
  }
}
const min=n=>tr(n+"분",n+"\u00a0min",n+"分");
const amount=n=>tr(n+"건",n+(n===1?" report":" reports"),n+"件");
const stamp=t=>new Date(t).toISOString().slice(0,16).replace("T"," ")+" UTC";

// Exploratory adjacent-report threshold, not an NWS warning criterion.
const threshold=7;
function compareReport(rows,i){
  if(!i)return {minutes:0,reason:()=>tr("첫 관측 · 비교 대상 없음","First report · nothing to compare","最初の観測 · 比較の相手なし")};
  const [at,w]=rows[i], [before,prev]=rows[i-1];
  const seconds=(new Date(at)-new Date(before))/1000;
  const minutes=seconds/60;
  const rest=seconds%60;
  const interval=()=>min(Math.floor(minutes))+(rest?tr(" "+rest+"초"," "+rest+" s",rest+"秒"):"");
  if(seconds<=0)return {minutes,interval,reason:()=>tr("동일 시각 · 비교 제외","Same time · not compared","同じ時刻 · 比較しません")};
  if(minutes>90)return {minutes,interval,gap:true,reason:()=>tr("관측 공백 · 급변 판정 제외","Gap between reports · no jump judged","観測の空白 · 急変は判定しません")};
  const delta=Math.round(w*100)-Math.round(prev*100);
  const jump=Math.abs(delta)>=threshold*100;
  const sign=delta>0?"+":"";
  const label=()=>!jump?tr("기준 미만","Below the threshold","基準未満"):
    delta>0?tr("급증","Sudden rise","急増"):tr("급감","Sudden drop","急減");
  return {minutes,interval,jump,reason:()=>label()+" · "+prev.toFixed(2)+" → "+w.toFixed(2)+
    " km/h ("+sign+(delta/100).toFixed(2)+" km/h)"};
}

export function windPanel(apply,meanSeconds,duration){
  const meanTime=kmh=>duration(meanSeconds(kmh));
  const panel=document.createElement("aside");
  panel.id="wind";
  panel.innerHTML=`
    <div class="wind-row"><strong id="windTitle"></strong>
      <button id="queryWind"></button><button id="archiveWind"></button>
      <button id="resetWind"></button>
      <button id="lastWind" hidden></button>
      <span id="windRetry" role="status" hidden></span>
      <span id="windStatus" role="status"></span>
    </div>
    <div id="windRecovery" role="status" hidden style="margin:6px 0;color:var(--gold)"></div>
    <details id="windAudit" hidden>
      <summary id="auditSummary" style="cursor:pointer"></summary>
      <div id="auditReasons"></div>
    </details>
    <div id="windTrack" hidden>
      <div id="windCoverage" style="margin:10px 0 5px"></div>
      <div id="windHours" style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:2px"></div>
      <div style="border-left:3px solid var(--mint);padding:5px 10px;margin:10px 0">
        <label class="wind-row"><span id="walkLabel"></span>
          <input type="range" min="20" max="35" value="24" id="walkLimit" step="1">
          <output id="limitMinutes" for="walkLimit"></output>
        </label>
        <div class="wind-row" role="status">
          <strong id="walkRange"></strong><b id="walkVerdict" style="color:var(--gold)"></b>
        </div>
        <div id="walkAssumption"></div>
        <div class="wind-row" style="margin-top:6px">
          <span id="walkMargin"></span>
          <button id="tryLimit" hidden></button>
        </div>
        <details id="riskHistory" style="margin-top:6px">
          <summary id="riskSummary" style="cursor:pointer;color:var(--mint)"></summary>
          <div id="riskNote"></div>
          <div id="riskRows"></div>
        </details>
        <details id="gapPriority" style="margin-top:6px">
          <summary id="gapSummary" style="cursor:pointer;color:var(--mint)"></summary>
          <div id="gapNote"></div>
          <div id="gapTrial" style="margin:8px 0">
            <strong id="gapBeforeAfter" role="status"></strong>
            <div id="gapChanges"></div>
            <button id="clearGaps" hidden></button>
          </div>
          <div id="gapRank"></div>
        </details>
        <details id="windHistory" style="margin-top:6px">
          <summary id="windTransition" style="cursor:pointer;color:var(--mint)"></summary>
          <div id="priorWindow"></div>
          <div id="currentWindow"></div>
          <div id="windowShift"></div>
          <div id="shiftPair" style="margin-top:6px">
            <div class="wind-row">
              <button id="shiftOut"></button>
              <button id="shiftIn"></button>
            </div>
            <strong id="shiftEffect"></strong>
          </div>
        </details>
      </div>
      <div id="windGaps"></div>
      <div id="windSummary"></div>
      <div id="windBars"></div>
      <div id="jumpNav">
        <button id="prevJump"></button><button id="nextJump"></button>
      </div>
      <div class="wind-row"><button id="playWind"></button>
        <input type="range" min="0" step="1" id="windTime">
      </div>
      <label class="wind-row"><span id="factorLabel"></span>
        <input id="windFactor" type="range" min="0" max="0.15" step="0.01" value="0.05">
        <output for="windFactor" id="factorValue"></output>
      </label>
      <output id="windValue" for="windTime"></output>
      <strong id="windChange"></strong>
      <span id="jumpDelta" aria-live="polite"></span>
    </div>
    <div class="wind-row"><strong id="windResult"></strong>
      <span id="windFormula"></span>
      <a href="${endpoint}" rel="noreferrer">NOAA/NWS KNYC ↗</a>
    </div>
    <div id="windLimits"></div>`;
  document.getElementById("stats").after(panel);
  const $=id=>panel.querySelector("#"+id);
  for(const [id,...texts] of [
    ["windTitle","센트럴파크 · 풍속","Central Park · wind speed","セントラルパーク · 風速"],
    ["queryWind","최신 관측 조회","Get the latest reports","最新の観測を取得"],
    ["archiveWind","실측 저장본","Saved reports","保存した実測"],
    ["resetWind","기본 모의","Default simulation","基本の計算"],
    ["lastWind","직전 성공 기록 보기","Show the last good reply","直前に成功した記録"],
    ["walkLabel","모의 평균 도보 기준","Limit for the mean walk","徒歩の平均の基準"],
    ["riskNote","현재 자료로 재구성 · 각 시점 직전 6시간 · 모의 하한 초과 폭 비교",
      "Rebuilt from these reports · the 6 hours before each time · how far the lower estimate passes the limit",
      "今の資料で再構成 · 各時点の直前6時間 · 低い方の計算が基準を超えた幅"],
    ["gapNote","한 구간씩 1건 보완 가정 · 4구간 이상 관측 및 연속 결측 해소 · 지연·풍속 제외",
      "What if an empty hour had one report? Enough means 4 hours with reports and no two empty ones in a row. Delay and wind speed are ignored.",
      "空いた1時間に観測が1件あったと仮定 · 4時間分以上あり、欠測が続かなければ十分 · 遅れと風速は除く"],
    ["clearGaps","선택 해제","Clear the choice","選択を解除"],
    ["prevJump","‹ 이전 급변","‹ Previous jump","‹ 前の急変"],
    ["nextJump","다음 급변 ›","Next jump ›","次の急変 ›"],
    ["factorLabel","가상 맞바람 감속 계수","Slowing by a head wind (assumed)","向かい風の減速係数(仮定)"],
    ["windLimits","관측소는 공원 안 한 곳입니다. 풍향은 쓰지 않고, 모든 통행이 맞바람을 받으며 걷는다고 가정합니다. 건물 사이 거리의 바람은 다를 수 있습니다.",
      "One station in the park gives the wind. Its direction is not used, and every trip counts as a walk into the wind. The wind in the streets between buildings can differ.",
      "風速は公園内の観測所一か所の値です。風向は使わず、すべての移動が向かい風の中を歩くと仮定します。建物の間の通りの風は違うことがあります。"],
    ["windFormula","모의 속도 = 5 − 풍속 × 계수 (최저 3 km/h)",
      "Simulated speed = 5 − wind speed × factor (at least 3 km/h)",
      "計算の速度 = 5 − 風速 × 係数(最低3 km/h)"],
  ])say($(id),()=>tr(...texts));
  say($("windTime"),()=>tr("관측 순서","Report in order of time","観測の順番"),"aria-label");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const play=$("playWind"),slider=$("windTime"),bars=$("windBars");
  const factor=$("windFactor");
  let rows=[],timer,reports=[];
  factor.oninput=()=>{endTrial();stop();show(Number(slider.value));compareMissing();};
  function stop(){
    clearInterval(timer);
    timer=null;
    const once=reduced.matches;
    say(play,()=>once?tr("다음 관측","Next report","次の観測"):tr("▶ 기록 재생","▶ Play the reports","▶ 記録を再生"));
  }
  const walkingSpeed=wind=>Math.max(3,5-wind*Number(factor.value));
  function jump(direction){
    stop();
    const current=Number(slider.value);
    for(let step=1;step<=rows.length;step++){
      const i=(current+step*direction+rows.length)%rows.length;
      if(reports[i].jump){show(i);return;}
    }
  }
  $("prevJump").onclick=()=>jump(-1);
  $("nextJump").onclick=()=>jump(1);
  // Right-closed one-hour intervals anchored to the newest accepted observation.
  const hour=3600000;
  function bucket(i){
    return 5-Math.floor((new Date(rows.at(-1)[0])-new Date(rows[i][0]))/hour);
  }
  let hourly=[],prior=[],windows=[];
  const pairButtons=[$("shiftOut"),$("shiftIn")];
  function markPair(i){
    pairButtons.forEach((button,j)=>{
      const selected=i===(j===0?prior[0]:hourly.at(-1));
      button.setAttribute("aria-pressed",String(selected));
      button.classList.toggle("active",selected);
    });
  }
  function renderPair(){
    const pair=[prior[0],hourly.at(-1)];
    $("shiftPair").hidden=pair.includes(undefined);
    if($("shiftPair").hidden)return;
    const seconds=pair.map(i=>meanSeconds(walkingSpeed(rows[i][1])));
    pairButtons.forEach((button,j)=>{
      const i=pair[j];
      const at=stamp(rows[i][0]).slice(5);
      say(button,()=>(j===0?tr("제외","Out","除外"):tr("추가","In","追加"))+" · "+at+" · "+duration(seconds[j]));
      button.onclick=()=>{stop();show(i);};
    });
    const impact=Math.round(Math.abs(seconds[1]-seconds[0])/hourly.length);
    const longer=seconds[1]>seconds[0];
    say($("shiftEffect"),()=>tr("교체에 따른 6구간 평균 변화 (모의) · ","Change of the 6-hour mean (simulated) · ","入れ替えによる6時間平均の変化(計算) · ")+
      (impact===0?tr("약 0초","about 0 s","約0秒"):
        tr("약 "+duration(impact)+(longer?" 증가":" 감소"),
          "about "+duration(impact)+(longer?" longer":" shorter"),
          "約"+duration(impact)+(longer?"増加":"減少"))));
    markPair(Number(slider.value));
  }
  function coverageIssues(present){
    const count=present.filter(Boolean).length;
    const issues=[];
    if(count<4)issues.push(()=>tr("관측 "+count+"/6 · 최소 4구간 필요","reports in "+count+" of 6 hours, 4 needed","観測"+count+"/6 · 4時間分以上が必要"));
    if(present.some((ok,j)=>!ok && j>0 && !present[j-1]))issues.push(()=>tr("2구간 이상 연속 결측","2 or more empty hours in a row","2時間以上続けて欠測"));
    return issues;
  }
  function rankGaps(last){
    const latest=Number(new Date(rows.at(-1)[0]));
    const earliest=Number(new Date(rows[0][0]));
    const candidates=[];
    // Evaluate each rolling window once, including when selected gaps overlap.
    const selected=new Set();
    const incomplete=windows.map(indices=>coverageIssues(indices.map(k=>k!==undefined)).length>0);
    const before=incomplete.filter(flag=>!flag).length;
    function restoredFor(filled){
      const restored=[];
      windows.forEach((indices,i)=>{
        if(!incomplete[i])return;
        const present=indices.map((k,offset)=>k!==undefined || filled.has(5-i+offset));
        if(!coverageIssues(present).length)restored.push(stamp(latest-i*hour).slice(11,16));
      });
      return restored;
    }
    function updateTrial(){
      const restored=restoredFor(selected);
      const picked=selected.size,after=before+restored.length,times=restored.length?restored.join(", ")+" UTC":"";
      say($("gapBeforeAfter"),()=>tr("자료 요건 충족 (모의) · "+before+"/6 → "+after+"/6시점",
        "Times with enough reports (simulated) · "+before+"/6 → "+after+"/6",
        "資料が足りる時点(計算) · "+before+"/6 → "+after+"/6"));
      say($("gapChanges"),()=>picked
        ?tr("선택 "+picked+"구간 · 신규 충족 "+(times||"없음"),
          picked+(picked===1?" hour":" hours")+" chosen · now enough: "+(times||"none"),
          picked+"時間分を選択 · 新しく足りる時点: "+(times||"なし"))
        :tr("함께 보완할 구간 선택 · 모의 비교","Choose hours to fill together","一緒に補う時間を選んでください"));
      $("clearGaps").hidden=!selected.size;
    }
    $("clearGaps").onclick=()=>{
      selected.clear();
      for(const input of $("gapRank").querySelectorAll("input"))input.checked=false;
      updateTrial();
    };
    last.forEach((index,j)=>{
      const end=latest-(10-j)*hour;
      if(index!==undefined || end<=earliest)return;
      candidates.push({j,end,restored:restoredFor(new Set([j]))});
    });
    $("gapTrial").hidden=!candidates.length;
    updateTrial();
    candidates.sort((a,b)=>b.restored.length-a.restored.length || b.end-a.end);
    const best=candidates[0]?.restored.length;
    const none=!candidates.length;
    say($("gapSummary"),()=>none?tr("관측 기록 내부 빈 구간 없음","No empty hour between the reports","観測の間に空いた時間なし"):
      best?tr("결측 확인 순위 · 단독 보완 시 최대 "+best+"개 시점 개선",
        "Empty hours by effect · filling one helps up to "+best+(best===1?" time":" times"),
        "欠測の順位 · 一つ補うと最大"+best+"時点が改善"):
        tr("결측 확인 · 한 구간 보완 시 추가 충족 없음","Empty hours · filling one is not enough for any time","欠測の確認 · 一つ補っても足りる時点は増えません"));
    $("gapRank").replaceChildren(...candidates.map(({j,end,restored})=>{
      const row=document.createElement("div");
      row.style.cssText="padding:5px 0;border-top:1px solid #8885";
      if(best && restored.length===best)row.style.color="var(--gold)";
      const label=document.createElement("label");
      label.style.cssText="display:flex;align-items:center;gap:6px;min-height:44px;cursor:pointer";
      const box=document.createElement("input");
      box.type="checkbox";
      box.style.cssText="flex:none;min-width:18px;width:18px;height:18px";
      box.onchange=()=>{
        if(box.checked)selected.add(j);
        else selected.delete(j);
        updateTrial();
      };
      const text=document.createElement("span"),n=restored.length,at=stamp(end).slice(5);
      say(text,()=>(best && n===best?"◆ ":"")+
        tr(at+" 종료 구간 · "+n+"시점","Hour to "+at+" · "+n+(n===1?" time":" times"),at+"までの1時間 · "+n+"時点")+
        (n?" ("+restored.join(", ")+")":""));
      label.append(box,text);
      row.append(label);
      return row;
    }));
  }
  function evaluateWindow(indices,limit,asOf){
    const observed=indices.filter(i=>i!==undefined);
    const missing=indices.length-observed.length;
    const total=observed.reduce((sum,i)=>sum+meanSeconds(walkingSpeed(rows[i][1])),0);
    const scenario=kmh=>Math.round((total+missing*meanSeconds(kmh))/indices.length);
    const low=scenario(5),high=scenario(Number(factor.value)===0?5:3);
    // Conservative scenario guardrails, independent of the selected speed coefficient.
    const reasons=[];
    if(observed.length && asOf-new Date(rows[observed.at(-1)][0])>=3*hour)reasons.push(()=>tr("관측 3시간 이상 지연","reports 3 hours old or more","観測が3時間以上遅れ"));
    reasons.push(...coverageIssues(indices.map(i=>i!==undefined)));
    const over=low>limit*60, open=reasons.length>0 || (!over && high>limit*60);
    const short=()=>open?tr("판단 유보","Undecided","判断保留"):
      over?tr("기준 초과","Over the limit","基準を超過"):tr("기준 이내","Within the limit","基準以内");
    const verdict=()=>short()+(!open?"":" · "+(reasons.length?reasons.map(text=>text()).join(" · "):
      tr("결측 가정에 따라 달라짐","depends on the empty hours","欠測の仮定で変わります")));
    const range=()=>duration(low)+(low===high?"":tr(" ~ "," to "," ~ ")+duration(high));
    return {missing,range,verdict,short,low,high,insufficient:reasons.length>0};
  }
  let originalLimit=null;
  function endTrial(){
    if(originalLimit!==null)$("walkLimit").value=originalLimit;
    originalLimit=null;
  }
  function renderMargin(current,limit){
    const button=$("tryLimit"),margin=$("walkMargin");
    const minimum=Math.ceil(current.high/60);
    button.hidden=current.insufficient || (originalLimit===null && minimum===limit);
    if(current.insufficient){
      say(margin,()=>tr("기준 조정 전 관측 상태를 확인하세요.","Check the reports before you change the limit.","基準を変える前に観測の状態を確認してください。"));
      return;
    }
    const seconds=limit*60-current.high;
    say(margin,()=>{
      const gap=duration(Math.abs(seconds)),short=seconds<0;
      return tr("모의 상한 대비 "+gap+(short?" 부족":" 여유")+" · 최소 "+minimum+"분 (분 단위)",
        gap+(short?" too short":" to spare")+" against the upper estimate · at least "+minimum+" min",
        "高い方の計算に対して"+gap+(short?"不足":"余裕")+" · 最低"+minimum+"分(分単位)");
    });
    const back=originalLimit;
    say(button,()=>back===null?tr(minimum+"분 기준 시험","Try "+minimum+" min",minimum+"分の基準を試す"):
      tr(back+"분으로 복원","Back to "+back+" min",back+"分に戻す"));
    button.onclick=()=>{
      if(originalLimit===null){
        originalLimit=limit;
        $("walkLimit").value=minimum;
      }else endTrial();
      compareMissing();
    };
  }
  function renderRisk(latest,limit,current,previous){
    const results=windows.map((indices,i)=>i===0?current:i===1?previous:
      evaluateWindow(indices,limit,latest-i*hour));
    const excess=results.map(r=>r.insufficient?0:Math.max(0,r.low-limit*60));
    const peak=Math.max(...excess);
    const deferred=results.filter(r=>r.insufficient || (r.low<=limit*60 && r.high>limit*60)).length;
    const winners=peak?excess.flatMap((x,i)=>x===peak?[i]:[]):[];
    const more=winners.length-1;
    const headline=()=>{
      if(!peak)return deferred===results.length?tr("비교 가능 시점 없음","none can be compared","比べられる時点なし"):
        tr("모의 하한 초과 없음","the lower estimate stays within the limit","低い方の計算は基準以内");
      const at=stamp(latest-winners[0]*hour).slice(11);
      return tr("최대 초과 "+duration(peak)+" · "+at+(more?" 외 "+more+"곳":""),
        "over by up to "+duration(peak)+" · "+at+(more?" and "+more+" more":""),
        "最大の超過"+duration(peak)+" · "+at+(more?" ほか"+more+"時点":""));
    };
    say($("riskSummary"),()=>tr("6시점 · ","6 times · ","6時点 · ")+headline()+tr(" · 유보 "," · undecided "," · 保留")+deferred);
    $("riskRows").replaceChildren(...results.map((r,i)=>{
      const row=document.createElement("div");
      row.style.cssText="padding:6px 0;border-top:1px solid #8885";
      const winner=winners.includes(i);
      if(winner)row.style.color="var(--gold)";
      const time=stamp(latest-i*hour).slice(5);
      say(row,()=>(winner?"◆ ":"")+time+" · "+(6-r.missing)+"/6 · "+
        (r.missing===6?tr("자료 없음","no reports","資料なし"):r.range()+" · "+r.verdict()));
      return row;
    }));
  }
  function compareMissing(){
    if(!hourly.length)return;
    const limit=Number($("walkLimit").value);
    const latest=Number(new Date(rows.at(-1)[0]));
    const current=evaluateWindow(hourly,limit,rows===saved?latest:Date.now());
    if(current.insufficient && originalLimit!==null){
      endTrial();
      return compareMissing();
    }
    renderMargin(current,limit);
    const previous=evaluateWindow(prior,limit,latest-hour);
    renderRisk(latest,limit,current,previous);
    const {missing,range,verdict}=current;
    say($("limitMinutes"),()=>min(limit));
    say($("walkRange"),range);
    const state=result=>result.missing===6?tr("자료 없음","No reports","資料なし"):result.short();
    say($("windTransition"),()=>tr("1시간 전과 비교 (재구성) · ","Against 1 hour before (rebuilt) · ","1時間前と比較(再構成) · ")+state(previous)+" → "+state(current));
    function describe(end,result){
      const detail=result.missing===6?tr("비교 불가","cannot be compared","比較できません"):result.range()+" · "+result.verdict();
      return tr(stamp(end)+" 종료","To "+stamp(end),stamp(end)+"まで")+" · "+(6-result.missing)+"/6 · "+detail;
    }
    say($("priorWindow"),()=>describe(latest-hour,previous));
    say($("currentWindow"),()=>describe(latest,current));
    const [out,into]=[prior[0],hourly.at(-1)].map(i=>i===undefined?null:rows[i][1].toFixed(2)+" km/h");
    const none=()=>tr("관측 없음","no report","観測なし");
    say($("windowShift"),()=>tr(`현재 자료로 재구성 · 제외 ${out??none()} · 추가 ${into??none()}`,
      `Rebuilt from these reports · out ${out??none()} · in ${into??none()}`,
      `今の資料で再構成 · 除外 ${out??none()} · 追加 ${into??none()}`)+
      (out&&into?"":tr(" · 두 관측 직접 비교 불가"," · the two cannot be compared"," · 二つの観測は直接比べられません")));
    renderPair();
    const archived=rows===saved,still=Number(factor.value)===0;
    say($("walkVerdict"),()=>(archived?tr("저장본 모의 · ","Saved reports · ","保存した実測 · "):"")+verdict());
    say($("walkAssumption"),()=>tr("6구간 균등 평균 · 구간별 마지막 관측 · ","Mean of 6 hours · last report of each hour · ","6時間の平均 · 各時間の最後の観測 · ")+
      (!missing?tr("결측 없음","none empty","欠測なし"):
        tr("빈 "+missing+"구간은 "+(still?"감속 없이 5 km/h":"5 또는 3 km/h 가정"),
          missing+" empty: "+(still?"5 km/h, not slowed":"assumes 5 or 3 km/h"),
          "空いた"+missing+"時間は"+(still?"減速なしの5 km/h":"5または3 km/hと仮定"))));
  }
  $("walkLimit").oninput=()=>{originalLimit=null;compareMissing();};
  function renderHours(){
    // Eleven hourly slots cover six overlapping windows without future reports.
    const history=Array.from({length:11},()=>[]);
    rows.forEach((_,i)=>history[bucket(i)+5]?.push(i));
    const slots=history.slice(5);
    const last=history.map(indices=>indices.at(-1));
    windows=Array.from({length:6},(_,i)=>last.slice(5-i,11-i));
    [hourly,prior]=windows;
    rankGaps(last);
    compareMissing();
    const latest=Number(new Date(rows.at(-1)[0]));
    const covered=slots.filter(s=>s.length).length;
    say($("windCoverage"),()=>tr("관측 구간 "+covered+"/6 · 최신 관측 기준 1시간씩 · 종료 시각 UTC",
      "Hours with reports "+covered+"/6 · back from the latest report · end times in UTC",
      "観測のある時間 "+covered+"/6 · 最新の観測から1時間ずつ · 終わりの時刻はUTC"));
    $("windHours").replaceChildren(...slots.map((indices,j)=>{
      const end=latest-(5-j)*hour;
      const cell=document.createElement(indices.length?"button":"span");
      cell.style.cssText="text-align:center;padding:5px 0;font-size:12px;white-space:pre-line;border-radius:8px";
      const n=indices.length,[from,to]=[stamp(end-hour),stamp(end)];
      say(cell,()=>to.slice(11,16)+"\n"+(n?tr(n+"건",String(n),n+"件"):tr("없음","none","なし")));
      const title=()=>tr(from+" 초과 ~ "+to+" 이하 · ","After "+from+", up to "+to+" · ",from+"より後、"+to+"まで · ")+amount(n);
      say(cell,title,"title");
      if(indices.length){
        say(cell,()=>title()+tr(" · 마지막 관측 선택"," · choose the last report"," · 最後の観測を選ぶ"),"aria-label");
        cell.onclick=()=>{stop();show(indices.at(-1));};
      }else cell.style.border="1px dashed currentColor";
      return cell;
    }));
  }
  function show(i){
    slider.value=i;
    markPair(i);
    const active=bucket(i);
    Array.from($("windHours").children).forEach((cell,j)=>{
      if(cell.tagName==="BUTTON"){
        cell.setAttribute("aria-pressed",String(j===active));
        cell.classList.toggle("active",j===active);
      }
    });
    const [at,wind]=rows[i];
    const report=reports[i];
    say($("windValue"),()=>reading(i));
    say($("windChange"),report.reason);
    Array.from(bars.children).forEach((bar,j)=>bar.classList.toggle("current",j===i));
    const speed=walkingSpeed(wind);
    const before=report.jump?walkingSpeed(rows[i-1][1]):0;
    say($("jumpDelta"),()=>report.jump?around(before,speed):"");
    const slowing=Number(factor.value).toFixed(2);
    say($("factorValue"),()=>slowing+(speed<=3?tr(" · 최저 속도 적용"," · lowest speed"," · 最低速度"):""));
    say($("windResult"),apply(speed));
  }
  const reading=i=>stamp(rows[i][0])+" · "+rows[i][1].toFixed(2)+" km/h"+(!i?"":
    tr(" · 직전과 "+reports[i].interval()+" 간격"," · "+reports[i].interval()+" after the one before"," · 前の観測から"+reports[i].interval()));
  const around=(before,after)=>tr("급변 전후 · 모의 평균 도보 ","Before and after · simulated mean walk ","急変の前後 · 計算した徒歩の平均 ")+meanTime(before)+" → "+meanTime(after);
  /** The place of the texts of every report, so that a playing panel stands still. */
  function keep(){
    if(!rows.length)return;
    room($("windValue"),rows.map((_,i)=>reading(i)));
    room($("windChange"),reports.map(report=>report.reason()));
    room($("jumpDelta"),reports.some(r=>r.jump)?[around(5,3)]:[""]);
  }
  window.addEventListener("resize",keep);
  // Only validated reports from this page stay in memory.
  let lastSuccess=null;
  // Track manual query outcomes only. Elapsed time spans observed attempts,
  // not the actual duration of an outage at the weather station.
  let incident=null;
  function recordQuery(latest=null){
    const panel=$("windRecovery");
    const now=Date.now();
    if(latest===null){
      incident??={start:now,baseline:lastSuccess?.data.at(-1)[0],failures:0,streak:0};
      incident.failures++;
      incident.streak++;
    }
    if(!incident){
      panel.hidden=true;
      say(panel,()=>"");
      return;
    }
    const {start,baseline,failures}=incident;
    const minutes=Math.max(0,Math.floor((now-start)/60000));
    let status;
    if(latest===null){
      const streak=incident.streak;
      status=()=>tr("유효 조회 연속 실패 "+streak+"회","No valid reply, "+streak+" in a row","有効な応答なし、連続"+streak+"回");
    }else{
      incident.streak=0;
      if(now-latest>=3*hour)status=()=>tr("응답 수신 · 3시간 이상 지연","Reply received · 3 hours old or more","応答あり · 3時間以上の遅れ");
      else if(baseline!==undefined && latest<=baseline)
        status=()=>tr("응답 수신 · 장애 전보다 최신인 관측 없음","Reply received · nothing newer than before the failure","応答あり · 失敗の前より新しい観測なし");
      else{
        status=()=>baseline===undefined?tr("첫 유효 관측 수신","First valid report received","最初の有効な観測を受信"):
          tr("신규 관측 수신","New report received","新しい観測を受信");
        incident=null;
      }
    }
    panel.hidden=false;
    say(panel,()=>status()+tr(" · 첫 실패부터 이번 조회까지 "+minutes+"분 · 누적 실패 "+failures+"회",
      " · "+minutes+" min since the first failure · failures in all: "+failures,
      " · 最初の失敗から"+minutes+"分 · 失敗の合計"+failures+"回"));
  }
  // Refresh only the age of the displayed observation, never the data or replay position.
  let displayed=null,ageTimer;
  function stopAge(){
    clearTimeout(ageTimer);
    displayed=null;
  }
  function updateAge(){
    clearTimeout(ageTimer);
    if(!displayed||document.hidden)return;
    const {latest,prefix,quality}=displayed;
    const age=Math.max(0,Date.now()-latest);
    const old=Math.floor(age/60000);
    const label=()=>prefix()+tr(" · 최신 관측 "+old+"분 전"," · latest report "+old+" min ago"," · 最新の観測は"+old+"分前")+
      (age>=3*3600000?tr(" (3시간 이상 지연)"," (3 hours old or more)","(3時間以上の遅れ)"):"")+quality();
    if($("windStatus").textContent!==label())say($("windStatus"),label);
    const delayed=age>=3*hour;
    if(displayed.delayed!==delayed){
      displayed.delayed=delayed;
      compareMissing();
    }
    ageTimer=setTimeout(updateAge,60000-age%60000);
  }
  document.addEventListener("visibilitychange",updateAge);
  window.addEventListener("pageshow",updateAge);
  function showReports({data,received,quality,audit},source){
    const prefix=()=>source()+tr(" · 조회 "," · asked "," · 取得 ")+stamp(received);
    load(data,prefix,audit);
    displayed={latest:data.at(-1)[0],prefix,quality};
    updateAge();
  }
  $("lastWind").onclick=()=>showReports(lastSuccess,()=>tr("직전 성공 기록 · 재조회 아님","Last good reply · not asked again","直前に成功した記録 · 再取得ではありません"));
  function load(data,label,audit=null){
    endTrial();
    stopAge();
    $("lastWind").hidden=true;
    $("windAudit").hidden=!audit;
    say($("auditSummary"),()=>audit?.summary()??"");
    say($("auditReasons"),()=>audit?.reason()??"");
    stop();
    rows=data;
    say($("windStatus"),label);
    $("windTrack").hidden=!rows.length;
    if(!rows.length){
      factor.value="0.05";
      say($("windResult"),apply(5));
      return;
    }
    renderHours();
    reports=rows.map((_,i)=>compareReport(rows,i));
    $("jumpNav").hidden=!reports.some(r=>r.jump);
    const gaps=reports.filter(r=>r.gap).sort((a,b)=>b.minutes-a.minutes);
    say($("windGaps"),()=>tr("관측 순서 · 90분 초과 공백 "+gaps.length+"곳","In order of time · gaps over 90 min: "+gaps.length,"観測の順 · 90分を超える空白"+gaps.length+"か所")+
      (gaps.length?tr(" · 최장 "+gaps[0].interval()+" · 점선으로 구분"," · longest "+gaps[0].interval()+" · dashed lines"," · 最長"+gaps[0].interval()+" · 点線で区切り"):"")+
      tr(" · 보간 없음"," · nothing filled in"," · 補間なし"));
    const jumps=reports.filter(r=>r.jump).length;
    say($("windSummary"),()=>tr("◆ 급변 "+jumps+"건 · 실험 기준 90분 이내 풍속 차이 "+threshold+" km/h 이상",
      "◆ Sudden jumps: "+jumps+" · a change of "+threshold+" km/h or more within 90 min, a threshold of this experiment",
      "◆ 急変"+jumps+"件 · 90分以内の風速の差が"+threshold+" km/h以上(この実験の基準)"));
    slider.max=rows.length-1;
    const max=Math.max(1,...rows.map(r=>r[1]));
    bars.replaceChildren(...rows.map(([at,w],i)=>{
      const bar=document.createElement("button"),{reason}=reports[i];
      if(reports[i].gap)bar.classList.add("gap");
      if(reports[i].jump)bar.classList.add("jump");
      for(const part of ["title","aria-label"])
        say(bar,()=>stamp(at)+" · "+w+" km/h · "+reason(),part);
      bar.style.setProperty("--wind",6+34*w/max+"px");
      bar.onclick=()=>{stop();show(i);};
      return bar;
    }));
    show(rows.length-1);
    keep();
  }
  play.onclick=()=>{
    if(timer)return stop();
    const next=()=>show((Number(slider.value)+1)%rows.length);
    next();
    if(reduced.matches||Number(slider.value)===rows.length-1)return;
    say(play,()=>tr("Ⅱ 일시정지","Ⅱ Pause","Ⅱ 停止"));
    timer=setInterval(()=>{
      next();
      if(Number(slider.value)===rows.length-1)stop();
    },1500);
  };
  reduced.addEventListener("change",stop);
  slider.oninput=()=>{stop();show(Number(slider.value));};
  $("archiveWind").onclick=()=>load(saved,()=>tr("실측 저장본 · 관측 순서 (결측 제외)","Saved reports in order of time, without the missing ones","保存した実測 · 観測の順(欠測は除く)"));
  const unused=()=>tr("모의 · 관측 미적용","Simulation without reports","観測を使わない計算");
  $("resetWind").onclick=()=>load([],unused);
  // Retry-After is optional and may be hidden by the API's CORS policy.
  // Only the query button waits. No automatic requests are scheduled.
  let retryAt=0,retryTimer;
  function updateRetry(){
    clearTimeout(retryTimer);
    if(!retryAt)return;
    const wait=retryAt-Date.now();
    $("queryWind").disabled=wait>0;
    if(wait<=0){
      retryAt=0;
      say($("windRetry"),()=>tr("서버 대기 시간 경과 · 수동 재조회 가능","The wait is over · you can ask again","待ち時間が過ぎました · もう一度取得できます"));
      return;
    }
    const utc=new Date(Math.ceil(retryAt/1000)*1000).toISOString().slice(0,19).replace("T"," ");
    say($("windRetry"),()=>tr("재조회 가능 시각 "+utc+" UTC","Ask again after "+utc+" UTC","再取得できる時刻 "+utc+" UTC"));
    retryTimer=setTimeout(updateRetry,Math.min(wait,2147483647));
  }
  function retryWindow(value){
    const now=Date.now();
    const until=/^\d+$/.test(value)?now+Number(value)*1000:
      / GMT$/.test(value)?Date.parse(value):NaN;
    $("windRetry").hidden=false;
    if(!Number.isFinite(new Date(until).getTime())){
      say($("windRetry"),()=>tr("서버 대기 시간 미확인 · 잠시 후 수동 재조회","The server did not say how long to wait · try again later","待ち時間は不明 · 少し後でもう一度取得してください"));
      return;
    }
    retryAt=until>now?until:now;
  }
  document.addEventListener("visibilitychange",updateRetry);
  window.addEventListener("pageshow",updateRetry);
  $("queryWind").onclick=async()=>{
    $("windRetry").hidden=true;
    stop();
    for(const b of panel.querySelectorAll("button,input"))b.disabled=true;
    stopAge();
    say($("windStatus"),()=>tr("NWS 조회 중…","Asking the NWS…","NWSに問い合わせ中…"));
    $("windAudit").hidden=true;
    function fallback(reason){
      recordQuery();
      load(saved,()=>tr("연결 실패 · ","No connection · ","接続できません · ")+reason()+tr(" · 실측 저장본 적용"," · saved reports in use"," · 保存した実測を使用"));
      $("lastWind").hidden=!lastSuccess;
    }
    try{
      const r=await fetch(endpoint,{referrerPolicy:"no-referrer",credentials:"omit",signal:AbortSignal.timeout(10000)});
      if(r.status===429||r.status===503)retryWindow(r.headers.get("Retry-After"));
      if(!r.ok)return fallback(()=>"HTTP "+r.status+(r.status===429?tr(" 요청 한도 초과"," too many requests"," 要求が多すぎます"):""));
      const features=(await r.json())?.features;
      if(!Array.isArray(features))return fallback(()=>tr("관측 목록 형식 오류","wrong form of the list","観測の一覧の形式エラー"));
      const faults={
        time:["시각 오류","wrong time","時刻の誤り"],
        future:["미래 시각","time in the future","未来の時刻"],
        wind:["풍속 누락·오류","wind speed missing or wrong","風速の欠落・誤り"],
        unit:["단위 불일치","other unit","単位の違い"],
        quality:["품질 코드 미충족","quality code not met","品質コード不足"],
        clash:["동시각 값 충돌","different values at one time","同時刻の値の食い違い"],
      };
      const rejected=Object.fromEntries(Object.keys(faults).map(key=>[key,0]));
      const now=Date.now();
      const grouped=new Map();
      for(const feature of features){
        const {timestamp,windSpeed:w}=feature?.properties??{};
        const t=typeof timestamp==="string"?Date.parse(timestamp):NaN;
        const reason=!Number.isFinite(t)?"time":t>now?"future":
          !Number.isFinite(w?.value)||w.value<0?"wind":
          w.unitCode!=="wmoUnit:km_h-1"?"unit":
          w.qualityControl!=="V"?"quality":null;
        if(reason){rejected[reason]++;continue;}
        if(!grouped.has(t))grouped.set(t,[]);
        grouped.get(t).push(w.value);
      }
      const data=[];
      let duplicates=0,conflicts=0;
      for(const [t,values] of grouped){
        // A conflicting timestamp has no unambiguous observation, regardless of report order.
        if(new Set(values).size!==1){
          conflicts++;
          rejected.clash+=values.length;
          continue;
        }
        duplicates+=values.length-1;
        data.push([t,values[0]]);
      }
      data.sort((a,b)=>a[0]-b[0]);
      const quality=()=>(duplicates?tr(" · 중복 "+duplicates+"건 병합"," · "+duplicates+" repeated, merged"," · 重複"+duplicates+"件を統合"):"")+
        (conflicts?tr(" · 풍속 불일치 "+conflicts+"개 시각 제외"," · times left out for different values: "+conflicts," · 風速が食い違う"+conflicts+"時刻を除外"):"");
      const reasons=Object.entries(rejected).filter(([,n])=>n);
      const excluded=features.length-data.length-duplicates;
      const audit={
        summary:()=>tr(`조회 진단 · 수신 ${features.length}건 → 채택 ${data.length}건 · 병합 ${duplicates}건 · 제외 ${excluded}건`,
          `Check of the reply · ${features.length} received → ${data.length} used · ${duplicates} merged · ${excluded} left out`,
          `応答の確認 · 受信${features.length}件 → 採用${data.length}件 · 統合${duplicates}件 · 除外${excluded}件`),
        reason:()=>excluded?tr("최초 제외 사유 · ","Left out for: ","除外した理由 · ")+
          reasons.map(([key,n])=>tr(...faults[key])+tr(" "+n+"건"," "+n," "+n+"件")).join(" · "):
          features.length?tr("제외된 관측 없음","No report left out","除外した観測なし"):
          tr("응답에 관측 기록이 없습니다.","The reply holds no reports.","応答に観測の記録がありません。")
      };
      if(!data.length){
        recordQuery();
        load(saved,()=>tr("유효 관측 없음","No valid report","有効な観測なし")+quality()+tr(" · 실측 저장본 적용"," · saved reports in use"," · 保存した実測を使用"),audit);
        $("lastWind").hidden=!lastSuccess;
        return;
      }
      // Compare observation times after filtering. A later request can return older data.
      const [latest,wind]=data.at(-1);
      const previous=lastSuccess?.data.at(-1);
      recordQuery(latest);
      if(previous && latest<previous[0]){
        showReports(lastSuccess,()=>tr("새 응답의 최신 관측 "+stamp(latest)+" · 더 최근 기록 유지 "+stamp(previous[0]),
          "The new reply ends at "+stamp(latest)+" · kept the newer one of "+stamp(previous[0]),
          "新しい応答の最新の観測は"+stamp(latest)+" · より新しい記録を維持 "+stamp(previous[0])));
        return;
      }
      const revised=previous && latest===previous[0] && wind!==previous[1];
      lastSuccess={data,received:now,quality,audit};
      const source=()=>tr("API 실측","Reports from the API","APIの実測");
      showReports(lastSuccess,!revised?source:()=>source()+
        tr(" · 같은 시각 풍속 변경 "," · wind speed of the same time changed "," · 同じ時刻の風速が変更 ")+
        previous[1].toFixed(2)+" → "+wind.toFixed(2)+" km/h");
    }catch(error){
      fallback(()=>error.name==="TimeoutError"?tr("10초 시간 초과","no answer within 10 s","10秒以内に応答なし"):
        error.name==="SyntaxError"?tr("JSON 형식 오류","the reply is not JSON","JSONの形式エラー"):tr("네트워크 오류","network error","ネットワークエラー"));
    }finally{
      for(const b of panel.querySelectorAll("button,input"))b.disabled=false;
      updateRetry();
    }
  };
  load([],unused);
  /** Say everything again after another language is chosen. */
  return ()=>{sayAgain();keep();};
}
