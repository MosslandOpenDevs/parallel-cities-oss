import { entrances } from "./trail-entrances.js";
import {
  $,
  t,
  lang,
  put,
  pressed,
  address,
  args,
  chrome,
  motion,
  saveFile,
  announce,
} from "./world-ui.js";
import { country, regionName } from "./discovery-search.js";
import {
  places,
  ids,
  methods,
  budgets,
  plan,
  question,
  routeCsv,
} from "./trail-model.js";
import { settle } from "./trail-ledger.js";
import { makeView } from "./trail-view.js";
import {
  metresText,
  plus,
  shops,
  group,
  tourNames,
  start,
  arrival,
  labels,
  tips,
  explain,
  routeTag,
} from "./trail-copy.js";
import { segment } from "./trail-layout.js";

const query = new URLSearchParams(location.search);
const bounded = (key, m, a) =>
  /^\d+$/.test(query.get(key)) && Number(query.get(key)) <= m
    ? Number(query.get(key))
    : a;
const el = (tag, value = "", cls = "") => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  n.textContent = value;
  return n;
};
let model = plan(Object.fromEntries(query)),
  c = model.config,
  city = model.market.city;
let map = query.get("view") === "map",
  tourNo = bounded("trip", 3, model.useful + 1) || 1;
let progress = bounded("at", 400, 0) / 100;
let selected = bounded(
  "site",
  5,
  model.chosen.byTour[tourNo - 1][0] ?? model.chosen.rows[tourNo - 1].via[0],
);
let running = false,
  raf = 0,
  originTime = 0,
  lastText = "",
  serial = 0,
  log = null,
  payment = 0,
  region = "-1";
const show = makeView({
  pause: stop,
  select: selectSite,
  change(next) {
    map = next;
    renderTime(true);
  },
});
const visit = () => model.chosen.rows[tourNo - 1];
const name = (i) => city.sites[i][lang];
const ref = (s) => "https://www.wikidata.org/wiki/" + s.q;
function save() {
  address({
    ...c,
    trip: tourNo,
    at: Math.round(progress * 100),
    site: selected,
    view: map ? "map" : "3d",
  });
}
function cityChoice(id) {
  stop();
  model = plan({ city: id });
  c = model.config;
  city = model.market.city;
  tourNo = model.useful + 1;
  progress = 0;
  selected = model.chosen.byTour[tourNo - 1][0] ?? visit().via[0];
  render();
}
function change(input, { keep = false } = {}) {
  stop();
  model = plan({ ...c, ...input });
  c = model.config;
  if (!keep) {
    tourNo = model.useful + 1;
    selected =
      c.mode === "pick"
        ? c.pin
        : (model.chosen.byTour[tourNo - 1][0] ?? visit().via[0]);
    progress = 0;
  }
  render();
}
function focusMain() {
  const card = $("exhibit"),
    box = card.getBoundingClientRect();
  if (box.top < 0 || box.bottom > innerHeight)
    card.scrollIntoView({ block: "start", behavior: "instant" });
}
function cityFromList(id) {
  cityChoice(id);
  $("city").focus({ preventScroll: true });
  scrollTo({ top: 0, behavior: "instant" });
}
function displayNames() {
  for (const [k, v] of Object.entries(labels())) put(k, v);
  for (const [id, v] of Object.entries({
    city: t("도시 선택", "Choose city", "都市を選択"),
    departures: t("세 팀의 코스", "Three departures", "3組のコース"),
    perspective: t("모형과 실제 좌표", "Scene and coordinates", "模型と実座標"),
    town: t(
      "명소 선택 · 드래그해 회전, 휠로 확대, 홈 키로 복원",
      "Choose a site. Drag to turn, scroll to zoom, Home to reset.",
      "名所を選択。ドラッグで回転、ホイールで拡大、Homeで復元。",
    ),
    in: t("확대", "Zoom in", "拡大"),
    out: t("축소", "Zoom out", "縮小"),
    reset: t("시점 초기화", "Reset view", "視点を戻す"),
    zone: t("지역별 보기", "Filter by region", "地域で選択"),
    seek: t("진행 구간", "Trip progress", "コースの進行"),
    itinerary: t("명소별 구간", "Trip legs", "地点と区間"),
    csv: t(
      "세 방식의 경로와 비용 저장",
      "Save all routes and estimates",
      "全ルートと見積を保存",
    ),
  }))
    announce(id, v);
  put(
    "country",
    country(city.code, lang) +
      "  /  " +
      city[lang] +
      "  ·  " +
      t(
        "명소 6곳과 가상 상점 5곳",
        "6 landmarks, 5 simulated shops",
        "名所6か所と架空の店5軒",
      ),
  );
  put("opening", t(...question(city.id)));
  document.title =
    city[lang] + " · " + $("navTrail").textContent + " · Parallel Cities";
  $("square").href = "plaza.html" + args();
  put("quizLink", t("명소 퀴즈", "Landmark quiz", "名所クイズ"));
  const album = query.get("album");
  $("quizLink").href =
    "trail-quest.html" +
    args() +
    "&city=" +
    city.id +
    (/^[0-3]{24}$/.test(album) ? "&album=" + album : "");
  $("mapLink").href = $("navDiscover").href =
    "discover.html" + args() + "&city=" + city.id + "&study=trail-" + city.id;
  if ($("city").dataset.lang !== lang) {
    const options = ids
      .slice()
      .sort((a, b) => places[a][lang].localeCompare(places[b][lang], lang))
      .map((id) => new Option(places[id][lang], id));
    $("city").replaceChildren(...options);
    $("zone").replaceChildren(
      new Option(t("전체 지역", "All regions", "すべての地域"), "-1"),
      ...[0, 1, 2, 3, 4, 5].map((z) => new Option(regionName(z, t), String(z))),
    );
    $("pool").replaceChildren(
      ...budgets.map(
        (value, k) => new Option(value + " · " + shops(k + 3), value),
      ),
    );
    $("city").dataset.lang = lang;
  }
  $("city").value = city.id;
  $("zone").value = region;
  $("methodNotes").replaceChildren(...tips().map((s) => el("p", s)));
  $("sources").replaceChildren(
    ...city.sites.map((site, i) => {
      const link = el("a", (i || start()) + " · " + name(i) + " ↗");
      link.href = ref(site);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.title = site.xy.slice().reverse().join(", ") + " · " + site.q;
      return link;
    }),
  );
  const cc = el("a", "Wikidata · CC0 ↗");
  cc.href = "https://www.wikidata.org/wiki/Wikidata:Licensing";
  cc.rel = "noopener noreferrer";
  cc.target = "_blank";
  $("sources").append(cc);
}
function recommendation() {
  put(
    "tip",
    t(
      "각 팀이 명소 세 곳을 들릅니다. 번호를 눌러 코스를 바꿔 보세요.",
      "Each trip visits three sites. Choose a pin to customise.",
      "各組は3か所を巡ります。番号で名所を選択。",
    ),
  );
  put(
    "reached",
    t("세 팀 합계 ", "All trips · ", "全組で ") + shops(model.chosen.count),
  );

  const { market: m, chosen: s } = model;
  const groupButtons = $("criteria");
  methods.forEach((mode, i) => {
    let button = groupButtons.children[i];
    if (!button) {
      button = el("button");
      button.dataset.mode = mode;
      button.onclick = () => change({ mode });
      button.append(el("b"), el("small"));
      groupButtons.append(button);
    }
    button.firstChild.textContent = tourNames()[i];
    const v = model.variants[i];
    button.lastChild.textContent = shops(v.count) + " · " + v.cost;
    button.title =
      (mode === "pick" ? name(c.pin) + " · " : "") +
      metresText(v.total) +
      " · " +
      v.cost +
      " MOC";
    pressed(button, c.mode === mode);
  });
  put(
    "quick",
    c.mode === "near"
      ? t("골고루 소개하면?", "Share visits", "分散したら？")
      : t("최단 코스와 비교", "Try shortest", "最短と比較"),
  );
  $("quick").onclick = () =>
    change({ mode: c.mode === "near" ? "share" : "near" });
  const { exact } = m;
  $("pool").value = c.pool;
  $("extra").max = m.cap;
  $("extra").value = c.extra;
  $("extra").setAttribute("aria-valuetext", plus(c.extra));
  put("detourValue", plus(c.extra));
  ["zero", "four", "five"].forEach((key, i) => {
    const g = exact[i];
    put(
      key,
      i ? shops(i + 3) + " · " + metresText(g) : t("최단", "Direct", "最短"),
    );
    pressed(
      $(key),
      c.extra === g && (i === 0 || budgets[i] === c.pool) && c.mode === "share",
    );
    announce(
      key,
      i
        ? t(
            "정확히 " +
              shops(i + 3) +
              " 소개 · " +
              plus(g) +
              " · " +
              budgets[i] +
              " MOC",
            "Show exactly " +
              shops(i + 3) +
              " · " +
              plus(g) +
              " · " +
              budgets[i] +
              " MOC",
            shops(i + 3) + "を紹介 · " + plus(g) + " · " + budgets[i] + " MOC",
          )
        : t("추가 거리 없이", "Allow no extra distance", "追加距離なし"),
    );
    $(key).onclick = () =>
      change({ extra: g, mode: "share", pool: i ? budgets[i] : c.pool });
  });
  put("number", s.count + " / 5");
  put("added", plus(s.extra));
  put("quote", s.cost);
  const [headline, reason] = explain(model);
  put("answer", headline);
  put("why", reason);
  const raise = c.mode !== "share" || s.count !== 5;
  put(
    "challenge",
    raise
      ? t(
          "다섯 곳을 소개하는 조건 보기 →",
          "Show a five-shop plan →",
          "5店を紹介する条件へ →",
        )
      : t(
          "안내문 예산을 네 건으로 줄이면?",
          "Try a four-card budget",
          "予算を4件分に減らす",
        ),
  );
  $("challenge").onclick = () =>
    change(
      raise
        ? { mode: "share", pool: "1.500", extra: m.gates[2] }
        : { pool: "1.200" },
    );
}
function participation() {
  const { chosen: s } = model;
  const cap = el("div", "", "heading");
  cap.append(
    el("span", t("가게가 있는 명소", "By landmark", "名所別")),
    ...[1, 2, 3].map((i) => el("small", t(group(i), i + "", group(i)))),
  );
  const rows = city.sites.slice(1).map((site, j) => {
    const idx = j + 1;
    const button = el("button");
    button.dataset.n = idx;
    button.dataset.included = s.visits[j] ? "yes" : "no";
    button.append(
      el("b", idx + " · " + site[lang]),
      ...s.rows.map((r, i) => {
        const at = r.via.indexOf(idx) + 1;
        const mark = el("i", at || "–", at ? "on" : "");
        mark.dataset.trip = i + 1;
        return mark;
      }),
    );
    button.onclick = () => {
      selectSite(idx);
      focusMain();
    };
    return button;
  });
  $("appearances").replaceChildren(cap, ...rows);
  put(
    "outreach",
    t(
      "첫 팀 " +
        metresText(s.rows[0].distance) +
        " · 세 팀 합계 " +
        metresText(s.total) +
        ". 명소를 눌러 위치를 확인하고 원하는 곳을 코스에 넣어 보세요.",
      "First loop " +
        metresText(s.rows[0].distance) +
        ". Combined " +
        metresText(s.total) +
        ". Select a site to locate it, then make it a priority.",
      "1組目" +
        metresText(s.rows[0].distance) +
        "、3組の合計" +
        metresText(s.total) +
        "。名所を押して位置を確認し、優先する場所を選べます。",
    ),
  );
}
// Reserve the tallest translated leg and name before playing. Do
// the layout in CSS so that text resizing and rotation work as well.
function reserve(id, options) {
  const front = $(id);
  const spans = options.map((s) => {
    const e = el(front.tagName === "A" ? "span" : front.tagName, s);
    e.setAttribute("aria-hidden", "true");
    return e;
  });
  front.parentElement.replaceChildren(front, ...spans);
}
function legTitle(trip, leg) {
  return (
    group(tourNo) +
    " · " +
    (leg >= 4
      ? t("도착", "Arrived", "到着")
      : t("구간 ", "Leg ", "区間 ") + (leg + 1) + "/4") +
    " · " +
    t("직선 합계 ", "Total ", "合計 ") +
    metresText(trip.distance)
  );
}
const endTitle = () =>
  t("출발지로 복귀 · ", "Back at ", "出発点に戻る · ") + name(0);
function currentTour() {
  const trip = visit();
  reserve(
    "legCount",
    [0, 1, 2, 3, 4].map((i) => legTitle(trip, i)),
  );
  reserve("moveTo", [
    ...trip.tour.slice(1).map((n, i) => name(trip.tour[i]) + " → " + name(n)),
    endTitle(),
  ]);
  reserve(
    "spotTitle",
    city.sites.map((_, i) => name(i) + " ↗"),
  );
  [...$("departures").children].forEach((b, j) => {
    b.textContent = group(j + 1);
    pressed(b, tourNo === j + 1);
    b.onclick = () => {
      stop();
      tourNo = j + 1;
      progress = 0;
      selected = model.chosen.byTour[j][0] ?? visit().via[0];
      currentTour();
      renderTime(true);
    };
  });
  $("itinerary").replaceChildren(
    ...trip.tour.map((i, k) => {
      const b = el("button");
      const text = k === 0 ? start() : k === 4 ? arrival() : String(i);
      const label = el("small");
      label.append(
        el("span", text),
        el("em", k ? metresText(trip.legs[k - 1]) : ""),
      );
      b.append(label, el("b", name(i)));
      b.title =
        (k ? k + " / 4" : start()) +
        " · " +
        name(i) +
        (k ? " · " + metresText(trip.legs[k - 1]) : "");
      b.setAttribute("aria-label", b.title);
      b.onclick = () => {
        stop();
        selected = i;
        progress = k;
        renderTime(true);
      };
      return b;
    }),
  );
  lastText = "";
}
function selectSite(i) {
  stop();
  selected = i;
  const k = visit().tour.indexOf(i);
  if (k >= 0) progress = k;
  renderTime(true);
}
function renderTime(commit = false) {
  const trip = visit(),
    { leg, partial } = segment(progress);
  const at = trip.tour[leg],
    to = trip.tour[leg + 1];
  const value = [
    city.id,
    lang,
    tourNo,
    leg,
    progress === 4,
    selected,
    running,
    map,
    c.pin,
    c.mode,
  ].join("-");
  if (value !== lastText) {
    lastText = value;
    $("run").textContent = running
      ? t("Ⅱ 정지", "Ⅱ Pause", "Ⅱ 停止")
      : progress >= 4
        ? t("↻ 다시 재생", "↻ Replay", "↻ 再生")
        : t("▶ 코스 재생", "▶ Play", "▶ 再生");
    put("legCount", legTitle(trip, progress === 4 ? 4 : leg));
    put("moveTo", progress === 4 ? endTitle() : name(at) + " → " + name(to));
    $("moveTo").title = $("moveTo").textContent;
    put("length", metresText(progress === 4 ? trip.distance : trip.legs[leg]));
    [...$("itinerary").children].forEach((b, i) => {
      b.setAttribute("aria-current", String(i === (progress === 4 ? 4 : leg)));
      b.dataset.side = i === leg + 1 ? "after" : "";
    });
    [...$("appearances").querySelectorAll("button")].forEach((b, j) =>
      pressed(b, j + 1 === selected),
    );
    for (const i of $("appearances").querySelectorAll(".on"))
      i.classList.toggle("now", Number(i.dataset.trip) === tourNo);
    const site = city.sites[selected];
    put(
      "sourceTag",
      (selected
        ? selected +
          " · " +
          (trip.via.includes(selected)
            ? t("이번 코스", "On route", "今回のコース")
            : t("코스 밖", "Off route", "コース外"))
        : start()) + " · Wikidata",
    );
    $("spotTitle").href = ref(site);
    $("spotTitle").title =
      site.xy.slice().reverse().join(", ") + " · " + site.q;
    put("spotTitle", name(selected) + " ↗");
    const targeting = c.pin === selected && c.mode === "pick";
    put(
      "bookmark",
      !selected
        ? t("출발지 고정", "Fixed start", "出発点は固定")
        : targeting
          ? t("고르게 소개", "Share visits", "分散する")
          : t("이곳 우선", "Prioritise", "ここを優先"),
    );
    $("bookmark").disabled = !selected;
    $("bookmark").onclick = () =>
      change(targeting ? { mode: "share" } : { mode: "pick", pin: selected });
    $("seek").setAttribute(
      "aria-valuetext",
      $("legCount").textContent + " · " + name(to),
    );
  }
  $("seek").value = Math.round(progress * 100);
  show({ city, tour: trip, progress, selection: selected, map });
  if ($("mapHint").dataset.code !== lang + $("complex").dataset.mode) {
    $("mapHint").dataset.code = lang + $("complex").dataset.mode;
    put(
      "mapHint",
      $("complex").dataset.mode === "3d"
        ? t(
            "3D는 이해를 돕는 모형입니다. 거리는 실제 기준 좌표로 계산합니다.",
            "The 3D layout is schematic. Distances use the actual reference coordinates.",
            "番号で名所を選択。3Dは模式図です。距離は基準座標で計算します。",
          )
        : t(
            "점은 실제 기준 좌표입니다. 구간은 직선으로 이어지며 도로와 출입구를 고려하지 않습니다.",
            "Dots mark actual coordinates. Lines connect points directly, ignoring roads and entrances.",
            "点は基準座標です。線は道路や入口を考慮しない直線です。",
          ),
    );
  }
  if (commit) save();
}
function stop() {
  if (!running) return;
  running = false;
  cancelAnimationFrame(raf);
  progress = Math.round(progress * 100) / 100;
  renderTime(true);
}
function frame(time) {
  if (!running) return;
  if (!originTime) originTime = time - progress * 2120;
  const at = Math.min(4, (time - originTime) / 2120);
  progress = motion ? at : Math.floor(at);
  selected = visit().tour[Math.min(4, Math.floor(progress))];
  if (at >= 4) {
    stop();
    return;
  }
  renderTime();
  raf = requestAnimationFrame(frame);
}
$("run").onclick = () => {
  if (running) {
    stop();
    return;
  }
  if (progress >= 4) progress = 0;
  running = true;
  originTime = 0;
  selected = visit().tour[Math.floor(progress)];
  renderTime();
  raf = requestAnimationFrame(frame);
};
$("seek").oninput = () => {
  const at = Number($("seek").value) / 100;
  stop();
  progress = at;
  selected = visit().tour[Math.floor(at)];
  renderTime(true);
};

const statusText = () => ({
  paid: t("지급", "Paid", "支払済み"),
  reuse: t("재사용", "Reused", "再利用"),
  mismatch: t("보류", "Held", "保留"),
  await: t("대기", "Pending", "確認中"),
});
function showReceipt() {
  if (!log) return;
  const line = log.ledger[payment];
  const { status, spot } = line;
  const received = name(line.received ?? spot);
  for (const [i, b] of [...$("receipts").children].entries())
    pressed(b, i === payment);
  put(
    "statusLine",
    group(line.tour) + " · " + name(spot) + " · " + statusText()[status],
  );
  let detail;
  if (line.card)
    detail =
      line.card.text +
      (status === "reuse"
        ? t(" · 추가 지출 없음", " · No extra charge", " · 追加費用なし")
        : " · 0.300 MOC");
  else if (status === "mismatch")
    detail = t(
      "주문과 다른 장소의 안내문이 도착했습니다. 받은 안내문은 " +
        received +
        "입니다. 0.300 MOC는 지급을 보류합니다.",
      "The card was for " +
        received +
        ". Its contents did not match the order. The 0.300 MOC stays on hold.",
      "届いたのは" +
        received +
        "の案内文です。注文と一致しないため0.300 MOCを保留します。",
    );
  else
    detail = t(
      "앞선 주문을 확인하고 있어 추가 구매를 멈췄습니다.",
      "The earlier order is pending. No second order was placed.",
      "前の注文を確認中です。追加購入を止めました。",
    );
  put("message", detail);
}
let lastBook = "";
async function accounts() {
  const key = [city.id, model.chosen.key, c.pool, c.issue, lang].join(".");
  if (key === lastBook && log) return;
  const ticket = ++serial;
  log = null;
  $("till").setAttribute("aria-busy", "true");
  document.body.dataset.ready = "false";
  $("policy").disabled = $("journal").disabled = true;
  put(
    "mistake",
    c.issue === "mismatch"
      ? t("정상 주문과 비교", "Compare correct cards", "正しい案内文と比較")
      : t(
          "잘못된 안내문을 받으면?",
          "Try a wrong card",
          "別の案内文が届いたら？",
        ),
  );
  try {
    const audit = await settle(c, lang);
    if (ticket !== serial) return;
    lastBook = key;
    log = audit;
    payment =
      c.issue === "mismatch"
        ? 0
        : Math.max(
            0,
            log.ledger.findIndex((x) => x.status === "reuse"),
          );
    const { snapshot } = log;
    put("paid", snapshot.spent);
    put("frozen", snapshot.held);
    put("room", snapshot.available);
    $("frozen").dataset.alert = snapshot.held === "0.000" ? "no" : "yes";
    $("receipts").replaceChildren(
      ...log.ledger.map(({ tour, spot, status }, j) => {
        const button = el("button");
        button.dataset.status = status;
        button.title =
          group(tour) + " · " + name(spot) + " · " + statusText()[status];
        button.setAttribute("aria-label", button.title);
        button.append(
          el(
            "small",
            group(tour) + " · " + t(spot + "번", "№ " + spot, spot + "番"),
          ),
          el("b", statusText()[status]),
        );
        button.onclick = () => {
          payment = j;
          showReceipt();
        };
        return button;
      }),
    );
    showReceipt();
    $("policy").disabled = $("journal").disabled = false;
    document.body.dataset.ready = "true";
  } catch {
    if (ticket !== serial) return;
    $("receipts").replaceChildren();
    put("paid", "—");
    put("frozen", "—");
    put("room", "—");
    put(
      "statusLine",
      t(
        "주문 기록 검산을 완료할 수 없습니다.",
        "Guide orders could not be verified.",
        "注文記録を確認できませんでした。",
      ),
    );
    put(
      "message",
      t(
        "코스만 확인할 수 있습니다. 다른 브라우저에서 다시 열어 보세요.",
        "Routes remain available. Try another browser to verify orders.",
        "コースは表示できます。注文確認には別のブラウザをお試しください。",
      ),
    );
    document.body.dataset.ready = "routes";
  } finally {
    if (ticket === serial) $("till").setAttribute("aria-busy", "false");
  }
}
function download(part) {
  if (!log) return;
  saveFile(
    "trail-" + city.id + "-" + lang + "-" + part + ".json",
    (part === "policy" ? JSON.stringify(log.policy, null, 2) : log.journal) +
      "\n",
    "application/json",
  );
}
let cardsKey = "";
function discover() {
  const key = [lang, region].join(".");
  if (cardsKey !== key) {
    const options = ids.filter(
      (i) => region === "-1" || places[i].region === Number(region),
    );
    const features =
      region === "-1"
        ? ["kyoto", "brisbane", "cartagena", "marrakesh"]
        : options;
    const card = (id, picture) => {
      const place = places[id],
        b = el("button");
      b.dataset.city = id;
      b.onclick = () => cityFromList(id);
      if (picture) {
        const img = el("img");
        img.loading = "lazy";
        img.alt = "";
        img.width = 672;
        img.height = 376;
        img.src = "assets/trail-" + id + ".jpg";
        b.append(img, el("b", place[lang] + " →"), el("span", routeTag(id)));
      } else
        b.append(el("b", place[lang]), el("small", country(place.code, lang)));
      return b;
    };
    $("cities").replaceChildren(...features.map((id) => card(id, true)));
    $("list").replaceChildren(
      ...options
        .slice()
        .sort((a, b) => places[a][lang].localeCompare(places[b][lang], lang))
        .map((i) => card(i, false)),
    );
    put(
      "allCountries",
      t(
        "도시 " + options.length + "곳 목록",
        options.length + " cities",
        options.length + "都市の一覧",
      ),
    );
    cardsKey = key;
  }
  for (const b of document.querySelectorAll("#dest button[data-city]"))
    pressed(b, b.dataset.city === city.id);
}
function render() {
  chrome("navTrail", () => {
    stop();
    render();
  });
  displayNames();
  recommendation();
  participation();
  currentTour();
  renderTime(true);
  discover();
  entrances(city);
  accounts();
}
$("mistake").onclick = () =>
  change({ issue: c.issue === "ok" ? "mismatch" : "ok" }, { keep: true });
$("csv").onclick = () => saveFile("trail-" + city.id + ".csv", routeCsv(c));
$("policy").onclick = () => download("policy");
$("journal").onclick = () => download("journal");
$("city").onchange = () => cityChoice($("city").value);
$("nextPlace").onclick = () =>
  cityChoice(ids[(ids.indexOf(city.id) + 1) % ids.length]);
$("zone").onchange = () => {
  region = $("zone").value;
  discover();
};
$("pool").onchange = () => change({ pool: $("pool").value });
$("extra").oninput = () => change({ extra: Number($("extra").value) });
$("resetLimits").onclick = () => cityChoice(city.id);
render();
