import { studio } from "./portal-model.js";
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
  tr,
  write,
} from "./site.js";
import { crossings } from "./words.js";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);
const everyone = 680;
const people = (n) =>
  tr(
    number(n) + "명",
    number(n) + (n === 1 ? " person" : " people"),
    number(n) + "人",
  );
let mask = 0,
  time = 164,
  ratio = 0.52,
  dual = false,
  person = 0,
  follow = false,
  day = !matchMedia("(prefers-color-scheme: dark)").matches,
  playing = !reducedMotion,
  worlds,
  end,
  picking = false,
  origin = null,
  demo = null;

const switches = crossings.map((_, i) => {
  const button = document.createElement("button");
  button.className = "bridge";
  button.append(document.createElement("b"), document.createElement("span"));
  button.onclick = () => {
    choose(mask ^ (1 << i));
  };
  return button;
});
const [none, all, fastest] = ["none", "all", "best"].map((id) => {
  const button = document.createElement("button");
  button.id = id;
  return button;
});
const group = document.createElement("div");
group.append(none, all, fastest);
$("bridges").append(...switches, group);

/** Every text that does not depend on the bridges or the moment. */
function words() {
  document.title =
    tr("한강 다리", "Han River bridges", "漢江の橋") + " · Parallel Cities";
  siteLinks($("pages"));
  const texts = {
    question: tr(
      "한강 다리가 사라진다면?",
      "What if the bridges vanished?",
      "漢江の橋が消えたら？",
    ),
    lede: tr(
      "서울 잠실 도로망을 이용한 모의실험입니다. 실제 교통 예측은 아닙니다.",
      "Simulated on real roads of Seoul. Not a forecast.",
      "仮想実験です。交通の予測ではありません。",
    ),
    none: tr("모두 닫기", "Close all", "すべて閉じる"),
    all: tr("모두 열기", "Open all", "すべて開く"),
    best: tr("가장 빠른 하나만", "Fastest one", "最速の一本だけ"),
    before: tr("모두 열림", "All open", "すべて開通"),
    after: tr("내가 고른 다리만", "Your choice", "選んだ橋だけ"),
    load: tr(
      "강 양쪽의 출근길을 계산하는 중…",
      "Working out the commutes on both banks…",
      "両岸の通勤路を計算中…",
    ),
    portal: tr("두 도시 겹쳐 보기", "Overlay", "重ねて見る"),
    me: tr("한 사람 비교", "One person", "一人を比べる"),
    demo: tr("20초 체험", "20 s tour", "20秒ツアー"),
    start: tr("처음부터", "From the start", "最初から"),
    method: tr("조건과 한계", "Assumptions and limits", "条件と限界"),
    model: tr(
      "잠실 일대에서 강을 건너는 도로 연결 8개를 네 묶음으로 나눴습니다. 두 도시에서 가상 시민 680명의 집과 직장, 이동 속도와 출발 시각은 같습니다. 건널 길이 없는 시민은 집에 머무르며 평균 이동 시간 계산에서 제외됩니다. 시간은 출발한 뒤부터 잽니다.",
      "Eight road links over the river in Jamsil form four groups. 680 synthetic people keep their home, workplace, speed and departure in both cities. Without a route they stay home and are left out of the mean. Times start at the departure.",
      "蚕室一帯で川を渡る道路の接続8本を四つにまとめました。仮想の市民680人は、両方の街で家、職場、速度、出発時刻が同じです。道がなければ家にとどまり、平均から除きます。時間は出発後から測ります。",
    ),
    points: tr(
      "직접 찍은 두 지점은 가장 가까운 도로 지점으로 옮겨져 시속 30 km로 바로 출발합니다. 680명 통계에는 넣지 않고 저장하거나 전송하지 않습니다.",
      "Two points of your own move to the nearest road and start at once at 30 km/h. They are not part of the 680, and are neither stored nor sent.",
      "自分で選んだ二つの地点は最も近い道路の点に移り、時速30 kmですぐ出発します。680人の統計には含めず、保存も送信もしません。",
    ),
    limits: tr(
      "OpenStreetMap 자료를 단순화한 지도입니다. 동쪽 끝 도로는 지도 끝의 연결을 묶은 것입니다. 지도 밖 우회, 일방통행, 신호, 정체, 다리 용량은 넣지 않았습니다. 재난 예측이나 안내에 쓸 수 없습니다.",
      "The map simplifies OpenStreetMap data. The eastern road groups the links at the edge of the map. Detours beyond it, one-way streets, signals, congestion and the capacity of bridges are not modelled. Not for disaster planning or navigation.",
      "OpenStreetMapのデータを単純化した地図です。東端の道路は地図の端の接続をまとめたものです。地図外の迂回、一方通行、信号、渋滞、橋の容量は含みません。災害の予測や案内には使えません。",
    ),
  };
  for (const [id, text] of Object.entries(texts))
    if ($(id)) $(id).textContent = text;
  const names = {
    scene: tr(
      "다리가 모두 열린 도시와 고른 다리만 열린 도시의 지도",
      "Map of the city with all bridges and with your choice",
      "橋がすべて開いた街と、選んだ橋だけの街の地図",
    ),
    wipe: tr(
      "두 도시의 경계",
      "Border between the two cities",
      "二つの街の境界",
    ),
    time: tr("지난 시간", "Elapsed time", "経過時間"),
    speed: tr("재생 속도", "Playback speed", "再生速度"),
    person: tr("시민", "Person", "市民"),
  };
  for (const [id, text] of Object.entries(names))
    $(id).setAttribute("aria-label", text);
  otherPages($("more"));
  menu();
  labels();
}
let model, original, solo, best, view;
// The question and the labels do not wait for the map, the largest part.
const release = hold("bridges", "track", "views");
restore();
words();
keep();
languageMenu($("language"), () => {
  words();
  if (view) update();
  else keep();
});
const [data, { portalView }] = await Promise.all([
  load("seoul.json", $("load"), words),
  arrive(import("./portal-view.js"), $("load"), words),
]);
model = studio(data.nodes);
original = model.run(15);
solo = crossings.map((_, i) => model.run(1 << i));
best = solo.indexOf(solo.reduce((a, b) => (a.mean < b.mean ? a : b)));
try {
  view = portalView($("engine"), $("scene"), data, model);
} catch (e) {
  $("load").textContent = tr(
    "이 브라우저에서는 3D 지도를 열 수 없습니다.",
    "This browser cannot open the 3D map.",
    "このブラウザーでは3D地図を開けません。",
  );
  throw e;
}
function own() {
  return tr("내 경로", "My trip", "自分の経路");
}
function menu() {
  $("person").replaceChildren(
    ...(model?.people ?? [{ id: 1 }, { id: everyone }]).map((p, i) =>
      i === everyone
        ? new Option(own(), everyone + 1)
        : new Option(tr("시민 ", "Person ", "市民 ") + p.id, p.id),
    ),
  );
  $("person").selectedIndex = person;
}
const clock = (s) =>
  [Math.floor(s / 60), Math.floor(s % 60)]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");

/** The bridges stay in the address: portal.html#open=1,3. */
function choose(next) {
  mask = next;
  const open = [1, 2, 3, 4].filter((n) => mask & (1 << (n - 1)));
  history.replaceState(
    null,
    "",
    location.pathname + location.search + (mask ? "#open=" + open : ""),
  );
  update();
}
function restore() {
  const asked = new URLSearchParams(location.hash.slice(1)).get("open") ?? "";
  mask = crossings.reduce(
    (bits, _, i) =>
      bits | (asked.split(",").includes(String(i + 1)) ? 1 << i : 0),
    0,
  );
}
window.onhashchange = () => {
  restore();
  update();
};

/** How many get across in this city, how much later, and how many detour. */
function outcome({ count, mean, routes }) {
  const late = routes
    .slice(0, everyone)
    .filter(
      (r, i) => r && r.seconds - original.routes[i].seconds > 0.05,
    ).length;
  return { count, mean, gap: mean - original.mean, late };
}
/** Which bridges are left, who still gets across, and how much later. */
function answer(mask, { count, mean, gap, late }) {
  const open = crossings
    .filter((_, i) => mask & (1 << i))
    .map((name) => tr(...name));
  if (!count)
    return tr(
      `다리를 모두 닫으면 **${people(everyone)} 모두** 강을 건너지 못합니다.`,
      `With every bridge closed, **none of ${everyone} people** can cross.`,
      `橋をすべて閉じると、**${people(everyone)}全員**が川を渡れません。`,
    );
  if (mask === 15)
    return tr(
      `다리가 모두 열려 두 도시가 같습니다. 평균 **${duration(mean)}** 걸립니다.`,
      `With every bridge open the two cities are the same: **${duration(mean)}** on average.`,
      `橋がすべて開いて二つの街は同じです。平均**${duration(mean)}**かかります。`,
    );
  const list = open
    .join(tr(", ", ", ", "、"))
    .replace(/, ([^,]*)$/, (m, last) => tr(m, " and " + last, m));
  if (!late && count === everyone)
    return tr(
      `${list}만 열어도 ${people(everyone)} **모두 같은 시간에** 강을 건넙니다.`,
      `With only ${list} open, all ${everyone} people still get across **in the same time**.`,
      `${list}だけでも、${people(everyone)}全員が**同じ時間で**渡れます。`,
    );
  return tr(
    `${list}만 열면 ${people(everyone)} 중 **${people(count)}**이 건넙니다. 평균 **${duration(gap)}** 더 걸리고 ${people(late)}이 돌아갑니다.`,
    `With only ${list} open, **${count} of ${everyone}** get across, **${duration(gap)} later** on average. ${people(late)} take a detour.`,
    `${list}だけ開くと、${people(everyone)}中**${people(count)}**が渡れます。平均**${duration(gap)}**長くかかり、${people(late)}が遠回りします。`,
  );
}
/** Room for every choice, with a delay of the usual length. */
function keep() {
  room(
    $("answer"),
    Array.from({ length: 16 }, (_, mask) =>
      answer(mask, {
        count: mask && everyone,
        mean: 500,
        gap: mask === 7 ? 0 : 500,
        late: mask === 7 ? 0 : everyone,
      }),
    ),
  );
}
function draw() {
  view.draw({ mask, worlds, day, dual, person, time, ratio, follow });
  if (picking) view.pin(origin);
  $("clock").textContent = clock(time);
  $("time").value = time;
  playLabel();
  for (const [i, w] of worlds.entries()) {
    const r = w.routes[person],
      sub = $(i ? "rsub" : "lsub");
    if (dual)
      sub.textContent = !r
        ? tr("집에 머묾", "Stays home", "家にとどまる")
        : time < r.at[0]
          ? tr("출발까지 ", "Leaves in ", "出発まで") + clock(r.at[0] - time)
          : time >= r.at.at(-1)
            ? tr("도착 ✓", "Arrived ✓", "到着 ✓")
            : tr("도착까지 ", "Arrives in ", "到着まで") +
              clock(r.at.at(-1) - time);
    else {
      const moving = w.routes.filter(
        (r) => r && r.at[0] <= time && time < r.at.at(-1),
      ).length;
      sub.textContent = w.count
        ? tr(
            `이동 중 ${people(moving)}`,
            `${number(moving)} on the way`,
            `移動中${people(moving)}`,
          )
        : tr("아무도 못 건넘", "Nobody crosses", "誰も渡れない");
    }
  }
}
/** What the marks on the map ask for or say. */
function hint() {
  if (picking)
    return origin === null
      ? tr(
          "지도에서 출발지를 누르세요",
          "Press where the trip starts",
          "地図で出発地を押してください",
        )
      : tr(
          "이제 목적지를 누르세요",
          "Now press where it ends",
          "次に目的地を押してください",
        );
  if (!dual)
    return tr(
      "경계를 좌우로 끌어 보세요",
      "Drag the border left and right",
      "境界を左右に動かしてください",
    );
  const [a, b] = worlds.map((w) => w.routes[person]),
    who =
      person === everyone
        ? own()
        : tr("시민 ", "Person ", "市民 ") + (person + 1);
  if (!b)
    return tr(
      `${who}: 건널 길이 없습니다`,
      `${who}: no way across`,
      `${who}: 渡る道がありません`,
    );
  const gap = b.seconds - a.seconds;
  return gap < 0.05
    ? tr(
        `${who}: 시간이 같습니다`,
        `${who}: the same time`,
        `${who}: 時間は同じです`,
      )
    : tr(
        `${who}: ${duration(gap)} 더 걸립니다`,
        `${who}: ${duration(gap)} longer`,
        `${who}: ${duration(gap)}長くかかります`,
      );
}
function playLabel() {
  $("play").textContent = playing
    ? tr("Ⅱ 정지", "Ⅱ Pause", "Ⅱ 停止")
    : time >= end
      ? tr("↻ 다시", "↻ Again", "↻ 再生")
      : tr("▶ 재생", "▶ Play", "▶ 再生");
}
/** What the buttons say in the present state. */
function labels() {
  playLabel();
  $("pick").textContent = picking
    ? tr("선택 취소", "Cancel", "選択をやめる")
    : tr("출발지와 목적지 선택", "Pick two points", "二つの地点を選ぶ");
  $("focus").textContent = follow
    ? tr("두 경로 전체", "Both routes", "二つの経路全体")
    : tr("따라가기", "Follow", "追いかける");
  $("theme").textContent = day
    ? tr("☾ 야경", "☾ Night", "☾ 夜")
    : tr("☀ 주간", "☀ Day", "☀ 昼");
  switches.forEach((button, i) => {
    const on = !!(mask & (1 << i)),
      [name, state] = button.children,
      titles = [
        tr(" 닫힘", ": closed", "：閉鎖"),
        tr(" 열림", ": open", "：開通"),
      ].map((word) => titled(crossings[i]) + word);
    button.setAttribute("aria-pressed", on);
    name.textContent = titles[Number(on)];
    // The longer title keeps its room, so nothing moves with the switch.
    button.dataset.room = titles.reduce((a, b) => (b.length > a.length ? b : a));
    const alone = solo ? duration(solo[i].mean) : "…";
    state.textContent = tr(
      "이 다리만 열면 " + alone,
      "Alone: " + alone,
      "これだけなら" + alone,
    );
  });
}
function update() {
  worlds = [original, model.run(mask)];
  if (person === everyone && dual)
    worlds = worlds.map((w, i) => ({
      ...w,
      routes: [
        ...w.routes,
        model.personal(i ? mask : 15, model.people[everyone]),
      ],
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
  const crossing = (n) =>
    tr(people(n) + " 건널 수 있음", n + " cross", people(n) + "が渡れる");
  $("left").textContent = dual
    ? duration(normal.seconds)
    : crossing(original.count);
  $("right").textContent = dual
    ? r
      ? duration(r.seconds)
      : tr("길 없음", "No way", "道なし")
    : crossing(changed.count);
  $("portal").setAttribute("aria-pressed", !dual);
  $("me").setAttribute("aria-pressed", dual);
  $("rail").classList.toggle("dual", dual);
  $("rail").style.left = (dual ? 50 : ratio * 100) + "%";
  $("wipe").hidden = dual || picking;
  $("arena").classList.toggle("picking", picking);
  $("wipe").value = ratio * 100;
  $("hint").textContent = hint();
  write($("answer"), answer(mask, outcome(worlds[1])));
  keep();
  labels();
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
    $("hint").textContent = tr(
      "다른 도로 가까이를 누르세요",
      "Press closer to another road",
      "別の道路の近くを押してください",
    );
    return;
  }
  if (origin === null) {
    origin = id;
    update();
    return;
  }
  model.people[everyone] = {
    id: everyone + 1,
    start: origin,
    end: id,
    speed: 30,
    depart: 0,
  };
  person = everyone;
  menu();
  dual = true;
  picking = false;
  time = 0;
  playing = !reducedMotion;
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
  playing = !reducedMotion;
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
  playing = !reducedMotion;
  update();
};
$("focus").onclick = () => {
  dual = true;
  follow = !follow;
  update();
};
none.onclick = () => {
  choose(0);
};
all.onclick = () => {
  choose(15);
};
fastest.onclick = () => {
  choose(1 << best);
};
$("theme").onclick = () => {
  day = !day;
  update();
};
window.addEventListener("resize", () => {
  view.invalidate();
  keep();
  draw();
});
function stop() {
  demo = null;
  $("demo").textContent = tr("20초 체험", "20 s tour", "20秒ツアー");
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
      ? tr(
          "경계 오른쪽에서는 다리가 모두 닫혀 있습니다",
          "Right of the border every bridge is closed",
          "境界の右側では橋がすべて閉じています",
        )
      : s < 6
        ? tr(
            "680명 모두 건널 길이 없습니다",
            "None of the 680 can cross",
            "680人全員に渡る道がありません",
          )
        : s < 9
          ? tr(
              "올림픽대교 하나만 열면 모두 건넙니다",
              "Olympic Bridge alone lets everyone cross",
              "オリンピック大橋だけで全員が渡れます",
            )
          : s < 15.18
            ? tr(
                "같은 사람, 같은 집, 같은 직장",
                "The same person, home and workplace",
                "同じ人、同じ家、同じ職場",
              )
            : hint();
}
$("demo").onclick = () => {
  if (demo !== null) {
    stop();
    draw();
    return;
  }
  demo = performance.now();
  $("demo").textContent = tr("Ⅱ 그만 보기", "Ⅱ Stop", "Ⅱ やめる");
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
menu();
update();
$("load").hidden = true;
release();
let last = performance.now();
function tick(now) {
  if (demo !== null) {
    const s = (now - demo) / 1000;
    story(Math.min(s, 20));
    if (s >= 20) stop();
  } else if (playing && now - last >= 32) {
    time = Math.min(
      end,
      time + (Math.min(now - last, 500) * parseFloat($("speed").value)) / 1000,
    );
    if (time === end) playing = false;
    draw();
  }
  if (!playing || now - last >= 32) last = now;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
const options = new URLSearchParams(location.search);
if (options.has("demo")) $("demo").click();
if (options.has("render")) {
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
