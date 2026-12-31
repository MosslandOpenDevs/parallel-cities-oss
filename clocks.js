import {
  $,
  t,
  lang,
  motion,
  pressed,
  announce,
  put,
  chrome,
  dialog,
  saveFile,
  args,
  address,
} from "./world-ui.js";
import { plain, short, current, nextCase, calendarCSV } from "./clock-model.js";
import {
  titleOf,
  item,
  chapter,
  reading,
  routeName,
  titles,
  labels,
  correctText,
  answerPrompt,
  hintText,
  countLabel,
  choices,
  questionStep,
  duration,
} from "./clock-copy.js";
import { clockView, make } from "./clock-view.js";
import { cases } from "./clock-cases.js";
import { invoice } from "./clock-invoice.js";

const initial = Object.fromEntries(new URLSearchParams(location.search));
let s = current(initial),
  three = initial.view !== "2d";
let timer = 0,
  hold = 0,
  origin = "left";
const showClock = dialog("moment", "closeTime", () => $(origin));
const refresh = cases(choose);
const visual = clockView({
  inspect: openMoment,
  select(model) {
    three = model;
    draw();
    sync();
  },
  seek: (x) => seek(x),
});
const sync = () => address({ ...s.config, view: three ? "3d" : "2d" });
function reveal(id, force = false) {
  const el = $(id),
    b = el.getBoundingClientRect();
  if (force || b.top < 0 || b.top > innerHeight * 0.65) {
    el.scrollIntoView({
      block: "start",
      behavior: motion ? "smooth" : "instant",
    });
  }
}
function choose(city, raise = false) {
  stop();
  s = current({ city });
  render();
  if (raise || $("caseHead").getBoundingClientRect().top < 0)
    reveal("caseHead", true);
}
function change(part, record = false) {
  stop();
  s = current({ ...s.config, ...part });
  render(record);
}
function jumpButton() {
  const r = s.item,
    x = s.frame.x,
    target = s.target;
  const start = t("변경 직전", "Before change", "変更直前");
  const change = t("변경 직후", "After change", "変更直後");
  const order = t("주문 시각", "Order time", "注文時刻");
  if (s.remote)
    return s.config.range === "new"
      ? [start, r.initial, "original"]
      : [order, target.x, "new"];
  if (r.jump && x === r.initial) return [change, r.mid, "original"];
  if (target && x !== target.x) return [order, target.x, "original"];
  if (r.jump) return [start, r.initial, "original"];
  return [order, r.mid, "original"];
}
function draw() {
  visual.view(s, s.frame, three);
  const [word, to, range] = jumpButton();
  put("keyFrame", word);
  $("keyFrame").disabled = s.config.range === range && to === s.frame.x;
  $("keyFrame").dataset.to = to;
  put(
    "run",
    timer
      ? t("Ⅱ 정지", "Ⅱ Pause", "Ⅱ 停止")
      : t("▶ 재생", "▶ Play", "▶ 再生"),
  );
  pressed($("run"), timer);
}
function stop() {
  if (!timer) return;
  clearInterval(timer);
  timer = hold = 0;
  draw();
  sync();
}
function seek(x, playing = false, update = true) {
  if (!playing) stop();
  if (!Number.isInteger(x) || x < s.first || x > s.last) return;
  s.config.cursor = x;
  s.frame = s.item.at(x);
  draw();
  if (!playing && update) sync();
}
// A clock jump has two landmarks a minute apart. Show each without
// interpolating through a wall time that did not exist.
function play() {
  if (timer) return stop();
  const scene = $("scene").getBoundingClientRect();
  if (
    scene.height <= innerHeight &&
    (scene.top < -1 || scene.bottom > innerHeight + 1)
  )
    $("scene").scrollIntoView({
      block: "center",
      behavior: motion ? "smooth" : "instant",
    });
  if (s.frame.x >= s.last) seek(s.first);
  const marks = new Set([
    s.item.initial,
    s.item.mid,
    s.last,
    ...s.item.slots.map((o) => o.event.x),
  ]);
  hold = s.frame.x === s.item.initial ? 2 : 0;
  timer = setInterval(() => {
    if (hold) {
      hold--;
      return;
    }
    let x = s.frame.x + 1;
    while (x < s.frame.x + 3 && !marks.has(x)) x++;
    seek(x, true);
    if (marks.has(x)) hold = 7;
    if (x === s.last) stop();
  }, 120);
  draw();
}
$("run").onclick = play;
$("minus").onclick = () => seek(s.frame.x - 1);
$("plus").onclick = () => seek(s.frame.x + 1);
$("keyFrame").onclick = () => {
  const [, cursor, range] = jumpButton();
  if (range === s.config.range) seek(cursor);
  else change({ cursor, range });
};
$("seek").oninput = () => seek(s.first + Number($("seek").value), false, false);
$("seek").onchange = sync;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
window.addEventListener("pagehide", stop);
$("tryFrame").onclick = () => {
  const r = s.item;
  seek(
    r.mid !== s.frame.x ? r.mid : r.kind === "one" ? r.options[0].x : r.initial,
  );
  reveal("scene");
};
$("next").onclick = () => choose(nextCase(s.item.city));
$("prev").onclick = () => choose(nextCase(s.item.city, -1));
$("nextCity").onclick = () => choose(nextCase(s.item.city), true);
$("again").onclick = () => choose(s.item.city);
$("revise").onclick = () =>
  change({
    pick: "",
    bill: "quote",
    show: "story",
    range: "original",
    cursor: s.item.mid,
  });
$("traceBill").onclick = () => reveal("details", true);
$("returnBill").onclick = () => reveal("columns", true);
function openMoment(side) {
  stop();
  origin = side ? "right" : "left";
  const r = s.item,
    dir = side ? "right" : "left",
    city = side ? r.b : r.a;
  const jump = r.jump,
    delta = jump ? (side ? jump.db : jump.da) : 0;
  const selected = s.target?.x ?? r.mid;
  const list = [[t("재생 중인 시각", "Player time", "再生位置"), s.frame]];
  if (jump) {
    list.push(
      [t("변경 1분 전", "Minute before", "変更1分前"), jump.before],
      [t("변경 직후", "First minute after", "変更直後"), jump.after],
    );
  }
  for (const slot of r.slots) {
    list.push([choices()[slot.id], slot.event]);
  }
  put("momentTitle", city[lang]);
  put("zone", city.zone + " · " + s.frame[dir].utc);
  $("breakdown").replaceChildren(
    ...list.map(([name, f]) => {
      const b = make("button");
      b.dataset.minute = f.x;
      b.append(
        make("span", name),
        make("b", plain(f[dir].wall)),
        make("small", plain(f.stamp) + " UTC"),
      );
      if (name === list[0][0]) b.setAttribute("aria-current", "time");
      const far = Math.abs(f.x - r.mid) > 120;
      b.disabled = far && s.booking?.event.x !== f.x;
      if (b.disabled)
        b.title = t(
          "주문서에서 새 시각을 먼저 선택하세요.",
          "Select this replacement on the order first.",
          "先に注文でこの時刻を選んでください。",
        );
      b.onclick = () => {
        $("moment").close();
        if (f.x < s.first || f.x > s.last)
          change({ range: far ? "new" : "original", cursor: f.x });
        else seek(f.x);
      };
      return b;
    }),
  );
  put(
    "history",
    !delta
      ? t(
          "이 도시의 UTC 시차는 조회 범위에서 바뀌지 않습니다.",
          "This city's UTC offset stays the same in the reference window.",
          "対象期間中、この都市の時差は変わりません。",
        )
      : t(
          "이 도시의 시계가 " +
            duration(Math.abs(delta)) +
            (delta > 0 ? " 앞으로 이동했습니다." : " 뒤로 돌아갔습니다."),
          "The local clock moved " +
            (delta > 0 ? "ahead " : "back ") +
            duration(Math.abs(delta)) +
            ".",
          "現地の時計が" +
            duration(Math.abs(delta)) +
            (delta > 0 ? "進みました。" : "戻りました。"),
        ),
  );
  put(
    "selectedRecord",
    s.target
      ? t("주문 시각 보기", "Show order time", "注文時刻へ")
      : t("변경 시각 보기", "Show change", "変更時刻へ"),
  );
  $("selectedRecord").onclick = () => {
    $("moment").close();
    if (selected < s.first || selected > s.last)
      change({ cursor: selected, range: "new" });
    else seek(selected);
  };
  $("hoursCSV").onclick = () =>
    saveFile(
      "two-clocks-" + r.city + "-" + s.config.range + ".csv",
      calendarCSV(s.config),
    );
  showClock();
}

function question() {
  const { item: r, config: c, q, solved } = s;
  $("askPane").hidden = solved;
  $("solvedPane").hidden = !solved || c.show === "receipt";
  if (!solved) {
    put("askText", answerPrompt(r));
    put("tip", hintText(r));
    const failed = c.guess >= 0;
    put(
      "outcome",
      !failed
        ? ""
        : q.type === "count"
          ? t(
              "다시 확인해 보세요. 변경 직전과 직후의 시각이 이어지나요?",
              "Try again. Does the clock move by just one minute?",
              "もう一度。変更の前後は1分違いでしょうか？",
            )
          : t(
              "두 도시의 날짜와 분까지 다시 살펴보세요.",
              "Try comparing the days and the minutes again.",
              "日付と分をもう一度見てください。",
            ),
    );
    $("answers").dataset.quiz = q.type;
    $("answers").replaceChildren(
      ...q.values.map((v, i) => {
        const b = make("button", q.type === "count" ? countLabel(v) : plain(v));
        b.dataset.guess = i;
        pressed(b, i === c.guess);
        b.onclick = () => {
          const pass = q.correct === i;
          change(
            {
              guess: i,
              cursor: pass
                ? r.kind === "one"
                  ? r.options[0].x
                  : r.mid
                : s.frame.x,
            },
            pass,
          );
          if (pass) $("truth").focus({ preventScroll: true });
          else $("answers").children[i].focus({ preventScroll: true });
        };
        return b;
      }),
    );
    return;
  }
  if (c.show === "receipt") return;
  put("truth", correctText(r));
  put("why", reading(r.city));
  put("zero", "0.000 MOC");
  put("confirmTitle", questionStep(r));
  $("offers").replaceChildren(
    ...r.slots.map(({ id, event: f }) => {
      const b = make("button");
      b.dataset.choice = id;
      b.append(
        make("b", choices()[id]),
        make("span", plain(f.left.wall) + " · " + f.left.utc),
        make("small", r.b[lang] + " · " + short(f.right.wall)),
        make("strong", "→"),
      );
      b.onclick = () => {
        change({
          pick: id,
          bill: "quote",
          show: "receipt",
          range: "new",
          cursor: f.x,
        });
        $("checkTitle").focus({ preventScroll: true });
      };
      return b;
    }),
  );
}
function render(record = false) {
  stop();
  const { item: r } = s;
  chrome("navClock", render);
  for (const [id, text] of Object.entries(titles())) put(id, text);
  for (const [id, text] of Object.entries(labels())) announce(id, text);
  $("navDiscover").href = $("atlas").href =
    "discover.html" + args() + "&city=" + r.city + "&study=clock-" + r.city;
  $("motion").title = $("motion").textContent;
  put(
    "motion",
    motion
      ? t("동작 끄기", "Still", "動き停止")
      : t("동작 켜기", "Animate", "動かす"),
  );
  pressed($("motion"), motion);
  put("prompt", titleOf(r.city));
  put(
    "topic",
    String(r.n + 1).padStart(2, "0") + " / 30  ·  " + chapter(r.chapter),
  );
  document.title = titleOf(r.city) + " · Parallel Cities";
  put("product", item(r));
  put("buyer", routeName(r));
  put("fee", t("모의 ", "Sim. ", "模擬 ") + r.price + " MOC");
  put("requested", plain(s.booking?.event.left.wall ?? r.stamp));
  const adjusted = !!s.booking && s.booking.event.left.wall !== r.stamp;
  $("oldStamp").hidden = !adjusted;
  put(
    "oldStamp",
    adjusted
      ? t("처음 요청한 시각", "Original request", "当初の指定時刻") +
          " · " +
          plain(r.stamp)
      : "",
  );
  if (s.booking) {
    put(
      "labelOrder",
      t("AI가 선택한 기록", "Record to verify", "AIが選んだ記録"),
    );
    if (r.kind === "fold")
      put("product", item(r) + " · " + choices()[s.booking.id]);
  }
  $("contract").dataset.phase = s.booking
    ? "booked"
    : s.solved
      ? "solved"
      : "open";
  $("story").dataset.step = s.booking ? "receipt" : s.solved ? "book" : "quiz";
  refresh(r, record === true);
  question();
  invoice(s, (bill) => change({ bill }));
  visual.scale(s);
  draw();
  sync();
  $("desk").dataset.ready = r.city;
}
render();
