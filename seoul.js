import { skyline } from "./skyline.js";
import { readJamsil, example } from "./open-city.js";
import { experiment } from "./han-model.js";
import {
  arrive,
  head,
  hold,
  lang,
  languageMenu,
  load,
  number,
  otherPages,
  room,
  siteLinks,
  touch,
  tr,
  write,
} from "./site.js";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);
const cams = [...document.querySelectorAll("[data-cam]")];
const menus = [...document.querySelectorAll("#routes select")];
const roads = ["A", "B", "C", "base"];
const road = (key) =>
  key === "base"
    ? tr("기존 도로", "Existing roads", "今の道路")
    : tr(key + "\u00a0가상교", "Bridge\u00a0" + key, "橋" + key);
/** Metres on the way as minutes, at the chosen speed. */
const minutes = (m) => {
  const text = number((m * 0.06) / Number($("speed").value), 1);
  return tr(text + "분", text + "\u00a0min", text + "分");
};
const km = (m) => number(m / 1000, 2) + "\u00a0km";
const variants = {
  original: ["기본", "Original", "元の建物"],
  half: ["합성 50%", "Synthetic 50%", "合成50%"],
  double: ["합성 200%", "Synthetic 200%", "合成200%"],
  local: ["로컬", "Your file", "自分のファイル"],
};
let night = matchMedia("(prefers-color-scheme: dark)").matches,
  running = !reducedMotion,
  distance = 0,
  end = 0,
  flying = null,
  split = false,
  visible = true,
  manual = false,
  keys = ["A", "B"],
  // The error of a file that could not be read, in three languages.
  fault = null,
  exp;

/** Every text that does not depend on the trip, the moment or the buildings. */
function words() {
  const texts = {
    question: tr(
      "한강에 새 다리 하나, 어디가 더 빠를까?",
      "One new Han River bridge: which site is faster?",
      "漢江に橋を一本。どこが速い？",
    ),
    lede: tr(
      "실제 지도 위의 가상 통행입니다. 두 도시에는 새 다리가 하나씩만 있습니다.",
      "Synthetic trips on a real map. Each city gets only one new bridge.",
      "実際の地図の上の仮想の移動です。二つの街に新しい橋は一本ずつです。",
    ),
    personLabel: tr("가상 통행", "Synthetic trip", "仮想の移動"),
    speedLabel: tr("속도", "Speed", "速度"),
    original: tr(...variants.original),
    hint: touch
      ? tr(
          "두 손가락으로 지도를 움직입니다.",
          "Move the map with two fingers.",
          "二本の指で地図を動かします。",
        )
      : tr(
          "끌면 돌고, 오른쪽 버튼으로 끌면 옮겨집니다.",
          "Drag to turn. Drag with the right button to move.",
          "ドラッグで回転、右ボタンのドラッグで移動します。",
        ),
    loading: tr(
      "서울의 도로와 건물을 그리는 중…",
      "Drawing the roads and buildings of Seoul…",
      "ソウルの道路と建物を描いています…",
    ),
    arrival: tr("첫 도착", "First arrival", "先に到着"),
    reset: tr("처음부터", "From the start", "最初から"),
    vote: tr("투표로 뽑힌 다리", "Voted bridges", "投票で選ばれた橋"),
    buildings: tr(
      "잠실 건물 비교",
      "Compare the buildings of Jamsil",
      "蚕室の建物を比べる",
    ),
    half: tr("높이 절반", "Half the height", "高さ半分"),
    double: tr("높이 두 배", "Twice the height", "高さ二倍"),
    accent: tr("건물 강조", "Highlight", "建物を強調"),
    flightCity: tr(
      "▶ 이 도시에서 비행",
      "▶ Fly over this city",
      "▶ この街を飛ぶ",
    ),
    importCity: tr("파일 열기", "Open a file", "ファイルを開く"),
    sampleCity: tr("예제 파일 받기", "Get an example file", "見本ファイル"),
    restoreCity: tr("처음 건물로", "Original buildings", "元の建物に戻す"),
    layerNote: tr(
      "처음 건물은 OpenStreetMap 자료입니다. 사용 권한이 있는 Open City 잠실 파일(sel.json)로 바꿀 수 있습니다. 건물을 바꿔도 위의 길과 시간은 그대로입니다. 파일은 이 브라우저에서만 읽고, 새로고침하면 사라집니다.",
      "The original buildings come from OpenStreetMap. You can replace them with an Open City file of Jamsil (sel.json) that you may use. Other buildings leave the routes and times above as they are. The file is read only in this browser and is gone after a reload.",
      "元の建物はOpenStreetMapのデータです。使用権のあるOpen Cityの蚕室ファイル(sel.json)に替えられます。建物を替えても上の経路と時間は変わりません。ファイルはこのブラウザーの中だけで読み、再読み込みすると消えます。",
    ),
    demandTitle: tr(
      "건물 크기에 따라 출근 차량 수도 달라진다면?",
      "What if bigger buildings brought more cars?",
      "建物の規模に合わせて通勤の車も変わるなら？",
    ),
    demandNote: tr(
      "가상 실험입니다. 건물의 바닥 면적 × 높이에 따라, 잠실 타워 반경 600 m에 도착하는 차만 최대 두 배까지 바꿉니다. 실제 인구나 교통을 예측하지 않습니다.",
      "An experiment, not a forecast. Floor area × height of the buildings scales only the cars that arrive within 600 m of the Jamsil tower, up to twice as many.",
      "仮想実験です。建物の底面積×高さに合わせて、蚕室タワーから半径600 mに着く車だけを最大二倍まで変えます。実際の人口や交通の予測ではありません。",
    ),
    responseLabel: tr(
      "건물 변화가 차에 미치는 정도",
      "How much of the change reaches the cars",
      "建物の変化を車に反映する割合",
    ),
    closureLabel: tr(
      "두 도시 모두 잠실대교 닫기",
      "Close Jamsil Bridge in both cities",
      "両方の街で蚕室大橋を閉じる",
    ),
    colRoad: tr("처음 → 바꾼 건물", "Original → changed", "元 → 変更後"),
    colCars: tr("차", "Cars", "車"),
    colWait: tr("평균 대기", "Mean wait", "平均の待ち時間"),
    saveDemand: tr("결과 JSON", "Result as JSON", "結果のJSON"),
    sum: tr(
      "통행 아홉 건을 모두 더하면",
      "All nine trips together",
      "九件の移動を合わせると",
    ),
    sumNote: tr(
      "기존 도로를 이용할 때보다 얼마나 짧아지는지 보여 줍니다. 다리를 누르면 두 번째 경로가 그 다리를 지납니다.",
      "Distance saved against the existing roads. Press one to use it for the second route.",
      "今の道路より短くなる距離です。押すと二つ目の経路がその橋に変わります。",
    ),
    method: tr("조건과 한계", "Assumptions and limits", "条件と限界"),
    model: tr(
      "처음의 두 다리는 가상 시민 9명의 투표로 뽑혔습니다. 선호 순위는 ABC 4명, BCA 3명, CBA 2명입니다. 최다 득표는 A가 4표로, 결선 투표는 B가 5표로 이깁니다. 집과 직장은 도로 위의 가상 지점입니다. 일정한 속도로 양방향 최단 거리를 갑니다.",
      "The two bridges shown first come from a vote of nine synthetic residents: ABC four times, BCA three times, CBA twice. A wins the plurality with 4 votes and B the runoff with 5. Homes and workplaces are made-up points on the road map. Trips take the shortest way at a steady speed, in either direction of a road.",
      "最初の二つの橋は、仮想の市民9人の投票で選ばれました。希望順はABCが4人、BCAが3人、CBAが2人です。最多得票ではAが4票、決選投票ではBが5票で勝ちます。家と職場は道路上の仮想の地点です。一定の速度で、双方向に通れる最短距離を進みます。",
    ),
    limits: tr(
      "신호, 혼잡, 일방통행, 차로, 진입 제한, 공사 가능성은 넣지 않았고 길은 지도 범위 안에서만 찾습니다. 건물 높이에는 층수로 환산한 값과 추정값이 있습니다. 땅은 평평하게 그렸고 강, 건물, 도로 일부가 빠질 수 있습니다. 길 안내나 다리 건설 제안으로 쓸 수 없습니다.",
      "Signals, congestion, one-way streets, lanes, access limits and whether a bridge could be built are left out, and routes stay inside the map. Some building heights are converted from floors or estimated. The ground is flat, and parts of the river, buildings and roads may be missing. Not for navigation or as a proposal to build.",
      "信号、混雑、一方通行、車線、進入の制限、工事ができるかは含まず、経路は地図の範囲内だけで探します。建物の高さには階数から換算した値と推定値があります。地面は平らに描き、川、建物、道路の一部が欠けていることがあります。道案内や橋の建設の提案には使えません。",
    ),
    export: tr("분석 JSON", "Analysis as JSON", "分析のJSON"),
    closeCity: tr("비교로 돌아가기", "Back to the comparison", "比較に戻る"),
  };
  for (const [id, text] of Object.entries(texts))
    if ($(id)) $(id).textContent = text;
  head(
    tr("한강 3D", "Han River in 3D", "漢江3D"),
    texts.question + " " + texts.lede,
  );
  siteLinks($("pages"));
  const names = {
    time: tr("지난 시간", "Elapsed time", "経過時間"),
    cut: tr(
      "처음 건물과 바꾼 건물의 경계",
      "Border between original and changed buildings",
      "元の建物と変えた建物の境界",
    ),
    cityFile: tr("잠실 파일", "Jamsil file", "蚕室のファイル"),
  };
  for (const [id, text] of Object.entries(names))
    $(id).setAttribute("aria-label", text);
  $("cityFrame").title = tr(
    "바꾼 건물로 보는 한강 비행",
    "Flight over the Han River with these buildings",
    "変えた建物で見る漢江の飛行",
  );
  const seen = {
    river: tr("한강 전경", "Whole river", "漢江の全景"),
    tower: tr("잠실 타워", "Jamsil tower", "蚕室タワー"),
    plan: tr("위에서 보기", "From above", "真上から"),
    trip: tr("두 길 확대", "Both routes", "二つの経路"),
  };
  for (const cam of cams) cam.textContent = seen[cam.dataset.cam];
  const chosen = Math.max(0, $("person").selectedIndex);
  $("person").replaceChildren(
    ...Array.from(
      { length: 9 },
      (_, i) => new Option(tr("통행 ", "Trip ", "移動 ") + (i + 1)),
    ),
  );
  $("person").selectedIndex = chosen;
  menus.forEach((menu, i) => {
    menu.replaceChildren(...roads.map((key) => new Option(road(key), key)));
    menu.value = keys[i];
    menu.setAttribute(
      "aria-label",
      i
        ? tr("두 번째 길", "Second route", "二つ目の経路")
        : tr("첫 번째 길", "First route", "一つ目の経路"),
    );
  });
  $("visible").textContent = visible
    ? tr("건물 숨기기", "Hide them", "建物を隠す")
    : tr("건물 보이기", "Show them", "建物を表示");
  $("split").textContent = split
    ? tr("겹쳐 보기", "Overlay", "重ねて見る")
    : tr("두 도시 나란히", "Side by side", "並べて見る");
  $("layerError").textContent = fault ? tr(...fault) : "";
  otherPages($("more"));
  playLabel();
  filmLabel();
  themeLabel();
}
const themeLabel = () =>
  ($("theme").textContent = night
    ? tr("☀ 주간", "☀ Day", "☀ 昼")
    : tr("☾ 야경", "☾ Night", "☾ 夜"));
const pause = () => tr("Ⅱ 정지", "Ⅱ Pause", "Ⅱ 停止");
const playLabel = () =>
  ($("play").textContent = running || flying !== null
    ? pause()
    : distance >= end && end
      ? tr("↻ 다시", "↻ Again", "↻ 再生")
      : tr("▶ 재생", "▶ Play", "▶ 再生"));
const filmLabel = () =>
  ($("film").textContent =
    flying === null ? tr("▶ 비행", "▶ Fly", "▶ 飛行") : pause());

/** Which of the two routes is shorter, and what that means in minutes. */
function sentence([p, q], [a, b], base) {
  if (Math.abs(a - b) < 0.01)
    return tr(
      `두 길의 거리가 같습니다. **${minutes(a)}** 걸립니다.`,
      `Both routes are equally long: **${minutes(a)}**.`,
      `二つの経路の距離は同じで、**${minutes(a)}**かかります。`,
    );
  const [near, far] = a < b ? [p, q] : [q, p],
    [short, long] = [minutes(Math.min(a, b)), minutes(Math.max(a, b))],
    gap = number(Math.round(Math.abs(a - b))) + "\u00a0m",
    today = near === "base" || far === "base" ? "" : minutes(base);
  return tr(
    `**${road(near)}**로 가면 **${gap}** 짧습니다. ${short} 걸리고, ${road(far)}로는 ${long}${today && `, 기존 도로로는 ${today}`}입니다.`,
    `**${road(near)}**: **${gap}** shorter. It takes ${short}, ${road(far)} ${long}${today && `, the existing roads ${today}`}.`,
    `**${road(near)}**を通ると**${gap}**短くなります。${short}で着き、${road(far)}では${long}${today && `、今の道路では${today}`}です。`,
  );
}
function keep() {
  room($("diff").parentNode, [
    sentence(["A", "B"], [8888, 9999], 9999),
    sentence(["base", "base"], [9999, 9999]),
  ]);
}

// The question and the labels do not wait for the map, the largest part.
const release = hold("choose", "routes", "track", "views", "cityLab");
words();
keep();
let speak = () => {
  words();
  keep();
};
languageMenu($("language"), () => speak());
const [data, city, { createView }] = await Promise.all([
  load("seoul.json", $("loading"), words),
  load("city.json", $("loading"), words),
  arrive(import("./han-view.js"), $("loading"), words),
]);
exp = experiment(data, city);
keys = exp.votes.map((r) => r.winner);
let view;
try {
  view = createView($("world"), data, exp);
} catch (e) {
  $("loading").textContent = tr(
    "이 브라우저에서는 3D 지도를 열 수 없습니다.",
    "This browser cannot open the 3D map.",
    "このブラウザーでは3D地図を開けません。",
  );
  throw e;
}
let cam = "river";
const trip = () => exp.trips[$("person").selectedIndex];
const original = data.buildings.slice(0, data.openCityCount);
const demand = skyline(data.nodes, original);
let rows = original,
  highlight = false,
  revision = 0,
  variant = "original";
const named = () => tr(...variants[variant]);

/** Bring the map back into view when a button below it changes it. */
function show() {
  const { top, bottom } = $("map").getBoundingClientRect();
  if (top < 0 || bottom > innerHeight)
    $("map").scrollIntoView({ block: top < 0 ? "start" : "end" });
}
function curtain() {
  const active = rows !== original && visible && !split;
  $("curtain").hidden = !active;
  $("curtain").style.setProperty("--cut", $("cut").value + "%");
  $("variant").textContent = named();
  view.curtain(active ? Number($("cut").value) / 100 : null);
}
$("cut").oninput = () => {
  curtain();
  paint();
};
/** A sentence in three languages, or nothing. */
function complain(say) {
  fault = say;
  $("layerError").textContent = say ? tr(...say) : "";
}
function preview(next, name) {
  if (split) $("split").click();
  variant = name;
  $("cut").value = 50;
  visible = highlight = true;
  layer(next);
  camera("tower");
  show();
}
for (const [id, factor] of [
  ["half", 0.5],
  ["double", 2],
])
  $(id).onclick = () => {
    revision++;
    complain(null);
    preview(
      original.map(([h, b, s, p]) => [h * factor, b * factor, s, p]),
      id,
    );
  };
const dialog = $("cityDialog");
const frame = $("cityFrame");
let resume;
const count = () =>
  tr(
    number(rows.length) + "개",
    number(rows.length) + (rows.length === 1 ? " building" : " buildings"),
    number(rows.length) + "棟",
  );
$("flightCity").onclick = () => {
  resume = running;
  running = false;
  camera("tower");
  $("flightName").textContent = named() + " · " + count();
  dialog.showModal();
  frame.src = "street.html?lang=" + lang + "#jamsil-flight";
};
window.addEventListener("message", (e) => {
  if (
    dialog.open &&
    e.source === frame.contentWindow &&
    e.origin === location.origin &&
    e.data === "jamsil-ready"
  )
    e.source.postMessage(
      { type: "jamsil", map: example(rows).map, variant: named(), night },
      location.origin,
    );
});
$("closeCity").onclick = () => dialog.close();
dialog.onclose = () => {
  frame.removeAttribute("src");
  running = resume;
  paint();
};
/** What the buildings of Jamsil are now, as text. */
function layerText() {
  $("visible").textContent = visible
    ? tr("건물 숨기기", "Hide them", "建物を隠す")
    : tr("건물 보이기", "Show them", "建物を表示");
  const top = number(Math.max(...rows.map((r) => r[0])), 1) + "\u00a0m";
  $("layerInfo").textContent =
    named() +
    " · " +
    count() +
    " · " +
    tr("최고 " + top, "highest " + top, "最高" + top) +
    (visible ? "" : tr(" · 숨김", " · hidden", " · 非表示"));
  const shapes = number(
      data.buildings.length - original.length + (visible ? rows.length : 0),
    ),
    nodes = number(data.nodes.length);
  $("meta").textContent = tr(
    `지도에 건물 등 형상 ${shapes}개와 이어진 도로 지점 ${nodes}개가 있습니다. 잠실: ${$("layerInfo").textContent}. 자료: OpenStreetMap contributors, ODbL 1.0.`,
    `The map holds ${shapes} building shapes and ${nodes} connected points of the road map. Jamsil: ${$("layerInfo").textContent}. Data: OpenStreetMap contributors, ODbL 1.0.`,
    `地図には建物などの形が${shapes}個、つながった道路の点が${nodes}個あります。蚕室: ${$("layerInfo").textContent}。データ: OpenStreetMap contributors、ODbL 1.0。`,
  );
}
function layer(next) {
  if (next) {
    rows = next;
    demand.layer(rows);
  }
  curtain();
  $("flightCity").disabled = !visible;
  view.jamsil(next, visible, highlight, rows !== original);
  $("accent").setAttribute("aria-pressed", highlight);
  layerText();
  paint();
}
$("accent").onclick = () => {
  highlight = !highlight;
  visible = true;
  if (highlight) camera("tower");
  layer();
  show();
};
$("visible").onclick = () => {
  visible = !visible;
  layer();
  show();
};
$("restoreCity").onclick = () => {
  revision++;
  complain(null);
  visible = true;
  highlight = false;
  variant = "original";
  layer(original);
  show();
};
$("importCity").onclick = () => $("cityFile").click();
$("cityFile").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = "";
  const token = ++revision;
  try {
    if (file.size > 5000000)
      throw Object.assign(Error("File too large"), {
        say: [
          "5 MB 이하의 JSON을 고르세요.",
          "Choose a JSON file of up to 5 MB.",
          "5 MB以下のJSONを選んでください。",
        ],
      });
    const next = readJamsil(JSON.parse(await file.text()));
    if (token !== revision) return;
    complain(null);
    preview(next, "local");
  } catch (err) {
    if (token === revision)
      complain(
        err.say ?? [
          "파일을 읽지 못했습니다. JSON 형식인지 확인하세요.",
          "The file could not be read. Check that it is JSON.",
          "ファイルを読めませんでした。JSON形式か確認してください。",
        ],
      );
  }
};
function download(name, content) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([content], { type: "application/json" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$("sampleCity").onclick = () =>
  download(
    "jamsil-example.json",
    JSON.stringify({
      ...example(original),
      attribution: data.attribution,
      example: true,
    }),
  );
function land() {
  flying = null;
  filmLabel();
  playLabel();
}
function camera(key) {
  land();
  cam = key;
  view.cameraAt(key, trip(), Math.max(...rows.map((r) => r[0])));
  for (const button of cams)
    button.setAttribute("aria-pressed", button.dataset.cam === key);
}
for (const button of cams) button.onclick = () => camera(button.dataset.cam);
function paint(force = true) {
  view.draw(distance, force);
  $("time").value = distance;
  $("clock").textContent = minutes(distance);
  playLabel();
  keys.forEach((k, i) => {
    const { meters } = trip()[k],
      left = km(meters - distance);
    $("status" + i).textContent =
      meters <= distance
        ? tr("도착 ✓", "Arrived ✓", "到着 ✓")
        : tr(left + " 남음", left + " left", "残り" + left);
  });
}
$("split").onclick = () => {
  split = !split;
  view.compare(split);
  curtain();
  $("map").classList.toggle("split", split);
  words();
  camera(split ? "trip" : "river");
  view.route(trip(), keys);
  paint();
  show();
};
/** The texts of the chosen trip and of both routes. */
function report() {
  const t = trip(),
    lengths = keys.map((k) => t[k].meters);
  write($("diff"), sentence(keys, lengths, t.base.meters));
  keys.forEach((k, i) => {
    menus[i].value = k;
    $("minutes" + i).textContent = minutes(lengths[i]);
    $("rule" + i).textContent =
      (manual
        ? tr("직접 선택", "Your choice", "自分で選択")
        : i
          ? tr("결선 투표", "Runoff", "決選投票")
          : tr("최다 득표", "Plurality", "最多得票")) +
      " · " +
      km(lengths[i]);
    $("splitLabels").children[i].textContent =
      road(k) + " · " + minutes(lengths[i]);
  });
  const whole = exp.trips.reduce((sum, t) => sum + t.base.meters, 0);
  [..."ABC"].forEach((k, i) => {
    const saved = exp.trips.map((t) => t.base.meters - t[k].meters),
      total = saved.reduce((a, b) => a + b, 0),
      shorter = saved.filter((n) => n > 0.01).length,
      [name, amount, bar, detail] = $("sites").children[i].children;
    name.textContent = road(k);
    amount.textContent = tr(
      km(total) + " 단축",
      km(total) + " saved",
      km(total) + "短縮",
    );
    bar.style.setProperty("--share", (100 * total) / whole + "%");
    detail.textContent = tr(
      `${shorter}건이 짧아짐 · 건설비 ${city.cost[k]} (가상 단위)`,
      `${shorter} trips shorter · cost ${city.cost[k]} (made-up units)`,
      `${shorter}件が短縮 · 建設費${city.cost[k]}(仮の単位)`,
    );
  });
}
function reset() {
  report();
  const t = trip();
  end = Math.max(...keys.map((k) => t[k].meters));
  distance = 0;
  running = !reducedMotion;
  $("time").max = end;
  view.route(t, keys);
  if (cam === "trip") camera(cam);
  paint();
}
menus.forEach((menu, i) => {
  menu.onchange = () => {
    keys[i] = menu.value;
    manual = true;
    reset();
  };
});
$("sites").replaceChildren(
  ...[..."ABC"].map((k) => {
    const button = document.createElement("button");
    button.append(
      ...["b", "strong", "i", "span"].map((tag) => document.createElement(tag)),
    );
    button.onclick = () => {
      keys[1] = k;
      manual = true;
      reset();
      show();
    };
    return button;
  }),
);
$("theme").onclick = () => {
  night = !night;
  themeLabel();
  light();
  view.route(trip(), keys);
  paint();
};
$("speed").onchange = $("person").onchange = $("reset").onclick = reset;
$("vote").onclick = () => {
  manual = false;
  keys = exp.votes.map((r) => r.winner);
  reset();
};
$("arrival").onclick = () => {
  running = false;
  distance = Math.min(...keys.map((k) => trip()[k].meters));
  paint();
};
$("time").oninput = () => {
  running = false;
  distance = +$("time").value;
  paint();
};
$("play").onclick = () => {
  // The flight moves the same trip, so that this button stops it as well.
  if (flying !== null) return land();
  if (distance >= end) distance = 0;
  running = !running;
  paint();
};
$("export").onclick = () =>
  download(
    "han-study.json",
    JSON.stringify(
      {
        synthetic: true,
        attribution: data.attribution,
        origin: [127.101, 37.526],
        axes: "meters east, south",
        speedKmh: +$("speed").value,
        keys,
        index: $("person").selectedIndex + 1,
        ...exp,
      },
      null,
      2,
    ),
  );
speak = () => {
  words();
  keep();
  demand.words();
  view.words();
  report();
  curtain();
  layerText();
  paint();
};
/** The map and the colours of its two routes, by day or by night. */
function light() {
  view.theme(night);
  $("routes").classList.toggle("night", night);
}
words();
light();
camera(cam);
reset();
$("loading").remove();
release();
/** seoul.html#jamsil, #compare and #demand open the buildings of Jamsil. */
function follow() {
  if (["#jamsil", "#compare", "#demand"].includes(location.hash)) {
    $("cityLab").open = true;
    highlight = true;
    camera("tower");
  }
  layer();
  // The map with the buttons of the buildings right below it.
  if (location.hash === "#jamsil") $("map").scrollIntoView();
  if (location.hash === "#compare") $("half").click();
  if (location.hash === "#demand") {
    $("double").click();
    $("demandLab").open = true;
  }
}
follow();
window.onhashchange = follow;
const fly = (s) => {
  view.fly(s);
  distance = end * Math.min(1, Math.max(0, (s - 4) / 14));
  paint();
};
$("film").onclick = () => {
  if (flying !== null) return land();
  running = false;
  flying = performance.now();
  filmLabel();
};
document.addEventListener("pointerdown", (e) => {
  if (!["film", "play"].includes(e.target.id) && flying !== null) land();
});
window.addEventListener("resize", keep);
if (new URLSearchParams(location.search).has("render"))
  window.frameAt = (s) => {
    running = false;
    fly(s);
  };

let last = performance.now();
function tick(now) {
  if (now - last > 33) {
    if (flying !== null) {
      const s = (now - flying) / 1000;
      fly(s);
      if (s >= 20) land();
    } else if (running) {
      distance = Math.min(
        end,
        distance + ((now - last) * Number($("speed").value)) / 60,
      );
      if (distance >= end) running = false;
      paint();
    } else view.draw(distance, false);
    last = now;
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
