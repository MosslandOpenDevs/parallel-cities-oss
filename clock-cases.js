import { $, t, lang, put, pressed, saveFile } from "./world-ui.js";
import { ids, route, collectionCSV } from "./clock-model.js";
import { chapters } from "./clock-stories.js";
import { titleOf, chapter, routeName } from "./clock-copy.js";
import { make } from "./clock-view.js";
const key = "parallel-cities-clocks-v1";
const get = () => {
  try {
    const a = JSON.parse(localStorage.getItem(key) || "[]");
    return new Set(Array.isArray(a) ? a.filter((i) => ids.includes(i)) : []);
  } catch {
    return new Set();
  }
};
const done = get();
const save = () => {
  try {
    localStorage.setItem(key, JSON.stringify([...done]));
  } catch {
    /* private browser or local file */
  }
};
export function cases(select) {
  let current = null,
    filter = 0,
    accept = false,
    language = null,
    place = "";
  const bar = $("groups");
  function render() {
    const r = current;
    $("notYet").disabled = done.size === ids.length;
    $("resetProgress").disabled = !done.size;
    $("cancelReset").hidden = !accept;
    put(
      "resetProgress",
      accept
        ? t("기록 모두 지우기", "Confirm clearing", "すべて消す")
        : t("풀이 기록 지우기", "Clear progress", "記録を消す"),
    );
    put(
      "completed",
      t("푼 문제 ", "Solved ", "正解 ") + done.size + " / " + ids.length,
    );
    bar.replaceChildren(
      ...chapters.map((name, k) => {
        const q = make("button");
        q.dataset.group = k;
        const count = ids
          .slice(5 * k, 5 * k + 5)
          .filter((i) => done.has(i)).length;
        q.append(make("span", chapter(k)), make("small", count + "/5"));
        pressed(q, k === filter);
        q.onclick = () => {
          filter = k;
          accept = false;
          render();
          if (document.activeElement === document.body)
            bar.children[k].focus({ preventScroll: true });
        };
        return q;
      }),
    );
    const here = ids.slice(filter * 5, filter * 5 + 5);
    $("list").replaceChildren(
      ...here.map((id) => {
        const z = route(id);
        const b = make("button", null, "routeCard");
        b.dataset.depart = id;
        if (id === r.city) b.setAttribute("aria-current", "true");
        const img = make("img");
        img.src = "assets/clock-" + id + ".jpg";
        img.alt = "";
        img.width = 640;
        img.height = 332;
        img.loading = "lazy";
        const inner = make("div");
        const where = make("b", routeName(z));
        const badge = make(
          "small",
          (done.has(id) ? "✓ " : "") +
            String(ids.indexOf(id) + 1).padStart(2, "0") +
            " · " +
            z.stamp.slice(0, 10),
        );
        if (done.has(id)) badge.classList.add("won");
        inner.append(badge, where, make("span", titleOf(id)));
        b.append(img, inner);
        if (done.has(id))
          b.setAttribute(
            "aria-label",
            t("푼 문제", "Solved", "正解済み") + " · " + inner.textContent,
          );
        b.onclick = () => select(id, true);
        return b;
      }),
    );
  }
  $("notYet").onclick = () => {
    const remaining = [
      ...ids.slice(current.n + 1),
      ...ids.slice(0, current.n + 1),
    ].find((x) => !done.has(x));
    if (remaining) select(remaining, true);
  };
  $("allCSV").onclick = () =>
    saveFile("two-clocks-30-cases.csv", collectionCSV());
  $("resetProgress").onclick = () => {
    if (accept) {
      done.clear();
      save();
    }
    accept = !accept;
    render();
  };
  $("cancelReset").onclick = () => {
    accept = false;
    render();
  };
  $("route").onchange = () => select($("route").value);
  return function refresh(r, record = false) {
    if (record) {
      done.add(r.city);
      save();
    }
    current = r;
    if (language !== lang) {
      $("route").replaceChildren(
        ...chapters.map((v, i) => {
          const group = make("optgroup");
          group.label = chapter(i);
          for (const id of ids.slice(5 * i, 5 * i + 5))
            group.append(new Option(routeName(route(id)), id));
          return group;
        }),
      );
      language = lang;
    }
    if (place !== r.city) {
      place = r.city;
      filter = r.chapter;
      accept = false;
    }
    $("route").value = r.city;
    render();
  };
}
