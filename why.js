(() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const root = document.documentElement;
  const lang = root.lang;
  const tr = (ko, en, ja) => ({ko, en, ja})[lang];
  const set = (id, value) => { byId(id).textContent = value; };
  const buttons = (id) => Array.from(byId(id).querySelectorAll("button[data-v]"));
  const select = (id, value) => {
    for (const el of buttons(id)) el.setAttribute("aria-pressed", String(el.dataset.v === String(value)));
  };
  function bindOptions(id, onSelect) {
    for (const b of buttons(id)) b.addEventListener("click", () => {
      select(id, b.dataset.v);
      onSelect(b.dataset.v);
    });
  }
  function stepper(id, render) {
    const control = byId(id);
    const prev = document.querySelector('[data-down="' + id + '"]');
    const next = document.querySelector('[data-up="' + id + '"]');
    function update() {
      prev.disabled = control.value === control.min;
      next.disabled = control.value === control.max;
      render(Number(control.value));
    }
    control.addEventListener("input", update);
    prev.onclick = () => { control.stepDown(); update(); };
    next.onclick = () => { control.stepUp(); update(); };
    update();
    return (value) => { control.value = String(value); update(); };
  }
  const media = matchMedia("(prefers-color-scheme: dark)");
  const theme = byId("theme");
  const dark = () => root.dataset.theme ? root.dataset.theme === "dark" : media.matches;
  const setTheme = () => theme.setAttribute("aria-pressed", String(dark()));
  setTheme();
  theme.onclick = () => {
    root.dataset.theme = dark() ? "light" : "dark";
    setTheme();
    try { localStorage.setItem("moss.essay.theme", root.dataset.theme); } catch {}
  };
  media.addEventListener("change", setTheme);
  const contents = document.querySelector("aside details");
  contents.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", () => { contents.open = false; });
  });
  const toc = Array.from(document.querySelectorAll("aside nav ol a"));
  const sections = toc.map((a) => byId(a.hash.slice(1)));
  const langLinks = Array.from(document.querySelectorAll(".languages a"));
  let prior = "";
  let pending = false;
  function measure() {
    pending = false;
    let id = "";
    const top = Math.min(185, innerHeight * .28);
    for (const section of sections) if (section.getBoundingClientRect().top <= top) id = section.id;
    if (id !== prior) {
      for (const a of toc) {
        if (a.hash === "#" + id) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      }
      for (const a of langLinks) a.hash = id;
      prior = id;
    }
    const distance = Math.max(1, root.scrollHeight - innerHeight);
    byId("progress").style.transform = "scaleX(" + Math.max(0, Math.min(1, scrollY / distance)) + ")";
  }
  function queue() {
    if (!pending) { pending = true; requestAnimationFrame(measure); }
  }
  window.addEventListener("scroll", queue, {passive: true});
  window.addEventListener("resize", queue);
  window.addEventListener("load", queue);
  const { trips, rows, profile, source, target, peak } = window.storyData;
  const time = (t) => [Math.floor(t / 3600), Math.floor(t / 60) % 60]
    .map((v) => String(v).padStart(2, "0")).join(":");
  const demo = (which, params) => {
    const a = byId(which).querySelector(".go");
    const url = new URL(a.href);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
    a.href = url.href;
  };
  function showBus(count) {
    const city = byId("timetable").querySelector('[aria-pressed="true"]').dataset.v;
    const t = trips[city];
    const value = count * t.recovered;
    const net = value - t.onboard;
    const minutes = (x) => x + tr("분"," min","分");
    const riders = count + tr("명",count === 1 ? " person" : " people","人");
    const first = time(t.alternative), last = time(t.end);
    set("ridersValue", riders);
    byId("riders").setAttribute("aria-valuetext", riders);
    set("route", (city === "belfast" ? "5A → 600" : "022 → 060") + "  ·  " + t.date);
    set("leave1", time(t.connection));
    set("leave2", time(t.leave));
    set("cost", "42 × " + t.held + " = " + minutes(t.onboard));
    set("savings", count + " × " + t.recovered + " = " + minutes(value));
    const scale = Math.max(...Object.values(trips).map((trip) => 8 * trip.recovered));
    byId("saveBar").style.transform = "scaleX(" + value / scale + ")";
    byId("costBar").style.transform = "scaleX(" + t.onboard / scale + ")";
    byId("balance").parentNode.classList.toggle("loss", net < 0);
    const delta = minutes(Math.abs(net));
    set("balance", net > 0 ?
      tr("합계 " + delta + " 절약", delta + " saved overall", "合計" + delta + "短縮") :
      net < 0 ? tr("합계 " + delta + " 더 소요",delta + " lost overall","合計" + delta + "増加") :
      tr("총 소요 시간 동일","No net change","合計時間は同じ"));
    set("arrival", tr("환승객의 도착 시각", "Arrival for transferring passengers", "乗り継ぐ人の到着時刻") +
      "   " + first + " → " + last);
    demo("transfer", {city, change: count});
  }
  const setRiders = stepper("riders", showBus);
  bindOptions("timetable", () => {
    setRiders(byId("riders").value);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const bus = document.querySelector(".track svg");
      const dx = Math.max(0, bus.parentNode.clientWidth - bus.clientWidth);
      bus.animate([{transform: "translateX(-"+dx+"px)"}, {transform: "none"}],
        {duration: 620, easing: "ease-out"});
    }
  });

  // The terrain section exaggerates the vertical scale.
  const x = (t) => 26 + 588 * t;
  const y = (z) => 182 - (z - 1484) * 1.42;
  const pos = (t, z) => x(t) + "," + y(z);
  const path = "M" + profile.map(([t,z]) => pos(t,z)).join(" L");
  byId("summit").setAttribute("d",path);
  byId("hill").setAttribute("d",path + " L614,198 H26 Z");
  function point(id, t, z) {
    byId(id).setAttribute("cx", x(t));
    byId(id).setAttribute("cy", y(z));
  }
  point("eye",0,source);
  point("where",peak[0],peak[1]);
  byId("cameraTag").setAttribute("y", y(source) - 17);
  function showLight(h) {
    const [a,,c] = rows[h-65];
    const visible = Boolean(a & 4);
    const light = target + h;
    const count = Array.from(byId("visible").children).reduce((n,el,index) => {
      const on = Boolean((a | c) & (1 << index));
      el.classList.toggle("on",on);
      return n + Number(on);
    },0);
    set("heightValue",h+" m");
    byId("height").setAttribute("aria-valuetext",h+" m");
    select("heights",h);
    set("lamps",count + "/7");
    set("sight",visible ? tr("3번 보임","3 in view","3番が見える") : tr("3번 가림","3 hidden","3番は見えない"));
    byId("sight").classList.toggle("seen",visible);
    point("tip",1,light);
    byId("lampTag").setAttribute("y", y(light)+8);
    byId("ray").setAttribute("d", "M"+pos(0,source)+" L"+pos(1,light));
    byId("ray").setAttribute("stroke",visible ? "#8ef4d6" : "#ffc0a6");
    byId("ray").setAttribute("stroke-dasharray",visible ? "0" : "8 6");
    byId("tower").setAttribute("d","M"+pos(1,target)+" L"+pos(1,light));
    byId("where").style.opacity = visible ? "0" : "1";
    const margin = source + (light-source) * peak[0] - peak[1];
    const gap = Math.abs(margin).toFixed(2) + " m";
    const total = tr("두 지점에서 총 "+count+"개가 보인다.","Together A and C see "+count+" lights.","2地点で計"+count+"個が見える。");
    set("lineResult", (visible ?
      tr("시선이 능선의 기준점보다 "+gap+" 높다. ","The sight line clears the marked ridge point by "+gap+". ","視線は稜線の基準点より"+gap+"上を通る。") :
      tr("시선이 능선의 기준점보다 "+gap+" 낮다. ","The sight line falls "+gap+" below the marked ridge point. ","視線は稜線の基準点より"+gap+"低い。")) + total);
    demo("ridge",{height:h});
  }
  const setH = stepper("height",showLight);
  bindOptions("heights",setH);
  measure();
})();
