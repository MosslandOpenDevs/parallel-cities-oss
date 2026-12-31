import { tripSuffix } from "./guide-trace.js";
import { lang, tr as t, setLanguage } from "./site.js";
export { lang, t };
export const $ = (id) => document.getElementById(id);
export const put = (id, text) => ($(id).textContent = text);
export const pressed = (node, value) =>
  node.setAttribute("aria-pressed", String(!!value));
export const announce = (id, label) => {
  const el = $(id);
  el.title = label;
  el.setAttribute("aria-label", label);
};
export function icon(body) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor" fill="none">${body}</svg>`;
}
export const badges = {
  solar: icon(
    '<path d="M4 12h16l2 8H2l2-8Zm5 0-1 8m7-8 1 8M4 16h16M8 9a4 4 0 0 1 8 0M12 2v1m7 1-1 1M5 4l1 1"/>',
  ),
  water: icon(
    '<path d="M12 2c3 5 7.5 9.1 7.5 13a7.5 7.5 0 0 1-15 0C4.5 11.1 9 7 12 2Z"/><path d="M8 15a4 4 0 0 0 4 4"/>',
  ),
  courier: icon(
    '<path d="M2 6h12v12H9M2 18h1M14 10h4l4 5v3h-1m-5 0h-2M1 10h5m-3 4h4"/><circle cx="6" cy="18" r="2.5"/><circle cx="18.5" cy="18" r="2.5"/>',
  ),
  cinema: icon(
    '<rect x="2" y="4" width="20" height="14" rx="2"/><path d="m10 8 5 3-5 3zM8 21h8m-4-3v3"/>',
  ),
};
const raw = new URLSearchParams(location.search);
const saved = (key) => {
  try {
    return localStorage.getItem("parallel-cities-" + key);
  } catch {
    return null;
  }
};
const store = (key, value) => {
  try {
    localStorage.setItem("parallel-cities-" + key, value);
  } catch {
    /* Private browsing. */
  }
};
export let dark = (raw.get("theme") || saved("theme")) === "dark";
export let motion = !(
  matchMedia("(prefers-reduced-motion: reduce)").matches ||
  raw.get("motion") === "0" ||
  saved("motion") === "off"
);
export function address(pairs) {
  const url = new URL(location.href);
  Object.entries({
    ...pairs,
    lang,
    theme: dark ? "dark" : "light",
    motion: motion ? "1" : "0",
  }).forEach(([key, value]) => url.searchParams.set(key, String(value)));
  if (url.href !== location.href)
    try {
      history.replaceState(null, "", url);
    } catch {
      /* Some browsers restrict file URL changes. */
    }
}
export const args = () =>
  `?lang=${lang}&theme=${dark ? "dark" : "light"}&motion=${motion ? 1 : 0}`;
export function chrome(active, rerender) {
  $("language").value = lang;
  announce("language", t("언어", "Language", "言語"));
  $("language").onchange = () => {
    try {
      setLanguage($("language").value);
    } catch {
      /* setLanguage updates lang before attempting to change a file URL. */
    }
    rerender();
  };
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.classList.toggle("still", !motion);
  $("theme").innerHTML = icon(
    dark
      ? '<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>'
      : '<path d="M21 15a9.2 9.2 0 1 1-12-12 9.2 9.2 0 0 0 12 12Z"/>',
  );
  announce(
    "theme",
    dark
      ? t("밝은 화면", "Light theme", "ライト表示")
      : t("어두운 화면", "Dark theme", "ダーク表示"),
  );
  $("theme").onclick = () => {
    dark = !dark;
    store("theme", dark ? "dark" : "light");
    rerender();
  };
  put(
    "motion",
    motion
      ? t("장면 움직임 끄기", "Pause scene motion", "動きを止める")
      : t("장면 움직임 켜기", "Animate scene", "動かす"),
  );
  $("motion").onclick = () => {
    motion = !motion;
    store("motion", motion ? "on" : "off");
    rerender();
  };
  put("navGuide", t("사례 54", "54 stories", "54の事例"));
  $("navGuide").href = "guide.html" + args();
  put("navHome", t("날씨", "Weather", "天気"));
  put("navReach", t("거리 3D", "Streets", "街路3D"));
  $("navReach").href = "reach.html" + args();
  put("navCounts", t("통행", "Counts", "交通量"));
  put("navMel", t("멜버른", "Melbourne", "メルボルン"));
  $("home").href = $("home").getAttribute("href").split("?")[0] + args();
  $("navHome").href = "world.html" + args();
  $("navCounts").href = "counters.html" + args();
  $("navMel").href = "melbourne.html" + args();
  $(active).setAttribute("aria-current", "page");
  announce("moreNav", t("도시 실험", "Experiments", "都市実験"));
}
export function saveFile(file, content, mime = "text/csv;charset=utf-8") {
  const a = document.createElement("a");
  const link = URL.createObjectURL(new Blob([content], { type: mime }));
  a.href = link;
  a.download = file;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(link), 2000);
}
// A queued close event must not take focus away from a later action.
export function restoreFocus(panel, trigger, target = trigger) {
  if (panel.open || !target?.isConnected) return;
  const active = document.activeElement;
  if (
    !active ||
    active === document.body ||
    active === trigger ||
    panel.contains(active)
  )
    target.focus({ preventScroll: true });
}
export function dialog(id, closeId, trigger, onChange = () => {}) {
  const dialog = $(id);
  $(closeId).onclick = () => dialog.close();
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const { top, left, right, bottom } = dialog.getBoundingClientRect();
    if (
      e.clientX < left ||
      e.clientX > right ||
      e.clientY < top ||
      e.clientY > bottom
    )
      dialog.close();
  });
  dialog.onclose = () => {
    if (dialog.open) return;
    onChange(false);
    restoreFocus(
      dialog,
      typeof trigger === "function" ? trigger() : $(trigger),
    );
  };
  return () => {
    dialog.showModal();
    dialog.scrollTop = 0;
    onChange(true);
  };
}
export const group = (
  container,
  values,
  chosen,
  onPick,
  attr = "data-option",
) => {
  const el = $(container);
  el.innerHTML = values
    .map(
      (v, i) =>
        `<button type="button" ${attr}="${i}" aria-pressed="${chosen === i}">${v}</button>`,
    )
    .join("");
  Array.from(el.children).forEach(
    (node, i) => (node.onclick = () => onPick(i)),
  );
};
export function jumpTop() {
  const top = document.querySelector(".origin").getBoundingClientRect().top;
  if (top < 0 || top > innerHeight / 2)
    window.scrollTo({ top: 0, behavior: motion ? "smooth" : "instant" });
}

export function guideLink(topic, city, index) {
  const requested = raw.get("story");
  const match = raw.get("from") === "guide" && requested === topic + "-" + city;
  const target =
    "guide.html" + args() + "&city=" + city + "&story=" + topic + "-" + city;
  return match
    ? target +
        "&side=" +
        (raw.get("side") === "1" ? 1 : 0) +
        "&at=" +
        index +
        tripSuffix(raw)
    : target;
}
