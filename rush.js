import { arrivalBudget, shiftEpisode, queueShift, prepare, waitHotspots, tripParts, timeSplit, journey, waited, waitWindow, windowStep, waitImpact, simulateRush, crossingWaits, longestExcess, peak } from "./rush-model.js";
import {
  arrive,
  duration,
  hold,
  languageMenu,
  load,
  number,
  otherPages,
  room,
  siteLinks,
  titled,
  touch,
  tr,
  write,
} from "./site.js";
import { south } from "./portal-model.js";
import { crossings } from "./words.js";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);
const cars = (n) => tr(number(n) + "대", number(n) + (Math.abs(n) === 1 ? " car" : " cars"), number(n) + "台");
let day = !matchMedia("(prefers-color-scheme: dark)").matches;
let t = 350,
  playing = !reducedMotion,
  end,
  pair,
  closed,
  busiest,
  queueScale,
  worst;

/** Every text that does not depend on the moment. */
function words() {
  document.title = tr("출근길", "Rush hour", "通勤時間") + " · Parallel Cities";
  siteLinks($("pages"));
  const waitTitle = tr("어디에서 더 기다렸을까?", "Where did waiting increase?", "どこで待ち時間が増えた？");
  const texts = {
    waitLink: waitTitle + " ↓",
    transferTitle: waitTitle,
    question: tr(
      "다리를 닫으면 어디가 막힐까?",
      "Close a bridge: what jams?",
      "橋を閉じると、どこが混む？",
    ),
    lede: tr(
      "서울 도로망을 바탕으로 한 모의실험입니다. 실제 교통 예측은 아닙니다.",
      "Simulated on real roads of Seoul. Not a forecast.",
      "仮想実験です。交通の予測ではありません。",
    ),
    closeLabel: tr("닫을 다리", "Closed bridge", "閉じる橋"),
    capLabel: tr("도로 용량", "Road capacity", "道路の容量"),
    routeLabel: tr("길 고르기", "Choice of route", "道の選び方"),
    adaptive: tr("막히면 돌아가기", "Avoid queues", "混む道を避ける"),
    fixed: tr("항상 최단 거리", "Always the shortest", "いつも最短距離"),
    base: tr("모두 열림", "All open", "すべて開通"),
    hint: tr(
      `빨간 차는 도로 진입을 기다리고 있습니다. ${touch ? "두 손가락으로 두 도시를 함께 돌립니다." : "지도를 끌면 두 지도가 함께 회전합니다."}`,
      `Red cars wait in a queue. ${touch ? "Turn both cities with two fingers." : "Drag to turn both cities."}`,
      `赤い車は列で待っています。${touch ? "二本の指で二つの街を一緒に回します。" : "ドラッグすると二つの街が一緒に回ります。"}`,
    ),
    load: tr(
      "차량 2,040대의 경로와 대기 시간을 계산하고 있습니다…",
      "Working out the routes and queues of 2,040 cars…",
      "車2,040台の道と待ち時間を計算中…",
    ),
    wide: tr("전체 보기", "Overview", "全体"),
    peak: tr("줄이 가장 긴 순간", "Longest queue", "列が一番長い瞬間"),
    auto: tr("긴 줄 따라가기", "Follow the queue", "長い列を追う"),
    driver: tr("가장 늦어진 차", "Most delayed car", "一番遅れた車"),
    reset: tr("처음부터", "From the start", "最初から"),
    waiting: tr("줄을 선 차", "Cars in a queue", "列で待つ車"),
    detours: tr("어디로 건넜을까?", "Where did they cross?", "どこを渡った？"),
    detourNote: tr(
      "다리별 통과 차량 수 · 모두 열림 → 선택 조건",
      "Cars over each bridge, all open → closed",
      "橋ごとの通過台数、すべて開通 → 閉鎖",
    ),
    method: tr("조건과 한계", "Assumptions and limits", "条件と限界"),
    model: tr(
      "서울 도로망 일부에서 가상 차량 2,040대가 한강을 한 번씩 건넙니다. 각 차량은 출발할 때 정한 경로를 따라가며, 도로에 먼저 도착한 순서대로 진입합니다.",
      "2,040 synthetic cars drive on part of the real road map of Seoul. Each crosses the river once and keeps the route it chose at the start. Queues form before a road, first come, first served.",
      "ソウルの実際の道路網の一部に仮想の車2,040台を置きました。どの車も川を一度渡り、出発時に選んだ道を変えません。列は道路に入る前に先着順で並びます。",
    ),
    limits: tr(
      "도로 용량은 실험을 위해 가정한 값입니다. 대기 행렬의 실제 길이나 뒤쪽 교차로까지 막히는 현상은 반영하지 않았습니다. 교통 예측이나 길 안내에 사용할 수 없습니다.",
      "The capacity of each road is an assumption. The length of a queue and the junctions it would block are not modelled. Not a forecast and not for navigation.",
      "道路ごとの容量は実験用の仮定です。列の実際の長さや後ろの交差点への影響は計算していません。交通の予測や案内には使えません。",
    ),
    csv: tr("통행 자료 CSV", "Trips as CSV", "移動データCSV"),
  };
  for (const [id, text] of Object.entries(texts)) $(id).textContent = text;
  $("waitLink").hidden = $("csv").hidden = false;
  $("time").setAttribute(
    "aria-label",
    tr("지난 시간", "Elapsed time", "経過時間"),
  );
  $("speed").setAttribute(
    "aria-label",
    tr("재생 속도", "Playback speed", "再生速度"),
  );
  const chosen = $("close").value || "0";
  $("close").replaceChildren(
    ...crossings.map((name, i) => new Option(titled(name), i)),
    new Option(tr("닫지 않음", "None", "閉じない"), -1),
  );
  $("close").value = chosen;
  otherPages($("more"));
  playLabel();
  themeLabel();
}
const themeLabel = () =>
  ($("theme").textContent = day
    ? tr("☾ 야경", "☾ Night", "☾ 夜")
    : tr("☀ 주간", "☀ Day", "☀ 昼"));
const playLabel = () =>
  ($("play").textContent = playing
    ? tr("Ⅱ 정지", "Ⅱ Pause", "Ⅱ 停止")
    : t >= end
      ? tr("↻ 다시", "↻ Again", "↻ 再生")
      : tr("▶ 재생", "▶ Play", "▶ 再生"));
/** The experiment stays in the address: rush.html#close=1&cap=1.5. */
const standard = { close: "0", cap: "1", route: "on" };
function restore() {
  const asked = new URLSearchParams(location.hash.slice(1));
  for (const [key, value] of Object.entries(standard)) {
    $(key).value = asked.get(key) ?? value;
    if (!$(key).value) $(key).value = value;
  }
}

// The question and the labels do not wait for the map, the largest part.
const release = hold("road", "track", "views", "queueMoments");
words();
restore();
keep();
languageMenu($("language"), () => {
  words();
  if (!pair) return keep();
  report();
  paint();
});
const [data, { traffic }] = await Promise.all([
  load("seoul.json", $("load"), words),
  arrive(import("./rush-view.js"), $("load"), words),
]);
const drivers = prepare(data.nodes);
let view;
try {
  view = traffic($("world"), data);
} catch (e) {
  $("load").textContent = tr(
    "이 브라우저에서는 3D 지도를 열 수 없습니다.",
    "This browser cannot open the 3D map.",
    "このブラウザーでは3D地図を開けません。",
  );
  throw e;
}
const clock = (s) =>
  [Math.floor(s / 60), Math.floor(s % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
let plotCache;
let episode = null;
function chart() {
  const el = $("graph"),
    w = el.clientWidth * 2,
    h = el.clientHeight * 2,
    g = el.getContext("2d"),
    style = getComputedStyle(document.documentElement),
    color = (name) => style.getPropertyValue("--" + name).trim();
  if (!w || !h) return;
  const key = [w, h, color("ink"), color("quiet"), color("open"), color("shut"), document.documentElement.lang].join("/");
  if (plotCache?.pair !== pair || key !== plotCache.key) {
    const base = document.createElement("canvas");
    base.width = el.width = w;
    base.height = el.height = h;
    const g = base.getContext("2d");
    const max = Math.max(...pair.map((r) => Math.max(...r.series)), 1);
    if (episode) {
      const x = w * episode.start / end;
      const width = w * (episode.end - episode.start) / end;
      g.fillStyle = color("shut");
      g.globalAlpha = 0.12;
      g.fillRect(x, 0, width, h - 38);
      g.globalAlpha = 1;
      g.fillRect(x, 0, width, 6);
      g.fillRect(x, 0, 3, h - 38);
      g.fillRect(x + width - 3, 0, 3, h - 38);
    }
    g.font = "26px system-ui";
    g.fillStyle = color("quiet");
    for (let x = 0; x < end; x += w < 1100 ? 600 : 300) {
      const label = tr(x / 60 + "분", x / 60 + " min", x / 60 + "分"),
        left = (x / end) * w;
      // The last minute is written only where it fits.
      if (left + g.measureText(label).width <= w) g.fillText(label, left, h - 4);
    }
    for (let i = 1; i >= 0; i--) {
      const s = pair[i].series;
      g.beginPath();
      for (let j = 0; j <= end; j++)
        g.lineTo((j / end) * w, h - 38 - ((s[j] || 0) / max) * (h - 50));
      g.strokeStyle = g.fillStyle = color(i ? "shut" : "open");
      g.lineWidth = 4;
      g.stroke();
      g.lineTo(w, h - 38);
      g.lineTo(0, h - 38);
      g.closePath();
      g.globalAlpha = 0.16;
      g.fill();
      g.globalAlpha = 1;
    }
    plotCache = { pair, key, base, max };
  }
  const { base, max } = plotCache;
  g.clearRect(0, 0, w, h);
  g.drawImage(base, 0, 0);
  // Compare counts at the same elapsed second across the whole road network.
  const x = Math.min(w - 2, (t / end) * w);
  g.fillStyle = color("ink");
  g.fillRect(x - 2, 0, 4, h - 30);
  pair.forEach((run, i) => {
    const n = run.series[Math.floor(t)] || 0;
    const y = h - 38 - (n / max) * (h - 50);
    g.beginPath();
    g.arc(Math.max(8, Math.min(w - 8, x)), y, i ? 6 : 9, 0, Math.PI * 2);
    g.strokeStyle = "white";
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = color(i ? "shut" : "open");
    g.fill();
  });
}
let trip, clip = null;
let closeUp = true;
let minutesAllowed=15;
function dueDuration(seconds){
  const n=Math.abs(seconds);
  if(n>0&&n<.05)return tr("<0.1초","<0.1 s","0.1秒未満");
  const tenths=Math.round(n*10);
  return Math.floor(tenths/600)+":"+String(Math.floor(tenths/10)%60).padStart(2,"0")+"."+tenths%10;
}
function setBudget(){
  const [a,b]=trip.parts;
  const budget=arrivalBudget(a,b,minutesAllowed);
  trip.budget=budget;
  const result=$("dueResult");
  result.replaceChildren();
  const names=[tr("모두 열림","Open","全開通"),tr("선택 조건","Policy","選択条件")];
  budget.margins.forEach((margin,i)=>{
    const side=document.createElement("span");
    const outcome=document.createElement("b");
    const early=margin>=0;
    outcome.textContent=early?tr("✓ 정시","✓ On time","✓ 間に合う"):tr("× 지각","× Late","× 遅刻");
    side.append(names[i]+" ",outcome,document.createElement("br"),
      margin===0?tr("정각 도착","Exactly on time","期限ちょうど"):
      dueDuration(margin)+(early?tr(" 여유"," spare"," 余裕"):tr(" 부족"," late"," 遅れ")));
    result.append(side);
  });
  $("dueSplit").textContent=a.finish===b.finish?tr("동시 도착","Same arrival","同時到着"):
    tr("정시 여부가 갈릴 때","First on-time arrival","最初の到着時点");
}
function buildBudget(){
  const select=$("dueMinutes");
  $("dueLabel").textContent=tr("모의실험 · 출발 후","Simulated limit","模擬・出発から");
  select.setAttribute("aria-label",tr("모의실험에서 출발 후 몇 분 안에 도착해야 하나요?",
    "Simulated deadline in minutes after departure","出発から到着までの制限時間（分・シミュレーション）"));
  const first=Math.min(...trip.parts.map(p=>p.finish))-trip.start;
  select.replaceChildren(new Option(tr("첫 도착 ","First ","先着 ")+dueDuration(first),"first"));
  const max=Math.max(60,Math.ceil((trip.end-trip.start)/60),minutesAllowed);
  for(let m=1;m<=max;m++)select.add(new Option(m+tr("분"," min","分"),String(m)));
  select.value=minutesAllowed===null?"first":String(minutesAllowed);
  setBudget();
}
function jumpBudget(minutes){
  if(!trip)return;
  minutesAllowed=minutes;
  $("dueMinutes").value=minutes===null?"first":String(minutes);
  setBudget();
  seekTrip(Math.min(trip.end,trip.budget.due));
  frameJourney();
}
$("dueMinutes").onchange=e=>jumpBudget(e.target.value==="first"?null:+e.target.value);
$("dueSplit").onclick=()=>jumpBudget(null);
function drawBudget(g,x){
  const {due}=trip.budget;
  const beyond=due>trip.end;
  const delta=due-t;
  const stamp=delta===0?tr("약속 시각","Deadline","期限"):
    dueDuration(delta)+(delta>0?tr(" 남음"," left"," 前"):tr(" 지남"," past"," 超過"));
  const label=(beyond?"→ ":"◆ ")+stamp;
  if($("dueClock").textContent!==label)$("dueClock").textContent=label;
  const at=Math.max(17,Math.min(g.canvas.width-17,x(due)));
  g.save();
  g.fillStyle="#ffe368";
  if(!beyond){
    g.strokeStyle="#ffe368";g.lineWidth=6;g.setLineDash([9,6]);
    g.beginPath();g.moveTo(at,0);g.lineTo(at,88);g.stroke();
  }
  g.translate(at,44);
  g.beginPath();
  g.moveTo(0,-12);g.lineTo(15,0);g.lineTo(0,12);
  g.lineTo(-15,beyond?12:0);if(beyond)g.lineTo(-15,-12);
  g.closePath();g.fill();g.setLineDash([]);g.strokeStyle="#162736";g.lineWidth=3;g.stroke();
  g.restore();
}
function frameJourney() {
  $("arena").scrollIntoView({block:"start",behavior:"instant"});
}
$("pairZoom").onclick = () => {
  closeUp = !closeUp;
  view.setCloseUp(closeUp);
  paint(true,true);
  frameJourney();
};
$("resumeCar").onclick = () => {
  view.follow(trip.index);
  closeUp = true;
  view.setCloseUp(true);
  $("auto").setAttribute("aria-pressed",false);
  seekTrip(t);
  $("pairZoom").focus({preventScroll:true});
  frameJourney();
};
let pausedWindow;
$("beforeWait").onclick = () => { seekTrip(trip.window.start); frameJourney(); };
$("afterWait").onclick = () => { seekTrip(trip.window.end); frameJourney(); };
$("contextPlay").onclick = () => {
  if (clip?.context) {
    pausedWindow = {run:trip.run,time:t};
    seekTrip(t);
    return;
  }
  const context = trip.window;
  if (pausedWindow?.run !== trip.run || pausedWindow.time !== t) t = context.start;
  pausedWindow = null;
  clip = {...context,run:trip.run,context};
  playing = true;
  last = performance.now();
  paint(true,true);
  frameJourney();
};
$("waitClip").onclick = () => {
  if (clip && !clip.context) return seekTrip(t);
  const {start,end} = trip.longest;
  clip = {start,end,run:trip.run,rate:Math.max(1,(end-start)/8)};
  t = start;
  playing = true;
  last = performance.now();
  paint(true,true);
  frameJourney();
};
function seekTrip(time) {
  playing = false;
  t = time;
  paint(true,true);
}
$("tripSeek").oninput = e => seekTrip(+e.target.value);
$("tripSeek").onkeydown = e => {
  const step = {ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageDown:-60,PageUp:60}[e.key];
  if (!step) return;
  e.preventDefault();
  seekTrip(Math.max(trip.start, Math.min(trip.end,t+step)));
};
$("tripPlay").onclick = () => {
  if (!playing && (t >= trip.end || t < trip.start)) t = trip.start;
  $("play").click();
};
function buildCosts(parts) {
  const conditions = [tr("모두 열림","Open","全開通"),tr("선택 조건","Policy","選択条件")];
  const labels = [tr("주행","Driving","走行"),tr("대기","Waiting","待ち")];
  $("costHint").textContent = tr(
    "주행이나 대기 시간을 누르면 가장 오래 달리거나 기다린 구간을 볼 수 있습니다.",
    "Select a value to see the longest road segment by driving time or the longest wait.",
    "数値を押すと走行時間が最も長い道路区間または最長の待ち場面に移動します。");
  $("costRows").replaceChildren(...parts.map((part,i) => {
    const row = document.createElement("div");
    row.className = "costRow";
    const heading = document.createElement("div");
    heading.append(conditions[i], document.createElement("small"));
    row.append(heading);
    for (const [j,kind] of ["drive","wait"].entries()) {
      const b = document.createElement("button");
      b.type = "button";
      b.id = kind + i;
      b.append(labels[j],document.createElement("b"));
      const at = part[kind+"At"];
      b.disabled = at === null;
      b.setAttribute("aria-describedby","costHint");
      b.onclick = () => {
        seekTrip(at);
        $("tripSeek").focus({preventScroll:true});
        frameJourney();
      };
      row.append(b);
    }
    const bar = document.createElement("div");
    bar.className = "costBar";
    bar.setAttribute("aria-hidden","true");
    bar.append(document.createElement("i"),document.createElement("i"));
    row.append(bar);
    return row;
  }));
}

function drawCosts(parts,seconds) {
  const rows = parts.map(p => timeSplit(p,t));
  const complete = rows.every(r => r.state === "arrived");
  const scale = Math.max(1,...parts.map(p => p.finish-p.depart));
  const delta = key => {
    const n = rows[1][key]-rows[0][key];
    return (n>=0.05 ? "+" : "") + seconds(Math.abs(n)<0.05 ? 0 : n);
  };
  $("timeDelta").dataset.complete = String(complete);
  const labels = [complete ? tr("최종 차이","Final gap","最終差") :
    tr("현재까지 차이","Gap so far","現時点の差"),tr("주행","Driving","走行"),tr("대기","Waiting","待ち")];
  $("timeDelta").textContent = ["total","drive","wait"].map((key,i) =>
    (labels[i]+" "+delta(key)).replaceAll(" ","\u00a0")).join(" · ");
  rows.forEach((r,i) => {
    const row = $("costRows").children[i];
    row.dataset.state = r.state;
    const state = r.state === "arrived" ? tr("도착","Arrived","到着") :
      r.state === "pending" ? tr("출발 전","Not started","出発前") : tr("이동 중","In trip","移動中");
    row.firstChild.lastChild.textContent = state+" · "+seconds(r.total);
    for (const [j,key] of ["drive","wait"].entries()) {
      const b = row.children[j+1];
      b.lastChild.textContent = seconds(r[key]);
      b.setAttribute("aria-label",row.firstChild.firstChild.data+" "+b.firstChild.data+" "+b.lastChild.textContent);
      row.lastChild.children[j].style.width = 100*r[key]/scale+"%";
    }
  });
}
function drawJourney() {
  const index = view.followed();
  if (clip && (!playing || clip.run !== pair[1].runs[index])) {
    playing = false;
    clip = null;
    playLabel();
    $("play").setAttribute("aria-pressed","false");
    $("waitClip").setAttribute("aria-pressed","false");
    $("contextPlay").setAttribute("aria-pressed","false");
  }
  const restore = index < 0 && trip && pair[1].runs[trip.index] === trip.run;
  $("resumeCar").hidden = !restore;
  if (restore) $("resumeCar").textContent = tr("두 지도에서 다시 추적","Recenter both","両方を再追跡") + " #" + (trip.index+1);
  $("missingTrip").hidden = true;
  $("journey").hidden = index < 0;
  if (index < 0) return;
  const runs = pair.map(r => r.runs[index]);
  const lang = document.documentElement.lang;
  const slider = $("tripSeek");
  if (trip?.run !== runs[1] || trip.lang !== lang) {
    const parts = runs.map(tripParts);
    if (!parts.every(Boolean) || parts[0].depart!==parts[1].depart) {
      trip = null;
      $("journey").hidden = true;
      $("missingTrip").textContent = tr("기록이 불완전해 비교할 수 없습니다.",
        "Incomplete trip records. Comparison unavailable.","記録が不完全なため比較できません。");
      $("missingTrip").hidden = false;
      return;
    }
    trip = {...journey(...runs),run:runs[1],index,lang,parts};
    buildCosts(parts);
    buildBudget();
    trip.window = waitWindow(trip,runs[1].finish);
    $("waitContext").hidden = !trip.window;
    if (trip.window) {
      $("beforeWait").textContent = tr("직전","Before","直前")+" "+clock(trip.window.start);
      $("afterWait").textContent = tr("직후","After","直後")+" "+clock(trip.window.end);
    }
    slider.min = trip.start;
    slider.max = trip.end;
    $("tripKey").textContent = tr("빗금은 대기 시간, ◆는 약속 시각입니다. 두 차가 모두 먼저 도착하면 →로 표시합니다.",
      "Stripes show waits. ◆ marks the deadline. → means both cars arrive before it.",
      "斜線は待ち時間、◆は到着期限です。両方とも期限より早く着く場合は→で示します。");
    for (const [id,when,label] of [
      ["fork",trip.fork,tr("경로 분기","Route split","分岐")],
      ["waitBegin",trip.longest?.start,tr("대기 시작","Wait starts","待ち開始")],
      ["waitLeave",trip.longest?.end,tr("진입","Entry","進入")],
      ["tripEnd",trip.end,tr("모두 도착","Both arrive","両方到着")],
    ]) {
      const b = $(id);
      b.hidden = when == null;
      b.textContent = label;
      b.onclick = () => { seekTrip(when); frameJourney(); };
    }
  }
  $("pairZoom").setAttribute("aria-pressed",String(closeUp));
  $("pairZoom").textContent = tr("양쪽 확대","Close-up on both","両方を拡大") + (closeUp ? " ✓" : "");
  $("waitClip").hidden = !trip.longest;
  $("waitClip").setAttribute("aria-pressed",String(!!clip && !clip.context));
  if (clip) $("waitClip").style.setProperty("--done", 100*(t-clip.start)/(clip.end-clip.start)+"%");
  $("waitClip").textContent = clip && !clip.context ? tr("Ⅱ 일시정지","Ⅱ Pause replay","Ⅱ 再生を停止") :
    tr("▶ 대기만 재생","▶ Replay wait","▶ 待ちだけ再生");
  const totals = trip.waits.map(list => waited(list,t));
  const seconds = n => number(n,1)+tr("초"," s","秒");
  drawCosts(trip.parts,seconds);
  if (trip.window) {
    const w = trip.window;
    const active = !!clip?.context;
    if (playing || pausedWindow?.time !== t || pausedWindow?.run !== trip.run) pausedWindow = null;
    $("contextPlay").setAttribute("aria-pressed",String(active));
    $("contextPlay").textContent = active ? tr("Ⅱ 정지","Ⅱ Pause","Ⅱ 停止") :
      pausedWindow ? tr("▶ 계속","▶ Resume","▶ 続き") : tr("▶ 전후 재생","▶ With context","▶ 前後再生");
    const phase = t < w.stop ? 0 : t < w.entry ? 1 : 2;
    const labels = [tr("대기 전","Before wait","待つ前"),tr("대기 중","Waiting","待機中"),tr("진입 후","After entry","進入後")];
    const impact = waitImpact(trip,w,t);
    $("impact").textContent = labels[phase]+" · "+tr("이 구간 대기 차이 ","Gap from this stop ","この区間の待ち差 ")+
      (impact >= 0.05 ? "+" : "")+seconds(Math.abs(impact)<0.05 ? 0 : impact);
    $("waitContext").dataset.phase = ["before","waiting","after"][phase];
    $("beforeWait").setAttribute("aria-current",String(t === w.start));
    $("afterWait").setAttribute("aria-current",String(t === w.end));
  }
  const gap = totals[1]-totals[0];
  $("tripGap").textContent = "#" + (index+1) + " · " +
    tr("누적 대기 차이 ","Wait gap so far ","累積待ち時間差 ") +
    (gap >= 0.05 ? "+" : "") + seconds(Math.abs(gap)<0.05 ? 0 : gap);
  $("tripClock").textContent = clock(t);
  for (const [id,when] of [["fork",trip.fork],["waitBegin",trip.longest?.start],
    ["waitLeave",trip.longest?.end],["tripEnd",trip.end]]) {
    $(id).setAttribute("aria-current",String(t === when));
  }
  $("tripPlay").textContent = !playing && t >= trip.end ?
    tr("↻ 다시", "↻ Again", "↻ 再生") : $("play").textContent;
  $("tripPlay").setAttribute("aria-pressed", String(playing));
  slider.value = t;
  slider.setAttribute("aria-valuetext",clock(t)+" · "+$("tripGap").textContent+(trip.window ? " · "+$("impact").textContent : ""));
  const plot = $("tripPlot"), g = plot.getContext("2d");
  const x = time => plot.width * (time-trip.start)/(trip.end-trip.start);
  g.clearRect(0,0,plot.width,plot.height);
  runs.forEach((run,i) => {
    $("tripLines").children[i].textContent = titled(crossings[run.path.k])+" · "+seconds(totals[i]);
    const y = i*44+4;
    g.fillStyle = i ? "#ffb671" : "#69edd4";
    g.fillRect(0,y,x(run.finish),32);
    g.fillStyle = "#11253b";
    for (const w of trip.waits[i]) {
      const l = x(w.start), r = x(w.end);
      g.fillRect(l,y+3,Math.max(2,r-l),26);
      g.strokeStyle = i ? "#ffb671" : "#69edd4";
      g.lineWidth = 4;
      g.beginPath();
      for (let k=l+3;k+12<r;k+=17) {g.moveTo(k,y+28);g.lineTo(k+12,y+4);}
      g.stroke();
    }
  });
  if (trip.window) {
    const left = x(trip.window.stop), right = x(trip.window.entry);
    g.strokeStyle = "#fff6bc";
    g.lineWidth = 3;
    g.strokeRect(left,47,right-left,34);
    g.fillStyle = "#ffcb67";
    g.fillRect(left,73,Math.max(0,Math.min(right,x(t))-left),7);
  }
  const cursor = Math.max(4,Math.min(plot.width-4,x(t)));
  g.fillStyle = "#071931";
  g.fillRect(cursor-6,0,12,88);
  g.fillStyle = "white";
  g.fillRect(cursor-3,0,6,88);
  drawBudget(g,x);
}
let test = null;
let rankedEdges = [];
const main = document.querySelector("main");
function policyOptions() {
  const cap = +$("cap").value;
  const capacity = cap === 2 ? 1 : cap < 1 ? 1 : cap === 1 ? 1.5 : 2;
  const adaptive = $("route").value === "on";
  const route = on => $(on ? "adaptive" : "fixed").textContent;
  return {
    capacity:{capacity,adaptive,left:cap*100+"%",right:capacity*100+"%",fixed:route(adaptive)},
    route:{capacity:cap,adaptive:!adaptive,left:route(adaptive),right:route(!adaptive),fixed:cap*100+"%"},
  };
}
function showOptions() {
  const choices = policyOptions();
  $("policyTitle").textContent = tr("같은 시각에 조건 하나만 바꿔 보세요","Change one setting at this instant","同時刻で条件を一つ変更");
  for (const [id,key,label] of [
    ["altCapacity","capacity",$("capLabel").textContent],["altRoute","route",$("routeLabel").textContent],
  ]) {
    $(id).textContent = label+" · "+choices[key].right;
    $(id).setAttribute("aria-pressed",String(test?.key === key));
    $(id).onclick = () => comparePolicy(key,test?.edge ?? view.selectedEdge(),t);
  }
}
function saveTest() {
  const params = new URLSearchParams(location.hash.slice(1));
  for (const key of ["alt","edge","at","spill","span"]) params.delete(key);
  if (test) {
    params.set("alt",test.key);
    params.set("edge",test.edge.e);
    params.set("at",test.time);
    if (test.spanAt != null) params.set("span",test.spanAt);
    if (test.away) params.set("spill","1");
  }
  history.replaceState(null,"",location.pathname+location.search+(params.size?"#"+params:""));
}
function comparePolicy(key,edge,time,away=false,scene=null) {
  playing = false;
  t = time;
  const option = policyOptions()[key];
  const alternative = simulateRush(drivers,closed,option.capacity,option.adaptive);
  const shift = queueShift(pair[1],alternative,edge.e,time);
  test = {key,edge,time,shift,runs:[pair[1],alternative],away:away && !!shift.spill};
  test.span = shiftEpisode(...test.runs,edge.e);
  if (test.span) {
    test.lo = Math.max(0,test.span.start-5);
    test.hi = Math.min(Math.max(...test.runs.map(r=>r.duration)),test.span.end+5);
    if (scene !== null && scene >= test.lo && scene <= test.hi) test.spanAt = +scene;
  }
  main.classList.add("testing");
  $("policyTest").hidden = $("policyResults").hidden = false;
  showOptions();
  focusTest();
}
function focusTest() {
  view.focusEdge(test.spanAt != null ? {...test.span,original:test.edge.e} : test.away ? test.shift.spill : test.edge);
  saveTest();
  paint();
  frameJourney();
}
function endTest() {
  test = null;
  main.classList.remove("testing");
  $("policyResults").hidden = true;
  $("base").textContent = tr("모두 열림","All open","すべて開通");
}
$("shiftExit").onclick = () => {
  const edge = test.edge;
  endTest();
  saveTest();
  report();
  view.focusEdge(edge);
  paint();
  $("edgeReturn").focus({preventScroll:true});
  frameJourney();
};
$("shiftJump").onclick = () => {
  test.away = !test.away;
  focusTest();
};
function seekSpan(time) {
  test.replay = false;
  test.spanAt = time;
  saveTest();
  paint();
}
$("spanOpen").onclick = () => {
  test.replay = false;
  test.spanAt = test.spanAt == null ? test.span.time : null;
  focusTest();
};
$("spanBefore").onclick = () => seekSpan(test.lo);
$("spanAfter").onclick = () => seekSpan(test.hi);
$("spanPeak").onclick = () => seekSpan(test.span.time);
$("spanSeek").oninput = e => seekSpan(+e.target.value);
$("spanPlay").onclick = () => {
  if (test.replay) return seekSpan(test.spanAt);
  if (test.spanAt === test.span.time || test.spanAt >= test.hi) test.spanAt = test.lo;
  test.replay = true;
  last = performance.now();
  paint();
};
function drawSpan(frame) {
  const {span:s,spanAt:at,lo,hi,replay} = test;
  const signed = v => (v>0?"+":"")+number(v/60,2);
  const local = frame[1].local-frame[0].local;
  const phase = at<s.start ? tr("직전","Before","直前") :
    at<s.end ? tr("겹침","Overlap","重複中") : tr("직후","After","直後");
  $("queueGap").textContent = clock(at)+" · "+phase+" · "+(local>0?"+":"")+cars(local);
  $("shiftElsewhere").textContent = edgeName(s)+" · "+tr("겹친 시간 ","Overlap ","重複時間 ")+
    number(s.end-s.start,2)+tr("초"," s","秒")+" · "+
    tr("누적 대기(대·분) 선택 ","Vehicle-min · Selected ","累計（台・分）選択 ")+signed(s.local)+
    tr(" / 지도 "," / Mapped "," / 地図 ")+signed(s.added)+tr(" / 전체 "," / Network "," / 全体 ")+signed(s.network);
  const slider = $("spanSeek");
  slider.min = lo;
  slider.max = hi;
  slider.value = at;
  slider.setAttribute("aria-label",tr("겹친 시간 전후","Before and after overlap","同時増減の前後"));
  slider.setAttribute("aria-valuetext",$("queueGap").textContent);
  const pct = v => (v-lo)/(hi-lo)*100+"%";
  slider.style.setProperty("--left",pct(s.start));
  slider.style.setProperty("--right",pct(s.end));
  $("spanBefore").textContent = tr("직전","Before","直前");
  $("spanPeak").textContent = tr("겹칠 때","Peak","最大")+" +"+s.peak;
  $("spanAfter").textContent = tr("직후","After","直後");
  $("spanPlay").textContent = replay ? tr("Ⅱ 정지","Ⅱ Pause","Ⅱ 停止") : tr("▶ 재생","▶ Play","▶ 再生");
  $("spanPlay").setAttribute("aria-pressed",String(!!replay));
  $("policyTitle").textContent += tr(" · 모의실험"," · Simulated"," · 模擬実験");
}
function paintTest(force) {
  const {runs,key,edge,away,span,spanAt} = test;
  const time = spanAt ?? test.time;
  const frame = view.render(runs,time,closed,force,true,true);
  if (!frame) return;
  const shift = spanAt == null ? test.shift : {
    local:frame.map(f=>f.original),network:frame.map(f=>f.queued),
  };
  $("shiftValues").setAttribute("aria-live",test.replay ? "off" : "polite");
  const option = policyOptions()[key];
  showOptions();
  $("base").textContent = option.left;
  $("name").textContent = option.right;
  paintCards(frame,Math.max(1,...shift.network));
  $("queueGap").textContent = clock(time)+" · "+tr("모의실험","Simulation","模擬比較");
  $("policyTitle").textContent = $("close").selectedOptions[0].text+" · "+
    tr("두 지도에서 모두 통제","Closed in both","両方で閉鎖")+" · "+option.fixed;
  const diff = ([a,b]) => number(a)+" → "+cars(b)+" ("+(b>a?"+":"")+number(b-a)+")";
  const inSpan = spanAt != null;
  const current = inSpan ? edge : away ? shift.spill : edge;
  $("shiftLocal").textContent = edgeName(current)+" · "+diff(away && !inSpan ? current.counts : shift.local);
  $("shiftNetwork").textContent = tr("전체 도로망","Entire network","道路網全体")+" · "+diff(shift.network);
  if (!inSpan) $("shiftElsewhere").textContent = tr("원래 선택 구간 제외","Outside original segment","元の選択区間以外")+
    " · "+tr("증가 ","Increases ","増加 ")+cars(shift.increases)+" / "+tr("감소 ","Decreases ","減少 ")+cars(shift.decreases);
  $("spanControls").hidden = !inSpan;
  $("spanOpen").disabled = !span;
  $("spanOpen").setAttribute("aria-expanded",String(inSpan));
  $("spanOpen").textContent = !span ? (span === null ?
    tr("두 변화가 겹치지 않음","No opposing changes","同時の増減なし") :
    tr("기록 부족","Missing records","記録不足")) : inSpan ?
    tr("원래 시각으로","Original instant","元の時刻へ") :
    tr("선택한 도로가 풀릴 때 대기가 가장 늘어난 곳","Largest rise during relief","選択区間の減少時に最大増加")+" +"+cars(span.peak)+" ↗";
  if (inSpan) drawSpan(frame);
  $("shiftJump").hidden = inSpan || !shift.spill;
  if (shift.spill) $("shiftJump").textContent = away ?
    tr("선택한 구간으로 돌아가기","Back to original segment","選択区間へ戻る") :
    tr("지금 대기가 가장 늘어난 곳","Largest increase elsewhere","他の区間の最大増加")+" +"+cars(shift.spill.delta)+" ↗";
  $("shiftExit").textContent = tr("기존 비교로 돌아가기","Exit comparison","元の比較に戻る");
}
function paint(force = true, instant = false) {
  if (test) return paintTest(force);
  const frame = view.render(pair, t, closed, force, instant);
  if (!frame) return;
  $("clock").textContent = clock(t);
  const gap = frame[1].queued - frame[0].queued;
  const difference = (gap > 0 ? "+" : gap < 0 ? "−" : "") + number(Math.abs(gap));
  const comparison = tr("대기 차이 " + difference + "대", "Queue gap " + difference, "待ちの差 " + difference + "台");
  $("queueGap").hidden = closed < 0;
  const edge = view.selectedEdge();
  $("policyTest").hidden = $("edgeReturn").hidden = !edge;
  if (edge) showOptions();
  if (edge) {
    const delta = frame[1].local-frame[0].local;
    $("edgeReturn").textContent = edgeName(edge) + " · " + clock(t) + " · " +
      tr("구간 차이 ","Local gap ","区間差 ") + (delta>0?"+":"") + cars(delta) + tr(" · 목록 ↓"," · List ↓"," · 一覧 ↓");
    $("edgeReturn").onclick = () => {
      playing = false;
      paint();
      const item = $("lossRows").querySelector('[data-edge="'+edge.e+'"]');
      item?.focus({preventScroll:true});
      $("lossPanel").scrollIntoView({block:"start",behavior:"instant"});
    };
  }
  $("queueGap").textContent = view.followed() < 0 && !edge ? comparison :
    tr("전체 대기 차이 " + difference + "대", "Network " + difference + " cars", "全体の待ち差 " + difference + "台");
  $("queueGap").dataset.direction = String(Math.sign(gap));
  $("time").setAttribute("aria-valuetext", clock(t) + " · " + comparison);
  $("play").setAttribute("aria-pressed", String(playing));
  for (const b of $("queueMoments").children)
    b.classList.toggle("current", Math.floor(t) === Number(b.dataset.time));
  if (episode) {
    for (const id of ["gapStart", "gapEnd"])
      $(id).setAttribute("aria-current", String(Math.floor(t) === Number($(id).dataset.time)));
  }
  $("time").value = t;
  playLabel();
  drawJourney();
  paintCards(frame,queueScale);
  chart();
}
function paintCards(frame,scale) {
  frame.forEach(({ queued, arrived, moving }, i) => {
    $("cards").children[i].style.setProperty("--queue", Math.min(1, queued / scale));
    document.querySelectorAll("#cards strong")[i].textContent = tr(
      cars(queued) + " 대기",
      number(queued) + " waiting",
      cars(queued) + "待ち",
    );
    document.querySelectorAll("#cards span")[i].textContent = tr(
      `주행 ${number(moving.length)} · 도착 ${number(arrived)}`,
      `${number(moving.length)} driving · ${number(arrived)} arrived`,
      `走行${number(moving.length)} · 到着${number(arrived)}`,
    );
  });
}
function overview() {
  view.wide();
  $("auto").setAttribute("aria-pressed", false);
  paint();
}
function track() {
  view.track();
  $("auto").setAttribute("aria-pressed", true);
  paint(true, true);
}
/** What a closure does to the commute, and the longest queue of the morning. */
function sentence(closed, late, count) {
  const longest = cars(count);
  if (closed < 0)
    return tr(
      `두 도시에서 다리를 모두 열었습니다. 가장 긴 줄은 **${longest}**입니다.`,
      `With no bridge closed the two cities are the same. The longest queue holds **${longest}**.`,
      `閉じた橋がないので二つの街は同じです。一番長い列は**${longest}**です。`,
    );
  const name = tr(...crossings[closed]),
    end = (name.charCodeAt(name.length - 1) - 0xac00) % 28,
    object = name + (end ? "을" : "를"),
    gap = duration(Math.abs(late)),
    longer = late > 0;
  if (Math.abs(late) < 0.05)
    return tr(
      `${object} 닫아도 평균 출근 시간은 **그대로**입니다. 가장 긴 줄은 **${longest}**입니다.`,
      `Closing ${name} leaves the mean commute **unchanged**. The longest queue holds **${longest}**.`,
      `${name}を閉じても、通勤の平均時間は**変わりません**。一番長い列は**${longest}**です。`,
    );
  return tr(
    `${object} 닫으면 평균 출근 시간이 **${gap}** ${longer ? "길어집니다" : "짧아집니다"}. 가장 긴 줄은 **${longest}**입니다.`,
    `Closing ${name} makes the commute **${gap} ${longer ? "longer" : "shorter"}** on average. The longest queue holds **${longest}**.`,
    `${name}を閉じると、通勤は平均**${gap}**${longer ? "長く" : "短く"}なります。一番長い列は**${longest}**です。`,
  );
}
/** Room for every closure: only the first bridge delays by minutes. */
function keep() {
  room(
    $("answer"),
    [-1, ...crossings.keys()].map((k) => sentence(k, k ? 21 : 500, 541)),
  );
}
/** The answer, the numbers and the crossings of the closure on screen. */
function moments() {
  const [all, current] = pair.map(({ series }) => series.indexOf(Math.max(...series)));
  const done = pair[1].series.findLastIndex((v) => v > 0);
  // The two runs may finish at different times. A completed run has no queue.
  const gaps = Array.from({length: end+1}, (_, i) =>
    (pair[1].series[i] ?? 0) - (pair[0].series[i] ?? 0));
  episode = longestExcess(gaps);
  $("episode").hidden = $("toMap").hidden = !episode;
  if (episode) {
    const span = clock(episode.end - episode.start);
    $("episodeLabel").textContent = tr(
      "통제 후 대기 차량이 더 많았던 가장 긴 구간", "Longest stretch with more cars waiting under closure",
      "閉鎖時の待ち台数が多い最長区間") + " · " + span;
    for (const [id, when, title] of [
      ["gapStart", episode.start, tr("시작", "Start", "開始")],
      ["gapEnd", episode.end, tr("초과 종료", "Excess ends", "超過終了")],
    ]) {
      const button = $(id);
      button.dataset.time = when;
      button.textContent = title + " " + clock(when);
      button.onclick = () => {
        playing = false;
        t = when;
        overview();
        $("arena").scrollIntoView({block:"nearest", behavior:"instant"});
      };
    }
    $("toChart").textContent = tr("시간축 ↓", "Chart ↓", "時間軸 ↓");
    $("toMap").textContent = tr("지도 ↑", "Map ↑", "地図 ↑") + " · " +
      clock(episode.start) + " – " + clock(episode.end);
    $("toChart").onclick = () => {
      $("toMap").focus({preventScroll:true});
      $("graph").scrollIntoView({block:"center", behavior:"instant"});
    };
    $("toMap").onclick = () => {
      $("toChart").focus({preventScroll:true});
      $("arena").scrollIntoView({block:"start", behavior:"instant"});
    };
  }
  const largest = gaps.reduce((at, gap, i) =>
    Math.abs(gap) > Math.abs(gaps[at]) ? i : at, 0);
  const jumps = [
    ["openPeak", all, tr("모두 열림", "All open", "すべて開通"), 0],
    ["routePeak", current, tr("폐쇄 시", "With closure", "閉鎖時"), 1],
    ["maxSeparation", largest, tr("최대 대기 차이", "Widest gap", "最大の差"), 1],
    ["queueClear", done + 1, tr("마지막 대기 해소", "Last queue clears", "最後の待ち解消"), 1],
  ];
  for (const [id, when, label, index] of jumps) {
    const b = $(id);
    const delta = id === "maxSeparation";
    b.hidden = (id === "routePeak" || delta) && closed < 0;
    b.disabled = done < 0 && id === "queueClear";
    b.dataset.time = when;
    const title = delta || id === "queueClear" ? label : tr(label + " 최대", label + " peak", label + "のピーク");
    const detail = id === "queueClear" ? "" : " · " + (delta
      ? (gaps[when] > 0 ? "+" : "") + cars(gaps[when])
      : cars(pair[index].series[when]));
    b.replaceChildren(document.createTextNode(title), document.createElement("b"));
    b.lastChild.textContent = b.disabled ? "—" : clock(when) + detail;
    b.onclick = () => {
      playing = false;
      t = Math.min(end, when);
      if (delta) {
        overview();
        $("arena").scrollIntoView({block: "nearest", behavior: "instant"});
      } else paint();
    };
  }
}
function edgeName({from,to,bridge}) {
  const direction = south(data.nodes[to]) ? tr("남단 방면","to south bank","南岸方面")
    : tr("북단 방면","to north bank","北岸方面");
  const name = bridge < 0 ? tr("도로","Road","道路") : titled(crossings[bridge]) + " · " + direction;
  return name + " · " + from + " → " + to;
}

function lossReport() {
  const {rows,count} = waitHotspots(...pair);
  rankedEdges = rows;
  $("lossTitle").textContent = tr("어느 방향에서 대기 시간이 가장 늘었을까?",
    "Where extra waiting accumulates","追加の待ち時間が集中する方向別区間");
  $("lossKey").textContent = count ? tr(
    "모의실험에서 대기 시간이 늘어난 "+number(count)+"개 구간의 증가분을 합해 비율을 구했습니다. 구간을 누르면 대기 차량 수 차이가 가장 컸던 순간의 진입 지점을 지도에 표시합니다.",
    "Simulated trips · Shares use only increases across "+number(count)+" directed segments. Select a segment to see its entrance at the largest queue increase.",
    "模擬走行 · 待ち時間が増えた"+number(count)+"区間の増加分合計に対する割合です。選ぶと待ち台数の差が最大の時刻に進入口を表示します。")
    : tr("모의실험에서 대기 시간이 늘어난 구간 없음","Simulated trips · No increases","模擬走行 · 増加した区間なし");
  $("lossRows").replaceChildren(...rows.map(row => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.edge = row.e;
    const title = document.createElement("strong"), bar = document.createElement("i");
    const amount = document.createElement("span"), scene = document.createElement("span");
    title.textContent = edgeName(row);
    amount.textContent = "+"+number(row.loss/60,2)+tr("대·분"," vehicle-min","台・分")+" · "+number(row.share*100,1)+"%";
    bar.style.setProperty("--share",row.share*100+"%");
    scene.textContent = "◎ "+clock(row.time)+" · "+number(row.counts[0])+" → "+cars(row.counts[1]);
    b.append(title,amount,bar,scene);
    b.onclick = () => {
      playing = false;
      t = row.time;
      view.focusEdge(row);
      $("auto").setAttribute("aria-pressed","false");
      paint(true,true);
      $("edgeReturn").focus({preventScroll:true});
      frameJourney();
    };
    return b;
  }));
}
function waitReport() {
  lossReport();
  const rows = crossingWaits(pair[0], pair[1], crossings.length);
  const scale = Math.max(1, ...rows.flatMap(r => [r.before, r.after]));
  $("waitLink").onclick = () => {
    playing = false;
    playLabel();
    $("play").setAttribute("aria-pressed", "false");
    if (!$("journey").hidden) drawJourney();
    $("transferTitle").focus({preventScroll:true});
    $("transfer").scrollIntoView({block:"start",behavior:"instant"});
  };
  $("waitKey").textContent = tr(
    "모든 다리를 열었을 때와 선택한 조건에서 가상 차량들이 진입을 기다린 시간의 합계(대·분)입니다. 각 구간에서 기다린 차량 중 전체 경로의 대기 시간이 가장 많이 늘어난 차를 표시합니다.",
    "Simulated entry waits (vehicle-minutes) · All open → selected policy. Examples show the largest increase in whole-trip waiting among drivers queued here under the policy.",
    "進入待ちの合計（台・分）· 全開通 → 選択条件。選択条件でここに並んだ車のうち、全行程の待ち時間が最も増えた例です。");
  const minutes = s => number(s/60, 2);
  const seconds = s => number(s, 1) + tr("초"," s","秒");
  $("waitRows").replaceChildren(...rows.map(({k,before,after,example}) => {
    const card = document.createElement("article");
    card.dataset.crossing = k;
    const heading = document.createElement("h3");
    heading.textContent = titled(crossings[k]);
    const values = document.createElement("p");
    values.textContent = minutes(before) + " → " + minutes(after);
    card.append(heading, values);
    for (const value of [before,after]) {
      const rail = document.createElement("div");
      const bar = document.createElement("i");
      bar.style.width = 100 * value / scale + "%";
      rail.append(bar);
      card.append(rail);
    }
    if (example) {
      const e = example;
      const detail = document.createElement("p");
      detail.textContent = "#" + (e.index+1) + " · " + seconds(e.before) + " → " +
        seconds(e.after) + " (+" + seconds(e.extra) + ")";
      card.append(detail);
      for (const driver of [false,true]) {
        const b = document.createElement("button");
        b.type = "button";
        b.dataset.target = driver ? "driver" : "entry";
        b.textContent = driver ? tr("차량","Driver","車両") + " #" + (e.index+1)
          : tr("진입점","Entry","進入口") + " · " + clock(e.time);
        b.setAttribute("aria-label", heading.textContent + " · " + b.textContent);
        b.onclick = () => {
          playing = false;
          t = e.time;
          if (driver) view.follow(e.index);
          else view.crossing(e.node);
          $("auto").setAttribute("aria-pressed", false);
          paint(true,true);
          $("waitLink").focus({preventScroll:true});
          $("arena").scrollIntoView({block:"start",behavior:"instant"});
        };
        card.append(b);
      }
    }
    return card;
  }));
}
function report() {
  waitReport();
  plotCache = null;
  moments();
  const [a, b] = pair,
    name = closed < 0 ? null : tr(...crossings[closed]),
    longest = cars(busiest.count);
  $("name").textContent = name
    ? tr(
        name + " 닫힘",
        "Closed: " + titled(crossings[closed]),
        name + "を閉鎖",
      )
    : tr("모두 열림", "All open", "すべて開通");
  write($("answer"), sentence(closed, b.mean - a.mean, busiest.count));
  keep();
  const effects = b.runs.map((r, i) => r.seconds - a.runs[i].seconds);
  const better = effects.filter((d) => d < -0.05).length,
    worse = effects.filter((d) => d > 0.05).length;
  worst = effects.indexOf(Math.max(...effects));
  $("driver").disabled = !worse;
  const arrow = (x, y) => x + " → " + y;
  $("facts").replaceChildren(
    ...[
      [
        tr("평균 통행시간", "Mean trip", "平均の移動時間"),
        arrow(duration(a.mean), duration(b.mean)),
      ],
      [
        tr("평균 대기", "Mean wait", "平均の待ち時間"),
        arrow(duration(a.wait), duration(b.wait)),
      ],
      [
        tr("가장 늦어진 차", "Most delayed car", "一番遅れた車") +
          (worse ? " #" + (worst + 1) : ""),
        worse
          ? "+" + duration(effects[worst])
          : tr("없음", "None", "なし"),
      ],
      [
        tr(
          "빨라짐 / 같음 / 늦어짐",
          "Sooner / same / later",
          "早い / 同じ / 遅い",
        ),
        [better, drivers.length - better - worse, worse]
          .map((n) => number(n))
          .join(" / "),
      ],
      [
        tr("가장 긴 줄", "Longest queue", "一番長い列") +
          " · " +
          clock(busiest.time),
        longest,
      ],
      [
        tr(
          "줄을 피해 길을 바꾼 차",
          "Cars that avoided a queue",
          "列を避けた車",
        ),
        arrow(number(a.reroutes), cars(b.reroutes)),
      ],
    ].map(([title, value]) => {
      const row = document.createElement("div"),
        term = document.createElement("dt"),
        amount = document.createElement("dd");
      term.textContent = title;
      amount.textContent = value;
      row.append(term, amount);
      return row;
    }),
  );
  $("ways").replaceChildren(
    ...crossings.map((names, k) => {
      const [l, r] = pair.map(
        (result) => result.runs.filter((run) => run.path.k === k).length,
      );
      const way = document.createElement("div"),
        text = document.createElement("p"),
        head = document.createElement("b");
      head.textContent = titled(names);
      text.append(head, arrow(number(l), cars(r)));
      way.append(
        text,
        ...[l, r].map((n) => {
          const bar = document.createElement("i");
          bar.style.width = n / 20.4 + "%";
          return bar;
        }),
      );
      return way;
    }),
  );
  const most = (series) => cars(Math.max(...series));
  $("lineA").textContent = tr(
    "모두 열림, 최대 " + most(a.series),
    "All open, up to " + most(a.series),
    "すべて開通、最大" + most(a.series),
  );
  $("lineB").textContent = closed < 0 ? $("lineA").textContent : tr(
    "닫힘, 최대 " + most(b.series),
    "Closed, up to " + most(b.series),
    "閉鎖、最大" + most(b.series),
  );
  $("graph").setAttribute(
    "aria-label",
    [$("waiting"), $("lineA"), $("lineB")].map((e) => e.textContent).join(", ") +
      (episode ? ", " + $("episodeLabel").textContent + ", " +
        clock(episode.start) + " – " + clock(episode.end) : ""),
  );
}
function run() {
  if (test) endTest();
  closed = +$("close").value;
  pair = [-1, closed].map((k) =>
    simulateRush(drivers, k, +$("cap").value, $("route").value === "on"),
  );
  end = Math.max(...pair.map((r) => r.duration));
  t = Math.min(t, end);
  $("time").max = end;
  busiest = peak(pair[1]);
  queueScale = Math.max(1, ...pair[0].series, ...pair[1].series);
  report();
  overview();
  const params = new URLSearchParams(location.hash.slice(1));
  const edge = rankedEdges.find(row => String(row.e) === params.get("edge"));
  const at = Number(params.get("at")), alt = params.get("alt");
  if (edge && params.get("at") && at >= 0 && at <= end && ["capacity","route"].includes(alt))
    comparePolicy(alt,edge,at,params.get("spill")==="1",params.get("span"));
}
$("driver").onclick = () => {
  view.follow(worst);
  t = pair[1].runs[worst].p.depart;
  playing = !reducedMotion;
  $("auto").setAttribute("aria-pressed", false);
  paint();
  $("arena").scrollIntoView({block:"start",behavior:"instant"});
};
$("peak").onclick = () => {
  t = busiest.time;
  playing = false;
  track();
};
$("auto").onclick = track;
$("wide").onclick = overview;
$("theme").onclick = () => {
  day = !day;
  themeLabel();
  view.theme(day);
  paint();
};
$("play").onclick = () => {
  if (t >= end) t = 0;
  playing = !playing;
  last = performance.now();
  paint();
};
$("time").oninput = () => {
  t = +$("time").value;
  playing = false;
  paint();
};
function readQueue(e) {
  const graph = $("graph"), rect = graph.getBoundingClientRect();
  t = Math.min(end, Math.max(0, (e.clientX - rect.left) / rect.width * end));
  playing = false;
  paint();
}
$("graph").onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  $("graph").setPointerCapture(e.pointerId);
  readQueue(e);
};
$("graph").onpointermove = (e) => {
  if ($("graph").hasPointerCapture(e.pointerId)) readQueue(e);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (test?.replay) seekSpan(test.spanAt);
    playing = false;
    playLabel();
    $("play").setAttribute("aria-pressed", "false");
    if (!$("journey").hidden) drawJourney();
  }
});
$("reset").onclick = () => {
  t = 0;
  playing = !reducedMotion;
  overview();
};
for (const key of Object.keys(standard))
  $(key).onchange = () => {
    const chosen = Object.entries(standard)
      .filter(([key, value]) => $(key).value !== value)
      .map(([key]) => key + "=" + $(key).value)
      .join("&");
    history.replaceState(
      null,
      "",
      location.pathname + location.search + (chosen && "#" + chosen),
    );
    run();
  };
window.onhashchange = () => {
  restore();
  run();
};
$("csv").onclick = () => {
  const a = document.createElement("a");
  const lines = [
    "synthetic,closed,capacity_factor,adaptive,id,depart_s,original_gate,scenario_gate,original_s,scenario_s,original_wait_s,scenario_wait_s",
  ];
  pair[0].runs.forEach((r, i) => {
    const s = pair[1].runs[i];
    lines.push(
      [
        true,
        closed,
        $("cap").value,
        $("route").value,
        r.p.id,
        r.p.depart,
        r.path.k,
        s.path.k,
        r.seconds,
        s.seconds,
        r.wait,
        s.wait,
      ].join(","),
    );
  });
  a.href = URL.createObjectURL(new Blob([lines.join("\n")]));
  a.download = "rush.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
view.theme(day);
run();
// Give the first GPU frame time to reach the compositor before revealing the pins.
requestAnimationFrame(() => requestAnimationFrame(() => {
  $("load").hidden = true;
  release();
  $("waitLink").disabled = $("csv").disabled = false;
}));
matchMedia("(prefers-color-scheme: dark)").onchange = () => paint();
window.addEventListener("resize", keep);
// Keep the opening comparison still long enough to read the first two counts.
let last = performance.now() + 900;
function tick(now) {
  if (test?.replay) {
    if (now-last >= 40 && view.ready()) {
      const s = test.span, at = test.spanAt;
      const boundary = [s.start,s.time,s.end,test.hi].find(v=>v>at) ?? test.hi;
      const rate = at<s.start || at>=s.end ? 2 : (s.end-s.start)/5;
      test.spanAt = Math.min(boundary,at+rate*Math.min(500,now-last)/1000);
      if (test.spanAt >= test.hi) seekSpan(test.hi);
      else paint();
      last = now;
    }
    requestAnimationFrame(tick);
    return;
  }
  if (playing && now - last >= 40 && view.ready()) {
    const lastTripTime = t;
    t = clip?.context ? windowStep(clip.context,t,Math.min(now-last,500)/1000) : Math.min(
      clip?.end ?? end,
      t + (Math.min(now - last, 500) * (clip?.rate ?? parseInt($("speed").value))) / 1000,
    );
    if (view.followed() >= 0 && trip && lastTripTime < trip.end && t >= trip.end) {
      t = trip.end;
      playing = false;
    }
    if (t === end || t === clip?.end) playing = false;
    paint();
    last = now;
  } else if (!playing) {
    last = now;
    paint(false);
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
const options = new URLSearchParams(location.search);
if (options.has("render"))
  window.seekRush = (s) => {
    playing = false;
    t = s;
    paint();
  };
const preset = options.get("view");
if (!test && preset === "peak") $("peak").click();
if (!test && preset === "driver") $("driver").click();
