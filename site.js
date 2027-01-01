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

/** A finger points here: one scrolls the page, two move a drawing. */
export const touch = matchMedia("(pointer: coarse)").matches;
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

/** 12.2 as "12.2초", "12.2 s" or "12.2秒", kept on one line. */
export const seconds = (value, digits = 0) => {
  const text = number(value, digits);
  return tr(text + "초", text + "\u00a0s", text + "秒");
};
/** 492 seconds on a clock: "08:12". */
export const clock = (value) =>
  [Math.floor(value / 60), Math.floor(value % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
/** A name as a title: "Jamsil Railway Bridge road", without the article. */
export const titled = (name) =>
  tr(...name).replace(/^the ./, (start) => start.at(-1).toUpperCase());
/** Write text in which **two stars** mark what stands out. */
export const write = (node, text) =>
  node.replaceChildren(
    ...text.split("**").flatMap((part, i) => {
      if (!part) return [];
      if (!(i % 2)) return [part];
      const bold = document.createElement("b");
      bold.textContent = part;
      return [bold];
    }),
  );

/** Title and description of the page, for tabs, bookmarks and searches. */
export function head(title, description) {
  document.title = title + " · Parallel Cities";
  let meta = document.querySelector('meta[name="description"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "description";
    document.head.append(meta);
  }
  meta.content = description;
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
/**
 * Fill the language menu and call back when a visitor picks another one. The
 * page has its texts by now and may show itself.
 */
export function languageMenu(select, changed) {
  document.documentElement.dataset.ready = "";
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

/** What a page says when its data did not arrive. */
export const missing = () =>
  tr(
    "자료를 불러오지 못했습니다. 새로고침해 주세요.",
    "The data did not load. Please reload the page.",
    "データを読み込めませんでした。再読み込みしてください。",
  );
/**
 * Wait for a part of the page. If it does not arrive, say so in `node`, or in
 * place of the page. `words` writes the other texts again.
 */
export async function arrive(part, node, words) {
  try {
    return await part;
  } catch (error) {
    // The map in the city ride has no page of its own to say so.
    window.failed = true;
    if (!node) {
      node = document.createElement("p");
      for (const part of document.querySelectorAll(
        "body > :not(.site, script, style, link)",
      ))
        part.remove();
      node.style.marginTop = "24px";
      document.body.append(node);
    }
    // Controls without a map to control would only be empty boxes.
    for (const part of document.querySelectorAll(
      "main > :not(h1, #lede, #answer, footer)",
    ))
      if (!part.contains(node)) part.style.display = "none";
    node.setAttribute("role", "alert");
    const say = () => {
      words?.();
      siteLinks(document.getElementById("pages"));
      node.textContent = missing();
    };
    languageMenu(document.getElementById("language"), say);
    say();
    throw error;
  }
}
/** Read the data of a page. */
export const load = (name, node, words) =>
  arrive(
    fetch(name).then((response) => {
      if (!response.ok) throw Error(name + " " + response.status);
      return response.json();
    }),
    node,
    words,
  );
/** Controls that have nothing to control until the map is there. */
export const hold = (...ids) => {
  const parts = ids.map((id) => document.getElementById(id));
  for (const part of parts) part.inert = true;
  return () => {
    for (const part of parts) part.inert = false;
  };
};

/** Keep room for the longest of these sentences, so that nothing below moves. */
export function room(node, texts) {
  const probe = node.cloneNode();
  probe.removeAttribute("aria-live");
  probe.style.cssText = `position: absolute; visibility: hidden; min-height: 0; width: ${node.getBoundingClientRect().width}px`;
  node.after(probe);
  const heights = texts.map((text) => {
    write(probe, text);
    return probe.getBoundingClientRect().height;
  });
  probe.remove();
  node.style.minHeight = Math.max(...heights) + "px";
}

/** A link that keeps the language of the address, if the address names one. */
export const local = (href) => {
  const [page, hash] = href.split("#");
  const named = new URLSearchParams(location.search).has("lang");
  return page + (named ? "?lang=" + lang : "") + (hash ? "#" + hash : "");
};

const narrow = matchMedia("(max-width:615px)");
function sizeNavigation() {
  for (const link of document.querySelectorAll("#pages a[data-short]"))
    link.textContent = narrow.matches
      ? link.dataset.short
      : link.getAttribute("aria-label");
}
narrow.addEventListener("change", sizeNavigation);

/** Names of the pages, in the order of the links in the header. */
export function siteLinks(nav) {
  nav.setAttribute("aria-label", tr("페이지", "Pages", "ページ"));
  const names = {
    "earth.html": tr("도시 여행", "Cities", "都市の旅"),
    "discover.html": tr("세계 도시", "City map", "都市マップ"),
    "effects.html": tr("정책 효과", "Effects", "政策効果"),
    // The published site serves this page as ballot.html.
    "index.html": tr("다리 투표", "Bridge vote", "橋の投票"),
    "ballot.html": tr("다리 투표", "Bridge vote", "橋の投票"),
    "rush.html": tr("출근길", "Rush hour", "通勤時間"),
    "market.html": tr("잠실 팝업", "Pop-up", "出店"),
    "agent.html": tr("AI 실험", "AI lab", "AI実験"),
  };
  if (!nav.querySelector('a[href^="discover.html"]')) {
    const guide = document.createElement("a");
    guide.href = "discover.html";
    const first = nav.querySelector('a[href^="earth.html"]');
    if (first) first.after(guide);
    else nav.prepend(guide);
  }
  for (const page of ["market.html", "agent.html"]) {
    if (!nav.querySelector('a[href^="' + page + '"]')) {
      const a = document.createElement("a");
      a.href = page;
      nav.append(a);
    }
  }
  const brief = {
    "earth.html": tr("도시", "City", "都市"),
    "discover.html": tr("세계", "World", "世界"),
    "effects.html": tr("정책", "Policy", "政策"),
    "index.html": tr("투표", "Vote", "投票"),
    "ballot.html": tr("투표", "Vote", "投票"),
    "rush.html": tr("출근", "Rush", "通勤"),
    "market.html": tr("팝업", "Pop-up", "出店"),
    "agent.html": tr("AI", "AI", "AI"),
  };
  for (const link of nav.children) {
    const [page] = link.getAttribute("href").split("?");
    link.textContent = names[page];
    if (brief[page]) {
      link.dataset.short = brief[page];
      link.setAttribute("aria-label", names[page]);
    }
    link.href = local(page);
  }
  sizeNavigation();
  document.querySelector(".site .home").href = local("earth.html");
}

/** The other experiments on real maps. */
export function otherPages(node) {
  const here = location.pathname.split("/").at(-1);
  const pages = [
    [
      "discover.html",
      tr("해외 200곳의 도시 실험", "Explore 200 cities", "200都市の実験"),
    ],
    [
      "guide.html",
      tr("선택 비교 54개", "54 comparisons", "54の選択比較"),
    ],
    ["reach.html", tr("수령함과 거리", "Parcel lockers", "宅配ロッカー")],
    ["market.html", tr("잠실 팝업", "Jamsil pop-up", "蚕室で出店")],
    ["atlas.html", tr("여섯 도시 비교", "Six cities", "六つの街")],
    [
      "portal.html",
      tr("한강 다리가 사라진다면", "Without the bridges", "漢江の橋が消えたら"),
    ],
    ["seoul.html", tr("한강 3D", "Han River in 3D", "漢江3D")],
    ["flow.html", tr("교통 흐름", "Traffic flow", "交通の流れ")],
    ["street.html", tr("횡단보도 신호", "One street signal", "通りの信号")],
    [
      "street.html#fly",
      tr("한강에서 내 차까지", "From the river to a car", "漢江から車まで"),
    ],
  ].filter(([href]) => href.split("#")[0] !== here);
  node.replaceChildren(
    tr("다른 실험도 해보세요. ", "Explore more. ", "ほかの実験も試しましょう。 "),
    ...pages.flatMap(([href, text], i) => {
      const link = document.createElement("a");
      link.textContent = text;
      link.href = local(href);
      return [i ? " · " : "", link];
    }),
  );
}
