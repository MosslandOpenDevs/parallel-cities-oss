import {
  $,
  lang,
  chrome,
  put,
  t,
  pressed,
  dark,
  motion,
  args,
  address,
  saveFile,
  announce,
} from "./world-ui.js";
import {
  atlas,
  byId,
  slots,
  when,
  plan,
  qualifies,
  distance,
  parse,
  utcLabel,
  hhmm,
  stamp,
  seasons,
  windows,
  listCSV,
  minTime,
  maxTime,
  step,
  clamp,
} from "./midnight-model.js";
import { sky } from "./midnight-view.js";
import { timetable } from "./midnight-timetable.js";
const rings = null,
  isolated = false;
const pairs = [
  ["apia", "pagopago"],
  ["kathmandu", "newdelhi"],
  ["london", "sydney"],
];
const kindKeys = ["work", "evening", "day"];
const q = new URLSearchParams(location.search);
const state = parse(Object.fromEntries(q));
const year = () => (state.month ? "2027.07.01" : "2027.01.01");
const nowTime = () => Math.floor((Date.now() - seasons[state.month]) / 60000);
const canLive = () => nowTime() >= minTime && nowTime() <= ceiling();
const choiceTime = (v, offset = 0) => stamp(v, offset, state.month);
const momentText = (v, offset = 0) => {
  const z = choiceTime(v, offset);
  return z.day + " " + z.time;
};
const box = $("moment");
const ceiling = () => (state.event ? maxTime : 660);
const starts = [slots(0), slots(1)];
const sequence = () => starts[state.month];
const bands = () => plan(state.month, state.kind);
const pretty = (n) =>
  n === 0
    ? t("같은 시각", "Same time", "同じ時刻")
    : t(
        (Math.floor(n / 60) ? Math.floor(n / 60) + "시간" : "") +
          (n % 60 ? " " + (n % 60) + "분" : ""),
        (Math.floor(n / 60) ? Math.floor(n / 60) + " h" : "") +
          (n % 60 ? " " + (n % 60) + " min" : ""),
        (Math.floor(n / 60) ? Math.floor(n / 60) + "時間" : "") +
          (n % 60 ? (n % 60) + "分" : ""),
      ).trim();
const fmt = () => new Intl.DisplayNames([lang], { type: "region" });
let view = null,
  playing = false,
  live = false,
  timer = 0,
  runningAt = null,
  cursor = 0,
  focus = null,
  followIndex = -1,
  selectedMode = "";
let lines = [],
  heldMonth = null,
  highlight = false;
const matches = (city) =>
  state.event
    ? qualifies(city, state.time, state.month, state.kind)
    : state.time + city.offset[state.month] >= 0;
const options = (el, items) =>
  el.replaceChildren(...items.map(([k, label]) => new Option(label, k)));
const ordered = () =>
  [...atlas].sort((a, b) => a[lang].localeCompare(b[lang], lang));
const count = (n) =>
  t(n + "곳", n + (n === 1 ? " city" : " cities"), n + "都市");
function changeCity(city, slot = 0, at = false) {
  highlight = true;
  if (!city) return;
  stop();
  if (!slot && state.compare === city) state.compare = state.selected;
  if (slot && state.selected === city) state.selected = state.compare;
  state[slot ? "compare" : "selected"] = city;
  if (at) state.time = -city.offset[state.month];
  focus = city;
  update();
}
function selected() {
  const menu = ordered().map((c) => [c.id, c[lang]]);
  $("refCities").innerHTML = [0, 1]
    .map(
      (i) =>
        `<article id="pair${i}"><div><select id="place${i}"></select><small id="shift${i}"></small></div><div><small id="day${i}"></small><strong id="time${i}"></strong></div><button id="go${i}"></button></article>`,
    )
    .join("");
  const country = fmt();
  for (const i of [0, 1]) {
    const key = "place" + i;
    options($(key), menu);
    announce(key, t("도시", "City", "都市") + " " + (i + 1));
    $(key).onchange = () => changeCity(byId($(key).value), i);
    const c = i ? state.compare : state.selected;
    $(key).value = c.id;
    put("shift" + i, utcLabel(c.offset[state.month]));
    $("shift" + i).title = country.of(c.code) + " · " + c.zone;
    put("go" + i, t("이곳 자정", "Midnight", "現地の0時"));
    $("go" + i).onclick = () => changeCity(c, i, true);
    announce("go" + i, c[lang] + " · " + $("go" + i).textContent);
  }
  $("presets").innerHTML = "";
  for (const [i, [a, b]] of pairs.entries()) {
    const btn = document.createElement("button");
    btn.textContent = [
      t("하루 차이", "24 h apart", "24時間差"),
      t("15분 차이", "15 min", "15分差"),
      t("계절 비교", "Seasons", "季節の差"),
    ][i];
    btn.dataset.sample = i;
    pressed(btn, a === state.selected.id && b === state.compare.id);
    btn.onclick = () => {
      stop();
      state.selected = byId(a);
      state.compare = byId(b);
      state.time = -state.selected.offset[state.month];
      focus = state.selected;
      update();
    };
    $("presets").append(btn);
  }
}
function anchor() {
  const a = state.selected,
    b = state.compare;
  const delta = Math.abs(a.offset[state.month] - b.offset[state.month]);
  const km = Math.round(distance(a, b)).toLocaleString(lang);
  const oneDay = delta === 1440;
  const change =
    Math.abs(a.offset[1 - state.month] - b.offset[1 - state.month]) - delta;
  put(
    "headline",
    oneDay
      ? t(
          `${km}km 거리인데 날짜가 달라요`,
          `${km} km apart, one day apart`,
          `${km} km先は別の日`,
        )
      : delta
        ? t(
            `두 도시의 시차는 ${pretty(delta)}`,
            `${pretty(delta)} apart`,
            `時差は${pretty(delta)}`,
          )
        : t("두 도시의 시각이 같아요", "The clocks agree", "2都市は同じ時刻"),
  );
  put(
    "why",
    oneDay
      ? t(
          "날짜변경선을 사이에 두고 두 시계는 같은 시각을 가리켜요. 아래에서 각 도시의 자정으로 이동해 보세요.",
          "Across the date line, the clocks agree but the calendars differ. Jump to midnight in either city.",
          "日付変更線を挟み、時計は同じでも日付は違います。両都市の0時を比べましょう。",
        )
      : change
        ? t(
            `${state.month ? "1월" : "7월"}의 시차는 ${pretty(delta + change)}입니다. 월을 바꿔 현지 시각을 비교하세요.`,
            `In ${state.month ? "January" : "July"} the difference is ${pretty(delta + change)}. Switch months to compare.`,
            `${state.month ? "1月" : "7月"}の時差は${pretty(delta + change)}。月を切り替えて比べましょう。`,
          )
        : t(
            "도시마다 시간대가 달라요. 각 도시의 자정으로 이동해 현지 날짜와 시간을 비교하세요.",
            "Jump to local midnight in each city and compare the dates and times.",
            "それぞれの都市の0時に移動し、現地の日付と時刻を比べます。",
          ),
  );
}
function schedule() {
  const { best, both, full } = bands();
  put(
    "everyone",
    t(
      `${full.length}회로 200곳 모두 포함하기`,
      `All 200 cities · ${full.length} sessions`,
      `全200都市が参加できる${full.length}回の予定`,
    ) + " →",
  );
  const optionsList = [best.time, both.left, both.right];
  const label = [
    t("단일 행사", "Single", "1回のみ"),
    t("첫 회차", "First of two", "2回中の1回目"),
    t("둘째 회차", "Second of two", "2回中の2回目"),
  ];
  const more = both.n - best.n;
  put(
    "headline",
    t(
      `두 번 열면 ${more}곳이 더 참여할 수 있어요`,
      `Two sessions reach ${more} more cities`,
      `2回なら、さらに${more}都市`,
    ),
  );
  put(
    "why",
    t(
      `한 번에 최대 ${best.n}곳, 두 번 합쳐 ${both.n}곳이에요. 한 도시가 두 번 참여할 수 있어도 한 번만 셉니다.`,
      `One session covers up to ${best.n} cities. Two cover ${both.n}, counting each city once.`,
      `1回では最大${best.n}都市。2回なら重複を除いて${both.n}都市です。`,
    ),
  );
  options(
    $("window"),
    windows.map(([a, b], i) => [i, hhmm(a) + "–" + hhmm(b)]),
  );
  $("window").value = String(state.kind);
  $("choices").replaceChildren();
  optionsList.forEach((v, i) => {
    const btn = document.createElement("button");
    btn.dataset.slot = v;
    btn.innerHTML = `<span>${label[i]} · ${momentText(v)} UTC</span><b>${count([best.n, both.first, both.second][i])}</b>`;
    btn.onclick = () => {
      stop();
      highlight = false;
      selectedMode = String(i);
      focus = centralCity(v);
      set(v);
    };
    $("choices").append(btn);
  });
  put(
    "footnote",
    t(
      "현지 날짜와 시간에 맞춰 30분 행사를 15분 간격으로 검토합니다. 도시별 가중치는 같고 휴일은 반영하지 않습니다.",
      "30-minute event, 15-minute start times on the local date. Equal weight per city. Holidays excluded from the model.",
      "現地の指定日に30分間。15分刻みで比較し、各都市を同じ重みで扱います。祝日は考慮しません。",
    ),
  );
}
function axis() {
  const a = minTime,
    b = ceiling();
  const bars = state.event
    ? bands().rows
    : sequence().map((x) => ({ time: x.time, n: x.list.length }));
  const peak = Math.max(...bars.map((x) => x.n));
  box.max = b;
  $("stripes").innerHTML = bars
    .map((row) => {
      const h = 3 + 58 * Math.sqrt(row.n / peak),
        x = (720 * (row.time - a)) / (b - a);
      return `<rect data-tick="${row.time}" x="${x - 1.4}" y="${62 - h}" width="${state.event ? 2.8 : 5.5}" height="${h}" rx="1.5"/>`;
    })
    .join("");
  put("from", momentText(a));
  put("until", momentText(b) + " UTC");
  announce(
    "stripes",
    state.event
      ? t(
          "시각별 참여 가능 도시 수",
          "Cities in the time window",
          "参加可能な都市数",
        )
      : t(
          "시각별로 자정이 되는 도시 수",
          "Cities reaching midnight",
          "0時を迎える都市数",
        ),
  );
}
function list() {
  const c = fmt(),
    text = $("find").value.trim().toLocaleLowerCase();
  const test = $("only").value;
  const normalize = (value) =>
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase()
      .replace(/[. -]/g, "");
  const phrase = normalize(text);
  const keys = atlas.filter((r) =>
    normalize(
      [r.ko, r.en, r.ja, r.zone, r.id, r.code, c.of(r.code)].join(" "),
    ).includes(phrase),
  );
  keys.sort(
    (a, b) =>
      b.offset[state.month] - a.offset[state.month] ||
      a[lang].localeCompare(b[lang], lang),
  );
  const leftOut = new Set(state.event ? bands().missed : []);
  const hit = keys.filter((r) =>
    test === "missed"
      ? leftOut.has(r.id)
      : test === "any" || matches(r) === (test === "yes"),
  );
  const fragment = document.createDocumentFragment();
  lines = [];
  for (const city of hit) {
    const el = document.createElement("a");
    el.href = "#stage";
    el.title = c.of(city.code) + " · " + city.zone;
    el.innerHTML = `<span>${city[lang]}</span><b></b>`;
    el.onclick = () => {
      if (state.event) {
        stop();
        highlight = true;
        focus = city;
        if (state.compare === city) state.compare = state.selected;
        state.selected = city;
        update();
      } else changeCity(city);
    };
    lines.push([city, el, el.lastElementChild]);
    fragment.append(el);
  }
  $("table").replaceChildren(fragment);
  syncList();
  put(
    "locations",
    t(
      `도시별 시각 · ${hit.length}곳`,
      `Local clocks · ${hit.length}`,
      `都市の時刻 · ${hit.length}都市`,
    ),
  );
  put(
    "notHere",
    hit.length
      ? ""
      : t(
          "조건에 맞는 도시가 없어요.",
          "No matching cities.",
          "該当する都市はありません。",
        ),
  );
}
function syncList() {
  for (const [city, el, line] of lines) {
    el.dataset.on = matches(city) ? "yes" : "no";
    line.textContent = momentText(state.time, city.offset[state.month]);
  }
}
function update() {
  const e = state.event;
  chrome("navStory", update);
  document.title =
    t("200개 도시의 자정", "Midnight in 200 cities", "200都市の午前0時") +
    " · Parallel Cities";
  const place = t("세계 지도", "World map", "世界地図");
  const back = byId(q.get("back")) || state.selected;
  $("navAtlas").href = "discover.html" + args() + "&city=" + back.id;
  const copy = {
    navStory: t("세계 시계", "World clock", "世界時計"),
    navList: t("도시별 시각", "City list", "都市一覧"),
    navAtlas: place,
    question: e
      ? t(
          "세계 행사를 몇 시에 열까요?",
          "When should a global event start?",
          "世界のイベント、何時に開く？",
        )
      : state.month
        ? t(
            "7월 1일은 어디서 먼저 시작될까요?",
            "Where does 1 July begin?",
            "7月1日はどこから始まる？",
          )
        : t(
            "새해는 어디에서 먼저 시작될까요?",
            "Where does the new year start?",
            "新年はどこから始まる？",
          ),
    kicker: t(
      `도시 200곳 · ${year()} 현지 시각`,
      `200 cities · ${year()} local time`,
      `200都市 · ${year()} 現地時刻`,
    ),
    waves: t("자정 릴레이", "Midnight wave", "午前0時リレー"),
    meeting: t("국제 행사 실험", "Plan an event", "イベント計画"),
    marked: e
      ? t("참여 가능", "Available", "参加可")
      : t("자정 통과", "Reached midnight", "0時通過"),
    future: e
      ? t("시간 외", "Outside window", "時間外")
      : t("전날", "Previous day", "前日"),
    ref: t("기준 시각 · UTC", "Reference · UTC", "基準時刻 · UTC"),
    seoul: t("서울 0시", "Seoul 00:00", "ソウル0時"),
    rightNow: t("지금", "Now", "現在"),
    january: t("1월 1일", "1 Jan", "1月1日"),
    july: t("7월 1일", "1 Jul", "7月1日"),
    availability: t("현지 허용 시간", "Local hours", "現地時間"),
    coverageText: e
      ? t("참여 가능", "available", "参加可能都市")
      : t("자정 통과", "past midnight", "0時通過"),
    earlier: e
      ? "−15 " + t("분", "min", "分")
      : t("‹ 이전", "‹ Prev", "‹ 前へ"),
    later: e ? "+15 " + t("분", "min", "分") : t("다음 ›", "Next ›", "次へ ›"),
    explain: e
      ? t(
          "참여 가능 여부는 지금 선택한 회차 기준입니다.",
          "Availability is for the selected start time.",
          "選択した開始時刻での参加可否です。",
        )
      : t(
          "막대 높이는 그 시각에 자정을 맞는 도시 수를 나타냅니다. 도시를 누르면 지도에서 찾습니다.",
          "Bars show how many cities reach midnight. Select a city to locate it.",
          "棒の高さは午前0時を迎える都市数です。都市を選ぶと地図に表示します。",
        ),
    about: t(
      "시간대 자료와 계산 기준",
      "Clock data and methods",
      "時差データと計算方法",
    ),
    science: t(
      "IANA 2026f 시간대 규칙을 2027년 1월과 7월의 두 날짜에 적용했습니다. 200곳은 이 지도의 도시만 셉니다. 서울은 비교 기준입니다. 거리는 도시 기준점 간 대권거리이며 점의 색은 날짜나 참여 조건을 표시합니다. 일출·일몰이나 실제 접속 기록은 아닙니다.",
      "IANA 2026f time-zone rules for two dates in 2027. The sample covers only these 200 cities. Seoul is an extra time reference. Distances are great-circle estimates between map points. Dots indicate dates or eligibility, not sunlight or attendance.",
      "IANA 2026fの規則を2027年の2日間に適用。対象はこの地図の200都市で、ソウルは時刻の基準です。距離は都市の基準点間の大圏距離。点は日付や参加条件を示し、日照や実際の参加記録を示すものではありません。",
    ),
  };
  for (const [id, v] of Object.entries(copy)) put(id, v);
  for (const [id, label] of Object.entries({
    closer: t("확대", "Zoom in", "拡大"),
    farther: t("축소", "Zoom out", "縮小"),
    reframe: t("처음 시점", "Reset view", "視点を戻す"),
    moment: t("기준 시각 조정", "Reference time", "基準時刻"),
    skyMap: t(
      "드래그로 회전 · 도시 선택",
      "Drag to rotate or choose a city",
      "ドラッグで回転、都市を選択",
    ),
    window: copy.availability,
    download: t(
      "200개 도시 시각 내려받기",
      "Download all 200 clocks",
      "全都市の時刻を保存",
    ),
  }))
    announce(id, label);
  $("choiceDay").hidden = e;
  $("planning").hidden = !e;
  for (const [id, v] of Object.entries({
    january: !state.month,
    july: !!state.month,
    waves: !e,
    meeting: e,
  }))
    pressed($(id), v);
  const search = t("도시·국가 검색", "City or country", "都市・国を検索");
  $("find").placeholder = search;
  announce("find", search);
  const saved = $("only").value || "any";
  options($("only"), [
    ["any", t("전체", "All cities", "すべて")],
    ["yes", copy.marked],
    ["no", copy.future],
  ]);
  if (e)
    $("only").add(
      new Option(
        t("두 번 모두 불가", "Miss both sessions", "両方参加不可"),
        "missed",
      ),
    );
  $("only").value = !e && saved === "missed" ? "any" : saved;
  announce("only", t("도시 필터", "City filter", "都市の絞り込み"));
  if (e) schedule();
  else {
    selected();
    anchor();
  }
  axis();
  set(state.time);
  if (isolated) {
    $("navAtlas").hidden = true;
    $("home").href = "#stage";
    for (const a of document.querySelectorAll("nav a[hidden]"))
      a.removeAttribute("href");
  }
  document.body.dataset.ready = "true";
}
function set(value, fast = false) {
  state.time = clamp(Math.round(value), minTime, ceiling());
  const v = state.time,
    time = choiceTime(v),
    stats = when(v, state.month, state.kind),
    events = sequence();
  const pos = events.filter((r) => r.time <= v);
  const j = pos.length - 1,
    group = pos.at(-1);
  put("total", String(state.event ? stats.open : stats.reached));
  put("utcNow", time.day + " " + time.time);
  box.value = String(v);
  box.setAttribute("aria-valuetext", momentText(v) + " UTC");
  $("hand").style.left =
    `calc(8px + (100% - 16px) * ${(v - minTime) / (ceiling() - minTime)})`;
  for (const el of $("stripes").children)
    (el.setAttribute(
      "fill",
      Number(el.dataset.tick) <= v ? "var(--accent)" : "var(--sub)",
    ),
      el.setAttribute("opacity", Number(el.dataset.tick) <= v ? "1" : ".4"));
  if (!state.event) {
    for (const [i, c] of [state.selected, state.compare].entries()) {
      const a = c.offset[state.month],
        z = choiceTime(v, a);
      put("day" + i, z.day);
      put("time" + i, z.time);
      $("pair" + i).dataset.on = v + a >= 0 ? "yes" : "no";
    }
    const head = group?.list[0];
    put(
      "where",
      group
        ? head[lang] +
            (group.list.length > 1
              ? t(
                  ` 등 ${group.list.length}곳`,
                  ` +${group.list.length - 1}`,
                  `ほか${group.list.length - 1}都市`,
                )
              : "") +
            " ⌄"
        : t("순서 보기", "Full list", "一覧を見る") + " ⌄",
    );
    announce(
      "where",
      t(
        "전체 도시 자정 순서 보기",
        "Show all local midnights",
        "全都市の午前0時を見る",
      ),
    );
    if (playing && j !== followIndex && group) {
      focus = head;
      followIndex = j;
    }
  } else {
    put(
      "where",
      t("서울", "Seoul", "ソウル") + " " + momentText(v, 540) + " ⌄",
    );
    announce(
      "where",
      t(
        "이 회차에 참여 가능한 도시 보기",
        "Show cities available for this session",
        "この時刻に参加可能な都市を見る",
      ),
    );
    [...$("choices").children].forEach((btn, i) =>
      pressed(
        btn,
        +btn.dataset.slot === v &&
          (!selectedMode || selectedMode === String(i)),
      ),
    );
  }
  $("earlier").disabled = v === minTime;
  $("later").disabled = v === ceiling();
  $("rightNow").hidden = !canLive();
  liveClock();
  pressed($("rightNow"), live);
  put(
    "ref",
    live
      ? t("기기 시각 · UTC", "Device · UTC", "端末時刻 · UTC")
      : t("기준 시각 · UTC", "Reference · UTC", "基準時刻 · UTC"),
  );
  $("rightNow").dataset.live = String(live);
  put(
    "mainToggle",
    playing
      ? t("Ⅱ 멈춤", "Ⅱ Pause", "Ⅱ 停止")
      : v === ceiling()
        ? t("↻ 다시", "↻ Replay", "↻ 再生")
        : t("▶ 재생", "▶ Play", "▶ 再生"),
  );
  if (!fast) {
    address({
      city: state.selected.id,
      other: state.compare.id,
      minute: v,
      now: live ? 1 : 0,
      mode: state.event ? "event" : "wave",
      kind: kindKeys[state.kind],
      month: state.month ? 7 : 1,
    });
    list();
  } else if (
    $("directory").getBoundingClientRect().top < innerHeight &&
    heldMonth !== v &&
    (!playing || v % 5 === 0)
  ) {
    heldMonth = v;
    if ($("only").value === "any") syncList();
    else list();
  }
  view?.({ ...state, dark, lang, motion, highlight }, playing, focus, fast);
  focus = null;
}

function stop() {
  playing = false;
  live = false;
  runningAt = null;
  cancelAnimationFrame(timer);
  timer = 0;
}
function tick(now) {
  if (!playing) return;
  if (runningAt !== null) cursor += Math.min(250, now - runningAt) * 0.06;
  runningAt = now;
  if (cursor >= ceiling()) {
    stop();
    focus = state.event ? null : byId("pagopago");
    set(ceiling());
    return;
  }
  if (Math.floor(cursor) !== state.time) set(Math.floor(cursor), true);
  timer = requestAnimationFrame(tick);
}
$("mainToggle").onclick = () => {
  if (playing || live) {
    stop();
    set(state.time);
    return;
  }
  live = false;
  playing = true;
  cursor = state.time >= ceiling() ? minTime : state.time;
  followIndex = -1;
  set(cursor, true);
  timer = requestAnimationFrame(tick);
};
function centralCity(v) {
  const fit = atlas.filter((c) => qualifies(c, v, state.month, state.kind));
  const mean = (f) => fit.reduce((n, c) => n + f((c.lon * Math.PI) / 180), 0);
  return fit.length
    ? {
        lon: (Math.atan2(mean(Math.sin), mean(Math.cos)) * 180) / Math.PI,
        lat: fit.reduce((n, c) => n + c.lat, 0) / fit.length,
      }
    : state.selected;
}
function move(t, c) {
  stop();
  highlight = false;
  selectedMode = "";
  focus = c;
  set(t);
}
function skip(side) {
  if (state.event) {
    move(state.time + step * side);
    return;
  }
  const g = sequence();
  if (side < 0) g.reverse();
  const x = g.find((r) => (r.time - state.time) * side > 0);
  move(x ? x.time : side > 0 ? ceiling() : minTime, x?.list[0]);
}
$("earlier").onclick = () => skip(-1);
$("later").onclick = () => skip(1);
$("seoul").onclick = () => move(-540, byId("tokyo"));
$("rightNow").onclick = () => {
  if (live) {
    stop();
    set(state.time);
    return;
  }
  stop();
  if (!canLive()) return;
  live = true;
  set(nowTime());
};
function liveClock() {
  if (live && canLive())
    put(
      "utcNow",
      momentText(state.time) +
        ":" +
        String(new Date().getUTCSeconds()).padStart(2, "0"),
    );
}
const syncNow = () => {
  if (document.hidden) return;
  liveClock();
  if (live && nowTime() !== state.time) {
    if (!canLive()) stop();
    set(nowTime());
  }
};
setInterval(syncNow, 1000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && playing) {
    stop();
    set(state.time);
  } else if (!document.hidden) syncNow();
});
box.oninput = () => {
  stop();
  selectedMode = "";
  set(+box.value, true);
};
box.onchange = () => set(+box.value);
function season(month) {
  stop();
  state.month = month;
  selectedMode = "";
  if (state.event) {
    state.time = bands().best.time;
    focus = centralCity(state.time);
    highlight = false;
    selectedMode = "0";
  }
  update();
}
$("january").onclick = () => season(0);
$("july").onclick = () => season(1);
$("waves").onclick = () => {
  stop();
  state.event = false;
  state.time = -state.selected.offset[state.month];
  update();
};
$("meeting").onclick = () => {
  stop();
  state.event = true;
  selectedMode = "0";
  state.time = bands().best.time;
  highlight = false;
  focus = centralCity(state.time);
  update();
};
$("window").onchange = () => {
  state.kind = +$("window").value;
  season(state.month);
};
$("find").oninput = list;
$("only").onchange = list;
$("download").onclick = () =>
  saveFile(
    "parallel-cities-" + year() + "-" + kindKeys[state.kind] + ".csv",
    listCSV(state.time, state.month, state.kind),
  );
async function main() {
  timetable(
    state,
    () => {
      stop();
      set(state.time);
    },
    move,
  );
  const data = rings || (await (await fetch("land.json")).json());
  view = await sky(data, q.get("view") === "flat", (id) =>
    changeCity(byId(id)),
  );
  if (q.get("now") === "1" && canLive()) {
    live = true;
    state.time = nowTime();
  }
  if (state.event) focus = centralCity(state.time);
  update();
}
main();
