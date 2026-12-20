import { studio, crossings } from "./portal-model.js";
import { portalView } from "./portal-view.js";
const $ = (id) => document.getElementById(id);
const data = await (await fetch("seoul.json")).json();
const model = studio(data.nodes),
  original = model.run(15);
const solo = crossings.map((_, i) => model.run(1 << i));
const best = solo.indexOf(solo.reduce((a, b) => (a.mean < b.mean ? a : b)));
let view;
try {
  view = portalView($("engine"), $("scene"), data, model);
} catch (e) {
  $("load").textContent = "3D 실험은 WebGL 2 및 Three.js 설치가 필요합니다.";
  throw e;
}
let mask = 0,
  time = 164,
  ratio = 0.52,
  dual = false,
  person = 0,
  follow = false,
  day = false,
  playing = true,
  worlds,
  end;
let picking = false,
  origin = null;
const mins = (t) => (t / 60).toFixed(1) + "분";
const clock = (s) =>
  [Math.floor(s / 60), Math.floor(s % 60)]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
$("person").replaceChildren(
  ...model.people.map(
    (p) => new Option("시민 #" + String(p.id).padStart(3, "0"), p.id),
  ),
);
const buttons = crossings.map((name, i) => {
  const b = document.createElement("button");
  b.onclick = () => {
    mask ^= 1 << i;
    update();
  };
  $("bridges").append(b);
  return b;
});
function draw() {
  view.draw({ mask, worlds, day, dual, person, time, ratio, follow });
  if (picking) view.pin(origin);
  $("clock").textContent = clock(time);
  $("time").value = time;
  $("play").textContent = playing
    ? "Ⅱ 정지"
    : time >= end
      ? "↻ 재생"
      : "▶ 재생";
  for (const [i, w] of worlds.entries()) {
    const r = w.routes[person],
      sub = $(i ? "rsub" : "lsub");
    if (dual)
      sub.textContent = !r
        ? "집에서 대기 · 경로 없음"
        : time < r.at[0]
          ? "출발까지 " + clock(r.at[0] - time)
          : time >= r.at.at(-1)
            ? "목적지 도착"
            : "도착까지 " + clock(r.at.at(-1) - time);
    else
      sub.textContent = w.count
        ? "이동 중 " +
          w.routes.filter((r) => r && r.at[0] <= time && time < r.at.at(-1))
            .length +
          "명 · 평균 " +
          mins(w.mean)
        : "680명 출발 불가";
  }
}
function update() {
  worlds = [original, model.run(mask)];
  if (person === 680 && dual)
    worlds = worlds.map((w, i) => ({
      ...w,
      routes: [...w.routes, model.personal(i ? mask : 15, model.people[680])],
    }));
  const changed = worlds[1],
    r = changed.routes[person],
    normal = worlds[0].routes[person];
  end = dual
    ? Math.max(normal.at.at(-1), r?.at.at(-1) || 0) + 10
    : Math.max(
        ...worlds.flatMap((w) => w.routes.map((q) => q?.at.at(-1) || 0)),
      );
  time = Math.min(time, end);
  $("time").max = end;
  $("left").textContent = dual ? mins(normal.seconds) : "680명 연결";
  $("right").textContent = dual
    ? r
      ? mins(r.seconds)
      : "경로 없음"
    : changed.count + "명 연결";
  $("portal").setAttribute("aria-pressed", !dual);
  $("me").setAttribute("aria-pressed", dual);
  $("rail").classList.toggle("dual", dual);
  $("rail").style.left = (dual ? 50 : ratio * 100) + "%";
  $("wipe").hidden = dual || picking;
  $("screen").classList.toggle("picking", picking);
  $("pick").textContent = picking ? "선택 취소" : "⌖ 두 지점 찍기";
  $("wipe").value = ratio * 100;
  $("focus").textContent = !dual
    ? "내 출근길 보기 →"
    : follow
      ? "두 경로 전체 보기"
      : "◎ 나를 따라가기";
  $("hint").textContent = dual
    ? (person === 680 ? "내 경로" : "시민 #" + (person + 1)) +
      "  ·  " +
      (r
        ? r.seconds - normal.seconds < 0.05
          ? "이동시간 동일"
          : mins(r.seconds - normal.seconds) + " 더 소요"
        : "평행 도시에서는 출발할 수 없습니다")
    : "↔ 빛의 경계를 좌우로 밀어 보세요";
  if (picking)
    $("hint").textContent =
      origin === null
        ? "지도에서 출발지를 눌러 주세요"
        : "목적지를 눌러 주세요 · 시속 30km 가정";
  $("story").textContent = changed.count
    ? "기존 도시보다 평균 " +
      Math.max(0, changed.mean - original.mean).toFixed(1) +
      "초 더 걸립니다.  ·  " +
      changed.routes
        .slice(0, 680)
        .filter((q, i) => q && q.seconds - original.routes[i].seconds > 0.05)
        .length +
      "명 우회"
    : "지도 안의 강 횡단 경로가 모두 끊겼습니다. 복구할 구간을 선택하세요.";
  buttons.forEach((btn, i) => {
    const on = !!(mask & (1 << i));
    btn.setAttribute("aria-pressed", on);
    btn.innerHTML = `<span>${on ? "✓ 연결" : "＋ 복구"}</span>${crossings[i]}<em>단독 복구 시 평균 ${mins(solo[i].mean)}</em>`;
  });
  view.invalidate();
  draw();
}
$("pick").onclick = () => {
  picking = !picking;
  origin = null;
  ratio = 0.5;
  dual = false;
  follow = false;
  playing = false;
  update();
};
$("scene").onclick = (e) => {
  if (!picking) return;
  const id = view.nearest(e.offsetX, e.offsetY);
  if (id === null || id === origin) {
    $("hint").textContent = "다른 도로 가까이 눌러 주세요";
    return;
  }
  if (origin === null) {
    origin = id;
    update();
    return;
  }
  model.people[680] = {
    id: "직접 선택",
    start: origin,
    end: id,
    speed: 30,
    depart: 0,
  };
  if ($("person").options.length === 680)
    $("person").add(new Option("내 경로", 681));
  $("person").selectedIndex = 680;
  person = 680;
  dual = true;
  picking = false;
  time = 0;
  playing = true;
  update();
};
$("wipe").oninput = () => {
  ratio = +$("wipe").value / 100;
  $("rail").style.left = ratio * 100 + "%";
  draw();
};
$("play").onclick = () => {
  if (time >= end) time = 0;
  playing = !playing;
  draw();
};
$("time").oninput = () => {
  time = +$("time").value;
  playing = false;
  draw();
};
$("start").onclick = () => {
  time = 0;
  playing = true;
  draw();
};
$("portal").onclick = () => {
  dual = false;
  ratio = 0.5;
  follow = false;
  update();
};
$("me").onclick = () => {
  dual = true;
  follow = false;
  update();
};
$("person").onchange = () => {
  person = $("person").selectedIndex;
  dual = true;
  time = model.people[person].depart;
  playing = true;
  update();
};
$("focus").onclick = () => {
  dual = true;
  follow = !follow;
  update();
};
$("none").onclick = () => {
  mask = 0;
  update();
};
$("all").onclick = () => {
  mask = 15;
  update();
};
$("best").onclick = () => {
  mask = 1 << best;
  update();
};
$("theme").onclick = () => {
  day = !day;
  document.body.classList.toggle("day", day);
  $("theme").textContent = day ? "☾ 야간" : "☀ 주간";
  update();
};
window.addEventListener("resize", () => {
  view.invalidate();
  draw();
});
let demo = null;
function stop() {
  demo = null;
  $("demo").textContent = "▶ 20초 체험";
}
function story(s) {
  const next = s < 6 ? 0 : 4,
    compare = s >= 9,
    lock = s >= 11 && s < 14;
  const change =
    mask !== next || dual !== compare || follow !== lock || person !== 0;
  mask = next;
  dual = compare;
  follow = lock;
  person = 0;
  $("person").selectedIndex = 0;
  playing = false;
  ratio =
    s < 5
      ? 0.5 + 0.46 * Math.cos((Math.PI * s) / 5)
      : s < 9
        ? 0.04 + 0.3 * Math.sin(((s - 5) * Math.PI) / 4)
        : 0.5;
  time = s < 9 ? 100 + s * 29 : 79 + (s - 9) * 71;
  if (change) update();
  else {
    $("rail").style.left = ratio * 100 + "%";
    $("wipe").value = ratio * 100;
    draw();
  }
  $("hint").textContent =
    s < 5
      ? "경계를 따라 네 구간의 연결이 사라집니다"
      : s < 6
        ? "680명 모두 경로를 잃었습니다"
        : s < 9
          ? "올림픽대교만 복구하면 680명 모두 연결됩니다"
          : s < 15.18
            ? "같은 사람, 같은 집, 같은 목적지"
            : s < 19.95
              ? "기존 도시의 나는 도착했습니다. 평행 도시에서는 아직 이동 중입니다."
              : "시민 1번의 출근길은 5.7분 더 길어졌습니다.";
}
$("demo").onclick = () => {
  if (demo !== null) {
    stop();
    draw();
    return;
  }
  demo = performance.now();
  $("demo").textContent = "Ⅱ 체험 중지";
  story(0);
};
for (const evt of ["pointerdown", "keydown"])
  document.addEventListener(evt, (e) => {
    if (e.target.id !== "demo" && demo !== null) stop();
    if (picking && !["scene", "pick"].includes(e.target.id)) {
      picking = false;
      update();
    }
  });
update();
$("load").remove();
let last = performance.now();
function tick(now) {
  if (demo !== null) {
    const s = (now - demo) / 1000;
    story(Math.min(s, 20));
    if (s >= 20) stop();
  } else if (playing && now - last >= 32) {
    time = Math.min(
      end,
      time + (Math.min(now - last, 500) * parseFloat($("rate").value)) / 1000,
    );
    if (time === end) playing = false;
    draw();
  }
  if (!playing || now - last >= 32) last = now;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
if (location.search === "?demo") $("demo").click();
if (location.search === "?render") {
  window.story = story;
  window.stage = (v) => {
    playing = false;
    const change = mask !== v.mask || dual !== v.dual || follow !== v.follow;
    ({ mask, dual, follow, time, ratio } = v);
    if (change) update();
    else {
      $("rail").style.left = (dual ? 50 : ratio * 100) + "%";
      draw();
    }
  };
}
