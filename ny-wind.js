// NWS Central Park observations, UTC and km/h. Missing reports are omitted.
const endpoint="https://api.weather.gov/stations/KNYC/observations?limit=24";
const saved=[
  ["2026-12-20T10:51Z",0],["2026-12-20T11:51Z",0],["2026-12-20T17:51Z",14.76],
  ["2026-12-20T20:51Z",12.96],["2026-12-20T21:51Z",5.4],["2026-12-20T22:51Z",11.16],
  ["2026-12-20T23:51Z",12.96],["2026-12-21T00:51Z",9.36],["2026-12-21T02:51Z",7.56],
  ["2026-12-21T03:51Z",16.56]
];
const stamp=t=>new Date(t).toISOString().slice(0,16).replace("T"," ")+" UTC";

// Exploratory adjacent-report threshold, not an NWS warning criterion.
const threshold=7;
function compareReport(rows,i){
  if(!i)return {minutes:0,reason:"첫 관측 · 비교 대상 없음"};
  const [at,w]=rows[i], [before,prev]=rows[i-1];
  const seconds=(new Date(at)-new Date(before))/1000;
  const minutes=seconds/60;
  const interval=Math.floor(minutes)+"분"+(seconds%60?" "+seconds%60+"초":"");
  if(seconds<=0)return {minutes,interval,reason:"동일 시각 · 비교 제외"};
  if(minutes>90)return {minutes,interval,gap:true,reason:"관측 공백 · 급변 판정 제외"};
  const delta=Math.round(w*100)-Math.round(prev*100);
  const jump=Math.abs(delta)>=threshold*100;
  const sign=delta>0?"+":"";
  const label=jump?(delta>0?"급증":"급감"):"기준 미만";
  return {minutes,interval,jump,reason:label+" · "+prev.toFixed(2)+" → "+w.toFixed(2)+
    " km/h ("+sign+(delta/100).toFixed(2)+" km/h)"};
}

export function windPanel(apply,meanSeconds,duration){
  const meanTime=kmh=>duration(meanSeconds(kmh));
  const panel=document.createElement("aside");
  panel.id="wind";
  panel.innerHTML=`
    <div class="wind-row"><strong>센트럴파크 · 풍속</strong>
      <button id="queryWind">최신 관측 조회</button><button id="archiveWind">실측 저장본</button>
      <button id="resetWind">기본 모의</button>
      <button id="lastWind" hidden>직전 성공 기록 보기</button>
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
      <div id="windHours" style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px"></div>
      <div style="border-left:3px solid var(--mint);padding:5px 10px;margin:10px 0">
        <label class="wind-row">모의 평균 도보 기준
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
          <div>현재 자료로 재구성 · 각 시점 직전 6시간 · 모의 하한 초과 폭 비교</div>
          <div id="riskRows"></div>
        </details>
        <details id="gapPriority" style="margin-top:6px">
          <summary id="gapSummary" style="cursor:pointer;color:var(--mint)"></summary>
          <div>한 구간씩 1건 보완 가정 · 4구간 이상 관측 및 연속 결측 해소 · 지연·풍속 제외</div>
          <div id="gapTrial" style="margin:8px 0">
            <strong id="gapBeforeAfter" role="status"></strong>
            <div id="gapChanges"></div>
            <button id="clearGaps" hidden>선택 해제</button>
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
        <button id="prevJump">‹ 이전 급변</button><button id="nextJump">다음 급변 ›</button>
        <span id="jumpDelta" aria-live="polite"></span>
      </div>
      <strong id="windChange"></strong>
      <div class="wind-row"><button id="playWind">▶ 기록 재생</button>
        <input type="range" min="0" step="1" id="windTime" aria-label="관측 순서">
        <output id="windValue"></output>
      </div>
      <label class="wind-row">가상 맞바람 감속 계수
        <input id="windFactor" type="range" min="0" max="0.15" step="0.01" value="0.05">
        <output for="windFactor" id="factorValue"></output>
      </label>
    </div>
    <div class="wind-row"><strong id="windResult"></strong>
      <span>모의 속도 = 5 − 풍속 × 계수 (최저 3 km/h)</span>
      <a href="${endpoint}" rel="noreferrer">NOAA/NWS KNYC ↗</a>
    </div>`;
  document.getElementById("stats").after(panel);
  const $=id=>panel.querySelector("#"+id);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const play=$("playWind"),slider=$("windTime"),bars=$("windBars");
  const factor=$("windFactor");
  let rows=[],timer,reports=[];
  factor.oninput=()=>{endTrial();stop();show(Number(slider.value));compareMissing();};
  function stop(){
    clearInterval(timer);
    timer=null;
    play.textContent=reduced.matches?"다음 관측":"▶ 기록 재생";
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
    if($("shiftPair").hidden){
      $("windowShift").textContent+=" · 두 관측 직접 비교 불가";
      return;
    }
    const seconds=pair.map(i=>meanSeconds(walkingSpeed(rows[i][1])));
    pairButtons.forEach((button,j)=>{
      const i=pair[j];
      button.textContent=(j===0?"제외":"추가")+" · "+stamp(rows[i][0]).slice(5)+" · "+duration(seconds[j]);
      button.onclick=()=>{stop();show(i);};
    });
    const impact=Math.round(Math.abs(seconds[1]-seconds[0])/hourly.length);
    $("shiftEffect").textContent="교체에 따른 6구간 평균 변화 (모의) · "+
      (impact===0?"약 0초":"약 "+duration(impact)+(seconds[1]>seconds[0]?" 증가":" 감소"));
    markPair(Number(slider.value));
  }
  function coverageIssues(present){
    const count=present.filter(Boolean).length;
    const issues=[];
    if(count<4)issues.push("관측 "+count+"/6 · 최소 4구간 필요");
    if(present.some((ok,j)=>!ok && j>0 && !present[j-1]))issues.push("2구간 이상 연속 결측");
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
      $("gapBeforeAfter").textContent="자료 요건 충족 (모의) · "+before+"/6 → "+(before+restored.length)+"/6시점";
      $("gapChanges").textContent=selected.size
        ?"선택 "+selected.size+"구간 · 신규 충족 "+(restored.length?restored.join(", ")+" UTC":"없음")
        :"함께 보완할 구간 선택 · 모의 비교";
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
    $("gapSummary").textContent=!candidates.length?"관측 기록 내부 빈 구간 없음":
      best?"결측 확인 순위 · 단독 보완 시 최대 "+best+"개 시점 개선":"결측 확인 · 한 구간 보완 시 추가 충족 없음";
    $("gapRank").replaceChildren(...candidates.map(({j,end,restored})=>{
      const row=document.createElement("div");
      row.style.cssText="padding:5px 0;border-top:1px solid #8885";
      if(best && restored.length===best)row.style.color="var(--gold)";
      const label=document.createElement("label");
      label.style.cssText="display:flex;align-items:center;gap:6px;min-height:36px;cursor:pointer";
      const box=document.createElement("input");
      box.type="checkbox";
      box.style.cssText="flex:none;min-width:18px;width:18px;height:18px";
      box.onchange=()=>{
        if(box.checked)selected.add(j);
        else selected.delete(j);
        updateTrial();
      };
      label.textContent=(best && restored.length===best?"◆ ":"")+stamp(end).slice(5)+
        " 종료 구간 · "+restored.length+"시점"+(restored.length?" ("+restored.join(", ")+")":"");
      label.prepend(box);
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
    if(observed.length && asOf-new Date(rows[observed.at(-1)][0])>=3*hour)reasons.push("관측 3시간 이상 지연");
    reasons.push(...coverageIssues(indices.map(i=>i!==undefined)));
    const verdict=reasons.length?"판단 유보 · "+reasons.join(" · "):
      low>limit*60?"기준 초과":high<=limit*60?"기준 이내":"판단 유보 · 결측 가정에 따라 달라짐";
    const range=duration(low)+(low===high?"":" ~ "+duration(high));
    return {missing,range,verdict,low,high,insufficient:reasons.length>0};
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
      margin.textContent="기준 조정 전 관측 상태를 확인하세요.";
      return;
    }
    const seconds=limit*60-current.high;
    margin.textContent="모의 상한 대비 "+duration(Math.abs(seconds))+(seconds<0?" 부족":" 여유")+
      " · 최소 "+minimum+"분 (분 단위)";
    button.textContent=originalLimit===null?minimum+"분 기준 시험":originalLimit+"분으로 복원";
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
    const headline=peak?"최대 초과 "+duration(peak)+" · "+stamp(latest-winners[0]*hour).slice(11)+
      (winners.length>1?" 외 "+(winners.length-1)+"곳":""):
      deferred===results.length?"비교 가능 시점 없음":"모의 하한 초과 없음";
    $("riskSummary").textContent="6시점 · "+headline+" · 유보 "+deferred;
    $("riskRows").replaceChildren(...results.map((r,i)=>{
      const row=document.createElement("div");
      row.style.cssText="padding:6px 0;border-top:1px solid #8885";
      const winner=winners.includes(i);
      if(winner)row.style.color="var(--gold)";
      const time=stamp(latest-i*hour).slice(5);
      const value=r.missing===6?"자료 없음":r.range+" · "+r.verdict;
      row.textContent=(winner?"◆ ":"")+time+" · "+(6-r.missing)+"/6 · "+value;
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
    $("limitMinutes").textContent=limit+"분";
    $("walkRange").textContent=range;
    const state=result=>result.missing===6?"자료 없음":result.verdict.split(" · ")[0];
    $("windTransition").textContent="1시간 전과 비교 (재구성) · "+state(previous)+" → "+state(current);
    function describe(end,result){
      const detail=result.missing===6?"비교 불가":result.range+" · "+result.verdict;
      return stamp(end)+" 종료 · "+(6-result.missing)+"/6 · "+detail;
    }
    $("priorWindow").textContent=describe(latest-hour,previous);
    $("currentWindow").textContent=describe(latest,current);
    const reading=i=>i===undefined?"관측 없음":rows[i][1].toFixed(2)+" km/h";
    $("windowShift").textContent="현재 자료로 재구성 · 제외 "+reading(prior[0])+" · 추가 "+reading(hourly.at(-1));
    renderPair();
    $("walkVerdict").textContent=(rows===saved?"저장본 모의 · ":"")+verdict;
    $("walkAssumption").textContent="6구간 균등 평균 · 구간별 마지막 관측 · "+
      (!missing?"결측 없음":"빈 "+missing+"구간은 "+(Number(factor.value)===0?"감속 없이 5 km/h":"5 또는 3 km/h 가정"));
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
    $("windCoverage").textContent="관측 구간 "+slots.filter(s=>s.length).length+
      "/6 · 최신 관측 기준 1시간씩 · 종료 시각 UTC";
    $("windHours").replaceChildren(...slots.map((indices,j)=>{
      const end=latest-(5-j)*hour;
      const cell=document.createElement(indices.length?"button":"span");
      cell.style.cssText="text-align:center;padding:5px 0;font-size:12px;white-space:pre-line;border-radius:8px";
      cell.textContent=stamp(end).slice(11,16)+"\n"+(indices.length?indices.length+"건":"없음");
      cell.title=stamp(end-hour)+" 초과 ~ "+stamp(end)+" 이하 · "+indices.length+"건";
      if(indices.length){
        cell.setAttribute("aria-label",cell.title+" · 마지막 관측 선택");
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
    $("windValue").textContent=stamp(at)+" · "+wind.toFixed(2)+" km/h";
    if(i)$("windValue").textContent+=" · 직전과 "+reports[i].interval+" 간격";
    $("windChange").textContent=reports[i].reason;
    Array.from(bars.children).forEach((bar,j)=>bar.classList.toggle("current",j===i));
    const speed=walkingSpeed(wind);
    $("jumpDelta").textContent=reports[i].jump
      ?"급변 전후 · 모의 평균 도보 "+meanTime(walkingSpeed(rows[i-1][1]))+" → "+meanTime(speed)
      :"";
    $("factorValue").textContent=Number(factor.value).toFixed(2)+(speed<=3?" · 최저 속도 적용":"");
    $("windResult").textContent=apply(speed);
  }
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
      panel.textContent="";
      return;
    }
    const {start,baseline,failures}=incident;
    const minutes=Math.max(0,Math.floor((now-start)/60000));
    let status;
    if(latest===null){
      status="유효 조회 연속 실패 "+incident.streak+"회";
    }else{
      incident.streak=0;
      if(now-latest>=3*hour)status="응답 수신 · 3시간 이상 지연";
      else if(baseline!==undefined && latest<=baseline)
        status="응답 수신 · 장애 전보다 최신인 관측 없음";
      else{
        status=baseline===undefined?"첫 유효 관측 수신":"신규 관측 수신";
        incident=null;
      }
    }
    panel.hidden=false;
    panel.textContent=status+" · 첫 실패부터 이번 조회까지 "+minutes+"분 · 누적 실패 "+failures+"회";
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
    const label=prefix+" · 최신 관측 "+Math.floor(age/60000)+"분 전"+
      (age>=3*3600000?" (3시간 이상 지연)":"")+quality;
    if($("windStatus").textContent!==label)$("windStatus").textContent=label;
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
    const prefix=source+" · 조회 "+stamp(received);
    load(data,prefix,audit);
    displayed={latest:data.at(-1)[0],prefix,quality};
    updateAge();
  }
  $("lastWind").onclick=()=>showReports(lastSuccess,"직전 성공 기록 · 재조회 아님");
  function load(data,label,audit=null){
    endTrial();
    stopAge();
    $("lastWind").hidden=true;
    $("windAudit").hidden=!audit;
    $("auditSummary").textContent=audit?.summary??"";
    $("auditReasons").textContent=audit?.reason??"";
    stop();
    rows=data;
    $("windStatus").textContent=label;
    $("windTrack").hidden=!rows.length;
    if(!rows.length){
      factor.value="0.05";
      $("windResult").textContent=apply(5);
      return;
    }
    renderHours();
    reports=rows.map((_,i)=>compareReport(rows,i));
    $("jumpNav").hidden=!reports.some(r=>r.jump);
    const gaps=reports.filter(r=>r.gap).sort((a,b)=>b.minutes-a.minutes);
    $("windGaps").textContent="관측 순서 · 90분 초과 공백 "+gaps.length+"곳"+
      (gaps.length?" · 최장 "+gaps[0].interval+" · 점선으로 구분":"")+" · 보간 없음";
    $("windSummary").textContent="◆ 급변 "+reports.filter(r=>r.jump).length+
      "건 · 실험 기준 90분 이내 풍속 차이 "+threshold+" km/h 이상";
    slider.max=rows.length-1;
    const max=Math.max(1,...rows.map(r=>r[1]));
    bars.replaceChildren(...rows.map(([at,w],i)=>{
      const bar=document.createElement("button");
      bar.title=stamp(at)+" · "+w+" km/h";
      if(reports[i].gap)bar.classList.add("gap");
      if(reports[i].jump)bar.classList.add("jump");
      bar.title+=" · "+reports[i].reason;
      bar.setAttribute("aria-label",bar.title);
      bar.style.height=6+34*w/max+"px";
      bar.onclick=()=>{stop();show(i);};
      return bar;
    }));
    show(rows.length-1);
  }
  play.onclick=()=>{
    if(timer)return stop();
    const next=()=>show((Number(slider.value)+1)%rows.length);
    next();
    if(reduced.matches||Number(slider.value)===rows.length-1)return;
    play.textContent="Ⅱ 일시정지";
    timer=setInterval(()=>{
      next();
      if(Number(slider.value)===rows.length-1)stop();
    },1500);
  };
  reduced.addEventListener("change",stop);
  slider.oninput=()=>{stop();show(Number(slider.value));};
  $("archiveWind").onclick=()=>load(saved,"실측 저장본 · 관측 순서 (결측 제외)");
  $("resetWind").onclick=()=>load([],"모의 · 관측 미적용");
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
      $("windRetry").textContent="서버 대기 시간 경과 · 수동 재조회 가능";
      return;
    }
    const utc=new Date(Math.ceil(retryAt/1000)*1000).toISOString().slice(0,19).replace("T"," ");
    $("windRetry").textContent="재조회 가능 시각 "+utc+" UTC";
    retryTimer=setTimeout(updateRetry,Math.min(wait,2147483647));
  }
  function retryWindow(value){
    const now=Date.now();
    const until=/^\d+$/.test(value)?now+Number(value)*1000:
      / GMT$/.test(value)?Date.parse(value):NaN;
    $("windRetry").hidden=false;
    if(!Number.isFinite(new Date(until).getTime())){
      $("windRetry").textContent="서버 대기 시간 미확인 · 잠시 후 수동 재조회";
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
    $("windStatus").textContent="NWS 조회 중…";
    $("windAudit").hidden=true;
    function fallback(reason){
      recordQuery();
      load(saved,"연결 실패 · "+reason+" · 실측 저장본 적용");
      $("lastWind").hidden=!lastSuccess;
    }
    try{
      const r=await fetch(endpoint,{referrerPolicy:"no-referrer",credentials:"omit",signal:AbortSignal.timeout(10000)});
      if(r.status===429||r.status===503)retryWindow(r.headers.get("Retry-After"));
      if(!r.ok)return fallback("HTTP "+r.status+(r.status===429?" 요청 한도 초과":""));
      const features=(await r.json())?.features;
      if(!Array.isArray(features))return fallback("관측 목록 형식 오류");
      const rejected={"시각 오류":0,"미래 시각":0,"풍속 누락·오류":0,"단위 불일치":0,"품질 코드 미충족":0,"동시각 값 충돌":0};
      const now=Date.now();
      const grouped=new Map();
      for(const feature of features){
        const {timestamp,windSpeed:w}=feature?.properties??{};
        const t=typeof timestamp==="string"?Date.parse(timestamp):NaN;
        const reason=!Number.isFinite(t)?"시각 오류":t>now?"미래 시각":
          !Number.isFinite(w?.value)||w.value<0?"풍속 누락·오류":
          w.unitCode!=="wmoUnit:km_h-1"?"단위 불일치":
          w.qualityControl!=="V"?"품질 코드 미충족":null;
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
          rejected["동시각 값 충돌"]+=values.length;
          continue;
        }
        duplicates+=values.length-1;
        data.push([t,values[0]]);
      }
      data.sort((a,b)=>a[0]-b[0]);
      const quality=(duplicates?" · 중복 "+duplicates+"건 병합":"")+
        (conflicts?" · 풍속 불일치 "+conflicts+"개 시각 제외":"");
      const reasons=Object.entries(rejected).filter(([,n])=>n);
      const excluded=features.length-data.length-duplicates;
      const audit={
        summary:`조회 진단 · 수신 ${features.length}건 → 채택 ${data.length}건 · 병합 ${duplicates}건 · 제외 ${excluded}건`,
        reason:excluded?"최초 제외 사유 · "+reasons.map(([name,n])=>name+" "+n+"건").join(" · "):
          features.length?"제외된 관측 없음":"응답에 관측 기록이 없습니다."
      };
      if(!data.length){
        recordQuery();
        load(saved,"유효 관측 없음"+quality+" · 실측 저장본 적용",audit);
        $("lastWind").hidden=!lastSuccess;
        return;
      }
      // Compare observation times after filtering. A later request can return older data.
      const [latest,wind]=data.at(-1);
      const previous=lastSuccess?.data.at(-1);
      recordQuery(latest);
      if(previous && latest<previous[0]){
        showReports(lastSuccess,"새 응답의 최신 관측 "+stamp(latest)+" · 더 최근 기록 유지 "+stamp(previous[0]));
        return;
      }
      const revised=previous && latest===previous[0] && wind!==previous[1];
      lastSuccess={data,received:now,quality,audit};
      showReports(lastSuccess,revised
        ?"API 실측 · 같은 시각 풍속 변경 "+previous[1].toFixed(2)+" → "+wind.toFixed(2)+" km/h"
        :"API 실측");
    }catch(error){
      fallback(error.name==="TimeoutError"?"10초 시간 초과":error.name==="SyntaxError"?"JSON 형식 오류":"네트워크 오류");
    }finally{
      for(const b of panel.querySelectorAll("button,input"))b.disabled=false;
      updateRetry();
    }
  };
  load([],"모의 · 관측 미적용");
}
