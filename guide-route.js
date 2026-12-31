import { $, t, lang, put, announce, pressed } from "./world-ui.js";
import { subjects, prompt } from "./guide-route-copy.js";
import { courses, task, countRight, record } from "./guide-route-model.js";

const cityName = (s) => s.place[lang];
const amount = (n, u) =>
  n.toLocaleString(lang, { maximumFractionDigits: 3 }) +
  (lang === "en" || /^[A-Z]/.test(u) ? " " : "") +
  u;
const letter = (i) => "AB="[i];
export function routePanel(state, story, studies, units, showNotes, go) {
  const plain = !state || showNotes;
  const group = $("tripPanel");
  group.hidden = plain;
  $("compare").hidden = !plain;
  $("tripHead").hidden = plain;
  $("book").hidden = $("where").hidden = !plain;
  $("tripStart").hidden = !plain;
  $("previous").hidden = $("next").hidden = $("step").hidden = !plain;
  document.body.classList.toggle("riding", !plain);
  const entry = state
    ? t("미션으로", "Back to trip", "旅に戻る")
    : t("도시 미션", "City trips", "都市ミッション");
  put("tripStart", entry + " →");
  $("tripStart").onclick = () => go(state ? "resume" : "begin");
  document.querySelector("#visual .chart").hidden = !plain;
  $("sceneInfo").hidden = !plain;
  $("tripExplore").hidden = !state || !plain;
  if (state && plain) {
    put(
      "tripExplore",
      t("미션 이어서 하기", "Continue the trip", "旅を続ける") + " →",
    );
    $("tripExplore").onclick = () => go("resume");
  }
  if (plain) return;
  const { route, choices } = state;
  const stop = route.stories.indexOf(story);
  const data = task(story, studies),
    chosen = choices[stop],
    revealed = chosen !== -1;
  const labels = subjects(),
    txt = prompt(story, studies, units, data);
  const done = choices.every((x) => x >= 0);
  const names = [...txt.options, t("같다", "Equal", "同じ")];
  const stage = cityName(story) + " · " + txt.title;
  put("question", stage);
  document.title = stage + " · Parallel Cities";
  put(
    "tripStop",
    t("도시 미션", "City trip", "都市ミッション") + "  " + (stop + 1) + " / 6",
  );
  put("tripExit", t("사례로 돌아가기", "Exit trip", "旅を終了") + " ×");
  $("tripExit").onclick = () => go("exit");
  const menu = $("tripList");
  if (menu.dataset.lang !== lang) {
    menu.replaceChildren(
      ...courses.map(
        (r, i) => new Option(i + 1 + " · " + labels[r.key], r.key),
      ),
    );
    menu.dataset.lang = lang;
  }
  menu.value = route.key;
  announce(
    "tripList",
    t("여섯 도시 코스 선택", "Choose a six-city trip", "6都市のコースを選択"),
  );
  menu.onchange = () =>
    go(
      "change",
      courses.find((x) => x.key === menu.value),
    );
  const rail = $("tripRail");
  announce("tripRail", t("도시 미션 순서", "Trip stops", "旅の順番"));
  if (rail.children.length !== 6)
    rail.replaceChildren(
      ...route.stories.map(() => document.createElement("button")),
    );
  for (const [i, s] of route.stories.entries()) {
    const el = rail.children[i];
    el.type = "button";
    const seen = choices[i] !== -1;
    el.textContent = i + 1 + (seen ? " ✓" : "");
    el.classList.toggle("done", seen);
    pressed(el, i === stop);
    announceRail(
      el,
      i +
        1 +
        ". " +
        cityName(s) +
        (seen ? t(" · 선택함", " · answered", " · 回答済み") : ""),
    );
    el.onclick = () => go("jump", i);
  }
  put("tripDate", txt.name);
  put(
    "tripTopic",
    t(
      "선택 후 결과를 확인하세요",
      "Pick one to reveal the result",
      "選んで結果を確かめましょう",
    ),
  );
  $("tripTopic").hidden = revealed;
  $("tripHint").hidden = revealed;
  $("tripClues").hidden = revealed || !txt.clues;
  put("tripHint", txt.hint);
  $("tripClues").replaceChildren(
    ...(txt.clues || []).map((text) => {
      const b = document.createElement("span");
      b.textContent = text;
      return b;
    }),
  );
  $("tripChoices").hidden = revealed;
  $("tripReport").hidden = !revealed;
  $("tripFinish").hidden = !done;
  $("tripActions").hidden = !revealed;
  if (!revealed) {
    $("tripResult").textContent = "";
    $("tripChoices").replaceChildren(
      ...names.map((name, i) => {
        const btn = document.createElement("button"),
          icon = document.createElement("b"),
          arrow = document.createElement("span");
        btn.type = "button";
        icon.textContent = letter(i);
        arrow.textContent = "→";
        btn.append(icon, document.createTextNode(name), arrow);
        btn.onclick = () => go("pick", i);
        return btn;
      }),
    );
    return;
  }
  $("tripChoices").replaceChildren();
  const match = chosen === data.winner;
  const headline =
    data.winner === 2
      ? t("두 결과가 같습니다", "The results tie", "同じ結果です")
      : match
        ? t("예상과 일치합니다", "Your choice matches", "予想どおりです")
        : t(
            "기록으로 보니 달랐습니다",
            "The records tell a different story",
            "記録では別の結果です",
          );
  put("tripResult", headline);
  put("yourPick", t("내 선택", "Your pick", "選択") + "  ·  " + names[chosen]);
  const bars = $("tripBars");
  const peak = Math.max(0.001, ...data.values);
  bars.replaceChildren(
    ...data.values.map((v, i) => {
      const el = document.createElement("div");
      const title = document.createElement("span"),
        value = document.createElement("b");
      title.textContent = names[i];
      value.textContent = amount(v, txt.unit);
      el.classList.toggle("winner", data.winner === i || data.winner === 2);
      el.style.setProperty("--percent", ((100 * v) / peak).toFixed(3) + "%");
      el.append(title, value);
      return el;
    }),
  );
  put("tripWhy", t(...story.answer));
  put(
    "tripNext",
    done
      ? t("다음 코스", "Next trip", "次のコース")
      : t("다음 도시", "Next city", "次の都市"),
  );
  $("tripNext").append(" →");
  put("tripDetail", t("근거 살펴보기", "See evidence", "根拠を見る"));
  $("tripNext").onclick = () => go(done ? "another" : "forward");
  $("tripDetail").onclick = () => go("detail");
  if (done) {
    const score = countRight(route, choices);
    put(
      "tripScore",
      t(
        `여섯 도시를 다 봤습니다. 예상이 맞은 곳은 ${score}곳입니다.`,
        `Six stops complete. ${score} of 6 choices matched the records.`,
        `6都市を回りました。予想どおりの結果は${score}件でした。`,
      ),
    );
    put("tripRedo", t("다시 하기", "Retry", "もう一度"));
    $("tripRedo").onclick = () => go("restart");
  }
}
function announceRail(el, msg) {
  el.title = msg;
  el.setAttribute("aria-label", msg);
}
export function query(state, details) {
  return state
    ? {
        trip: state.route.key,
        picks: record(state.choices),
        details: details ? 1 : 0,
      }
    : {};
}
