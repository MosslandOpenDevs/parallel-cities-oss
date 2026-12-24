import {chromium} from "playwright";
import assert from "node:assert/strict";

const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try{
  const p=await browser.newPage({reducedMotion:"reduce",locale:"ko-KR",viewport:{width:390,height:844}});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.goto("http://127.0.0.1:8743/atlas.html#newyork");
  await p.waitForSelector("#windResult");
  const baseline=await p.innerText("#mean");
  await p.click("#archiveWind");
  const windy=await p.innerText("#mean");
  assert.notEqual(windy,baseline);
  assert.match(await p.innerText("#windCoverage"),/5\/6/);
  assert.equal(await p.locator("#windHours span").innerText(),"01:51\n없음");
  await p.locator("#windBars button").first().click();
  assert.equal(await p.locator('#windHours [aria-pressed="true"]').count(),0);
  await p.locator("#windHours button").last().click();
  assert.equal(await p.innerText("#mean"),windy);
  assert.match(await p.innerText("#windGaps"),/공백 3곳 · 최장 360분/);
  assert.equal(await p.locator("#windBars .gap").count(),3);
  assert.match(await p.innerText("#windSummary"),/급변 2건/);
  assert.match(await p.innerText("#windChange"),/급증 · 7.56 → 16.56 km.h .*\+9.00/);
  assert.equal(await p.locator("#windBars .gap.jump").count(),0);
  for(const width of [1280,390]){
    await p.setViewportSize({width,height:844});
    await p.click("#prevJump");
    assert.equal(await p.inputValue("#windTime"),"4");
    assert.match(await p.innerText("#jumpDelta"),/모의 평균 도보 .* → /);
    await p.click("#nextJump");
    assert.equal(await p.inputValue("#windTime"),"9");
    assert.ok((await p.innerText("#jumpDelta")).endsWith(windy));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await p.locator("#windBars .jump").first().click();
  assert.match(await p.innerText("#windChange"),/급감 .*-7.56/);
  await p.locator("#windBars .gap").first().click();
  assert.match(await p.innerText("#windChange"),/공백 · 급변 판정 제외/);
  assert.match(await p.innerText("#windValue"),/360분 간격/);
  assert.equal(await p.innerText("#jumpDelta"),"");
  await p.locator("#windBars button").last().click();
  for(const [factor,expected] of [["0",baseline],["0.15","34분 14초"],["0.05",windy]]){
    await p.locator("#windFactor").fill(factor);
    assert.equal(await p.innerText("#mean"),expected);
    console.log(factor,await p.innerText("#windResult"));
  }
  assert.equal(await p.innerText("#playWind"),"다음 관측");
  await p.click("#playWind");
  assert.equal(await p.innerText("#mean"),baseline);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(process.argv.includes("--live")){
    await p.click("#queryWind");
    await p.waitForSelector("#queryWind:enabled");
    console.log(await p.innerText("#wind"));
    assert.match(await p.innerText("#windStatus"),/^API 실측/);
  }
  if(process.argv.includes("--live"))await p.reload();
  const api="https://api.weather.gov/**";
  const reports=[[0,0],[0,0],[60,16],[60,3],[120,11],[120,99,"X"],[180,2],[180,18]];
  const now=Date.now();
  async function queryReports(rows){
    await p.route(api,route=>route.fulfill({json:{features:rows.map(([age,value,qualityControl="V"])=>({
      properties:{timestamp:new Date(now-(age+1)*60000).toISOString(),
        windSpeed:{value,qualityControl,unitCode:"wmoUnit:km_h-1"}}
    }))}}));
    await p.click("#queryWind");
    await p.waitForSelector("#queryWind:enabled");
    await p.unroute(api);
  }
  for(const width of [390,1280]){
    await p.setViewportSize({width,height:844});
    await queryReports(width===390?reports:reports.slice().reverse());
    assert.match(await p.innerText("#windStatus"),/중복 1건 병합 · 풍속 불일치 2개 시각 제외/);
    assert.match(await p.innerText("#auditSummary"),/수신 8건 → 채택 2건 · 병합 1건 · 제외 5건/);
    await p.locator("#windAudit").evaluate(el=>el.open=true);
    assert.equal(await p.innerText("#auditReasons"),"최초 제외 사유 · 품질 코드 미충족 1건 · 동시각 값 충돌 4건");
    assert.equal(await p.locator("#windBars button").count(),2);
    assert.match(await p.innerText("#windValue"),/0.00 km.h · 직전과 120분/);
    assert.match(await p.innerText("#windSummary"),/급변 0건/);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  for(const width of [390,1280]){
    await p.setViewportSize({width,height:844});
    const accepted=await p.innerText("#windValue");
    await queryReports([[120,26],[0,15,"X"]]);
    assert.match(await p.innerText("#windStatus"),/더 최근 기록 유지/);
    assert.equal(await p.innerText("#windValue"),accepted);
    assert.equal(await p.innerText("#mean"),baseline);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await queryReports([[0,8]]);
  assert.match(await p.innerText("#windStatus"),/같은 시각 풍속 변경 0.00 → 8.00/);
  assert.notEqual(await p.innerText("#mean"),baseline);
  await queryReports(reports);
  assert.match(await p.innerText("#windStatus"),/같은 시각 풍속 변경 8.00 → 0.00/);
  await queryReports([[60,22]]);
  assert.match(await p.innerText("#windStatus"),/더 최근 기록 유지/);
  const priorAudit=await p.innerText("#auditSummary");
  await queryReports([[0,1],[0,10]]);
  assert.match(await p.innerText("#windStatus"),/유효 관측 없음.*불일치 1개 시각 제외.*저장본/);
  assert.equal(await p.innerText("#mean"),windy);
  await p.click("#lastWind");
  assert.equal(await p.innerText("#auditSummary"),priorAudit);
  assert.equal(await p.locator("#windBars button").count(),2);
  assert.equal(await p.innerText("#mean"),baseline);
  await p.reload();
  await p.setViewportSize({width:390,height:844});
  await p.route(api,route=>route.fulfill({json:{features:[{properties:{
    timestamp:new Date(Date.now()-181*60000).toISOString(),
    windSpeed:{value:4,qualityControl:"V",unitCode:"wmoUnit:km_h-1"}
  }}]}}));
  await p.click("#queryWind");
  await p.waitForSelector("#queryWind:enabled");
  assert.match(await p.innerText("#windStatus"),/181분 전.*3시간 이상 지연/);
  assert.match(await p.innerText("#windGaps"),/공백 0곳/);
  assert.ok(await p.isHidden("#jumpNav"));
  await p.unroute(api);
  await p.setViewportSize({width:1280,height:900});
  const start=Date.now()-200*60000;
  await p.route(api,route=>route.fulfill({json:{features:[[0,1],[5400,8],[10801,0]].map(([s,value])=>({
    properties:{timestamp:new Date(start+s*1000).toISOString(),windSpeed:{value,qualityControl:"V",unitCode:"wmoUnit:km_h-1"}}
  }))}}));
  await p.click("#queryWind");
  await p.waitForSelector("#queryWind:enabled");
  assert.match(await p.innerText("#windSummary"),/급변 1건/);
  assert.match(await p.innerText("#windValue"),/90분 1초 간격/);
  assert.match(await p.innerText("#windChange"),/판정 제외/);
  await p.locator("#windBars .jump").click();
  assert.match(await p.innerText("#windChange"),/급증 .*\+7.00/);
  await p.unroute(api);
  await queryReports([[-10,null,"X"],[10,null,"X"],[15,0]]);
  await p.locator("#windAudit").evaluate(el=>el.open=true);
  assert.match(await p.innerText("#auditReasons"),/미래 시각 1건 · 풍속 누락·오류 1건$/);
  for(const [response,reason] of [
    [{status:429,body:"private detail"},"HTTP 429"],
    [{json:{features:null}},"관측 목록 형식 오류"],
    [{body:"invalid"},"JSON 형식 오류"]
  ]){
    await p.route(api,route=>route.fulfill(response));
    await p.click("#queryWind");
    await p.waitForSelector("#queryWind:enabled");
    assert.ok((await p.innerText("#windStatus")).includes(reason));
    if(response.status===429)assert.match(await p.innerText("#windRetry"),/서버 대기 시간 미확인/);
    else assert.ok(await p.isHidden("#windRetry"));
    assert.ok(await p.isHidden("#windAudit"));
    assert.equal(await p.innerText("#mean"),windy);
    await p.unroute(api);
  }
  await p.route(api,route=>route.abort());
  await p.click("#queryWind");
  await p.waitForSelector("#queryWind:enabled");
  assert.match(await p.innerText("#windStatus"),/연결 실패.*저장본/);
  assert.equal(await p.innerText("#mean"),windy);
  await p.setViewportSize({width:390,height:844});
  let requests=0;
  p.on("request",r=>{if(r.url().startsWith("https://api.weather.gov/"))requests++;});
  await p.clock.setFixedTime(new Date(Date.now()+4*3600000));
  await p.click("#lastWind");
  assert.match(await p.innerText("#windStatus"),/직전 성공 기록 · 재조회 아님.*3시간 이상 지연/);
  assert.match(await p.innerText("#auditSummary"),/수신 3건 → 채택 1건/);
  assert.equal(await p.innerText("#mean"),baseline);
  assert.equal(requests,0);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.click("#archiveWind");
  await p.emulateMedia({reducedMotion:"no-preference"});
  await p.click("#playWind");
  await p.waitForFunction(()=>document.querySelector("#windTime").value==="1",null,{timeout:5000});
  await p.click("#resetWind");
  assert.equal(await p.innerText("#mean"),baseline);
  await p.reload();
  await p.click("#queryWind");
  await p.waitForSelector("#queryWind:enabled");
  assert.match(await p.innerText("#windStatus"),/연결 실패/);
  assert.ok(await p.isHidden("#lastWind"));
  await p.unroute(api);
  await p.clock.install({time:new Date(now)});
  await p.reload();
  await p.clock.setSystemTime(new Date(now));
  await queryReports([[178,5],[179,12],[238,0],[298,0],[358,0],[418,0],[478,0]]);
  await p.locator("#windBars button").first().click();
  const selected=await p.innerText("#windValue");
  const requestCount=requests;
  assert.match(await p.innerText("#windStatus"),/179분 전/);
  assert.equal(await p.innerText("#walkVerdict"),"기준 이내");
  await p.click("#tryLimit");
  await p.clock.fastForward(60000);
  assert.ok(await p.isHidden("#tryLimit"));
  assert.equal(await p.inputValue("#walkLimit"),"24");
  assert.match(await p.innerText("#walkVerdict"),/판단 유보 · 관측 3시간 이상 지연/);
  assert.match(await p.innerText("#windTransition"),/기준 이내 → 판단 유보/);
  assert.match(await p.innerText("#windStatus"),/180분 전 .*3시간 이상 지연/);
  await p.clock.setSystemTime(new Date(now+11*60000));
  await p.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
  assert.match(await p.innerText("#windStatus"),/190분 전/);
  assert.equal(await p.innerText("#windValue"),selected);
  await p.click("#archiveWind");
  await p.clock.fastForward(120000);
  assert.match(await p.innerText("#windStatus"),/^실측 저장본/);
  assert.equal(requests,requestCount);
  for(const [width,status] of [[390,429],[1280,503]]){
    await p.setViewportSize({width,height:844});
    const date=await p.evaluate(()=>new Date(Date.now()+60000).toUTCString());
    const headers={"Retry-After":status===429?"60":date,
      "Access-Control-Allow-Origin":"*","Access-Control-Expose-Headers":"Retry-After"};
    await p.route(api,route=>route.fulfill({status,headers,body:""}));
    const before=requests;
    await p.click("#queryWind");
    await p.waitForSelector("#windRetry");
    assert.match(await p.innerText("#windRetry"),/재조회 가능 시각 .* UTC/);
    assert.ok(await p.isDisabled("#queryWind"));
    await p.click("#lastWind");
    assert.match(await p.innerText("#windStatus"),/직전 성공 기록/);
    await p.click("#archiveWind");
    assert.ok(await p.isDisabled("#queryWind"));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await p.clock.fastForward(61000);
    assert.ok(await p.isEnabled("#queryWind"));
    assert.match(await p.innerText("#windRetry"),/수동 재조회 가능/);
    assert.equal(requests,before+1);
    await p.unroute(api);
  }
  await queryReports([[0,3]]);
  assert.ok(await p.isHidden("#windRetry"));
  for(const width of [390,1280]){
    await p.setViewportSize({width,height:844});
    await queryReports([[0,0],[1,1],[59,2],[60,3],[61,4],[120,5,"X"],[359,6],[360,7]]);
    assert.match(await p.innerText("#windCoverage"),/3\/6/);
    assert.equal(await p.locator("#windHours span").count(),3);
    assert.match(await p.innerText("#walkVerdict"),/판단 유보/);
    const original=await p.innerText("#walkRange");
    await p.locator("#walkLimit").fill("20");
    assert.match(await p.innerText("#walkVerdict"),/판단 유보 · 관측 3\/6/);
    await p.locator("#walkLimit").fill("35");
    assert.match(await p.innerText("#walkVerdict"),/판단 유보 · 관측 3\/6/);
    await p.locator("#walkLimit").fill("24");
    await p.locator("#windFactor").fill("0");
    assert.equal(await p.innerText("#walkRange"),baseline);
    assert.match(await p.innerText("#walkVerdict"),/판단 유보 · 관측 3\/6/);
    await p.locator("#windFactor").fill("0.05");
    assert.equal(await p.innerText("#walkRange"),original);
    assert.match(await p.locator("#windHours button").last().innerText(),/3건/);
    await p.locator("#windHours button").nth(1).click();
    assert.match(await p.innerText("#windValue"),/3\.00 km/);
    assert.match(await p.locator('#windHours [aria-pressed="true"]').innerText(),/2건/);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await queryReports([[0,0],[1,45],[60,0],[120,0],[180,0],[240,0],[300,0]]);
  assert.equal(await p.innerText("#walkRange"),baseline);
  assert.match(await p.innerText("#walkAssumption"),/결측 없음/);
  await queryReports([[0,0],[60,0],[120,0],[180,0],[240,0],[300,0,"X"]]);
  assert.equal(await p.innerText("#walkRange"),"20분 32초 ~ 22분 49초");
  await p.locator("#walkLimit").fill("22");
  assert.match(await p.innerText("#walkVerdict"),/판단 유보/);
  for(const width of [390,1280]){
    await p.setViewportSize({width,height:844});
    assert.match(await p.innerText("#walkMargin"),/49초 부족 · 최소 23분/);
    await p.click("#tryLimit");
    assert.equal(await p.inputValue("#walkLimit"),"23");
    assert.match(await p.innerText("#walkMargin"),/11초 여유/);
    assert.equal(await p.innerText("#walkVerdict"),"기준 이내");
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await p.click("#tryLimit");
    assert.equal(await p.inputValue("#walkLimit"),"22");
    assert.match(await p.innerText("#walkVerdict"),/판단 유보/);
  }
  await p.click("#tryLimit");
  await p.locator("#windFactor").fill("0");
  assert.equal(await p.inputValue("#walkLimit"),"22");
  await p.locator("#windFactor").fill("0.05");
  await p.locator("#walkLimit").fill("35");
  await p.click("#tryLimit");
  await queryReports([[0,0],[60,0],[240,0],[300,0]]);
  assert.equal(await p.inputValue("#walkLimit"),"35");
  assert.ok(await p.isHidden("#tryLimit"));
  assert.match(await p.innerText("#walkMargin"),/관측 상태/);
  assert.equal(await p.innerText("#walkVerdict"),"판단 유보 · 2구간 이상 연속 결측");
  await queryReports([[0,0],[60,0],[180,0],[300,0]]);
  assert.equal(await p.innerText("#walkVerdict"),"기준 이내");
  await p.locator("#walkLimit").fill("20");
  assert.equal(await p.innerText("#walkVerdict"),"기준 초과");
  await queryReports([[0,0]]);
  assert.match(await p.innerText("#walkVerdict"),/판단 유보 · 관측 1\/6/);
  await p.click("#archiveWind");
  assert.match(await p.innerText("#walkVerdict"),/^저장본 모의/);
  await p.locator("#walkLimit").fill("22");
  await p.click("#windTransition");
  for(const width of [390,1280]){
    await p.setViewportSize({width,height:844});
    await queryReports([[0,40],[59,40],[60,0],[120,0],[180,0],[240,0],[300,0],[360,0],[420,40]]);
    assert.match(await p.innerText("#windTransition"),/기준 이내 → 기준 초과/);
    assert.match(await p.innerText("#priorWindow"),/6\/6 · 20분 32초/);
    assert.match(await p.innerText("#currentWindow"),/6\/6 · 22분 49초/);
    assert.match(await p.innerText("#windowShift"),/제외 0.00 km.h · 추가 40.00 km.h/);
    assert.match(await p.innerText("#shiftEffect"),/2분 17초 증가/);
    await p.click("#shiftOut");
    assert.equal(await p.inputValue("#windTime"),"1");
    assert.equal(await p.innerText("#mean"),baseline);
    assert.equal(await p.getAttribute("#shiftOut","aria-pressed"),"true");
    await p.click("#shiftIn");
    assert.equal(await p.inputValue("#windTime"),"8");
    assert.equal(await p.innerText("#mean"),"34분 14초");
    assert.equal(await p.getAttribute("#shiftOut","aria-pressed"),"false");
    await p.locator("#windFactor").fill("0");
    assert.match(await p.innerText("#shiftEffect"),/약 0초/);
    await p.locator("#windFactor").fill("0.05");
    await p.locator("#walkLimit").fill("23");
    assert.match(await p.innerText("#windTransition"),/기준 이내 → 기준 이내/);
    await p.locator("#walkLimit").fill("22");
    await queryReports([[0,0],[60,0],[120,0],[180,0],[240,0],[300,0],[360,40]]);
    assert.match(await p.innerText("#windTransition"),/기준 초과 → 기준 이내/);
    assert.match(await p.innerText("#shiftEffect"),/2분 17초 감소/);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await queryReports([[0,0]]);
  assert.match(await p.innerText("#windTransition"),/자료 없음 → 판단 유보/);
  assert.match(await p.innerText("#priorWindow"),/비교 불가/);
  assert.ok(await p.isHidden("#shiftPair"));
  assert.match(await p.innerText("#windowShift"),/직접 비교 불가/);
  // Replaying saved data must not resolve a failed query.
  await p.setViewportSize({width:390,height:844});
  await p.route(api,route=>route.abort());
  await p.click("#queryWind");
  await p.waitForSelector("#queryWind:enabled");
  await p.unroute(api);
  await p.clock.fastForward(120000);
  await queryReports([]);
  const failed=await p.innerText("#windRecovery");
  assert.match(failed,/연속 실패 2회.*2분 · 누적 실패 2회/);
  await p.click("#lastWind");
  assert.equal(await p.innerText("#windRecovery"),failed);
  await p.click("#archiveWind");
  assert.equal(await p.innerText("#windRecovery"),failed);
  await queryReports([[240,6]]);
  assert.match(await p.innerText("#windRecovery"),/3시간 이상 지연/);
  await queryReports([[0,9]]);
  assert.match(await p.innerText("#windRecovery"),/최신인 관측 없음/);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await queryReports([]);
  assert.match(await p.innerText("#windRecovery"),/연속 실패 1회.*누적 실패 3회/);
  await queryReports([[-1,5]]);
  assert.match(await p.innerText("#windRecovery"),/신규 관측 수신.*누적 실패 3회/);
  assert.match(await p.innerText("#walkVerdict"),/판단 유보/);
  await queryReports([[-1,5]]);
  assert.ok(await p.isHidden("#windRecovery"));
  await p.reload();
  await queryReports([]);
  await queryReports([[0,1]]);
  assert.match(await p.innerText("#windRecovery"),/첫 유효 관측 수신.*누적 실패 1회/);
  await p.click("#riskSummary");
  await p.click("#gapSummary");
  assert.equal(await p.locator("#gapRank > div").count(),0);
  assert.match(await p.innerText("#riskSummary"),/비교 가능 시점 없음/);
  const series=Array.from({length:11},(_,i)=>[60*i,i>=2&&i<=7?40:0]);
  for(const width of [390,1280]){
    await p.setViewportSize({width,height:844});
    await queryReports(series);
    assert.match(await p.innerText("#riskSummary"),/최대 초과 10분 14초.*유보 0/);
    assert.equal(await p.locator("#gapRank > div").count(),0);
    const entries=await p.locator("#riskRows > div").allTextContents();
    assert.equal(entries.length,6);
    assert.match(entries[2],/^◆ .*34분 14초/);
    assert.equal(entries.filter(t=>t.startsWith("◆")).length,1);
    await p.locator("#walkLimit").fill("35");
    assert.match(await p.innerText("#riskSummary"),/초과 없음/);
    await p.locator("#walkLimit").fill("24");
    await queryReports(series.map(([age])=>[age,40]));
    assert.match(await p.innerText("#riskSummary"),/외 5곳/);
    await queryReports(series.filter(([age])=>age!==120&&age!==180));
    assert.doesNotMatch(await p.locator("#riskRows > div").nth(2).innerText(),/^◆/);
    assert.match(await p.locator("#riskRows > div").nth(2).innerText(),/연속 결측/);
    const rank=p.locator("#gapRank > div");
    assert.deepEqual((await rank.allTextContents()).map(t=>t.startsWith("◆")&&t.includes("3시점")),[true,true]);
    const boxes=rank.locator("input");
    const unchanged=await p.innerText("#riskRows");
    await boxes.nth(0).check();
    assert.match(await p.innerText("#gapBeforeAfter"),/3\/6 → 6\/6/);
    await boxes.nth(1).check();
    assert.match(await p.innerText("#gapBeforeAfter"),/3\/6 → 6\/6/);
    assert.equal(await p.innerText("#riskRows"),unchanged);
    await p.click("#clearGaps");
    assert.match(await p.innerText("#gapBeforeAfter"),/3\/6 → 3\/6/);
    assert.equal(await rank.locator(":checked").count(),0);
    await queryReports(series.filter(([age])=>![120,180,240].includes(age)));
    assert.deepEqual((await rank.allTextContents()).map(t=>t.match(/(\d+)시점/)[1]),["4","1","0"]);
    assert.equal(await p.locator("#windBars button").count(),8);
    await boxes.nth(1).check();
    assert.match(await p.innerText("#gapBeforeAfter"),/2\/6 → 3\/6/);
    await boxes.nth(2).check();
    assert.match(await p.innerText("#gapBeforeAfter"),/2\/6 → 6\/6/);
    assert.equal(await p.locator("#windBars button").count(),8);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const priority=await rank.first().innerText();
    await p.locator("#windFactor").fill("0");
    assert.equal(await rank.first().innerText(),priority);
    await p.locator("#windFactor").fill("0.05");
    await queryReports(series.filter(([age])=>![120,240].includes(age)));
    assert.match(await p.innerText("#gapSummary"),/추가 충족 없음/);
    assert.equal(await rank.locator(":checked").count(),0);
    assert.ok(await p.isHidden("#clearGaps"));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  assert.deepEqual(errors,[]);
  console.log("KNYC replay, reduced motion, fallback and reset passed",baseline,windy);
}finally{await browser.close();}
