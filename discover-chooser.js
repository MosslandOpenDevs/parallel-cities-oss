import { $, restoreFocus, t, lang, put, announce } from "./world-ui.js";
import { country, citiesWithStories } from "./discover-model.js";
const locations = new Map(citiesWithStories.map((c) => [c.id, c.place]));
const make = (kind, contents) => {
  const n = document.createElement(kind);
  if (contents !== undefined) n.textContent = contents;
  return n;
};
const normal = (s) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\s.'’_-]/g, "");
export function chooser(select) {
  const box = $("nearby"),
    input = $("nearQuery"),
    list = $("nearList");
  let rows = [],
    goBack = null,
    destination = null;
  const reset = () => {
    input.value = "";
    input.oninput();
  };
  const count = (n) =>
    t(n + "개 도시", n + (n === 1 ? " city" : " cities"), n + "都市");
  const draw = () => {
    const q = normal(input.value);
    const visible = rows.filter(
      (r) => !q || r.aliases.some((s) => s.includes(q)),
    );
    const nodes = visible.map((c) => {
      const b = make("button");
      b.type = "button";
      b.dataset.pick = c.id;
      if (c.current) b.setAttribute("aria-current", "true");
      const pic = make("img");
      pic.src = c.img;
      pic.alt = "";
      pic.width = 80;
      pic.height = 52;
      const text = make("span");
      const label = make("strong", c.name);
      text.append(label, make("small", c.country + " · " + c.details));
      const arrow = make("i", c.current ? "✓" : "→");
      arrow.setAttribute("aria-hidden", "true");
      b.append(pic, text, arrow);
      b.onclick = () => {
        destination = c.id;
        box.close();
        select(c.id);
      };
      return b;
    });
    list.replaceChildren(...nodes);
    list.scrollTop = 0;
    put("nearTotal", count(visible.length));
    $("nearNoMatch").hidden = !!visible.length;
    $("nearReset").hidden = !input.value;
  };
  input.oninput = draw;
  input.onkeydown = (e) => {
    if (e.isComposing) return;
    if (e.key === "Enter" && list.children.length === 1) {
      e.preventDefault();
      list.firstChild.click();
    }
    if (e.key === "ArrowDown" && list.firstChild) {
      e.preventDefault();
      list.firstChild.focus();
    }
  };
  $("nearReset").onclick = () => {
    reset();
    input.focus();
  };
  $("nearClose").onclick = () => box.close();
  box.onclick = (e) => {
    if (e.target !== box) return;
    const a = box.getBoundingClientRect();
    if (
      e.clientX < a.left ||
      e.clientX > a.right ||
      e.clientY < a.top ||
      e.clientY > a.bottom
    )
      box.close();
  };
  box.onclose = () => {
    if (box.open) return;
    restoreFocus(box, goBack, destination ? $("go") : goBack);
    rows = [];
    list.replaceChildren();
    goBack = null;
    destination = null;
  };
  list.onkeydown = (e) => {
    const i = [...list.children].indexOf(e.target);
    if (i < 0 || e.altKey || e.metaKey || e.ctrlKey) return;
    const moves = {
      ArrowDown: i + 1,
      ArrowUp: i - 1,
      Home: 0,
      End: list.children.length - 1,
    };
    if (!Object.hasOwn(moves, e.key)) return;
    e.preventDefault();
    const n = moves[e.key];
    if (n === -1 && !$("nearFilter").hidden) input.focus();
    else list.children[n]?.focus();
  };
  return (points, active, origin) => {
    if (!points.length || box.open) return;
    if (points.length === 1) return select(points[0]);
    goBack = origin;
    const languages = ["ko", "en", "ja"];
    rows = points
      .map((id, i) => {
        const card = document.querySelector('#places [data-city="' + id + '"]');
        // Reuse the current directory so topic filters select the right case.
        if (!card) return null;
        const place = locations.get(id);
        const countryName = card.querySelector("small").textContent;
        const name = card.querySelector("b").textContent;
        const details = card.querySelector("em").textContent;
        const aliases = [
          id,
          name,
          details,
          countryName,
          place.code,
          ...languages.flatMap((l) => [place[l], country(place.code, l)]),
        ].map(normal);
        return {
          id,
          primary: i === 0,
          name,
          details,
          country: countryName,
          current: id === active,
          aliases,
          img: card.querySelector("img").getAttribute("src"),
        };
      })
      .filter(Boolean);
    if (!rows.length) return;
    rows.sort(
      (a, b) =>
        Number(b.current) - Number(a.current) ||
        Number(b.primary) - Number(a.primary) ||
        a.name.localeCompare(b.name, lang),
    );
    put(
      "nearTitle",
      t("어느 도시를 볼까요?", "Choose a city", "どの都市を見ますか？"),
    );
    put(
      "nearText",
      t(
        "이 지점에 표시된 도시입니다. 이름을 눌러 사례를 확인하세요.",
        "These cities share a marker at this scale. Select one to see its cases.",
        "現在の縮尺でまとめた都市です。名前を選んで事例を確認してください。",
      ),
    );
    put(
      "nearNoMatch",
      t(
        "이 목록에서 찾지 못했어요. 다른 이름이나 주제를 입력해 보세요.",
        "No match in this group. Try another name or topic.",
        "このグループに該当なし。別の都市名やテーマで探してください。",
      ),
    );
    announce("nearClose", t("닫기", "Close", "閉じる"));
    announce("nearReset", t("검색어 지우기", "Clear search", "検索を消す"));
    const label = t(
      "도시·국가·주제 검색",
      "City, country or topic",
      "都市・国・テーマを検索",
    );
    announce("nearQuery", label);
    input.placeholder = label;
    $("nearFilter").hidden = rows.length < 6;
    reset();
    box.showModal();
    $("nearClose").focus({ preventScroll: true });
  };
}
