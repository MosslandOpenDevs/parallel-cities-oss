import {
  $,
  restoreFocus,
  lang,
  t,
  dark,
  motion,
  put,
  announce,
} from "./world-ui.js";
import {
  sequence,
  beats,
  duration,
  storyText,
  sceneNumber,
} from "./moc-fair-story.js";
import { createStudio } from "./moc-fair-view.js";
import { presentation } from "./moc-fair-stage.js";
import { stations, two } from "./moc-fair-words.js";
import { flat } from "./moc-fair-details.js";
import { names } from "./moc-fair-model.js";

const phases = [
  "intro",
  "photo",
  "clock",
  "power",
  "hold",
  "reject",
  "fixed",
  "end",
];
const elms = ["tourLocation", "tourPoint", "tourStory", "tourCount"];
const stamp = (ms) => "0:" + two(Math.floor(ms / 1000));
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export function player(get, onState, onPick) {
  const dialog = $("walkthrough"),
    canvas = $("cinema3"),
    plan = $("cinema2"),
    rail = $("scrub");
  let model = null,
    flatOnly = false,
    city = null,
    notices = [],
    seq = null;
  let running = false,
    time = 0,
    revision = 0,
    last = null,
    i = -1,
    raf = 0,
    open = false;
  let source = null,
    usingMotion = false,
    quiet = false;
  function switchView() {
    const frame = seq.scenes[i],
      m = presentation(frame.s, frame.order);
    if (!flatOnly && !model) {
      try {
        if (
          !canvas.getContext("webgl2", {
            alpha: true,
            antialias: true,
            powerPreference: "low-power",
          })
        )
          throw new Error("no context");
        model = createStudio(canvas, () => {});
      } catch {
        flatOnly = true;
      }
    }
    canvas.hidden = flatOnly;
    plan.hidden = !flatOnly;
    if (!flatOnly)
      try {
        model.active(true);
        model.place(m, {
          lang,
          dark,
          motion: running && usingMotion && !reduced(),
        });
      } catch {
        flatOnly = true;
        canvas.hidden = true;
        plan.hidden = false;
        model?.active(false);
      }
    if (flatOnly) flat(m, plan);
    dialog.dataset.mode = flatOnly ? "flat" : "studio";
  }
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    flatOnly = true;
    if (open && seq && i >= 0) switchView();
  });
  const buttons = () => {
    const end = time >= duration;
    const name = end
      ? t("다시 보기", "Replay", "もう一度")
      : running
        ? t("멈추기", "Pause", "一時停止")
        : t("재생", "Play", "再生");
    const sign = end ? "↺" : running ? "Ⅱ" : "▶";
    put("roll", sign + " " + name);
    announce("roll", name);
    $("roll").dataset.status = end
      ? "complete"
      : running
        ? "playing"
        : "paused";
    $("backBeat").disabled = i <= 0;
    $("nextBeat").disabled = i >= phases.length - 1;
    $("roll").disabled = $("tryThis").disabled = !seq;
  };
  const progress = () => {
    const pos = Math.min(duration, Math.max(0, time));
    const text = stamp(pos) + " / " + stamp(duration);
    rail.value = String(Math.floor(pos));
    rail.style.setProperty("--play", String((pos / duration) * 100) + "%");
    if ($("readTime").textContent !== text) {
      put("readTime", text);
      rail.setAttribute("aria-valuetext", text);
    }
  };
  function draw(force = false) {
    if (!open || !seq) return;
    const j = sceneNumber(time);
    if (j !== i || force) {
      const moving = j !== i;
      i = j;
      dialog.dataset.frame = String(i);
      dialog.dataset.part = phases[i];
      $("take").textContent = two(i + 1) + " / " + two(phases.length);
      for (const [n, label] of notices[i].entries()) put(elms[n], label);
      $("spoken").setAttribute("aria-live", running ? "off" : "polite");
      switchView();
      if (
        moving &&
        running &&
        usingMotion &&
        !reduced() &&
        $("spoken").animate
      ) {
        $("spoken").animate(
          [
            { opacity: 0.42, transform: "translateY(4px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 205, easing: "ease-out" },
        );
      }
      buttons();
    }
    progress();
  }
  function tick(now) {
    raf = 0;
    if (!open || !seq || !running || document.hidden) return;
    if (last !== null)
      time = Math.min(duration, time + Math.max(0, Math.min(250, now - last)));
    last = now;
    if (time >= duration) {
      play(false);
      return;
    }
    draw();
    raf = requestAnimationFrame(tick);
  }
  function play(yes) {
    if (!seq) return;
    cancelAnimationFrame(raf);
    raf = 0;
    last = null;
    running = !!yes;
    if (running && time >= duration) time = 0;
    draw(true);
    if (running && !document.hidden) raf = requestAnimationFrame(tick);
  }
  function jump(n) {
    if (!seq) return;
    time = Math.max(0, Math.min(duration, n));
    play(false);
  }
  function cleanup() {
    if (!open) return;
    open = running = false;
    cancelAnimationFrame(raf);
    raf = 0;
    last = null;
    revision++;
    seq = null;
    i = -1;
    model?.active(false);
    onState(false);
    restoreFocus(dialog, source);
  }
  async function load(cityId, go) {
    const rev = ++revision;
    running = false;
    time = 0;
    last = null;
    i = -1;
    seq = null;
    city = cityId;
    cancelAnimationFrame(raf);
    raf = 0;
    model?.active(false);
    dialog.setAttribute("aria-busy", "true");
    delete dialog.dataset.frame;
    canvas.hidden = plan.hidden = true;
    $("scrub").disabled = true;
    put(
      "tourLabel",
      t(
        "모의 거래 · 기본 조건",
        "Simulation · default case",
        "模擬取引 · 初期設定",
      ),
    );
    put(
      "tourPoint",
      t("전시를 준비하고 있어요", "Preparing the exhibition", "展示を準備中"),
    );
    for (const elm of ["tourLocation", "tourCount", "tourStory"]) put(elm, "");
    buttons();
    progress();
    try {
      const next = await sequence(cityId);
      if (!open || rev !== revision) return;
      seq = next;
      notices = storyText(seq, lang);
      dialog.dataset.city = cityId;
      put("tourLabel", stations(seq.initial).join("  ·  "));
      $("scrub").disabled = false;
      play(go);
    } catch (problem) {
      if (!open || rev !== revision) return;
      console.error(problem);
      put(
        "tourPoint",
        t(
          "이 기기에서 거래 기록을 재현하지 못했어요.",
          "Cannot reproduce the receipt on this device.",
          "取引記録を再現できませんでした。",
        ),
      );
    } finally {
      if (open && rev === revision) dialog.removeAttribute("aria-busy");
    }
  }
  function start() {
    if (open) return;
    const active = get();
    flatOnly =
      active.config.view === "flat" ||
      (!!model && canvas.getContext("webgl2")?.isContextLost());
    open = true;
    usingMotion = motion;
    quiet = !motion || reduced();
    source = $("showMe");
    onState(true);
    put(
      "tourKind",
      t(
        "1 MOC 세계 전시 · 기본 조건 모의 결제",
        "1 MOC exhibition · simulated example",
        "1 MOC世界展 · 初期条件の模擬決済",
      ),
    );
    put(
      "tryThis",
      t("이 조건으로 직접 해보기", "Try these settings", "この条件で試す"),
    );
    put("newStop", t("다른 전시", "Next exhibition", "次の展示") + " →");
    for (const [id, text] of Object.entries({
      backBeat: t("이전 장면", "Previous scene", "前の場面"),
      nextBeat: t("다음 장면", "Next scene", "次の場面"),
      scrub: t("재생 위치", "Playback position", "再生位置"),
      closeTour: t(
        "닫고 내 견적으로",
        "Close and keep my quote",
        "閉じて見積もりに戻る",
      ),
    }))
      announce(id, text);
    rail.max = duration;
    dialog.showModal();
    dialog.scrollTop = 0;
    load(active.f.city, !quiet);
  }
  $("showMe").onclick = start;
  $("roll").onclick = () => play(!running);
  $("backBeat").onclick = () => jump(beats[Math.max(0, i - 1)]);
  $("nextBeat").onclick = () => jump(beats[Math.min(i + 1, phases.length - 1)]);
  $("newStop").onclick = () =>
    load(names[(names.indexOf(city) + 1) % names.length], !quiet);
  rail.oninput = () => jump(Number(rail.value));
  $("closeTour").onclick = () => dialog.close();
  $("tryThis").onclick = () => {
    if (!seq) return;
    const target = { city, view: get().config.view, fault: seq.fault };
    dialog.close();
    cleanup();
    onPick(target);
  };
  dialog.addEventListener("close", () => {
    if (!dialog.open) cleanup();
  });
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (
      e.clientX < b.left ||
      e.clientX > b.right ||
      e.clientY < b.top ||
      e.clientY > b.bottom
    )
      dialog.close();
  });
  dialog.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target === rail) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const next = Math.min(
        phases.length - 1,
        Math.max(0, i + (e.key === "ArrowLeft" ? -1 : 1)),
      );
      jump(beats[next]);
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (!open) return;
    if (document.hidden) play(false);
  });
  const refresh = () => {
    put("showMe", "▶ " + t("32초 해설", "32 s tour", "32秒ガイド"));
    announce(
      "showMe",
      t(
        "이 도시의 기본 견적과 모의 검수 과정 보기",
        "Watch this city's default quote and checks",
        "この都市の初期見積もりと検収を確認",
      ),
    );
  };
  return { start, refresh };
}
