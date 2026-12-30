import { readJamsil } from "./open-city.js";
import {
  commuters,
  demand,
  signal,
  simulateStreet,
  step,
} from "./street-model.js";
import {
  arrive,
  clock,
  duration,
  head,
  hold,
  languageMenu,
  load,
  number,
  otherPages,
  room,
  seconds,
  siteLinks,
  tr,
  write,
} from "./site.js";
import { crossings } from "./words.js";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);
const views = ["cross", "air", "driver", "one"];
const [bridge] = crossings;
const cars = (n) =>
  tr(
    number(n) + "대",
    number(n) + (n === 1 ? " car" : " cars"),
    number(n) + "台",
  );
const open = () => tr("모두 열림", "All open", "すべて開通");
const shut = () =>
  tr(
    bridge[0] + " 닫힘",
    "Closed: " + bridge[1],
    bridge[2] + "を閉鎖",
  );
let dark = matchMedia("(prefers-color-scheme: dark)").matches,
  t = 472,
  running = !reducedMotion,
  mode = "cross",
  green,
  lanes,
  worlds,
  end,
  targets,
  people,
  selected,
  runs,
  flyover,
  flight,
  // The buildings a visitor chose over the Han River in 3D.
  city = null;

/** Every text that does not depend on the moment. */
function words() {
  const texts = {
    question: tr(
      "초록불 한 번에 차가 몇 대나 지나갈까?",
      "How many cars cross on one green?",
      "青信号一回で何台渡れる？",
    ),
    lede: tr(
      "서울 잠실철교 구간으로 들어가는 가상의 거리입니다. 예측이 아닙니다.",
      "A made-up street onto the Jamsil Railway Bridge road in Seoul. Not a forecast.",
      "ソウルの蚕室鉄橋の道路に入る仮想の通りです。予測ではありません。",
    ),
    personLabel: tr(
      "운전자 선택(지연이 큰 순)",
      "Driver, most delayed first",
      "運転者(遅れの大きい順)",
    ),
    greenLabel: tr("차량 녹색 신호", "Green for cars", "車の青信号"),
    lanesLabel: tr("차로", "Lanes", "車線"),
    base: open(),
    open: open(),
    name: shut(),
    shut: tr("닫힘", "Closed", "閉鎖"),
    hint: tr(
      "가상 거리 · 실제 진입로와 다름",
      "Made-up street, not the real layout",
      "仮想の通り・実際の道路とは違います",
    ),
    load: tr(
      "차 2,040대 가운데 이 거리로 오는 차를 찾는 중…",
      "Finding which of 2,040 cars take this street…",
      "車2,040台のうち、この通りに来る車を計算中…",
    ),
    cross: tr("횡단보도", "Crosswalk", "横断歩道"),
    air: tr("줄 전체", "Whole queue", "列の全体"),
    driver: tr("차 따라가기", "Follow a car", "車を追う"),
    one: tr("한 운전자 비교", "One driver", "一人を比べる"),
    red: tr("보행 신호", "Walk signal", "歩行者信号"),
    go: tr("출발 순간", "Cars start", "車が出る瞬間"),
    same: tr(
      "같은 시각에 출발한 내 차는 두 도시에서 어디까지 갔을까?",
      "Same start: where am I now?",
      "同時に出た私は今どこ？",
    ),
    descend: tr(
      "▶ 한강에서 내 차까지",
      "▶ From the river to the car",
      "▶ 漢江から車まで",
    ),
    begin: tr("출발", "Departure", "出発"),
    ride: tr("진입로 달리기", "Drive the street", "通りを走る"),
    split: tr("먼저 도착한 순간", "First arrival", "先に着く瞬間"),
    finish: tr("둘 다 도착", "Both arrived", "両方到着"),
    skip: tr("거리로 ↓", "To the street ↓", "通りへ ↓"),
    waiting: tr("기다리는 차", "Cars that wait", "待っている車"),
    now: tr("지금 이 신호", "This signal now", "今の信号"),
    method: tr("조건과 한계", "Assumptions and limits", "条件と限界"),
    model: tr(
      "출근길 모형에서 이 진입로에 오는 차의 도착 시각을 가져와 곧은 180 m 거리에 다시 넣습니다. 결과를 도시 전체의 길로 되돌려 보내지 않습니다. 실제 다리의 차로, 신호, 정류장이 아닙니다.",
      "The arrival times at this approach come from the rush hour model and feed a straight street of 180 m. The result does not go back to the routes of the city. Lanes, signals and stops are not those of the real bridge.",
      "通勤時間のモデルから、この進入路に着く時刻を取り出し、まっすぐな180 mの通りに入れます。結果は街全体の経路には戻しません。実際の橋の車線、信号、停留所ではありません。",
    ),
    limits: tr(
      "차는 앞차와 2 m 이상 떨어지고 빨간불에는 정지선 앞에 섭니다. 자리가 없으면 거리 밖에서 순서를 기다립니다. 시속 1.8 km보다 느린 차를 기다리는 차로 셉니다. 거리 안에 선 줄은 정지선에서 가장 뒤에 선 차까지이고, 거리 밖에서 기다리는 차는 넣지 않습니다. 운전자의 도착은 거리의 끝을 벗어난 때입니다. 보행자는 신호에 맞춘 그림이며 차와 부딪히는지 계산하지 않습니다.",
      "A car keeps at least 2 m to the one ahead and stops at the line on red. Without room it waits its turn outside the street. Cars slower than 1.8 km/h count as waiting. The standing queue reaches from the line to the last standing car in the street, without the cars that wait outside. A driver arrives on leaving the end of the street. The people are drawn to the signal, without collisions.",
      "車は前の車と2 m以上離れ、赤では停止線の前で止まります。空きがなければ通りの外で順番を待ちます。時速1.8 kmより遅い車を待っている車と数えます。通りの停車列は停止線から最後尾の止まった車までで、通りの外で待つ車は含みません。運転者の到着は通りの端を出た時です。歩行者は信号に合わせた絵で、車との衝突は計算しません。",
    ),
    csv: tr("시간별 자료 CSV", "Data over time as CSV", "時間ごとのデータCSV"),
  };
  for (const [id, text] of Object.entries(texts)) $(id).textContent = text;
  head(
    tr("횡단보도 신호", "One street signal", "通りの信号"),
    texts.question + " " + texts.lede,
  );
  siteLinks($("pages"));
  const names = {
    time: tr("지난 시간", "Elapsed time", "経過時間"),
    speed: tr("재생 속도", "Playback speed", "再生速度"),
    seek: tr("비행 장면", "Moment of the flight", "飛行の場面"),
  };
  for (const [id, text] of Object.entries(names))
    $(id).setAttribute("aria-label", text);
  for (const option of $("green").options)
    option.textContent = seconds(+option.value);
  for (const option of $("lanes").options) {
    const n = +option.value;
    option.textContent = tr(
      n + "차로",
      n + (n === 1 ? " lane" : " lanes"),
      n + "車線",
    );
  }
  otherPages($("more"));
  drivers();
  playLabel();
  themeLabel();
}
const themeLabel = () =>
  ($("theme").textContent = dark
    ? tr("☀ 주간", "☀ Day", "☀ 昼")
    : tr("☾ 야경", "☾ Night", "☾ 夜"));
const playing = (on) =>
  on ? tr("Ⅱ 정지", "Ⅱ Pause", "Ⅱ 停止") : tr("▶ 재생", "▶ Play", "▶ 再生");
const playLabel = () =>
  ($("play").textContent =
    !running && t >= end ? tr("↻ 다시", "↻ Again", "↻ 再生") : playing(running));

/** The drivers who take this street in both cities, the most delayed first. */
function drivers() {
  const list = people ?? [{ id: 1276, delta: 912 }];
  $("person").replaceChildren(
    ...list.map(({ id, delta }) => {
      const gap = Math.round(Math.abs(delta));
      return new Option(
        "#" + id + " · " + (gap ? (delta > 0 ? "+" : "−") : "") + duration(gap),
        id,
      );
    }),
  );
  if (selected) $("person").value = selected.id;
}
/** How much later one driver gets through, to a tenth of a second. */
function late(delta) {
  const gap = Math.round(Math.abs(delta) * 10) / 10;
  if (!gap) return tr("동시 도착", "Arrives at the same time", "同時に到着");
  const minutes = Math.floor(gap / 60),
    rest = seconds(gap % 60, 1),
    time = minutes
      ? tr(
          minutes + "분 " + rest,
          minutes + "\u00a0min " + rest,
          minutes + "分" + rest,
        )
      : rest;
  return delta > 0
    ? tr(
        `잠실대교를 닫으면 ${time} 늦게 도착`,
        `Arrives ${time} later with ${bridge[1]} closed`,
        `${bridge[2]}を閉じると${time}遅く到着`,
      )
    : tr(
        `잠실대교를 닫으면 ${time} 일찍 도착`,
        `Arrives ${time} sooner with ${bridge[1]} closed`,
        `${bridge[2]}を閉じると${time}早く到着`,
      );
}
/** The longest wait at this signal and its end, in both cities. */
const sentence = ([a, b], [c, d]) =>
  tr(
    `이 신호에서 기다리는 차는 많을 때 **${cars(a)}**, 잠실대교를 닫으면 **${cars(b)}**입니다. 마지막 차는 ${c}, 닫으면 ${d}에 지나갑니다.`,
    `At worst **${cars(a)}** wait at this signal, and **${cars(b)}** with ${bridge[1]} closed. The last one leaves at ${c}, or at ${d}.`,
    `この信号で待つ車は多いときで**${cars(a)}**、${bridge[2]}を閉じると**${cars(b)}**です。最後の車が出るのは${c}、閉じると${d}です。`,
  );
const cohort = (count, median) =>
  tr(
    `이 거리를 지나는 운전자 ${count}명 · 지연 중앙값 ${seconds(median, 1)}`,
    `${count} drivers on this street · median delay ${seconds(median, 1)}`,
    `この通りの運転者${count}人 · 遅れの中央値${seconds(median, 1)}`,
  );
/** Room for every setting, so that the controls below stay where they are. */
function keep() {
  room($("answer"), [sentence([888, 888], ["88:88", "88:88"])]);
  room($("gap"), [late(912.2), late(0)]);
  room($("cohort"), [cohort(888, 888.8)]);
}

// The question and the labels do not wait for the street, the largest part.
const release = hold("road", "track", "views", "moments");
words();
keep();
languageMenu($("language"), () => {
  words();
  keep();
  if (!worlds) return;
  report();
  paint();
});
const [data, { boulevard }, { aerial, ease }] = await Promise.all([
  load("seoul.json", $("load"), words),
  arrive(import("./street-view.js"), $("load"), words),
  arrive(import("./descent.js"), $("load"), words),
]);
const flows = demand(data.nodes, (r) => (runs = r));
let street;
try {
  street = boulevard($("board"));
} catch (e) {
  $("load").textContent = tr(
    "이 브라우저에서는 3D 거리를 열 수 없습니다.",
    "This browser cannot open the 3D street.",
    "このブラウザーでは3Dの通りを開けません。",
  );
  throw e;
}

/** Bring the street back into view when a button below it changes it. */
function show() {
  const { top, bottom } = $("board").getBoundingClientRect();
  if (top < 0 || bottom > innerHeight)
    $("board").scrollIntoView({ block: "center" });
}
function stopFlight() {
  flight = null;
  $("board").classList.remove("flying");
  $("cinema").hidden = $("horizon").hidden = true;
}
function flyFrame() {
  const s = flight.s;
  const drop = ease((s - 5.7) / 5.1);
  const split = ease((s - 10.8) / 2.2);
  const fade = ease((s - 5.8) / 1.65);
  $("horizon").style.opacity = 1 - fade;
  const height = fade < 1 ? flyover(s, targets[0], dark) : 0;
  t = targets[0].enter + Math.max(0, s - 6);
  if (fade > 0)
    street.render(snapshots(t), t, { ...signal(t, green), green }, "one", {
      drop,
      split,
    });
  $("seek").value = s;
  $("hold").textContent = playing(!flight.paused);
  const label = city
    ? tr(
        `${city.name} ${number(city.count)}개`,
        `${city.name}, ${number(city.count)} buildings`,
        `${city.name} ${number(city.count)}棟`,
      )
    : tr("서울", "Seoul", "ソウル");
  $("alt").textContent = [
    ...(s < 6 ? [label] : []),
    "#" + selected.id,
    s < 6
      ? tr(
          `높이 ${number(height)} m`,
          `${number(height)} m up`,
          `高さ${number(height)} m`,
        )
      : s < 10.8
        ? open()
        : `${open()} | ${shut()}`,
  ].join(" · ");
  $("caption").textContent =
    s < 3
      ? city
        ? tr(
            "잠실에서 한강으로",
            "From Jamsil to the river",
            "蚕室から漢江へ",
          )
        : tr(
            "한강을 건너는 한 사람",
            "One person who crosses the river",
            "漢江を渡る一人",
          )
      : s < 6
        ? tr(
            "잠실철교 북쪽 방향 진입로로",
            "Down to the northbound approach",
            "蚕室鉄橋へ入る道に降ります",
          )
        : s < 10.8
          ? tr(
              "민트색이 내 차입니다",
              "The mint car is me",
              "ミント色の車が私です",
            )
          : tr(
              "잠실대교를 닫으면 내 차는 어디까지 갈까?",
              "And with the bridge closed?",
              "橋を閉じた街の私は？",
            );
}
function startFlight() {
  if (mode !== "one") camera("one");
  running = false;
  $("board").classList.add("flying");
  $("cinema").hidden = $("horizon").hidden = false;
  flyover ??= aerial($("horizon"), data, runs, Boolean(city));
  flight = { s: 0, paused: reducedMotion };
  show();
  flyFrame();
}
function land() {
  t = targets[0].enter + 7;
  stopFlight();
  running = !reducedMotion;
  paint();
}
$("descend").onclick = startFlight;
$("hold").onclick = () => {
  flight.paused = !flight.paused;
  flyFrame();
};
$("skip").onclick = land;
$("seek").oninput = () => {
  flight.s = +$("seek").value;
  flight.paused = true;
  flyFrame();
};
window.addEventListener("keydown", (e) => {
  if (flight && e.key === "Escape") land();
});

/** One driver in both cities: the delay and both trips as bars. */
function driver() {
  selected = people.find((p) => p.id === +$("person").value) ?? people[0];
  $("person").value = selected.id;
  $("gap").textContent = late(selected.delta);
  const mid = Math.floor(people.length / 2);
  const median =
    (people[mid].delta + people[people.length - 1 - mid].delta) / 2;
  $("cohort").textContent = cohort(people.length, median);
  const { pair } = selected,
    start = pair[0].depart,
    span = Math.max(...pair.map((p) => p.exit)) - start;
  $("rails").replaceChildren(
    ...pair.flatMap((p, i) => {
      const name = document.createElement("b"),
        rail = document.createElement("div"),
        time = document.createElement("span"),
        bar = document.createElement("i");
      name.textContent = i
        ? tr("닫힘", "Closed", "閉鎖")
        : tr("열림", "Open", "開通");
      bar.style.width = (100 * (p.exit - start)) / span + "%";
      rail.append(bar, document.createElement("em"));
      time.textContent = clock(p.exit - start);
      return [name, rail, time];
    }),
  );
}
function jump(key) {
  camera("one");
  const exits = targets.map((p) => p.exit);
  t =
    key === "begin"
      ? targets[0].depart
      : key === "split"
        ? Math.min(...exits)
        : Math.max(...exits);
  paint();
  show();
}
$("ride").onclick = () => {
  camera("one");
  t = targets[0].enter;
  running = true;
  paint();
  show();
};
for (const k of ["begin", "split", "finish"]) $(k).onclick = () => jump(k);
$("person").onchange = () => jump("split");
/** Where the chosen driver is now, on the card of one city. */
function whereabouts(i, frame) {
  const p = targets[i],
    q = frame.cars.find((c) => c.id === p.id),
    done = t >= p.exit;
  const status = done
    ? tr("출구 도착", "Arrived", "到着")
    : t < p.depart
      ? tr("출발 전", "Not started", "出発前")
      : t < p.time
        ? tr("진입로로 이동 중", "On the way", "移動中")
        : !q
          ? tr("거리 밖 대기", "Waits outside", "通りの外で待機")
          : q.v < 0.5
            ? tr("거리 안 정지", "Stopped", "停止中")
            : tr("주행 중", "Driving", "走行中");
  const left = clock(p.exit - t),
    ago = clock(t - p.exit);
  const detail = done
    ? t - p.exit < 1
      ? tr("방금 도착", "Just now", "たった今")
      : tr(ago + " 전 도착", ago + " ago", ago + "前")
    : (q ? Math.round(q.v * 3.6) + " km/h · " : "") +
      tr("남은 시간 " + left, left + " left", "残り" + left);
  return [status, detail];
}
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
      me: mode === "one",
      past: time >= r.trips.get(targets[i].id).exit,
    };
  });
}
function plot() {
  const el = $("plot"),
    w = (el.width = el.clientWidth * 2),
    h = (el.height = el.clientHeight * 2),
    g = el.getContext("2d"),
    style = getComputedStyle(document.documentElement),
    color = (name) => style.getPropertyValue("--" + name).trim();
  const max = Math.max(...worlds.map((r) => r.maxQueue), 1);
  g.font = "26px system-ui";
  g.fillStyle = color("quiet");
  for (let x = 0; x < end; x += w < 1100 ? 600 : 300)
    g.fillText(
      tr(x / 60 + "분", x / 60 + " min", x / 60 + "分"),
      (x / end) * w,
      h - 4,
    );
  for (const i of [1, 0]) {
    const { frames } = worlds[i];
    g.beginPath();
    const skip = Math.max(1, Math.floor(frames.length / w));
    for (let j = 0; j < frames.length; j += skip) {
      const f = frames[j];
      g.lineTo(
        (f.time / end) * w,
        h - 38 - ((f.stopped + f.outside) / max) * (h - 50),
      );
    }
    g.lineTo((frames.at(-1).time / end) * w, h - 38);
    g.strokeStyle = g.fillStyle = color(i ? "shut" : "open");
    g.lineWidth = 4;
    g.stroke();
    g.lineTo(0, h - 38);
    g.closePath();
    g.globalAlpha = 0.16;
    g.fill();
    g.globalAlpha = 1;
  }
  g.fillStyle = color("ink");
  g.fillRect(Math.min((t / end) * w, w - 4), 0, 4, h - 30);
}
$("plot").onclick = (e) => {
  running = false;
  t = Math.max(0, (e.offsetX / $("plot").clientWidth) * end);
  camera("air");
};
const rows = Array.from({ length: 6 }, () => {
  const row = document.createElement("tr"),
    name = document.createElement("th");
  name.scope = "row";
  row.append(
    name,
    document.createElement("td"),
    document.createElement("td"),
  );
  $("stats").append(row);
  return row.children;
});
function paint() {
  plot();
  if (flight) return flyFrame();
  const phase = signal(t, green),
    pair = snapshots(t);
  street.render(pair, t, { ...phase, green }, mode);
  $("phase").className = phase.red ? "red" : "";
  const left = seconds(phase.remaining);
  $("phase").children[0].textContent = phase.red
    ? tr(`● 차 정지 · ${left}`, `● Cars stop · ${left}`, `● 車は止まれ · ${left}`)
    : tr(`● 차 진행 · ${left}`, `● Cars go · ${left}`, `● 車は進め · ${left}`);
  $("phase").children[1].textContent = phase.walk
    ? tr("보행자 건너기 시작", "Walk", "歩行者は渡れ")
    : phase.red && phase.phase >= green + 19
      ? tr("보행자 마저 건너기", "Finish crossing", "歩行者は渡り終える")
      : tr("보행자 대기", "People wait", "歩行者は待て");
  $("clock").textContent = clock(t);
  $("time").value = t;
  playLabel();
  const at = 100 * Math.min(1, Math.max(0, progress()));
  for (const mark of $("rails").querySelectorAll("em"))
    mark.style.left = at + "%";
  pair.forEach((f, i) => {
    const card = $("cards").children[i],
      waiting = cars(f.stopped + f.outside);
    const [status, detail] =
      mode === "one"
        ? whereabouts(i, f)
        : [
            tr(
              waiting + " 대기",
              number(f.stopped + f.outside) + " waiting",
              waiting + "待ち",
            ),
            mode === "driver"
              ? tr("따라가는 차 #", "Following #", "追う車 #") + targets[i].id
              : tr(
                  `거리 안 ${f.stopped} · 밖 ${f.outside}`,
                  `${f.stopped} inside · ${f.outside} outside`,
                  `通り${f.stopped} · 外${f.outside}`,
                ),
          ];
    card.children[1].textContent = status;
    card.children[2].textContent = detail;
    const { frames, maxQueue, waiting: total } = worlds[i];
    const before =
      frames[
        Math.min(
          frames.length - 1,
          Math.max(0, Math.round((t - phase.phase) * 5) - 1),
        )
      ].passed;
    const all = flows[i].length;
    [
      cars(f.passed - before),
      tr(
        `${number(f.passed)} / ${cars(all)}`,
        `${number(f.passed)} of ${number(all)}`,
        `${number(f.passed)} / ${cars(all)}`,
      ),
      cars(f.cars.length),
      number(f.tail, 1) + "\u00a0m",
      cars(maxQueue),
      seconds(total / all, 1),
    ].forEach((text, j) => (rows[j][i + 1].textContent = text));
  });
}
const progress = () => {
  const { pair } = selected,
    start = pair[0].depart;
  return (t - start) / (Math.max(...pair.map((p) => p.exit)) - start);
};
/** Everything that depends on the settings and not on the moment. */
function report() {
  const lasts = worlds.map((r) => clock(r.frames.at(-1).time));
  write(
    $("answer"),
    sentence(
      worlds.map((r) => r.maxQueue),
      lasts,
    ),
  );
  const most = worlds.map((r) => cars(r.maxQueue));
  $("lineA").textContent = tr(
    "모두 열림, 최대 " + most[0],
    "All open, up to " + most[0],
    "すべて開通、最大" + most[0],
  );
  $("lineB").textContent = tr(
    "닫힘, 최대 " + most[1],
    "Closed, up to " + most[1],
    "閉鎖、最大" + most[1],
  );
  $("plot").setAttribute(
    "aria-label",
    [$("waiting"), $("lineA"), $("lineB")].map((e) => e.textContent).join(", "),
  );
  [
    tr("이번 초록불에 통과", "Crossed on this green", "今回の青で通過"),
    tr("지금까지 통과", "Crossed so far", "これまでの通過"),
    tr("거리 안의 차", "Cars in the street", "通りの中の車"),
    tr(
      "180 m 구간의 대기 행렬 길이",
      "Standing queue in the 180 m street",
      "180 mの通りの停車列",
    ),
    tr("대기 차량이 가장 많을 때", "Most cars waiting", "待つ車の最多"),
    tr("평균 대기", "Mean wait", "平均の待ち時間"),
  ].forEach((text, j) => (rows[j][0].textContent = text));
  driver();
}
function run() {
  green = +$("green").value;
  lanes = +$("lanes").value;
  worlds = flows.map((f) => simulateStreet(f, green, lanes));
  people = commuters(worlds);
  drivers();
  end = Math.max(...worlds.map((r) => r.frames.at(-1).time));
  $("time").max = end;
  targets = worlds.map((r, i) => flows[i][0]);
  t = Math.min(t, end);
  report();
  street.build(dark, lanes);
  if (mode === "driver") mode = "cross";
  camera(mode);
}
function camera(key) {
  stopFlight();
  mode = key;
  for (const k of views) $(k).setAttribute("aria-pressed", k === key);
  if (key === "one") {
    driver();
    targets = selected.pair;
    running = false;
    t = Math.min(...targets.map((p) => p.exit));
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
  paint();
}
for (const k of views) $(k).onclick = () => camera(k);
function theme(night) {
  dark = night;
  themeLabel();
  street.build(dark, lanes);
  paint();
}
$("theme").onclick = () => theme(!dark);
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
  const lines = [
    "synthetic,green_s,lanes,time_s,world,passed,stopped,outside,tail_m",
  ];
  worlds.forEach((r, i) =>
    r.frames.forEach((f, n) => {
      if (n % 5 === 0 || n === r.frames.length - 1)
        lines.push(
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
  a.href = URL.createObjectURL(new Blob([lines.join("\n")]));
  a.download = "street.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
run();
$("load").hidden = true;
release();
matchMedia("(prefers-color-scheme: dark)").onchange = paint;
window.addEventListener("resize", () => {
  keep();
  paint();
});
let last = performance.now();
function tick(now) {
  if (flight) {
    if (!flight.paused && now - last >= 32) {
      flight.s += Math.min(180, now - last) / 1000;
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
/**
 * street.html#me opens one driver, street.html#fly the flight to the car. No
 * element has these names, or the browser would scroll to it, past the street.
 */
function follow() {
  if (location.hash === "#me") {
    camera("one");
    show();
  }
  if (location.hash === "#fly") {
    theme(true);
    startFlight();
  }
}
follow();
window.onhashchange = follow;
if (new URLSearchParams(location.search).has("render"))
  window.seekStreet = (v, k) => {
    running = false;
    t = v;
    if (mode !== k) camera(k);
    else paint();
  };

if (location.hash === "#jamsil-flight" && parent !== window) {
  document.body.classList.add("framed");
  function receiveCity(e) {
    if (
      e.origin !== location.origin ||
      e.source !== parent ||
      e.data?.type !== "jamsil"
    )
      return;
    // The page itself may double the buildings, the tallest one to 1,109 m.
    const buildings = readJamsil(e.data, 2000);
    window.removeEventListener("message", receiveCity);
    data.buildings = buildings.concat(
      data.buildings.slice(data.openCityCount),
    );
    data.openCityCount = buildings.length;
    city = { name: e.data.variant, count: buildings.length };
    if (dark !== e.data.night) theme(e.data.night);
    startFlight();
  }
  window.addEventListener("message", receiveCity);
  parent.postMessage("jamsil-ready", location.origin);
}
