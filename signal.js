import {lang,languageMenu,tr,number} from "./site.js";
import {study} from "./signal-model.js";

const $=id=>document.getElementById(id);
const text=(id,s)=>$(id).textContent=s;
const params=new URLSearchParams(location.search);
let year=params.get("date")?.startsWith("2024-")?2024:2025;
let k=7,mode=1,shown=true,timer=null;
let {days,totals}=study(year,k);
let index=days.findIndex(d=>d.date===(params.get("date")??"2025-04-12"));
const invalid=index<0;
if(invalid)index=0;
const site=s=>s?"B":"A";
const signed=(n,digits=0)=>(n>0?"+":"")+number(n,digits);
const cards=n=>n+tr("장"," cards","枚");
const names=()=>[tr("무료","Free","無料"),tr("매번 구매","Always buy","毎回購入"),tr("과거 기록으로 선별","History rule","過去から選別")];
const pressed=(id,v)=>$(id).setAttribute("aria-pressed",String(v));
const label=(id,s)=>$(id).setAttribute("aria-label",s);
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
document.documentElement.classList.toggle("dark",matchMedia("(prefers-color-scheme: dark)").matches);
function theme(){
  text("theme",document.documentElement.classList.contains("dark")?tr("☀ 낮","☀ Light","☀ 昼"):tr("☾ 밤","☾ Dark","☾ 夜"));
}
$("theme").onclick=()=>{document.documentElement.classList.toggle("dark");theme();};
function pause(){
  clearInterval(timer);timer=null;
  text("play",tr("▶ 재생","▶ Play","▶ 再生"));
  pressed("play",false);
}
function page(){
  $("studyNav").setAttribute("aria-label",tr("도시 실험","City studies","都市の実験"));
  $("allStudies").href="guide.html?lang="+lang;
  text("allStudies",tr("전체 사례","All stories","事例一覧"));
  $("studyPeer").href="melbourne.html?lang="+lang;
  text("studyPeer",tr("멜버른 매대","Melbourne cart","メルボルンの屋台"));
  text("currentStudy",tr("경기장 일정","Event dates","会場の予定"));
  theme();pause();
  const strings={
    eyebrow:tr("서울 2호선  /  토요일 13–14시  /  모의실험","SEOUL LINE 2  /  SAT 13–14 KST  /  SIMULATION","ソウル2号線  /  土曜13–14時  /  シミュレーション"),
    title:tr("경기장 일정을 사면 엽서를 더 나눠 줄까?","Can event data help a postcard stand?","会場予定を買うと、配れる枚数は増える？"),
    intro:tr("잠실새내(A)와 종합운동장(B) 중 한 곳을 고릅니다. 날짜를 바꾸며 구매 전 판단과 그날의 결과를 비교하세요.","Choose between Jamsilsaenae (A) and Sports Complex (B). Pick a Saturday to compare a prior-year decision with its outcome.","蚕室セネ（A）と総合運動場（B）の二択です。土曜日を選び、購入前の判断と当日の結果を比べます。"),
    before:tr("구매 전만 보기","Before purchase","購入前のみ"),
    after:tr("결과까지 보기","Show outcome","結果も見る"),

    hiddenTitle:tr("당일 정보는 가려 두었습니다.","Today’s data is hidden.","当日の情報は非表示です。"),
    hiddenNote:tr("결과를 보기 전에 어느 역에 설지 생각해 보세요.","Which station would you pick before seeing the data?","結果を見る前にどちらの駅を選びますか？"),
    reveal:tr("일정과 하차 기록 공개","Reveal schedule and exits","予定と降車記録を見る"),
    checkout:tr("모의 구매 · 1회 0.300 MOC →","Simulate · 0.300 MOC per lookup →","模擬購入 · 1回 0.300 MOC →"),
    each:names()[1],learn:names()[2],
    gain:tr("다음 증가일","Next gain","次の増加日"),
    loss:tr("다음 감소일","Next loss","次の減少日"),
    wrong:tr("선택을 놓친 날","Next missed pick","次の選択ミス"),
    chartNote:tr("위는 무료보다 더 나눠 준 날, 아래는 덜 나눠 준 날입니다. 선택 오류는 다른 역에서 더 많이 나눠 줄 수 있었던 날만 셉니다. 동률은 제외합니다.","Above zero means more cards than free, below means fewer. A missed pick means the other station could give out strictly more. Ties do not count.","上は無料より多く、下は少なかった日です。別の駅でより多く配れた日のみ選択ミスとし、同数は除きます。"),
    cost:tr("구매 횟수와 가상 엽서 수는 별도이며 서로 환산하지 않습니다.","Lookup counts and fictional postcards are separate units. No conversion is assumed.","購入回数とはがき枚数は別の単位で、相互に換算しません。"),
    proof:tr("선택의 근거가 된 날짜","Inspect the reference dates","判断に使った日付"),
    method:tr("계산 방법과 시점의 한계","Method and timing limits","計算方法と時点の制約"),
    rules:tr("무료는 전년도에 주차가 가까운 토요일을, 구매 시에는 두 경기장 일정 유무까지 비슷한 토요일을 먼저 고릅니다. 하차 합계가 큰 역을 택하고 동률이면 직전 선택을 유지합니다(처음은 A). 선별 전략은 전년도 각 날짜를 자기 표본에서 빼고 두 선택을 비교합니다. 가까운 13일 평균이 양수이고 일정에 따라 역이 바뀔 수 있을 때만 구매합니다. 일정의 최종 등록·수정일이 해당 토요일보다 앞서야 사용합니다. 이는 당시 공개 여부를 추정하는 기준이며 실제 공개 시각은 알 수 없습니다.",
    "Free uses nearby Saturdays in the prior year. Buying prioritizes matching venue flags, then nearby weeks. Higher total exits wins. Ties retain the previous site, initially A. For each prior Saturday the rule excludes that date from its own sample. It buys only if the mean gain across 13 nearby tests is positive and a possible calendar could change the site. Only entries last registered or modified before the Saturday qualify. That cutoff is a proxy, not proof of publication time.",
    "無料では前年の近い週、購入時は両会場の予定の有無が似た週を優先します。降車人数の合計が多い駅を選び、同数なら前回の駅（初回はA）を維持します。前年の各日を自身の標本から除き、近い13日の平均差が正で予定により選択が変わり得る場合のみ購入します。最終登録・更新日が土曜日より前の記録だけを使用します。実際の公開時刻は不明です。"),
    limits:tr("서울교통공사 하차 인원과 서울시 체육시설 일정은 공개 기록입니다. 매일 하차객 20명당 엽서 1장, 최대 250장을 가정했습니다. 실제 배부량·행사 관객 수·수익을 뜻하지 않습니다.","Recorded exits and venue dates come from Seoul public datasets. The simulation gives one card per 20 exits, up to 250 each day. It does not measure handouts, attendance or revenue.","降車人数と会場予定はソウル市の公開記録です。降車20人につき1枚、1日250枚までと仮定し、実際の配布数・観客数・収益は示しません。"),
    error:tr("해당 토요일 기록이 없어 첫 기록을 표시합니다.","No record for that date. Showing the first Saturday.","該当日の記録がないため最初の土曜日を表示します。")
  };
  for(const [id,value] of Object.entries(strings))text(id,value);
  document.title=strings.title+" · Parallel Cities";
  $("home").href="earth.html?lang="+lang;
  for(const [id,s] of Object.entries({
    year:tr("평가 연도","Evaluation year","評価年"),sample:tr("비교할 토요일 수","Reference Saturdays","比較する土曜日の数"),
    previous:tr("이전 토요일","Previous Saturday","前の土曜日"),next:tr("다음 토요일","Next Saturday","次の土曜日"),
    date:tr("선택한 날짜","Selected date","選択日"),seek:tr("토요일별 엽서 차이","Saturday card difference","土曜日別の枚数差")
  }))label(id,s);
  $("sample").replaceChildren(...[5,7,9].map(n=>new Option(tr("참고 "+n+"일",n+" references","参照"+n+"日"),n,false,k===n)));
  $("year").value=year;
  $("date").replaceChildren(...days.map(d=>new Option(d.date,d.date)));
  annual();
}
function bar(node,n,extent){
  node.className=n<0?"neg":n===0?"zero":"";
  node.style.height=n?Math.abs(n)*50/extent+"%":"";
}
function annual(){
  pressed("each",mode===1);pressed("learn",mode===2);
  text("trend",year+tr("년 · 무료 대비 엽서 차이 (장)"," · Cards vs free","年・無料との差（枚）"));
  text("start",days[0].date.slice(5));text("end",days.at(-1).date.slice(5));
  if(!$("bars").children.length){
    for(const day of days){
      const cell=document.createElement("i");
      cell.append(document.createElement("b"));
      $("bars").append(cell);
    }
  }
  days.forEach((day,i)=>bar($("bars").children[i].firstChild,day.picks[mode].change,250));
  $("scores").replaceChildren(...totals.map((r,i)=>{
    const box=document.createElement("div");
    if(mode===i)box.className="active";
    const parts=[names()[i],cards(number(r.cards)),tr("구매 ","Lookups ","購入 ")+r.calls+" / 52",
      tr("선택 오류 ","Misses ","選択ミス ")+r.misses+" / 52",
      tr("무료 대비 ","vs free ","無料比 ")+signed(r.cards-totals[0].cards),
      tr("증가 / 감소 ","Gains / losses ","増加 / 減少 ")+r.wins+" / "+r.losses];
    parts.forEach((part,j)=>{
      const el=document.createElement(["b","strong"][j]??"span");
      el.textContent=part;box.append(el);
    });
    return box;
  }));
  render();
}
function render(){
  const day=days[index],pick=day.picks[mode],learn=day.picks[2];
  const url=new URL(location.href);
  url.searchParams.set("date",day.date);url.searchParams.set("lang",lang);
  history.replaceState(history.state,"",url);
  $("checkout").href="moc.html?scene=data&lang="+lang+"&date="+day.date;
  $("date").value=day.date;
  const beforeDay=new Date(day.date+"T00:00:00Z");
  beforeDay.setUTCDate(beforeDay.getUTCDate()-1);
  text("priorTitle",tr("01  /  구매 전 · ","01  /  BEFORE · ","01  /  購入前 · ")+beforeDay.toISOString().slice(0,10)+tr(" 기준"," cutoff"," 時点"));
  $("previous").disabled=index===0;$("next").disabled=index===51;
  pressed("before",!shown);pressed("after",shown);
  $("sealed").hidden=shown;$("opened").hidden=!shown;$("yearly").hidden=!shown;
  const choice=learn.bought?tr("선별 전략 · 구매","History rule · Buy","過去から選別・購入"):tr("선별 전략 · 건너뛰기","History rule · Skip","過去から選別・見送り");
  text("decision",choice);
  text("free",tr("무료 선택 ","Free pick ","無料の選択 ")+site(day.picks[0].site)+" · "+day.date);
  const ordered=[...day.training].sort((a,b)=>a.date.localeCompare(b.date));
  const extent=Math.max(10,Math.ceil(Math.max(...ordered.map(s=>Math.abs(s.change)))/10)*10);
  const up=ordered.filter(s=>s.change>0).length,down=ordered.filter(s=>s.change<0).length;
  text("historyCounts",tr("증가 "+up+"일 · 감소 "+down+"일 · 같음 "+(13-up-down)+"일",
    "Gains "+up+" · Losses "+down+" · Ties "+(13-up-down),
    "増加 "+up+"日 · 減少 "+down+"日 · 同数 "+(13-up-down)+"日"));
  text("extent","±"+extent);
  $("spark").replaceChildren(...ordered.map(r=>{
    const slot=document.createElement("i"),b=document.createElement("b");
    bar(b,r.change,extent);slot.append(b);return slot;
  }));
  text("priorLabel",(year-1)+tr("년 · 유사한 13일 평균"," · Mean of 13 tests","年・近い13日の平均"));
  text("estimate",cards(signed(day.sum/13,1)));
  text("reason",!day.canChange?tr("어떤 일정이 와도 선택이 같습니다.","No schedule would change this choice.","どの予定でも選択は変わりません。"):
    learn.bought?tr("이전 기록에서 배부량이 늘었고 일정에 따라 역이 바뀔 수 있습니다.","Past tests gained cards and the schedule can change the site.","過去の平均差が正で、予定によって駅が変わり得ます。"):
    tr("전년도에 일정을 썼을 때 평균 배부량이 늘지 않았습니다.","Past lookups did not increase the average.","前年の平均配布数は増えませんでした。"));
  text("headline",(pick.bought?tr("구매","Bought","購入"):tr("건너뜀","Skipped","見送り"))+" · "+site(day.picks[0].site)+" → "+site(pick.site));
  text("outTitle",tr("02  /  사후 비교","02  /  AFTER","02  /  事後比較")+" · "+names()[mode]);
  text("cutoff",tr("일정 최종 갱신일 · 전날까지의 기록만 사용","Schedule updates · only earlier dates qualify","予定の最終更新日・前日までの記録のみ使用"));
  text("delta",cards(signed(pick.change)));
  $("delta").className=pick.change<0?"neg":"";
  const stations=[tr("잠실새내","Jamsilsaenae","蚕室セネ"),tr("종합운동장","Sports Complex","総合運動場")];
  if(!$("stations").children.length)$("stations").innerHTML='<div class="stop"><div class="line"><b></b><span></span></div><div class="track"><i></i></div><small></small></div>'.repeat(2);
  for(const [i,row] of Array.from($("stations").children).entries()){
    row.querySelector("b").textContent=site(i)+" · "+stations[i];
    row.querySelector("span").textContent=cards(day.amt[i])+" / 250";
    row.querySelector("i").style.width=100*day.amt[i]/250+"%";
    row.querySelector("small").textContent=tr("하차 ","Exits ","降車 ")+number(day.counts[i])+tr("명","","人")+(pick.site===i?tr(" · 선택"," · Pick"," · 選択"):"");
  }
  $("schedule").replaceChildren(...day.listings.map((dates,i)=>{
    const row=document.createElement("div");
    const venue=i?tr("실내체육관","Arena","体育館"):tr("야구장","Ballpark","野球場");
    row.textContent=venue+" · "+(dates.map(d=>d+" "+(d<day.date?tr("사용 가능","eligible","利用可"):tr("사후 제외","excluded","除外"))).join(", ")||tr("기록 없음","No listing","記録なし"));
    return row;
  }));
  const readout=day.date+" · "+cards(signed(pick.change))+(pick.miss?tr(" · 선택 오류"," · Miss"," · 選択ミス"):"");
  text("readout",readout);
  text("inspect",tr("이 날짜의 근거 ↑","Inspect this day ↑","この日の根拠 ↑"));
  $("seek").value=index;$("seek").setAttribute("aria-valuetext",readout);
  Array.from($("bars").children).forEach((el,i)=>el.classList.toggle("selected",i===index));
  for(const [key,test] of Object.entries(filters))$(key).disabled=!days.some(d=>test(d.picks[mode]));
  const evidence=$("evidence");
  evidence.replaceChildren();
  for(const [title,rows] of [
    [tr("과거 검증 · 구매 − 무료","Prior tests · buy minus free","過去の検証・購入 − 無料"),ordered.map(s=>s.date+" · "+cards(signed(s.change)))],
    [tr("무료 · 하차 합계","Free · total exits","無料・降車合計"),["A "+number(day.free.values[0])+" / B "+number(day.free.values[1]),...day.free.dates]],
    ...(shown?[[tr("일정 반영 · 하차 합계","With schedule · total exits","予定あり・降車合計"),["A "+number(day.paid.values[0])+" / B "+number(day.paid.values[1]),...day.paid.dates]]]:[])
  ]){
    const box=document.createElement("div"),h=document.createElement("b");
    h.textContent=title;box.append(h);
    for(const value of rows){const p=document.createElement("p");p.textContent=value;box.append(p);}
    evidence.append(box);
  }
}
$("inspect").onclick=()=>{
  pause();
  $("controls").scrollIntoView({block:"start",behavior:reduce.matches?"instant":"smooth"});
  $("date").focus({preventScroll:true});
};
const filters={gain:p=>p.change>0,loss:p=>p.change<0,wrong:p=>p.miss};
function choose(i){
  pause();$("error").hidden=true;
  index=i;render();
}
for(const [key,test] of Object.entries(filters))$(key).onclick=()=>{
  for(let j=1;j<=52;j++){
    const i=(index+j)%52;
    if(test(days[i].picks[mode])){choose(i);return;}
  }
};
$("previous").onclick=()=>choose(index-1);
$("next").onclick=()=>choose(index+1);
$("date").onchange=e=>choose(e.target.selectedIndex);
$("seek").oninput=e=>choose(+e.target.value);
$("before").onclick=()=>{shown=false;choose(index);};
$("after").onclick=$("reveal").onclick=()=>{shown=true;choose(index);};
$("each").onclick=$("learn").onclick=e=>{pause();mode=e.currentTarget.id==="each"?1:2;annual();};
$("year").onchange=$("sample").onchange=()=>{
  year=+$("year").value;k=+$("sample").value;
  ({days,totals}=study(year,k));$("error").hidden=true;page();
};
$("play").onclick=()=>{
  if(timer){pause();return;}
  if(index===51){index=0;render();}
  text("play",tr("Ⅱ 정지","Ⅱ Pause","Ⅱ 停止"));pressed("play",true);
  timer=setInterval(()=>{index++;render();if(index===51)pause();},reduce.matches?1800:1000);
};
$("error").hidden=!invalid;
languageMenu($("language"),page);
page();
