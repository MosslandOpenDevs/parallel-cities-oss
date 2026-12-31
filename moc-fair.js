import {
  $,
  lang,
  t,
  pressed,
  put,
  chrome,
  motion,
  dark,
  args,
  address,
} from "./world-ui.js";
import {
  fair,
  settingsFor,
  next,
  parts,
  topics,
  names,
  limits,
  plans,
  money,
  count,
} from "./moc-fair-model.js";
import { runBook } from "./moc-fair-ledger.js";
import { presentation } from "./moc-fair-stage.js";
import { createStudio } from "./moc-fair-view.js";
import {
  badge,
  bill,
  cap,
  setName,
  guidance,
  headers,
  issues,
  actions,
} from "./moc-fair-words.js";
import { flat, cards, facts, audit } from "./moc-fair-details.js";
import { player } from "./moc-fair-player.js";
import { panels, option } from "./moc-fair-panels.js";

const q = new URLSearchParams(location.search);
let s = fair(Object.fromEntries(q)),
  o = null;
let studio = null,
  failed = false,
  awake = true,
  modal = false;
let generation = 0,
  busy = false;
const finished = new Set();
const canvas = $("showcase");
const at = $("tabletop");
const tour = player(
  () => s,
  (open) => {
    modal = open;
    if (!open && new URL(location.href).searchParams.has("tour")) {
      const old = new URL(location.href);
      old.searchParams.delete("tour");
      try {
        history.replaceState(null, "", old.href);
      } catch {}
    }
    wake();
  },
  (target) => {
    if (busy) return;
    run(fair(target));
    $("fair").scrollIntoView({ block: "start" });
  },
);
let firstTour = q.get("tour") === "1";
const api = panels(
  () => ({ s, o }),
  change,
  (open) => {
    modal = open;
    wake();
  },
  finished,
);
function wake() {
  studio?.active(s.config.view === "studio" && awake && !modal && !failed);
}
new IntersectionObserver((entries) => {
  awake = entries.at(-1).isIntersecting;
  wake();
}).observe(at);
const groupButtons = (parent, items, attr) => {
  const row = $(parent);
  row.innerHTML = items
    .map((v) => `<button type="button" data-${attr}="${v}"></button>`)
    .join("");
};
groupButtons("lenses", topics, "focus");
groupButtons("cityTiles", parts, "focus");
groupButtons("lensPlans", plans, "set");
groupButtons("clockChoice", [1, 0], "card");
groupButtons("powerPicks", ["median", "gap", "full"], "wh");
function buttonGroup(id, captions, index) {
  Array.from($(id).children).forEach((node, i) => {
    if (node.innerHTML !== captions[i]) node.innerHTML = captions[i];
    pressed(node, i === index);
  });
}
function setupLens() {
  const { config: c } = s;
  const lenses = [
    t("전체", "All", "全体"),
    t("사진", "Photos", "写真"),
    t("시계", "Clocks", "時計"),
    t("충전", "Robot", "充電"),
    t("지갑", "Wallet", "財布"),
  ];
  buttonGroup(
    "lenses",
    topics.map((id, i) => badge(id) + `<span>${lenses[i]}</span>`),
    topics.indexOf(c.focus),
  );
  for (const id of ["lenses", "cityTiles", "plan"])
    $(id).onclick = (e) => {
      const node = e.target.closest("[data-focus]");
      if (node)
        change({
          focus:
            node.dataset.focus === s.config.focus ? "wide" : node.dataset.focus,
        });
    };
}
function context(m) {
  const { config: c, f, sun } = s;
  const e = m.badClock ? f.other : f.request.booking.event;
  const labels = [
    c.view === "studio"
      ? t(
          "전시대를 눌러 확대 · 드래그로 회전",
          "Select to focus · drag to rotate",
          "展示を選んで拡大 · ドラッグで回転",
        )
      : t(
          "각 전시를 눌러 세부 정보를 확인하세요.",
          "Select a station for details.",
          "展示を選んで詳細を確認。",
        ),
    t(
      `사진 A는 무료 · 총 ${count(m.mask)}개 · 목표 ${f.aim}개`,
      `A is free · ${count(m.mask)} lights · need ${f.aim}`,
      `写真Aは無料 · 光${count(m.mask)}個 · 目標${f.aim}個`,
    ),
    f.request.item.a[lang] +
      " " +
      e.left.wall.replace("T", " ") +
      " ⇄ " +
      f.request.item.b[lang] +
      " " +
      e.right.wall.replace("T", " "),
    c.date +
      " · " +
      t(
        `태양광 ${sun.free} Wh + 충전 ${m.wh - sun.free} Wh`,
        `Solar ${sun.free} Wh + charger ${m.wh - sun.free} Wh`,
        `太陽光 ${sun.free} Wh + 充電 ${m.wh - sun.free} Wh`,
      ),
    (o
      ? t("지급액", "Paid", "支払額")
      : t("예약 예정", "Proposed", "確保予定")) +
      " " +
      bill(m.amount) +
      " · " +
      t("총예산", "Budget", "予算") +
      " " +
      cap(c.limit),
  ];
  put(
    "howView",
    failed
      ? t(
          "이 환경에서는 2D로 표시합니다.",
          "2D view on this device.",
          "この環境では2D表示です。",
        )
      : labels[topics.indexOf(c.focus)],
  );
}
function draw(m) {
  if (s.config.view === "studio" && !studio && !failed) {
    try {
      if (
        !canvas.getContext("webgl2", {
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        })
      )
        throw new Error("no WebGL 2");
      studio = createStudio(canvas, (focus) => change({ focus }));
    } catch {
      fallback();
      return;
    }
  }
  const spatial = s.config.view === "studio" && !failed;
  pressed($("mode3"), spatial);
  pressed($("mode2"), !spatial);
  $("mode3").disabled = failed;
  canvas.hidden = !spatial;
  $("zoomSet").hidden = !spatial;
  $("motion").hidden = !spatial;
  $("plan").hidden = spatial;
  $("viewBox").dataset.mode = spatial ? "3d" : "flat";
  context(m);
  wake();
  if (spatial) {
    try {
      studio.place(m, { lang, dark, motion });
    } catch (e) {
      console.warn("3D unavailable", e);
      fallback();
    }
  } else {
    flat(m);
  }
}
function fallback() {
  failed = true;
  studio?.active(false);
  s = next(s, { view: "flat" });
  draw(presentation(s, o));
  if (!busy) address(s.config);
}
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  fallback();
});
$("mode3").onclick = () => change({ view: "studio" });
$("mode2").onclick = () => change({ view: "flat" });
for (const [id, k] of [
  ["near", "in"],
  ["far", "out"],
  ["homeView", "reset"],
])
  $(id).onclick = () => studio?.control(k);
function quoteGraph() {
  const { bid: b, config: c } = s;
  const kind = o
    ? [o.pay, o.hold, c.limit - o.pay - o.hold]
    : [b.total, c.limit, Math.abs(c.limit - b.total)];
  const above = b.shortage > 0;
  const labels = o
    ? [
        t("지급", "Paid", "支払済"),
        t("확보 중", "Held", "確保中"),
        t("잔액", "Free", "残高"),
      ]
    : [
        t("예약 예정", "Quote", "確保予定"),
        t("예산", "Budget", "予算"),
        above ? t("초과", "Over", "超過") : t("남는 금액", "Left", "残額"),
      ];
  const portions = o ? kind : b.reserved;
  const max = o ? c.limit : Math.max(c.limit, b.total);
  $("gauge").dataset.alert = String(above);
  $("gauge").dataset.live = String(!!o);
  const bar = $("allocation");
  if (!bar.childNodes.length) bar.innerHTML = "<i></i><i></i><i></i><em></em>";
  bar.setAttribute("aria-hidden", "true");
  portions.forEach(
    (n, i) => (bar.children[i].style.width = (n / max) * 100 + "%"),
  );
  bar.lastElementChild.style.left = (c.limit / max) * 100 + "%";
  bar.lastElementChild.hidden = !above;
  $("quoteNums").innerHTML = kind
    .map((v, i) => `<span><small>${labels[i]}</small><b>${money(v)}</b></span>`)
    .join("");
}
function controls() {
  const { config: c, active, sun, f, bid: b } = s;
  const editing = c.step === "draft";
  const initial =
    b.set === s.raw.set && b.wh === s.raw.wh && b.card === s.raw.card;
  $("maxPay").innerHTML = limits.map((n) => option(n, cap(n))).join("");
  $("maxPay").value = c.limit;
  $("maxPay").disabled = !editing;
  $("draftFields").hidden = !editing;
  $("evidence").hidden = editing;
  $("startAgain").hidden = !editing || initial;
  $("errorLine").hidden = !editing;
  const labels = issues();
  $("mistakes").innerHTML = ["all", ...active, "none"]
    .map((k) => option(k, labels[k]))
    .join("");
  $("mistakes").value = c.fault;
  const table = plans.map(
    (v, i) => `${setName(v)}<small>${money(f.terrain.rows[i].fee)}</small>`,
  );
  buttonGroup("lensPlans", table, plans.indexOf(c.set));
  buttonGroup(
    "clockChoice",
    [
      t("구입", "Buy", "購入") + " · " + money(f.timePrice),
      t("제외", "Skip", "なし"),
    ],
    1 - c.card,
  );
  const picks = [sun.median, sun.ask, 150];
  buttonGroup(
    "powerPicks",
    [
      t("3일 기준", "3 days", "3日基準"),
      sun.possible
        ? t("필요량", "Needed", "必要量")
        : t("상한까지", "Capped", "上限"),
      t("최대", "Max", "最大"),
    ].map((v, i) => v + " " + picks[i]),
    c.wh === sun.ask ? 1 : picks.indexOf(c.wh),
  );
  $("powerPicks").lastElementChild.hidden = sun.ask === 150;
  $("powerPicks").firstElementChild.hidden = false;
  $("volume").value = c.wh;
  put("whText", c.wh + " Wh");
  $("volume").setAttribute("aria-valuetext", c.wh + " Wh");
  $("tune").dataset.lens = c.focus;
  audit(s, o);
}
const navigate = (delta) =>
  change({ city: names[(s.f.slot + delta + names.length) % names.length] });
$("prevRoom").onclick = () => navigate(-1);
$("nextRoom").onclick = () => navigate(1);
$("maxPay").onchange = (e) => change({ limit: Number(e.target.value) });
$("mistakes").onchange = (e) => change({ fault: e.target.value });
$("lensPlans").onclick = (e) => {
  const n = e.target.closest("[data-set]");
  if (n) change({ set: n.dataset.set });
};
$("clockChoice").onclick = (e) => {
  const n = e.target.closest("[data-card]");
  if (n) change({ card: n.dataset.card });
};
$("powerPicks").onclick = (e) => {
  const n = e.target.closest("[data-wh]");
  if (n)
    change({
      wh: { median: s.sun.median, gap: s.sun.ask, full: 150 }[n.dataset.wh],
    });
};
$("volume").oninput = (e) => change({ wh: Number(e.target.value) });
$("evidence").onclick = (e) => {
  const node = e.target.closest("[data-correct]");
  if (!node) return;
  const i = Number(node.dataset.correct);
  change({ fixed: s.config.fixed | (1 << i), focus: parts[i] });
};
$("startAgain").onclick = () => change(settingsFor(s.raw));
function action(id, pair) {
  const el = $(id);
  el.hidden = !pair;
  if (!pair) return;
  const [caption, job] = pair;
  el.textContent = caption;
  el.dataset.action = job;
  el.onclick = () => {
    if (job === "fit") change(settingsFor(s.best));
    if (job === "hold") change({ step: "held" });
    if (job === "inspect" || job === "fixed" || job === "replay")
      change({ step: job });
    if (job === "next") {
      navigate(1);
      if ($("viewBox").getBoundingClientRect().top < 0)
        $("fair").scrollIntoView({ block: "start" });
    }
    if (job === "edit") change({ step: "draft" });
    if (job === "book") api.showReceipt();
    if (job === "day") api.pick();
    if (job === "raw") change(settingsFor(s.raw));
  };
}
function show() {
  const c = s.config;
  const model = presentation(s, o);
  chrome("navFair", show);
  $("motion").title = $("motion").textContent;
  const home = q.get("back"),
    study = q.get("backStudy");
  const city = /^[a-z0-9-]{1,36}$/.test(home || "") ? home : s.f.city;
  const pin =
    home === city && /^[a-z0-9-]{1,72}$/.test(study || "")
      ? study
      : "festival-" + s.f.city;
  $("navDiscover").href =
    "discover.html" + args() + "&city=" + city + "&study=" + pin;
  headers(s);
  tour.refresh();
  setupLens();
  quoteGraph();
  controls();
  $("fair").dataset.step = c.step;
  $("fair").dataset.city = c.city;
  $("fair").dataset.score = o ? o.score : s.bid.score;
  $("fair").dataset.solved = String(s.solved);
  $("fair").dataset.review = String(c.fixed);
  const rec = guidance(s, o);
  put("finding", rec.title);
  put("tip", rec.tip);
  $("nextAdvice").dataset.warn = String(rec.warn);
  action("mainAction", rec.primary);
  action("alternative", rec.other);
  $("receipt").hidden = !o || c.step === "replay";
  $("linksRow").hidden = !o;
  action("retry", o ? rec.reset : null);
  const caption = actions()[c.step];
  const progress = o ? o.score : s.bid.score;
  put(
    "quoteTitle",
    o
      ? caption + " · " + t("준비", "Ready", "準備") + " " + progress + "/3"
      : t("모의 견적", "Test quote", "模擬見積もり") +
          " · " +
          t("목표", "Goals", "目標") +
          " " +
          progress +
          "/3",
  );
  facts(s);
  cards(model);
  draw(model);
  address(s.config);
  document.body.dataset.ready = "true";
  if (firstTour) {
    firstTour = false;
    tour.start();
  }
}
function run(target) {
  const before = ++generation;
  const complete = (order) => {
    if (before !== generation) return;
    s = target;
    o = order;
    if (
      o?.score === 3 &&
      s.solved &&
      s.config.date === s.f.date &&
      s.config.start === s.f.start &&
      s.config.limit === 1000
    )
      finished.add(s.f.city);
    busy = false;
    $("orderBox").removeAttribute("aria-busy");
    $("orderBox").inert = false;
    show();
  };
  if (target.config.step === "draft") {
    complete(null);
    return;
  }
  busy = true;
  $("orderBox").setAttribute("aria-busy", "true");
  $("orderBox").inert = true;
  runBook(target.config)
    .then((order) => {
      if (!order.ok) throw new Error("invalid order");
      complete(order);
    })
    .catch((problem) => {
      if (before !== generation) return;
      console.error(problem);
      complete(next(target, { step: "draft" }));
      put(
        "finding",
        t(
          "검증을 마치지 못해 정산을 중단했습니다.",
          "Verification failed. Settlement stopped.",
          "検証が完了せず、精算を停止しました。",
        ),
      );
      put(
        "tip",
        t(
          "견적과 브라우저 환경을 확인하세요.",
          "Check the quote and browser.",
          "見積もりとブラウザをご確認ください。",
        ),
      );
    });
}
function change(fields) {
  if (busy) return;
  const newer = next(s, fields);
  if (Object.keys(fields).every((v) => ["focus", "view"].includes(v))) {
    s = newer;
    show();
    return;
  }
  run(newer);
}
run(s);
