import {
  citiesWithStories as cities,
  validPin,
  totals,
  filter,
  topics,
  country,
  regionName,
} from "./discover-model.js";
import { routes as exhibitions } from "./moc-fair-routes.js";
import { planet } from "./discover-map.js";
import { prompts } from "./budget-copy.js";
import {
  $,
  t,
  put,
  lang,
  chrome,
  args,
  address,
  pressed,
  announce,
  motion,
} from "./world-ui.js";

// The portable build embeds the map and can include a local film collection.
const rings = null;
const filmKeys = [];
const q = new URLSearchParams(location.search);
let city = validPin(q.get("city"));
let study =
  city.stories.find((r) => r.id === q.get("study")) ?? city.stories[0];
const planetView = planet(
  (id) => choose(id, controls.get(id)?.dataset.story),
  rings,
  q.get("map"),
);
const controls = new Map();
const make = (tag, text) => {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  return el;
};
function link(id, text, url) {
  const a = $(id);
  a.hidden = !url;
  if (!url) {
    a.removeAttribute("href");
    return;
  }
  a.textContent = text;
  a.href = url + (url.includes("?") ? "&" + args().slice(1) : args());
}
function choose(id, story) {
  city = validPin(id);
  study = city.stories.find((r) => r.id === story) ?? city.stories[0];
  for (const [k, item] of controls) pressed(item, k === id);
  const choices = city.stories.map((item) => {
    const button = make("button", topics(t)[item.theme]);
    button.onclick = () => {
      study = item;
      show();
    };
    button.dataset.key = item.id;
    return button;
  });
  $("study").replaceChildren(...choices);
  planetView.update(city, true);
  show();
}
function show() {
  const place = city.place;
  const title = place[lang],
    national = country(place.code, lang);
  address({ city: city.id, study: study.id });
  document.title =
    title +
    " · " +
    t(
      "세계 도시 탐험",
      "Explore " + totals.cities + " cities",
      "世界の都市を巡る",
    ) +
    " · Parallel Cities";
  put("territory", regionName(place.region, t) + " · " + national);
  put("selected", title);
  for (const button of $("study").children)
    pressed(button, button.dataset.key === study.id);
  const line = study.budget ? prompts()[study.budget] : t(...study.question);
  put("query", line);
  $("art").src = study.image;
  const terms = args().slice(1);
  $("go").href =
    study.href + "&" + terms + (study.budget ? "&from=discover" : "");
  $("go").hidden = false;
  $("pending").hidden = true;
  $("choice").setAttribute("aria-busy", "false");
  const room = exhibitions.find(row => row.slice(0,3).includes(city.id)) || exhibitions[0];
  link(
    "firstFair",
    t("1 MOC 세계 전시", "1 MOC exhibition", "1 MOC世界展") + " →",
    "moc-fair.html?city=" + room[0] + "&back=" + city.id + "&backStudy=" + study.id,
  );
  link("timeWave",t("세계 자정 릴레이","Midnight wave","午前0時リレー"),"midnight.html?city=apia&other=pagopago&back="+city.id);
  link("planShow",t("국제 행사 시간표","Event times","国際イベント時刻"),"midnight.html?mode=event&city="+city.id+"&kind=work");
  const quizUrl =
    "trail-quest.html?city=" + (study.kind === "trail" ? city.id : "kyoto");
  link(
    "cityQuiz",
    t("3D 명소 퀴즈", "3D quiz", "3D名所クイズ") + " →",
    quizUrl,
  );
  link(
    "depotEntry",
    t("로봇 충전소", "Robot depot", "ロボット充電所") + " →",
    "moc-depot.html?city=" + (city.route ? city.id : "mexico"),
  );
  const other = city.other?.[lang];
  link(
    "match",
    t("날씨 비교 · " + other, "Weather vs " + other, other + "と天気を比較") +
      " →",
    city.route ? "pair.html?route=" + city.route : null,
  );
  link(
    "shop",
    (study.kind === "transfer"
      ? t(
          "AI 배차실 · 모의 MOC",
          "AI desk · simulated MOC",
          "AI配車室 · 模擬MOC",
        )
      : t("모스코인으로 정보 사기", "Buy data with MOC", "MOCでデータを買う")) +
      " →",
    study.kind === "transfer"
      ? "transfer-desk.html?city=" + city.id
      : study.kind === "bike"
        ? "bike-trade.html?city=" + city.id
        : city.id === "melbourne" && study.kind !== "plaza"
          ? "moc-cart.html"
          : null,
  );
  if (study.kind === "festival") {
    link(
      "shop",
      t("옆에서 본 시야", "Terrain in profile", "地形の断面") + " →",
      "festival.html?city=" + city.id + "&mode=profile",
    );
  }
  if (study.kind === "clock") {
    link(
      "shop",
      t("두 도시 시각표", "Two-city timetable", "2都市の時刻表") + " →",
      "clocks.html?city=" + city.id + "&view=2d",
    );
  }
  if (study.kind === "observatory") {
    link(
      "shop",
      t("실측값 비교", "Compare readings", "観測値を比較") + " →",
      "observatory.html?city=" + city.id + "&view=chart&example=range",
    );
  }
  if (study.kind === "trail") {
    link(
      "match",
      t("이 도시 명소 맞히기", "Landmark quiz", "この街の名所クイズ") + " →",
      quizUrl,
    );
    link(
      "shop",
      t("AI 안내문 주문 내역", "AI guide orders", "AI案内文の注文履歴") + " →",
      "trail.html?city=" + city.id,
    );
    $("shop").hash = "till";
  }
  const clip = filmKeys.includes(study.id)
    ? study.id
    : filmKeys.find((key) => key.endsWith("-" + city.id));
  const label =
    clip === study.id
      ? t("21초 영상", "21 s film", "21秒動画")
      : t(title + " 영상", title + " film", title + "の動画");
  link(
    "see",
    "▶ " + label,
    clip ? "films.html?story=" + clip + "&return=" + study.id : null,
  );
  $("also").hidden = [...$("also").children].every((a) => a.hidden);

  $("navHome").href =
    "world.html" + args() + (city.route ? "&city=" + city.id : "");
  $("navCounts").href =
    "counters.html" +
    args() +
    (city.stories.some((s) => s.kind === "counts") ? "&city=" + city.id : "");
  $("navReach").href =
    "reach.html" +
    args() +
    (city.stories.some((s) => s.kind === "streets") ? "&city=" + city.id : "");
  $("navGuide").href =
    "guide.html" +
    args() +
    (study.budget ||
    [
      "bike",
      "library",
      "transfer",
      "plaza",
      "trail",
      "observatory",
      "clock",
      "festival",
    ].includes(study.kind)
      ? ""
      : "&story=" + study.id);
}
function results() {
  const res = filter(
    Number($("zone").value),
    $("subject").value,
    $("lookup").value,
  );
  const n = res.length,
    k = res.reduce((a, r) => a + r.stories.length, 0);
  put(
    "howMany",
    t(
      n + "곳 · 실험 " + k + "개",
      n +
        (n === 1 ? " city" : " cities") +
        " · " +
        k +
        (k === 1 ? " case" : " cases"),
      n + "都市 · " + k + "件",
    ),
  );
  $("empty").hidden = n > 0;
  controls.clear();
  const list = res.map((r) => {
    const el = make("button");
    controls.set(r.id, el);
    pressed(el, r.id === city.id);
    el.dataset.city = r.id;
    el.dataset.story = r.stories[0].id;
    const image = make("img");
    image.alt = "";
    image.width = 568;
    image.height = 322;
    image.loading = "lazy";
    image.src = r.stories[0].image;
    const box = make("span");
    const names = r.stories.map((s) => topics(t)[s.theme]);
    box.append(
      make("small", country(r.place.code, lang)),
      make("b", r.place[lang]),
      make("em", names.join(" · ")),
    );
    el.append(image, box);
    el.onclick = () => {
      choose(r.id, r.stories[0].id);
      $("go").focus({ preventScroll: true });
      $("spotlight").scrollIntoView({
        block: "start",
        behavior: motion ? "smooth" : "instant",
      });
    };
    return el;
  });
  $("places").replaceChildren(...list);
  $("next").disabled = $("prev").disabled = n === 0;
  planetView.filter(n === cities.length ? null : controls.keys());
}
function step(dir) {
  const visible = [...controls.values()];
  if (!visible.length) return;
  const at = visible.findIndex((node) => node.dataset.city === city.id);
  const step =
    at < 0
      ? dir > 0
        ? 0
        : visible.length - 1
      : (at + dir + visible.length) % visible.length;
  const { city: id, story } = visible[step].dataset;
  choose(id, story);
}
function menu(id, values, initial) {
  const old = $(id).value;
  $(id).replaceChildren(...values.map(([k, label]) => new Option(label, k)));
  $(id).value = values.some(([k]) => String(k) === old) ? old : initial;
}
function render() {
  chrome("navDiscover", render);
  put("navGuide", t("선택 비교", "Stories", "選択比較"));
  put("navDiscover", t("도시 지도", "City map", "都市マップ"));
  put(
    "coverage",
    t(
      `${totals.areas}개 국가·지역  ·  도시 ${totals.cities}곳  ·  실험 ${totals.cases}개`,
      `${totals.areas} countries & areas  ·  ${totals.cities} cities  ·  ${totals.cases} cases`,
      `${totals.areas}の国・地域  ·  ${totals.cities}都市  ·  ${totals.cases}件`,
    ),
  );
  put(
    "intro",
    t(
      "어느 도시에서 시작할까요?",
      "Where will you start?",
      "どの都市から始めますか？",
    ),
  );
  put("findLink", t("도시 찾기", "Find a city", "都市を探す") + " ↓");
  announce(
    "study",
    t("도시별 주제", "Topics for this city", "この都市のテーマ"),
  );
  announce("prev", t("이전 도시", "Previous city", "前の都市"));
  announce("next", t("다음 도시", "Next city", "次の都市"));
  put("start", t("직접 해보기", "Try it", "試してみる") + " →");
  link(
    "festivalEntry",
    t("빛 축제 30곳", "30 light festivals", "30都市の光の祭典"),
    "festival.html?city=medellin",
  );
  link(
    "worldTimes",
    t("두 도시의 시계 30편", "30 clock stories", "2都市の時計30編"),
    "clocks.html?city=apia",
  );
  link(
    "observations",
    t("대기 관측 30곳", "30 air studies", "30都市の大気観測"),
    "observatory.html?city=bilbao",
  );
  link(
    "trails",
    t("명소 코스 24곳", "24 city trails", "24都市の街歩き"),
    "trail.html?city=kyoto",
  );
  link(
    "missions",
    t("도시 미션 9코스", "9 city missions", "9つのミッション"),
    "guide.html?trip=start",
  );
  link(
    "pairs",
    t("두 도시 날씨 비교", "Two-city weather", "2都市の天気比較"),
    "pair.html?route=1",
  );
  link(
    "square",
    t("광장 만들기 36곳", "36 market squares", "36都市の広場づくり"),
    "plaza.html?city=saopaulo",
  );
  link(
    "transit",
    t("버스 환승 16곳", "16 bus networks", "16都市の乗換"),
    "transfer.html?city=belfast",
  );
  link(
    "library",
    t("이동도서관 36곳", "36 library plans", "36都市の移動図書館"),
    "library.html?city=kigali",
  );
  link(
    "civic",
    t("주민참여예산 3곳", "3 civic budgets", "3都市の参加型予算"),
    "budget.html?city=ny&from=discover",
  );
  link(
    "bikeShare",
    t("공유자전거 8곳", "8 bike systems", "8都市の自転車"),
    "bike.html?city=oslo",
  );
  link(
    "cart",
    t("AI와 모스코인", "AI & Moss Coin", "AIとモスコイン"),
    "moc-cart.html",
  );
  link(
    "reel",
    t("도시 영상 16편", "16 short films", "都市動画16本"),
    filmKeys.length ? "films.html" : null,
  );
  put("dirTitle", t("도시별 실험", "City directory", "都市別の実験"));
  $("lookup").placeholder = t(
    "도시, 국가, 주제 검색",
    "City, country or topic",
    "都市・国・テーマで検索",
  );
  announce("lookup", $("lookup").placeholder);
  announce("zone", t("지역", "Region", "地域"));
  announce("subject", t("주제", "Topic", "テーマ"));
  menu(
    "zone",
    [
      [-1, t("모든 지역", "All regions", "全地域")],
      ...Array.from({ length: 6 }, (_, k) => [k, regionName(k, t)]),
    ],
    "-1",
  );
  menu(
    "subject",
    [
      ["any", t("모든 주제", "All topics", "全テーマ")],
      ...Object.entries(topics(t)),
    ],
    "any",
  );
  put("clear", t("초기화", "Reset", "リセット"));
  put(
    "empty",
    t(
      "일치하는 도시가 없습니다. 필터를 초기화하거나 다른 단어로 찾아보세요.",
      "No cities found. Reset the filters or try another keyword.",
      "該当する都市がありません。条件をリセットするか、別の言葉で検索してください。",
    ),
  );
  $("purpose").href = t("why-ko.html", "why.html?lang=en", "why-ja.html");
  put("purpose", t("왜 오픈소스인가", "Why open source?", "公開する理由"));
  put("sourceTitle", t("실험을 직접 만들려면", "Build your own experiment", "実験を作ってみる"));
  put("repoData", t("데이터 출처", "Data sources", "データ出典") + " ↗");
  put("beginning", t("맨 위로", "Back to top", "最上部へ") + " ↑");
  put(
    "disclaimer",
    t(
      "두 선택을 비교하는 실험 54개와 주민참여예산 3곳, 공유자전거 8곳, 버스 환승 16곳, 이동도서관 36곳, 광장 만들기 36곳, 명소 코스 24곳, 대기 관측 30곳, 도시 간 시차 30건, 지형을 이용한 가상 빛 축제 30곳의 사례를 모았습니다. 공개 기록과 기상·인구 추정치를 활용한 모의실험입니다. 숫자는 현재 지도에서 한데 표시한 도시 수입니다. 실험별 출처와 가정은 각 화면에서 확인할 수 있습니다.",
      "Explore 54 comparisons, 3 civic budgets, 8 bike-share cases, 16 bus studies, 36 mobile library plans, 36 market squares, 24 city trails, 30 air observation studies, 30 clock stories and 30 light festivals on real terrain. Experiments use public records and estimates of weather and population. Numbers group nearby pins at the current scale. Each experiment explains its sources and assumptions.",
      "2つの選択を比較する54件の実験、3都市の参加型予算、8都市のシェアサイクル、16都市のバスの乗り継ぎ、36都市の移動図書館、36都市の広場づくり、24都市の街歩き、30都市の大気観測、時差にまつわる30件の事例、地形を活用した30都市の光の祭典を収録しています。公開記録と気象・人口の推計値を使った模擬実験です。数字は現在の縮尺でまとめた都市数です。出典と条件は各実験で確認できます。",
    ),
  );
  results();
  choose(city.id, study.id);
}
$("prev").onclick = () => step(-1);
$("next").onclick = () => step(1);
$("zone").onchange = $("subject").onchange = $("lookup").oninput = results;
$("lookup").onkeydown = (e) => {
  if (e.key === "Enter" && !e.isComposing && controls.size === 1)
    controls.values().next().value.click();
};
$("clear").onclick = () => {
  $("zone").value = "-1";
  $("subject").value = "any";
  $("lookup").value = "";
  results();
};
render();
planetView.load();
