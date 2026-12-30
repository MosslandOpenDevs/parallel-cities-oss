import { district, journey } from "./district.js";
import { explore, place, refresh } from "./explorer.js";
import { compare, simulate, vote } from "./model.js";
import { panorama, trace } from "./panorama.js";
import { terrain } from "./scenery.js";
import {
  languageMenu,
  load,
  otherPages,
  siteLinks,
  tr,
  write,
} from "./site.js";
const $ = (id) => document.getElementById(id),
  person = $("person"),
  mode = $("mode"),
  bar = $("timeline"),
  scene = $("scene"),
  stage = $("stage");
const maps = [...document.querySelectorAll("#pair canvas")];
let base = await load("city.json"),
  city,
  results,
  analysis,
  background,
  layer,
  t = 0,
  running = false,
  end,
  // How far the analysis moved the workplaces, and whether the first ballots
  // are on screen.
  shifted = null,
  voted = true;
const defaults = structuredClone(base);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const theme = localStorage.getItem("pcTheme");
let day = theme
    ? theme !== "dark"
    : !matchMedia("(prefers-color-scheme: dark)").matches,
  camera,
  style = "iso",
  all = false,
  board;

const round = (n) => +n.toFixed(2);
const signed = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(round(n));
const elapsedTime = (minutes) => {
  const seconds = Math.round(minutes * 60);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
};
const minutes = (n) => tr(n + "분", n + "\u00a0min", n + "分");
const bridge = (key) => tr(key + " 다리", "bridge " + key, key + "橋");
const ruleName = (rule) =>
  ({
    plurality: tr("최다 득표", "Plurality", "最多得票"),
    runoff: tr("결선 투표", "Runoff", "決選投票"),
    scenario: tr("직접 선택", "Chosen by hand", "直接選択"),
  })[rule] ?? tr("불러온 결과", "Imported result", "読み込んだ結果");
const counts = (list) =>
  Object.entries(list)
    .map(([key, n]) => key + " " + n)
    .join(" · ");
function element(tag, text, name) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (name) node.className = name;
  return node;
}
// The box keeps the height of its longest message, so that nothing below moves.
const say = (text) => {
  const box = $("notice");
  if (box.offsetHeight) box.style.minHeight = box.offsetHeight + "px";
  box.textContent = text;
};
addEventListener("resize", () => ($("notice").style.minHeight = ""));

/** Which bridges the two cities build, and what that does to one commute. */
function outcome() {
  const [a, b] = results.map(({ election }) => election),
    [l, r] = results.map(({ trips }) => trips[person.selectedIndex]),
    diff = round(l.minutes - r.minutes),
    gap = minutes(Math.abs(diff));
  const picked =
    a.winner === b.winner
      ? tr(
          `두 도시 모두 **${bridge(a.winner)}**를 놓습니다.`,
          `Both cities build **${bridge(a.winner)}**.`,
          `どちらの街も**${bridge(a.winner)}**を架けます。`,
        )
      : a.rule === "plurality" && b.rule === "runoff"
        ? tr(
            `최다 득표로는 **${bridge(a.winner)}**, 결선 투표로는 **${bridge(b.winner)}**가 놓입니다.`,
            `Plurality builds **${bridge(a.winner)}**, a runoff **${bridge(b.winner)}**.`,
            `最多得票なら**${bridge(a.winner)}**、決選投票なら**${bridge(b.winner)}**が架かります。`,
          )
        : tr(
            `왼쪽 도시는 **${bridge(a.winner)}**, 오른쪽 도시는 **${bridge(b.winner)}**입니다.`,
            `The left city builds **${bridge(a.winner)}**, the right one **${bridge(b.winner)}**.`,
            `左の街は**${bridge(a.winner)}**、右の街は**${bridge(b.winner)}**です。`,
          );
  const built = bridge(b.winner),
    commute = !diff
      ? tr(
          `주민 ${l.id}의 출근 시간은 같습니다.`,
          `Resident ${l.id} needs the same time in both.`,
          `住民${l.id}の通勤時間は同じです。`,
        )
      : diff > 0
        ? tr(
            `${built}면 주민 ${l.id}의 출근이 **${gap}** 짧아집니다.`,
            `With ${built}, resident ${l.id} gets to work **${gap} sooner**.`,
            `${built}なら、住民${l.id}の通勤は**${gap}**短くなります。`,
          )
        : tr(
            `${built}면 주민 ${l.id}의 출근이 **${gap}** 길어집니다.`,
            `With ${built}, resident ${l.id} gets to work **${gap} later**.`,
            `${built}だと、住民${l.id}の通勤は**${gap}**長くなります。`,
          );
  return picked + tr(" ", " ", "") + commute;
}

/** Every text that does not depend on the votes. */
function words() {
  document.title =
    tr("다리 투표", "Bridge vote", "橋の投票") + " · Parallel Cities";
  siteLinks($("pages"));
  const texts = {
    question: tr(
      "투표 방식에 따라 출근길이 달라질까?",
      "Same votes, different commute?",
      "同じ票で、通勤が変わる？",
    ),
    lede: tr(
      "가상 주민 9명이 던진 같은 표를 두 방식으로 집계합니다. 같은 주민의 출근 경로와 시간을 비교해 보세요.",
      "A made-up city of nine votes on a new bridge.",
      "仮想の街の9人が、橋の場所を投票します。",
    ),
    iso: tr("입체 지도", "3D map", "立体地図"),
    top: tr("위에서 보기", "From above", "真上から"),
    sunset: tr("노을", "Sunset", "夕焼け"),
    crowd: tr("주민 모두", "All residents", "住民全員"),
    focus: tr("먼저 도착한 순간", "When the first arrives", "先に着く瞬間"),
    reset: tr("처음부터", "From the start", "最初から"),
    home: tr("시점 복원", "Reset view", "視点を戻す"),
    full: tr("전체 화면", "Full screen", "全画面"),
    snapshot: tr("지도 PNG", "Map as PNG", "地図PNG"),
    sites: tr(
      "다리 위치에 따라 출근 시간이 얼마나 줄어들까?",
      "What about another site?",
      "別の場所なら？",
    ),
    sitesNote: tr(
      "다리를 누르면 오른쪽 도시에 놓입니다. 표시된 시간은 주민 9명이 아끼는 시간을 합한 값입니다.",
      "Press one to build it in the right city. The time is what the nine residents save together.",
      "押すと右の街に架かります。時間は住民9人が短縮する合計です。",
    ),
    labNote: tr(
      "투표 방식, 표, 도로 시간, 예산을 바꾸고 다시 투표합니다. 도로 시간은 한 칸을 이동하는 데 걸리는 시간입니다.",
      "Change the rules, a ballot, the roads or the budget, and vote again. Road times are for one block.",
      "投票の方式、票、道路の時間、予算を変えて、もう一度投票します。道路の時間は一区画あたりです。",
    ),
    modeLabel: tr("비교할 방식", "Rules to compare", "比べる方式"),
    demandLabel: tr("모두의 직장", "Everyone's workplace", "全員の職場"),
    keep: tr("그대로", "Unchanged", "そのまま"),
    east: tr("동쪽 끝 상점", "Shop at the east end", "東の端の店"),
    west: tr("서쪽 끝 상점", "Shop at the west end", "西の端の店"),
    budgetLabel: tr("건설 예산", "Budget", "建設の予算"),
    update: tr("다시 투표", "Vote again", "もう一度投票"),
    restore: tr("처음 도시로", "Restore the city", "最初の街に戻す"),
    pin: tr("이 실험 저장", "Save this version", "この実験を保存"),
    recall: tr("저장한 실험 열기", "Open the saved one", "保存した実験を開く"),
    placeTitle: tr(
      "투표 없이 놓기",
      "Build without a vote",
      "投票せずに架ける",
    ),
    placeNote: tr(
      "두 도시에 놓을 다리를 직접 고릅니다. 예산을 넘는 다리는 고를 수 없습니다.",
      "Pick a bridge for each city. Bridges over the budget cannot be picked.",
      "二つの街に架ける橋を直接選びます。予算を超える橋は選べません。",
    ),
    apply: tr("비교", "Compare", "比べる"),
    insightNote: tr(
      "모든 주민의 직장을 강을 따라 옮기고, 후보 다리마다 주민 전체가 줄이는 시간을 계산합니다. 끝에 닿은 직장은 그 자리에 멈춥니다.",
      "Every workplace moves along the river. The chart shows the time all residents save with each bridge. Workplaces stop at the end of the street.",
      "全員の職場を川沿いに動かし、候補の橋ごとに住民全体が短縮する時間を計算します。端に着いた職場はそこで止まります。",
    ),
    leaderLabel: tr(
      "가장 많이 줄이는 다리:",
      "Saves the most:",
      "一番短縮する橋:",
    ),
    westward: tr("← 서쪽", "← West", "← 西"),
    eastward: tr("동쪽 →", "East →", "東 →"),
    zero: tr("되돌리기", "Reset", "戻す"),
    replay: tr("지도에서 보기 ↑", "Show on the map ↑", "地図で見る ↑"),
    barsNote: tr(
      "주민을 누르면 위 지도에서 두 경로를 재생합니다.",
      "Press a resident to play both routes on the map above.",
      "住民を押すと、上の地図で二つの経路を再生します。",
    ),
    exportSweep: tr("분석 CSV", "Analysis as CSV", "分析CSV"),
    rowsNote: tr(
      "누르면 위 지도에서 그 주민의 출근길을 재생합니다. 시간은 왼쪽 → 오른쪽 도시입니다.",
      "Press a resident to play their way to work on the map above. Times are for the left → right city.",
      "押すと、上の地図でその住民の通勤を再生します。時間は左 → 右の街です。",
    ),
    allBanks: tr("전체", "Everyone", "全員"),
    northBank: tr("북쪽 주민", "North bank", "北岸の住民"),
    southBank: tr("남쪽 주민", "South bank", "南岸の住民"),
    byNumber: tr("번호순", "By number", "番号順"),
    soonerFirst: tr("빨라진 순", "Sooner first", "早くなる順"),
    laterFirst: tr("늦어진 순", "Later first", "遅くなる順"),
    model: tr(
      "표는 A>B>C 4명, B>C>A 3명, C>B>A 2명입니다. 시간은 기존 서쪽 다리를 쓸 때와 비교하고, 비용은 가상 단위입니다. 실제 선거나 도시의 자료가 아닙니다.",
      "Four residents rank A>B>C, three B>C>A and two C>B>A. Times are compared with the old bridge in the west, and costs have no real unit. None of this comes from a real election or city.",
      "票はA>B>Cが4人、B>C>Aが3人、C>B>Aが2人です。時間は西にある既存の橋を使う場合と比べ、費用は仮想の単位です。実際の選挙や都市のデータではありません。",
    ),
    save: tr("결과 JSON", "Result as JSON", "結果JSON"),
    csv: tr("통행 CSV", "Trips as CSV", "移動CSV"),
    importNote: tr(
      "도시나 투표 결과를 JSON으로 바꿔 볼 수 있습니다.",
      "A city or an election result can be replaced with a JSON file.",
      "街や投票結果をJSONファイルで差し替えられます。",
    ),
    cityFile: tr("도시", "City", "街"),
    leftFile: tr("왼쪽 도시의 결과", "Result of the left city", "左の街の結果"),
    rightFile: tr(
      "오른쪽 도시의 결과",
      "Result of the right city",
      "右の街の結果",
    ),
  };
  for (const [id, text] of Object.entries(texts)) $(id).textContent = text;
  const folds = {
    roundDetail: tr("투표 결과", "Vote counts", "開票結果"),
    camera: tr("지도 보기 설정", "Map view", "地図の表示"),
    lab: tr(
      "도시와 투표 바꾸기",
      "Change the city and the vote",
      "街と投票を変える",
    ),
    insight: tr(
      "직장을 옮기면 어느 다리가 출근 시간을 가장 많이 줄일까?",
      "Which bridge wins if workplaces move?",
      "職場が移ると、どの橋が有利？",
    ),
    twins: tr(
      "두 도시 나란히 보기",
      "The two cities side by side",
      "二つの街を並べて見る",
    ),
    residents: tr(
      "주민별 통행시간",
      "Trip of each resident",
      "住民ごとの移動時間",
    ),
    data: tr("조건과 자료", "Assumptions and data", "条件とデータ"),
  };
  for (const [id, text] of Object.entries(folds))
    $(id).querySelector("summary").textContent = text;
  const names = {
    scene: tr(
      "한 지도에 겹친 두 출근길",
      "Both commutes on one map",
      "一つの地図に重ねた二つの通勤",
    ),
    person: tr("주민", "Resident", "住民"),
    timeline: tr("지난 시간", "Elapsed time", "経過時間"),
    speed: tr("재생 속도", "Playback speed", "再生速度"),
    minus: tr("축소", "Zoom out", "縮小"),
    plus: tr("확대", "Zoom in", "拡大"),
    left: tr("왼쪽 도시의 다리", "Bridge of the left city", "左の街の橋"),
    right: tr("오른쪽 도시의 다리", "Bridge of the right city", "右の街の橋"),
    fromSite: tr("비교 기준", "Compare from", "比較の基準"),
    toSite: tr("비교 대상", "Compare to", "比較の対象"),
    shift: tr("직장을 옮긴 칸", "Blocks moved", "職場を動かす区画"),
    linePlot: tr(
      "직장 위치에 따른 다리별 단축 시간",
      "Time saved with each bridge, by blocks moved",
      "職場を動かした区画ごとの短縮時間",
    ),
    bank: tr("지역", "Bank", "地域"),
    sort: tr("정렬", "Order", "並べ替え"),
  };
  for (const [id, text] of Object.entries(names))
    $(id).setAttribute("aria-label", text);
  otherPages($("more"));
  const chosen = Math.max(0, mode.selectedIndex);
  mode.replaceChildren(
    ...[
      tr("최다 득표와 결선 투표", "Plurality and runoff", "最多得票と決選投票"),
      tr(
        "같은 비교, B 지지자 한 명이 A로",
        "The same, one B voter moves to A",
        "同じ比較で、B支持の一人がAへ",
      ),
      tr("둘 다 최다 득표", "Plurality in both", "どちらも最多得票"),
      tr("둘 다 결선 투표", "Runoff in both", "どちらも決選投票"),
      ruleName(""),
      ruleName("scenario"),
      tr("한 표 바꿈", "One ballot changed", "一票を変更"),
    ].map((text, i) => {
      const option = new Option(text);
      option.disabled = i > 3;
      return option;
    }),
  );
  mode.selectedIndex = chosen;
}

const narrow = () => stage.clientWidth < 560;
function rebuild() {
  stage.dataset.theme = day ? "light" : "dark";
  $("theme").textContent = day
    ? tr("☾ 야경", "☾ Night", "☾ 夜")
    : tr("☀ 주간", "☀ Day", "☀ 昼");
  for (const key of ["iso", "top", "sunset"])
    $(key).setAttribute("aria-pressed", style === key);
  $("crowd").setAttribute("aria-pressed", all);
  // A narrow screen gets a taller map, so that the streets stay readable.
  const height = style !== "sunset" && narrow() ? 1280 : 920;
  if (scene.height !== height) scene.height = height;
  if (style !== "sunset")
    board = district(city, results, camera, day, height / 2);
}
function selectView(key) {
  style = key;
  if (key === "sunset") all = false;
  camera = {
    angle: key === "top" ? 0 : -14,
    tilt: key === "top" ? 1 : 0.61,
    zoom: narrow() ? 1.25 : 1.05,
  };
  if (city) {
    rebuild();
    draw();
  }
}
for (const key of ["iso", "top", "sunset"])
  $(key).onclick = () => selectView(key);
$("home").onclick = () => selectView("iso");
$("crowd").onclick = () => {
  all = !all;
  if (style === "sunset") selectView("iso");
  else rebuild();
  draw();
};
$("theme").onclick = () => {
  day = !day;
  localStorage.setItem("pcTheme", day ? "light" : "dark");
  rebuild();
  draw();
};
for (const key of ["minus", "plus"])
  $(key).onclick = () => {
    if (style === "sunset") selectView("iso");
    camera.zoom = Math.max(
      0.7,
      Math.min(2.2, camera.zoom + (key === "plus" ? 0.15 : -0.15)),
    );
    rebuild();
    draw();
  };
$("full").hidden = !document.fullscreenEnabled;
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : stage.requestFullscreen();

let drag, frame;
scene.onpointerdown = (e) => {
  if (style === "sunset") return;
  scene.setPointerCapture(e.pointerId);
  drag = [e.clientX, e.clientY, camera.angle, camera.tilt];
};
scene.onlostpointercapture = () => (drag = null);
scene.onpointermove = (e) => {
  if (!drag) return;
  camera.angle = drag[2] + (e.clientX - drag[0]) * 0.28;
  camera.tilt = Math.min(
    1,
    Math.max(0.35, drag[3] + (e.clientY - drag[1]) / 300),
  );
  if (!frame)
    frame = requestAnimationFrame(() => {
      frame = null;
      rebuild();
      draw();
    });
};
$("snapshot").onclick = () => {
  const a = document.createElement("a");
  const exportCanvas = document.createElement("canvas");
  exportCanvas.width = scene.width;
  exportCanvas.height = scene.height + 104;
  const g = exportCanvas.getContext("2d");
  g.drawImage(scene, 0, 0);
  g.fillStyle = "#112442";
  g.fillRect(0, scene.height, 2240, 104);
  g.fillStyle = "white";
  g.font = "bold 34px system-ui";
  g.fillText(
    [
      "Parallel Cities",
      tr("가상 실험", "Simulation", "仮想実験"),
      outcome().replaceAll("**", ""),
    ].join("   ·   "),
    50,
    scene.height + 65,
    2140,
  );
  a.href = exportCanvas.toDataURL();
  a.download = "parallel-cities.png";
  a.click();
};
$("pref").replaceChildren(
  ...["ABC", "ACB", "BAC", "BCA", "CAB", "CBA"].map(
    (v) => new Option([...v].join(" › "), v),
  ),
);
const roads = ["north", "south", "cross"];
function refreshLab() {
  const id = person.selectedIndex + 1;
  $("prefLabel").textContent = tr(
    `주민 ${id}의 선호`,
    `Choices of resident ${id}`,
    `住民${id}の希望`,
  );
  $("pref").value = city.residents[person.selectedIndex][0];
  $("budget").value = city.budget;
  $("demand").value = "";
  const names = {
    north: tr("북쪽 도로", "North road", "北側の道路"),
    south: tr("남쪽 도로", "South road", "南側の道路"),
    cross: tr("다리 건너기", "Crossing a bridge", "橋を渡る"),
  };
  for (const key of roads) {
    const el = $(key);
    el.min = Math.min(1, city.roads[key]);
    el.max = Math.max(key === "cross" ? 15 : 10, city.roads[key]);
    el.step = Number.isInteger(city.roads[key]) ? "1" : "any";
    el.value = city.roads[key];
    el.oninput = () => {
      $(key + "Label").textContent =
        names[key] + " · " + minutes(+(+el.value).toFixed(1));
    };
    el.oninput();
  }
  $("choices").replaceChildren(
    ...[..."ABC"].map((winner) => {
      const b = element("button", "");
      b.disabled = city.cost[winner] > city.budget;
      const r = b.disabled
        ? null
        : simulate(city, { rule: "scenario", winner, rounds: [] });
      const saved =
        r && +(r.districts.N.saved + r.districts.S.saved).toFixed(1);
      b.append(
        element("b", winner),
        element(
          "strong",
          r
            ? tr(
                "−" + minutes(saved),
                "−" + minutes(saved),
                "−" + minutes(saved),
              )
            : tr("예산 초과", "Over budget", "予算超過"),
        ),
        element("span", tr("공사비 ", "Cost ", "工事費 ") + city.cost[winner]),
      );
      b.setAttribute("aria-label", b.textContent);
      b.setAttribute("aria-pressed", winner === results[1].election.winner);
      b.onclick = () => {
        const original = base;
        setup(city, 5, [
          results[0].election,
          { rule: "scenario", winner, rounds: [] },
        ]);
        base = original;
        $("choices").children["ABC".indexOf(winner)].focus({
          preventScroll: true,
        });
      };
      return b;
    }),
  );
}
$("update").onclick = () => {
  const c = structuredClone(city);
  for (const k of roads) c.roads[k] = Number($(k).value);
  c.budget = Number($("budget").value);
  c.residents[person.selectedIndex][0] = $("pref").value;
  if ($("demand").value)
    for (const row of c.residents)
      row[3] = ($("demand").value === "east" ? Math.max : Math.min)(...c.shops);
  try {
    // The outcome stays beside the button that asked for it.
    setup(c, 0);
  } catch {
    say(
      tr(
        "당선된 다리를 지을 수 있는 예산을 넣으세요.",
        "Enter a budget that covers the winning bridge.",
        "当選した橋を建てられる予算を入力してください。",
      ),
    );
  }
};
$("restore").onclick = () => setup(defaults, 0);
$("pin").onclick = () => {
  try {
    localStorage.setItem(
      "pcRun",
      JSON.stringify({
        city,
        votes: results.map((r) => r.election),
        resident: person.selectedIndex,
        time: t,
      }),
    );
    say(
      tr(
        "이 브라우저에 저장했습니다. 한 건만 남습니다.",
        "Saved in this browser. Only the last one is kept.",
        "このブラウザーに保存しました。残るのは一件だけです。",
      ),
    );
  } catch {
    say(
      tr(
        "브라우저의 저장 공간을 쓸 수 없습니다.",
        "The browser does not allow saving.",
        "ブラウザーに保存できません。",
      ),
    );
  }
};
$("recall").onclick = () => {
  try {
    const saved = JSON.parse(localStorage.getItem("pcRun"));
    setup(saved.city, 4, saved.votes);
    person.selectedIndex = saved.resident;
    restart();
    window.seek(saved.time);
  } catch {
    say(
      tr(
        "저장한 실험이 없습니다.",
        "Nothing has been saved yet.",
        "保存した実験はありません。",
      ),
    );
  }
};

function fillPeople(count) {
  const old = person.selectedIndex;
  person.replaceChildren(
    ...Array.from(
      { length: count },
      (_, i) => new Option(tr("주민 ", "Resident ", "住民 ") + (i + 1), i + 1),
    ),
  );
  person.selectedIndex = old >= 0 && old < count ? old : 0;
}
function fillSites() {
  for (const [k, i] of [
    ["left", 0],
    ["right", 1],
  ]) {
    $(k).replaceChildren(
      ...[..."ABC"].map((x) => {
        const option = new Option(bridge(x) + " · " + city.cost[x], x);
        option.disabled = city.cost[x] > city.budget;
        return option;
      }),
    );
    $(k).value = results[i].election.winner;
  }
}
/** Play a bridge comparison after all workplaces moved along the river. */
function preview(d, a, b, index = person.selectedIndex) {
  const original = base;
  person.selectedIndex = index;
  setup(
    d.input,
    5,
    [a, b].map((winner) => ({ winner, rule: "scenario", rounds: [] })),
    true,
  );
  base = original;
  shifted = d.offset;
  explain();
  watch();
}
/** Bring the sentence and the map into view for a trip picked further down. */
function watch() {
  $("play").focus({ preventScroll: true });
  $("question").scrollIntoView();
}
function setup(
  input = base,
  idx = mode.selectedIndex,
  external,
  previewing = false,
) {
  const c = structuredClone(input);
  if (idx === 6) c.residents.find((x) => x[0] === "CBA")[0] = "CAB";
  if (idx === 1) {
    const b = c.residents.find((x) => x[0] === "BCA");
    if (!b) throw Error();
    b[0] = "ABC";
  }
  const votes = external || [
    vote(c, idx === 3 ? "runoff" : "plurality"),
    vote(c, idx === 2 ? "plurality" : "runoff"),
  ];
  const next = votes.map((e) => simulate(c, e));
  base = input;
  city = c;
  results = next;
  shifted = null;
  background = terrain(c);
  layer = panorama(c, next);
  rebuild();
  analysis = compare(next);
  mode.selectedIndex = idx;
  fillPeople(c.residents.length);
  fillSites();
  if (!previewing) explore(c, preview);
  restart();
}
/** The sentence, its reason and the two counts. */
function explain() {
  write($("answer"), outcome());
  const idx = mode.selectedIndex;
  const standard =
    base.residents.map((x) => x[0]).join() ===
      "ABC,ABC,ABC,ABC,BCA,BCA,BCA,CBA,CBA" &&
    base.cost.A <= base.budget &&
    base.cost.B <= base.budget &&
    [0, 6].includes(idx);
  voted = standard;
  $("flip").textContent = !standard
    ? tr("처음 투표로 돌아가기", "Back to the first vote", "最初の投票に戻す")
    : idx === 6
      ? tr("원래 표로 되돌리기", "Undo the change", "元の票に戻す")
      : tr(
          "8번 주민의 2순위를 B에서 A로 바꾸기",
          "What if one second choice changes?",
          "第2希望を一つ変えたら？",
        );
  const { rows, delta, extraCost } = analysis,
    total = minutes(Math.abs(round(delta))),
    sum = tr(
      `${rows.length}명 합계: ${delta ? total + (delta < 0 ? " 단축" : " 증가") : "같은 시간"}, 공사비 ${signed(extraCost)}`,
      `All ${rows.length} together: ${delta ? total + (delta < 0 ? " saved" : " lost") : "the same time"}, cost ${signed(extraCost)}`,
      `${rows.length}人の合計: ${delta ? total + (delta < 0 ? "短縮" : "増加") : "同じ時間"}、工事費${signed(extraCost)}`,
    );
  $("why").textContent = standard
    ? idx === 6
      ? tr(
          "8번 주민이 2순위로 A를 고르면 C의 두 표가 A와 B에 한 표씩 돌아갑니다. 결선에서도 A가 5표로 이깁니다.",
          "With A as resident 8's second choice the two C votes split, and A wins the runoff 5 to 4.",
          "住民8の第2希望がAになるとCの二票が分かれ、決選もAが5票で勝ちます。",
        )
      : tr(
          "C를 고른 두 명의 다음 선택이 B라서 결선은 B가 5표로 이깁니다.",
          "The two C voters prefer B next, so B wins the runoff 5 to 4.",
          "Cを選んだ二人の次の希望がBなので、決選はBが5票で勝ちます。",
        )
    : shifted === null
      ? sum
      : `${tr("직장 위치", "Workplaces", "職場の位置")}: ${place(shifted)} · ${sum}`;
}
/** Everything that names a resident, a rule or a bridge. */
function report() {
  refreshLab();
  explain();
  say(outcome().replaceAll("**", ""));
  const trips = results.map((a) => a.trips[person.selectedIndex]);
  const arrivals = trips.map((trip) => trip.minutes);
  const first = Math.min(...arrivals);
  const last = Math.max(...arrivals);
  const gap = round(last - first);
  const jump = $("firstArrival");
  jump.textContent = gap
    ? tr("첫 도착 시점 보기", "See the first arrival", "先着時点を見る") +
      " · " + tr(minutes(gap) + " 차이", minutes(gap) + " apart", minutes(gap) + "差")
    : tr("동시 도착 보기", "See both arrive", "同時到着を見る");
  const finish = $("lastArrival");
  finish.hidden = first === last;
  finish.textContent = tr("모두 도착", "Both arrived", "両方到着") + " · " + elapsedTime(last);
  finish.setAttribute("aria-label", tr("두 경로 모두 도착한 시점 보기", "Jump to both arrivals", "両方が到着した時点を見る") + " " + elapsedTime(last));
  function compareAt(time) {
    window.seek(time);
    if (scene.getBoundingClientRect().top < 0)
      scene.scrollIntoView({ block: "start" });
  }
  jump.onclick = () => compareAt(first);
  finish.onclick = () => compareAt(last);
  for (const [id, offset] of [["minuteBack", -1], ["minuteNext", 1]]) {
    const button = $(id);
    button.textContent = (offset < 0 ? "−1" : "+1") + tr("분", " min", "分");
    button.setAttribute("aria-label", offset < 0
      ? tr("1분 전으로", "Back one minute", "1分戻す")
      : tr("1분 후로", "Forward one minute", "1分進む"));
    button.onclick = () => stepMinute(offset);
  }
  bar.title = tr(
    "방향키로 1분, Page Up·Down으로 5분씩 이동합니다.",
    "Use the arrow keys to move one minute or Page Up and Page Down to move five.",
    "矢印キーで1分、Page Up・Downで5分ずつ移動します。",
  );
  bar.setAttribute("aria-description", bar.title);
  bar.setAttribute("aria-label", tr("경과 시간 (분:초)", "Elapsed time (min:sec)", "経過時間（分:秒）"));
  document.querySelectorAll("#race > div").forEach((cell, i) => {
    const { rule, winner, rounds } = results[i].election,
      trip = trips[i];
    const votes = element("p", "", "rounds");
    votes.append(
      ...rounds.map((list) => {
        const line = element("span", counts(list));
        line.style.display = "block";
        return line;
      }),
    );
    if (!rounds.length)
      votes.textContent = tr("투표 없음", "No vote", "投票なし");
    const name = `${ruleName(rule)} → ${trip.via ? bridge(winner) : tr("기존 다리", "old bridge", "既存の橋")}`;
    const progress = element("progress", "");
    progress.setAttribute("aria-label", name);
    const axis = element("div", "", "travelAxis");
    axis.style.setProperty("--duration", (100 * trip.minutes) / end + "%");
    axis.append(progress, element("i", "", "marker"));
    const time = element("div", "", "travelTime");
    time.append(element("strong", minutes(round(trip.minutes))), element("span", "", "remaining"));
    cell.replaceChildren(element("h2", name), time, axis);
    document.querySelectorAll("#roundDetail .tally > div")[i].replaceChildren(element("h3", name), votes);
  });
  const { rows, delta, average, faster, slower, unchanged, extraCost } =
    analysis;
  const trip = rows[person.selectedIndex];
  $("stats").replaceChildren(
    ...[
      [
        tr("주민 ", "Resident ", "住民 ") + trip.id,
        minutes(signed(trip.delta)),
      ],
      [tr("주민 모두", "Everyone", "住民全員"), minutes(signed(delta))],
      [tr("1인당 평균", "Mean", "一人平均"), minutes(signed(average))],
      [tr("공사비", "Cost", "工事費"), signed(extraCost)],
    ].map(([title, value]) => {
      const row = element("div", "");
      row.append(element("dt", title), element("dd", value));
      return row;
    }),
  );
  $("counts").textContent = tr(
    `왼쪽보다 오른쪽 도시에서 ${faster}명은 빨라지고 ${slower}명은 늦어집니다. ${unchanged}명은 같습니다.`,
    `In the right city ${faster} arrive sooner and ${slower} later than in the left one. ${unchanged} stay the same.`,
    `右の街では、左の街より${faster}人が早く、${slower}人が遅く着きます。${unchanged}人は同じです。`,
  );
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.delta)));
  const filtered = rows.filter(
    (r) => !$("bank").value || r.bank === $("bank").value,
  );
  if ($("sort").value)
    filtered.sort((a, b) => (a.delta - b.delta) * Number($("sort").value));
  $("rows").replaceChildren(
    ...filtered.map((r) => {
      const button = element("button", "");
      button.setAttribute("aria-pressed", r.id === trip.id);
      const track = element("i", ""),
        fill = element("b", "", r.delta < 0 ? "sooner" : "");
      fill.style.width = (49 * Math.abs(r.delta)) / max + "%";
      fill.style[r.delta < 0 ? "right" : "left"] = "50%";
      track.append(fill);
      button.append(
        element(
          "span",
          `#${r.id} · ${r.bank === "N" ? tr("북", "N", "北") : tr("남", "S", "南")}`,
        ),
        element("span", `${round(r.left)} → ${round(r.right)}`),
        track,
        element("span", minutes(signed(r.delta))),
      );
      button.onclick = () => {
        person.selectedIndex = r.id - 1;
        restart();
        watch();
      };
      return button;
    }),
  );
}
function restart() {
  end = Math.max(...results.map((a) => a.trips[person.selectedIndex].minutes));
  bar.max = end;
  report();
  t = 0;
  running = !reduced;
  if (reduced) t = end;
  draw();
}
const ink = "#101e32",
  white = "#f4f8ff",
  gray = "#adc1db";
/** One city as a plan, with the commute of the chosen resident. */
function card(canvas, a, i, time) {
  if (!canvas.clientWidth) return;
  const g = canvas.getContext("2d"),
    color = day ? (i ? "#0051d8" : "#cb4007") : i ? "#61efd0" : "#ffb16e",
    // Letters keep at least 12.5 pixels when the canvas is drawn small.
    least = (12.5 * 520) / canvas.clientWidth;
  g.setTransform(2, 0, 0, 2, 0, 0);
  function box(x, y, w, h, c, r = 0) {
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  }
  function txt(s, x, y, n, c = white, b = 650, width = 500) {
    g.fillStyle =
      day && (y < 110 || y > 360)
        ? c === white
          ? "#132944"
          : c === gray
            ? "#52667b"
            : c
        : c;
    g.font = b + " " + Math.max(n, least) + "px system-ui";
    g.fillText(s, x, y, width);
  }
  const { winner: w, rule, rounds } = a.election,
    u = a.trips[person.selectedIndex],
    X = (n) => 35 + n * 50;
  box(0, 0, 520, 450, day ? "#fff" : ink);
  txt(ruleName(rule), 22, 34, 20);
  txt(bridge(w), 22, 66, 24, color);
  g.textAlign = "right";
  txt(minutes(round(u.minutes)), 498, 62, 38, color);
  g.textAlign = "left";
  txt(
    rounds.length
      ? rounds.map(counts).join(" → ")
      : tr("투표 없음", "No vote", "投票なし"),
    22,
    97,
    16,
    gray,
    500,
    476,
  );
  g.drawImage(background, 0, 110, 520, 250);
  for (const k of ["old", "A", "B", "C"]) {
    const x = X(k === "old" ? 0 : city.sites[k]);
    const active = k === w;
    if (active || k === "old") {
      box(x - 10, 168, 20, 133, "#081527aa");
      box(x - 8, 166, 16, 137, active ? color : gray);
      box(x - 6, 166, 12, 137, ink);
      for (let y of [191, 270]) {
        box(x - 12, y, 24, 5, white, 1);
        for (let j of [-1, 1]) box(x + j * 10 - 2, y - 9, 4, 14, gray, 1);
      }
    } else {
      for (let y = 200; y < 270; y += 8) box(x - 1, y, 2, 4, "#a4d6f9aa");
    }
    if (k !== "old") {
      const a = x + (active ? (x > 460 ? -34 : 34) : 0);
      box(a - 15, 219, 30, 30, active ? color : ink, 15);
      g.textAlign = "center";
      txt(k, a, 241, 17, active ? (day ? white : ink) : gray);
      g.textAlign = "left";
    }
  }
  let y = u.bank === "N" ? 158 : 311,
    z = 469 - y;
  const pts = [
    [X(u.home), y],
    [X(u.via), y],
    [X(u.via), z],
    [X(u.work), z],
  ];
  const durations = [
    Math.abs(u.home - u.via) *
      (y === 158 ? city.roads.north : city.roads.south),
    city.roads.cross,
    Math.abs(u.work - u.via) *
      (z === 158 ? city.roads.north : city.roads.south),
  ];
  let pos = pts[0],
    left = time;
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(...pos);
  durations.forEach((d, j) => {
    let p = pts[j],
      q = pts[j + 1];
    g.lineTo(...q);
    if (left >= 0)
      pos = q.map(
        (v, k) => p[k] + (v - p[k]) * (d ? Math.min(1, left / d) : 1),
      );
    left -= d;
  });
  for (let [width, c] of [
    [10, ink],
    [5, color],
  ]) {
    g.lineWidth = width;
    g.strokeStyle = c;
    g.stroke();
  }
  g.save();
  g.shadowColor = color;
  g.shadowBlur = 15;
  g.beginPath();
  g.moveTo(...pts[0]);
  let remaining = time;
  durations.forEach((d, j) => {
    if (remaining >= 0) g.lineTo(...(remaining >= d ? pts[j + 1] : pos));
    remaining -= d;
  });
  g.strokeStyle = white;
  g.lineWidth = 2;
  g.stroke();
  g.restore();
  box(0, 357, 520 * Math.min(1, time / u.minutes), 3, color);
  g.textAlign = "center";
  for (let [x, h, s] of [
    [...pts[0], tr("집", "Home", "家")],
    [...pts[3], tr("직장", "Work", "職場")],
  ]) {
    g.font = "650 " + Math.max(14, least) + "px system-ui";
    const width = g.measureText(s).width + 16,
      at = Math.max(width / 2, Math.min(520 - width / 2, x));
    box(at - width / 2, h === 158 ? 114 : 323, width, 30, ink, 6);
    txt(s, at, h === 158 ? 135 : 344, 14);
    box(x - 6, h - 6, 12, 12, color, 3);
  }
  g.textAlign = "left";
  box(pos[0] - 16, pos[1] - 16, 32, 32, color + "55", 16);
  box(pos[0] - 11, pos[1] - 11, 22, 22, ink, 11);
  box(pos[0] - 7, pos[1] - 7, 14, 14, white, 7);
  txt(
    time >= u.minutes
      ? tr("도착", "Arrived", "到着")
      : tr("이동 중", "On the way", "移動中"),
    22,
    394,
    18,
    color,
  );
  g.textAlign = "right";
  txt(
    `${tr("공사비", "Cost", "工事費")} ${a.spent} / ${city.budget}`,
    498,
    394,
    17,
  );
  g.textAlign = "left";
  txt(
    `${tr("줄인 시간", "Time saved", "短縮時間")} · ${tr("북쪽", "North", "北側")} ${minutes(round(a.districts.N.saved))} · ${tr("남쪽", "South", "南側")} ${minutes(round(a.districts.S.saved))}`,
    22,
    429,
    16,
    gray,
    500,
    476,
  );
  canvas.setAttribute(
    "aria-label",
    `${ruleName(rule)}, ${bridge(w)}, ${minutes(round(u.minutes))}`,
  );
}
function draw() {
  if (style === "sunset")
    trace(scene, layer, city, results, person.selectedIndex, t);
  else journey(scene, board, city, results, person.selectedIndex, t, day, all);
  $("race").style.setProperty("--elapsed", (100 * Math.min(1, t / end)) + "%");
  document.querySelectorAll("#race > div").forEach((cell, i) => {
    const m = results[i].trips[person.selectedIndex].minutes,
      left = elapsedTime(Math.max(1 / 60, m - t));
    cell.classList.toggle("arrived", t >= m);
    cell.querySelector("strong + span").textContent =
      t >= m
        ? tr("도착 ✓", "arrived ✓", "到着 ✓")
        : tr(left + " 남음", left + " left", "残り" + left);
    const progress = cell.querySelector("progress");
    progress.max = m;
    progress.value = Math.min(m, t);
  });
  if ($("twins").open) maps.forEach((m, i) => card(m, results[i], i, t));
  bar.value = t;
  const elapsed = tr("경과 ", "Elapsed ", "経過 ") + elapsedTime(t);
  $("clock").value = elapsed;
  bar.setAttribute("aria-valuetext", elapsed + " / " + elapsedTime(end));
  $("play").textContent = running
    ? tr("Ⅱ 정지", "Ⅱ Pause", "Ⅱ 停止")
    : t >= end
      ? tr("↻ 다시", "↻ Again", "↻ 再生")
      : tr("▶ 재생", "▶ Play", "▶ 再生");
}
$("bank").onchange = $("sort").onchange = report;
$("apply").onclick = () => {
  const original = base;
  setup(
    city,
    5,
    ["left", "right"].map((k) => ({
      rule: "scenario",
      winner: $(k).value,
      rounds: [],
    })),
  );
  base = original;
};
function download(name, content) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content]));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$("csv").onclick = () =>
  download(
    "trips.csv",
    "id,bank,left_min,right_min,delta_min\n" +
      analysis.rows.map((r) => Object.values(r).join(",")).join("\n"),
  );
$("save").onclick = () =>
  download(
    "comparison.json",
    JSON.stringify({ city, results, analysis }, null, 2),
  );
words();
selectView("iso");
setup(base, 0);
$("flip").onclick = () =>
  voted
    ? setup(base, mode.selectedIndex === 6 ? 0 : 6)
    : setup(structuredClone(defaults), 0);
$("focus").onclick = () =>
  window.seek(
    Math.min(...results.map((a) => a.trips[person.selectedIndex].minutes)),
  );
person.onchange = restart;
mode.onchange = () => {
  try {
    setup();
  } catch {
    setup(base, 0);
    say(
      tr(
        "이 도시에는 B>C>A를 고른 주민이 없어 비교할 수 없습니다.",
        "No resident of this city ranks B>C>A, so there is nothing to compare.",
        "この街にはB>C>Aを選んだ住民がいないため、比べられません。",
      ),
    );
  }
};
$("reset").onclick = () => {
  t = 0;
  running = !reduced;
  draw();
};
$("play").onclick = () => {
  if (t >= end) t = 0;
  running = !running;
  draw();
};
// Keep pointer scrubbing continuous while making keyboard steps useful in minutes.
function stepMinute(amount) {
  window.seek(Math.max(0, Math.min(end, t + amount)));
}
bar.onkeydown = (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const steps = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: 5, PageDown: -5 };
  if (!Object.hasOwn(steps, event.key)) return;
  event.preventDefault();
  stepMinute(steps[event.key]);
};
bar.oninput = () => {
  running = false;
  t = +bar.value;
  draw();
};
document.querySelectorAll("[type=file]").forEach(
  (el, i) =>
    (el.onchange = async () => {
      try {
        const data = JSON.parse(await el.files[0].text());
        if (!i) setup(data, 0);
        else {
          const votes = results.map((a) => a.election);
          votes[i - 1] = data;
          const original = base;
          setup(city, 4, votes);
          base = original;
        }
        $("fileNote").textContent = outcome().replaceAll("**", "");
      } catch {
        $("fileNote").textContent = tr(
          "이 파일로는 비교할 수 없습니다. JSON 형식과 예산을 확인하세요.",
          "This file cannot be compared. Check the JSON and the budget.",
          "このファイルでは比べられません。JSONの形式と予算を確認してください。",
        );
      }
      el.value = "";
    }),
);
$("twins").ontoggle = draw;
$("insight").ontoggle = refresh;
/** Links such as #insight open the part they name. */
function unfold() {
  const part = document
    .getElementById(location.hash.slice(1))
    ?.closest("main > details");
  if (!part) return;
  part.open = true;
  part.scrollIntoView();
}
window.onhashchange = unfold;
unfold();
languageMenu($("language"), () => {
  words();
  fillPeople(city.residents.length);
  fillSites();
  refresh();
  rebuild();
  report();
  draw();
});
let width = innerWidth;
window.onresize = () => {
  if (width === innerWidth) return;
  width = innerWidth;
  rebuild();
  draw();
  refresh();
};
let last = performance.now();
function tick(now) {
  if (running) {
    t = Math.min(end, t + ((now - last) * Number($("speed").value)) / 500);
    if (t >= end) running = false;
    draw();
  }
  last = now;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
window.seek = (v) => {
  running = false;
  t = v;
  draw();
};
