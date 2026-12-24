// Language of every page: ?lang= first, then the last choice, then the browser.
const languages = { ko: "한국어", en: "English", ja: "日本語" };
const key = "parallel-cities-language";
const known = (code) => (Object.hasOwn(languages, code) ? code : null);
const saved = () => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
export let lang =
  known(new URLSearchParams(location.search).get("lang")) ??
  known(saved()) ??
  known(navigator.language.slice(0, 2)) ??
  "en";
document.documentElement.lang = lang;

/** The text of the chosen language. Texts come as Korean, English, Japanese. */
export const tr = (...texts) => texts[Object.keys(languages).indexOf(lang)];
export const number = (value, digits = 0) =>
  value.toLocaleString(lang, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
/** 206.3 seconds as "3분 26초", "3 min 26 s" or "3分26秒", kept on one line. */
export function duration(seconds) {
  if (seconds > 0 && seconds < 9.95) {
    const value = number(Math.max(seconds, 0.1), 1);
    return tr(value + "초", value + "\u00a0s", value + "秒");
  }
  const total = Math.round(seconds),
    m = Math.floor(total / 60),
    s = total % 60;
  const parts = [];
  if (m) parts.push(tr(m + "분", m + "\u00a0min", m + "分"));
  if (s || !m) parts.push(tr(s + "초", s + "\u00a0s", s + "秒"));
  return parts.join(tr("\u00a0", "\u00a0", ""));
}

/** Change the language of this page, and of the next ones. */
export function setLanguage(code) {
  lang = known(code) ?? lang;
  document.documentElement.lang = lang;
  try {
    localStorage.setItem(key, lang);
  } catch {
    // The address keeps the choice when storage is blocked.
  }
  const url = new URL(location.href);
  url.searchParams.set("lang", lang);
  history.replaceState(history.state, "", url);
}
/** Fill the language menu and call back when a visitor picks another one. */
export function languageMenu(select, changed) {
  select.replaceChildren(
    ...Object.entries(languages).map(
      ([code, name]) => new Option(name, code, false, code === lang),
    ),
  );
  select.setAttribute("aria-label", tr("언어", "Language", "言語"));
  select.onchange = () => {
    setLanguage(select.value);
    select.setAttribute("aria-label", tr("언어", "Language", "言語"));
    changed();
  };
}

/** A link that keeps the language of the address, if the address names one. */
export const local = (href) => {
  const [page, hash] = href.split("#");
  const named = new URLSearchParams(location.search).has("lang");
  return page + (named ? "?lang=" + lang : "") + (hash ? "#" + hash : "");
};

/** Names of the pages, in the order of the links in the header. */
export function siteLinks(nav) {
  nav.setAttribute("aria-label", tr("페이지", "Pages", "ページ"));
  const names = {
    "earth.html": tr("도시 여행", "Cities", "都市の旅"),
    "effects.html": tr("정책 효과", "Effects", "政策効果"),
    // The published site serves this page as ballot.html.
    "index.html": tr("다리 투표", "Bridge vote", "橋の投票"),
    "ballot.html": tr("다리 투표", "Bridge vote", "橋の投票"),
    "rush.html": tr("출근길", "Rush hour", "通勤時間"),
  };
  for (const link of nav.children) {
    const [page] = link.getAttribute("href").split("?");
    link.textContent = names[page];
    link.href = local(page);
  }
  document.querySelector(".site .home").href = local("earth.html");
}
