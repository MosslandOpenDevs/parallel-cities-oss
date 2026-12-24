import { readJamsil } from "./open-city.js";
import { commuters, demand, simulateStreet, signal, step } from "./street-model.js";
import { boulevard } from "./street-view.js";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);
import { aerial, ease } from "./descent.js";
const data = await fetch("seoul.json").then(r => r.json()).catch(e => {
  $("load").textContent = "자료를 불러오지 못했습니다. 새로고침해 주세요.";
  throw e;
});
let runs, flyover, flight, cityLabel = "";
const flows = demand(data.nodes, r => runs = r);

function stopFlight() {
  flight = null;
  $("board").classList.remove("flying");
  $("cinema").hidden = $("horizon").hidden = true;
}
function flyFrame() {
  const s = flight.s;
  const drop = ease((s-5.7)/5.1);
  const split = ease((s-10.8)/2.2);
  const fade = ease((s-5.8)/1.65);
  $("horizon").style.opacity = 1-fade;
  const height = fade < 1 ? flyover(s,targets[0],dark) : 0;
  t = targets[0].enter + Math.max(0,s-6);
  if (fade > 0) street.render(snapshots(t),t,{...signal(t,green),green},"me",{drop,split});
  $("seek").value = s;
  $("hold").textContent = flight.paused ? "▶ 재생" : "Ⅱ 정지";
  $("alt").textContent = "SEOUL   /   "+(s<6 ? cityLabel : "")+"#" + selected.id + "   ·   " +
    (s<6 ? "항공 시점  "+height.toLocaleString()+" m" : s<10.8 ? "가상 거리   /   기존 도시" : "기존 도시   ×   잠실대교 차단");
  $("caption").textContent = s<3 ? (cityLabel ? "잠실에서 한강으로" : "한강을 건너는 한 사람") : s<6 ? "잠실철교 북행 진입점으로" : s<10.8 ? "민트색 차가 나입니다" : "다리가 사라진 세계의 나는?";
}
function startFlight() {
  if (mode !== "me") camera("me");
  running = false;
  $("board").classList.add("flying");
  $("cinema").hidden = $("horizon").hidden = false;
  flyover ??= aerial($("horizon"),data,runs,Boolean(cityLabel));
  flight = {s:0,paused:reducedMotion};
  $("board").scrollIntoView({block:"center"});
  flyFrame();
}
function land() {
  t = targets[0].enter + 7;
  stopFlight();
  running = !reducedMotion;
  paint();
}
$("fly").onclick = startFlight;
$("hold").onclick = () => {flight.paused = !flight.paused; flyFrame();};
$("skip").onclick = land;
$("seek").oninput = () => {
  flight.s = +$("seek").value;
  flight.paused = true;
  flyFrame();
};
window.addEventListener("keydown", e => {
  if (flight && e.key === "Escape") land();
});
let street, people, selected;
function selectDriver() {
  selected = people.find(p => p.id === Number($("person").value));
  targets = selected.pair;
  const delta = Math.round(Math.abs(selected.delta)*10)/10;
  $("gap").textContent = delta ? "차단 시 " + Math.floor(delta/60) + "분 " + (delta%60).toFixed(1) + "초 " + (selected.delta > 0 ? "늦게" : "일찍") + " 도착" : "동시 도착";
  const mid = Math.floor(people.length/2);
  const median = (people[mid].delta + people[people.length-1-mid].delta)/2;
  $("cohort").textContent = "동일 구간 운전자 "+people.length+"명 · 지연 중앙값 "+median.toFixed(1)+"초";
  const start = targets[0].depart;
  const span = Math.max(...targets.map(p=>p.exit)) - start;
  $("rails").innerHTML = targets.map((p,i) =>
    `<b>${i ? "차단" : "기존"}</b><div style="color:var(--${i?"b":"a"})"><i style="width:${100*(p.exit-start)/span}%"></i><em></em></div><span>출발 후 ${clock(p.exit-start)}</span>`
  ).join("");
}
function jump(key) {
  stopFlight();
  running = false;
  const exits = targets.map(p => p.exit);
  t = key === "begin" ? targets[0].depart : key === "split" ? Math.min(...exits) : Math.max(...exits);
  paint();
}
$("ride").onclick = () => {
  stopFlight();
  t = targets[0].enter;
  running = true;
  paint();
};
for (const k of ["begin","split","finish"]) $(k).onclick = () => jump(k);
$("person").onchange = () => { selectDriver(); jump("split"); };
function showDriver(i, frame) {
  const p = targets[i], q = frame.cars.find(c => c.id === p.id);
  const done = t >= p.exit;
  const status = done ? "출구 도착" : t < p.depart ? "출발 전" : t < p.time ? "진입로로 이동 중" : !q ? "도로 밖 대기" : q.v < 0.5 ? "도로 안 정지" : "주행 중";
  const card = $("cards").children[i];
  card.querySelector("strong").textContent = status;
  card.querySelector("span").textContent = done ? t-p.exit < 1 ? "방금 도착" : clock(t-p.exit)+" 전 도착" : (q ? Math.round(q.v*3.6)+" km/h · " : "") + "남은 시간 "+clock(p.exit-t);
  const ratio = (t-p.depart)/(Math.max(...targets.map(a=>a.exit))-p.depart);
  $("rails").querySelectorAll("em")[i].style.left = Math.min(100,Math.max(0,100*ratio))+"%";
}
try {
  street = boulevard($("board"));
} catch (e) {
  $("load").textContent = "WebGL 2 및 Three.js 설치 상태를 확인하세요.";
  throw e;
}
let dark = false,
  t = 472,
  running = !reducedMotion,
  mode = "cross",
  green,
  lanes,
  worlds,
  end,
  targets;
const clock = (v) =>
  [Math.floor(v / 60), Math.floor(v % 60)]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
function snapshots(time) {
  return worlds.map((r, i) => {
    const index = Math.min(Math.floor(time / step + 1e-8), r.frames.length - 1);
    const f = r.frames[index],
      next = r.frames[index + 1];
    const future = new Map(next?.cars.map((q) => [q.id, q.s]));
    const cars = f.cars.map((q) => ({
      ...q,
      s: q.s + (((future.get(q.id) ?? q.s) - q.s) * (time - f.time)) / step,
    }));
    return {
      ...f,
      cars,
      target: targets[i].id,
      me: mode === "me",
      past: time >= r.trips.get(targets[i].id).exit,
    };
  });
}
function plot() {
  const el = $("plot"),
    w = (el.width = el.clientWidth * 2),
    h = (el.height = 200),
    g = el.getContext("2d");
  const max = Math.max(...worlds.map((r) => r.maxQueue), 1);
  g.font = "22px system-ui";
  g.fillStyle = dark ? "#bfd2ee" : "#415877";
  g.fillText(max + "대", 8, 24);
  const inset = 92;
  for (let x = 0; x < end; x += Math.ceil(end / (w > 1300 ? 480 : 240)) * 60)
    g.fillText(x / 60 + "분", inset + (x / end) * (w - inset), h - 7);
  worlds.forEach((r, i) => {
    const color = getComputedStyle(document.body)
      .getPropertyValue(i ? "--b" : "--a")
      .trim();
    g.beginPath();
    const skip = Math.max(1, Math.floor(r.frames.length / w));
    for (let j = 0; j < r.frames.length; j += skip) {
      const f = r.frames[j];
      g.lineTo(
        inset + (f.time / end) * (w - inset),
        h - 38 - ((f.stopped + f.outside) / max) * (h - 52),
      );
    }
    g.strokeStyle = color;
    g.lineWidth = 3;
    g.stroke();
    g.lineTo(w, h - 38);
    g.lineTo(inset, h - 38);
    g.fillStyle = color + "25";
    g.fill();
  });
  g.fillStyle = dark ? "white" : "#11243e";
  g.fillRect(inset + (t / end) * (w - inset), 0, 3, h - 36);
}
$("plot").onclick = (e) => {
  running = false;
  t = Math.max(0, ((2 * e.offsetX - 92) / ($("plot").width - 92)) * end);
  camera("air");
};
function paint() {
  if (flight) return flyFrame();
  plot();
  const phase = signal(t, green),
    pair = snapshots(t);
  street.render(pair, t, { ...phase, green }, mode);
  $("phase").innerHTML =
    `<b style="color:${phase.red ? "#ff8282" : "#57ffc4"}">● 차량 ${phase.red ? "정지" : "진행"} · ${phase.remaining}초</b>${phase.walk ? "보행자 진입" : phase.red && phase.phase >= green + 19 ? "보행자 횡단 마무리" : "보행자 대기"}`;
  $("clock").textContent = clock(t);
  $("time").value = t;
  $("play").textContent = running
    ? "Ⅱ 정지"
    : t >= end
      ? "다시 재생"
      : "▶ 재생";
  for (let i = 0; i < 2; i++) {
    const f = pair[i];
    if (mode === "me") { showDriver(i,f); continue; }
    document.querySelectorAll("#cards strong")[i].textContent =
      "대기 " + (f.stopped + f.outside) + "대";
    document.querySelectorAll("#cards span")[i].textContent =
      "도로 안 " + f.stopped + " · 바깥 " + f.outside;
  }
  $("stats").innerHTML = pair
    .map(
      (f, i) =>
        `<div><span>이번 신호 주기 통과<b>${f.passed - worlds[i].frames[Math.min(worlds[i].frames.length - 1, Math.max(0, Math.round((t - phase.phase) * 5) - 1))].passed}대</b></span><span>현재 구간 내 차량<b>${f.cars.length}대</b></span><span>정지선 통과<b>${f.passed} / ${flows[i].length}대</b></span><span>현재 대기 길이<b>${f.tail.toFixed(1)} m</b></span><span>최대 대기 차량<b>${worlds[i].maxQueue}대</b></span><span>전체 평균 정지·진입 대기<b>${(worlds[i].waiting / flows[i].length).toFixed(1)}초</b></span></div>`,
    )
    .join("");
}
function run() {
  green = +$("green").value;
  lanes = +$("lanes").value;
  worlds = flows.map((f) => simulateStreet(f, green, lanes));
  people = commuters(worlds);
  $("person").innerHTML = people.map((p,i)=>`<option value="${p.id}">시민 #${p.id} · ${i+1}/${people.length}</option>`).join("");
  if (selected) $("person").value = selected.id;
  end = Math.max(...worlds.map((r) => r.frames.at(-1).time));
  $("time").max = end;
  targets = worlds.map((r, i) => flows[i][0]);
  t = Math.min(t, end);
  $("result").textContent =
    "마지막 차량이 구간을 벗어난 시각은 기존 도시 " +
    clock(worlds[0].frames.at(-1).time) +
    ", 평행 도시 " +
    clock(worlds[1].frames.at(-1).time) +
    "입니다. 신호 주기는 차량 녹색 " +
    green +
    "초와 적색 32초입니다.";
  street.build(dark, lanes);
  if (mode === "driver") mode = "cross";
  camera(mode);
}
function camera(key) {
  stopFlight();
  mode = key;
  for (const k of ["cross", "air", "driver", "me"])
    $(k).setAttribute("aria-pressed", k === key);
  $("story").hidden = key !== "me";
  document.querySelector("h1").textContent = key === "me" ? "같이 출발한 나는 지금 어디에?" : "신호 한 번에 몇 대가 건널까?";
  if (key === "me") {
    selectDriver();
    running = false;
    t = Math.min(...targets.map(p=>p.exit));
  }
  if (key === "driver") {
    const pair = snapshots(t);
    targets = pair.map((f, i) => {
      const q = f.cars
        .filter((q) => q.s < 10)
        .sort((a, b) => Math.abs(a.s + 20) - Math.abs(b.s + 20))[0];
      return (
        flows[i].find((p) => p.id === q?.id) ||
        flows[i].find((p) => p.time >= t) ||
        flows[i].at(-1)
      );
    });
  }
  $("stamp").textContent =
    (mode === "me" ? "합성 · 도착 기준은 구간 출구" : mode === "driver"
      ? "각 도시 차량 #" + targets[0].id + " / #" + targets[1].id
      : "가상 거리 · 실제 진입로와 다름") +
    "　|　© OpenStreetMap contributors · ODbL";
  paint();
}
for (const k of ["cross", "air", "driver", "me"]) $(k).onclick = () => camera(k);
$("theme").onclick = () => {
  dark = !dark;
  document.body.classList.toggle("day", !dark);
  $("theme").textContent = dark ? "☀ 주간" : "☾ 야경";
  street.build(dark, lanes);
  paint();
};
$("play").onclick = () => {
  stopFlight();
  if (t >= end) t = 0;
  running = !running;
  paint();
};
$("time").oninput = () => {
  stopFlight();
  running = false;
  t = +$("time").value;
  paint();
};
for (const k of ["red", "go"])
  $(k).onclick = () => {
    t = Math.round(485 / (green + 32)) * (green + 32) - (k === "red" ? 18 : 1);
    running = !reducedMotion;
    camera("cross");
  };
$("green").onchange = $("lanes").onchange = run;
$("csv").onclick = () => {
  const rows = [
    "synthetic,green_s,lanes,time_s,world,passed,stopped,outside,tail_m",
  ];
  worlds.forEach((r, i) =>
    r.frames.forEach((f, n) => {
      if (n % 5 === 0 || n === r.frames.length - 1)
        rows.push(
          [
            true,
            green,
            lanes,
            f.time,
            i ? "closed" : "open",
            f.passed,
            f.stopped,
            f.outside,
            f.tail,
          ].join(","),
        );
    }),
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([rows.join("\n")]));
  a.download = "street.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
document.body.classList.add("day");
run();
if (location.hash === "#me") camera("me");
$("load").hidden = true;
window.addEventListener("resize", paint);
let last = performance.now();
function tick(now) {
  if (flight) {
    if (!flight.paused && now-last >= 32) {
      flight.s += Math.min(180,now-last)/1000;
      if (flight.s >= 13) land();
      else flyFrame();
      last = now;
    }
    if (flight?.paused) last = now;
  } else if (running && now - last >= 32) {
    t = Math.min(
      end,
      t + (Math.min(300, now - last) * parseFloat($("speed").value)) / 1000,
    );
    if (t >= end) running = false;
    paint();
    last = now;
  }
  if (!running && !flight) last = now;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
if (location.hash === "#fly") {
  $("theme").click();
  startFlight();
}
if (location.search === "?render")
  window.seekStreet = (v, k) => {
    running = false;
    t = v;
    if (mode !== k) camera(k);
    else paint();
  };

if (location.hash === "#jamsil-flight" && parent !== window) {
  function receiveCity(e) {
    if (e.origin !== location.origin || e.source !== parent || e.data?.type !== "jamsil") return;
    const buildings = readJamsil(e.data);
    window.removeEventListener("message", receiveCity);
    data.buildings = buildings.concat(data.buildings.slice(data.openCityCount));
    data.openCityCount = buildings.length;
    cityLabel = e.data.variant+" "+buildings.length+"개 · ";
    if (dark !== e.data.night) $("theme").click();
    startFlight();
  }
  window.addEventListener("message", receiveCity);
  parent.postMessage("jamsil-ready",location.origin);
}
