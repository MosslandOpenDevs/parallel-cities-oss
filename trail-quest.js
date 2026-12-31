import {
  $,
  lang,
  t,
  put,
  pressed,
  announce,
  icon,
  args,
  address,
  chrome,
} from "./world-ui.js";
import { chapterTitles } from "./trail-themes.js";
import { country } from "./discovery-search.js";
import { places } from "./trail-model.js";
import {
  puzzle,
  chapters,
  lineup,
  letters,
  clean,
  query,
  tally,
  visit,
  nextCity,
  view,
  choose,
} from "./trail-quiz.js";
import { directions, picture } from "./trail-quest-view.js";
const init = Object.fromEntries(new URLSearchParams(location.search));
let state = clean(init);
const show = picture(answer);
const trail = (id) => "trail.html" + args() + "&city=" + id;
const album = $("album");
const el = (kind, str, cls) => {
  const e = document.createElement(kind);
  if (str) e.textContent = str;
  if (cls) e.className = cls;
  return e;
};
const pageTitle = () =>
  t("세계 명소 퀴즈", "Landmark quiz", "世界の名所クイズ");
const statusText = (n) =>
  [
    t("도전 전", "New", "未挑戦"),
    t("첫 시도에 발견", "First try", "一度で発見"),
    t("단서로 발견", "With a clue", "ヒントで発見"),
    t("단서 확인 중", "In progress", "挑戦中"),
  ][Number(n)];
function step(next, { focus = false } = {}) {
  if (next === state) return;
  const change = state.city !== next.city;
  state = next;
  render();
  if (change && focus) {
    const el = $("quiz"),
      r = el.getBoundingClientRect();
    if (r.top < 0 || r.bottom < innerHeight * 0.5)
      el.scrollIntoView({ block: "start", behavior: "instant" });
    $("question").focus({ preventScroll: true });
  }
}
function answer(i) {
  const after = choose(state, i);
  if (after === state) return;
  step(after);
  const n = after.found
    ? $("foundName")
    : $("answers").querySelector("button:enabled");
  n?.focus({ preventScroll: true });
  if (after.found) {
    const result = $("discovery").getBoundingClientRect();
    if (result.bottom > innerHeight + 1 && result.height < innerHeight)
      $("discovery").scrollIntoView({ behavior: "instant", block: "nearest" });
  }
}
function enter(id) {
  if (album.open) album.close();
  step(visit(state, id), { focus: true });
}
function nav(q, n) {
  chrome("navQuest", render);
  put("navDiscover", t("도시 지도", "City map", "都市マップ"));
  put("navQuest", t("명소 퀴즈", "Landmark quiz", "名所クイズ"));
  put("toTrail", t("명소 코스", "City trails", "街歩き"));
  $("toTrail").href = trail(q.id) + "&album=" + state.album;
  put("mapLink", "← " + q.city[lang] + " · " + $("navDiscover").textContent);
  $("mapLink").href = $("navDiscover").href =
    "discover.html" + args() + "&city=" + q.id + "&study=trail-" + q.id;
  document.title = q.city[lang] + " · " + pageTitle() + " · Parallel Cities";
  put("where", country(q.city.code, lang) + " · " + chapterTitles()[q.chapter]);
  put("cityName", q.city[lang]);
  put("myCards", t("도시 앨범", "Album", "アルバム"));
  put("foundCount", n.found + " / 24");
  put(
    "indexText",
    t("문제 ", "Card ", "問題 ") +
      String(q.index + 1).padStart(2, "0") +
      " / 24",
  );
  put(
    "scope",
    t(
      "24개 명소의 특징을 재구성한 모형입니다. 지도 방향과 직선거리는 Wikidata의 위치 자료로 계산했습니다. 실제 이동 경로나 방문 기록은 수집하지 않습니다.",
      "Original illustrations of 24 landmarks. Bearings and direct distances use Wikidata reference points. The quiz collects no device location or visit history.",
      "24の名所の特徴を表現した模型です。方角と直線距離はWikidataの基準点から計算しています。端末の位置や訪問履歴は収集しません。",
    ),
  );
}
function guess(q, s) {
  const map = s.map;
  const hint = q.start[lang] + " → " + directions(q.goal);
  put(
    "readFirst",
    s.found
      ? statusText(s.album[s.index])
      : t("명소 한 곳을 고르세요", "Choose one landmark", "名所を一つ選択"),
  );
  put("question", q.story.prompt[lang]);
  $("decision").hidden = s.found;
  $("discovery").hidden = !s.found;
  $("clue").dataset.done = s.found;
  if (s.found) return;
  const targets = q.choices.map((item, j) => {
    const b = el("button"),
      letter = letters[j];
    const no = s.wrong.includes(letter);
    b.dataset.option = letter;
    b.disabled = no;
    const wording = el("span", "", "optionText");
    wording.append(el("b", item.site[lang]));
    if (map || no) wording.append(el("small", directions(item)));
    b.append(el("i", letter), wording, el("span", no ? "×" : "›", "endSymbol"));
    b.onclick = () => answer(j);
    return b;
  });
  $("answers").replaceChildren(...targets);
  const hasError = s.wrong.length > 0;
  const want = map || hasError;
  $("helpBlock").hidden = !want;
  put(
    "reaction",
    hasError
      ? t(
          "다른 장소예요. 방향과 거리를 맞춰 보세요.",
          "Try a different place. Match direction and distance.",
          "別の場所です。方角と距離を合わせてみましょう。",
        )
      : t(
          "어느 곳이 이 조건에 맞나요?",
          "Which choice matches this clue?",
          "この条件に合うのはどこ？",
        ),
  );
  put("hint", hint);
  put(
    "showHint",
    map
      ? t("모형을 다시 볼게요", "Back to the model", "模型に戻る")
      : t(
          "막히면 지도에서 힌트 보기 →",
          "See a clue on the map →",
          "地図でヒントを見る →",
        ),
  );
  $("showHint").onclick = () => step(view(s, !map));
}
function solution(q, s, n) {
  if (!s.found) return;
  const site = q.goal.site;
  put("foundName", site[lang]);
  put("fact", q.story.note[lang]);
  $("credit").href = q.story.url;
  put("credit", q.story.source + " ↗");
  $("coordinates").href = "https://www.wikidata.org/wiki/" + site.q;
  put("coordinates", t("좌표", "Coordinates", "座標") + " ↗");
  const to = nextCity(s);
  put(
    "forward",
    n.complete
      ? t(
          "24곳 모두 발견 · 앨범 보기",
          "24 found · View album",
          "24か所達成 · アルバムへ",
        )
      : t("다음 도시 · ", "Next · ", "次へ · ") + places[to][lang] + " →",
  );
  $("forward").onclick = () => (to ? enter(to) : openAlbum());
  $("guided").href =
    trail(q.id) +
    "&pin=" +
    q.goal.n +
    "&site=" +
    q.goal.n +
    "&mode=pick&pool=1.500&extra=" +
    q.allowance +
    "&from=quiz&album=" +
    s.album;
  put(
    "guided",
    t(
      "이 명소를 지나는 코스 짜기",
      "Plan a tour that stops here",
      "この名所を巡るコースへ",
    ) + " →",
  );
}
function row(group, q, s) {
  const set = el("div", "", "row");
  for (const id of group) {
    const site = places[id],
      code = s.album[lineup.indexOf(id)],
      done = /[12]/.test(code);
    const b = el("button");
    b.type = "button";
    b.dataset.city = id;
    const img = el("img");
    img.alt = "";
    img.width = 584;
    img.height = 332;
    img.src = "assets/clue-" + id + ".jpg";
    img.loading = "lazy";
    b.append(
      img,
      el("span", site[lang]),
      el("b", done ? "✓" : id === q.id ? "●" : "→"),
    );
    if (done) b.classList.add("earned");
    b.setAttribute("aria-label", site[lang] + " · " + statusText(code));
    if (id === q.id) b.setAttribute("aria-current", "true");
    b.onclick = () => enter(id);
    set.append(b);
  }
  return set;
}
let groupKey = "";
function chapter(q, s, n) {
  const key = [lang, q.id, s.album].join("-");
  if (key === groupKey) return;
  groupKey = key;
  const name = chapterTitles()[q.chapter];
  put(
    "chapterNum",
    t("주제 ", "Set ", "テーマ ") + (q.chapter + 1) + " / " + chapters.length,
  );
  put("chapterTitle", name + " · " + n.byCourse[q.chapter] + " / 4");
  put("nextChapter", t("다른 주제", "All sets", "すべてのテーマ") + " →");
  $("choices").replaceChildren(row(chapters[q.chapter], q, s));
}
function openAlbum() {
  const q = puzzle(state.city),
    stats = tally(state);
  put("albumTitle", t("도시 앨범", "City album", "街のアルバム"));
  announce("closeAlbum", t("닫기", "Close", "閉じる"));
  put(
    "privacy",
    t(
      "현재 주소에 푼 문제와 단서 사용 여부만 남습니다. 새로 시작해도 브라우저의 뒤로 가기로 돌아올 수 있습니다.",
      "The link holds your quiz progress and clue use. If you start over, use Back to return to this album.",
      "現在のURLに解答状況とヒントの利用を記録します。最初からやり直してもブラウザの「戻る」でこのアルバムに戻れます。",
    ),
  );
  put(
    "albumSummary",
    t("발견한 명소 ", "Landmarks found ", "発見 ") +
      stats.found +
      " / 24  ·  " +
      t(
        "힌트 없이 한 번에 ",
        "On the first try without a clue ",
        "ヒントなしで一度で ",
      ) +
      stats.first,
  );
  put(
    "readerLink",
    t(
      "24곳 해설집 · 정답 포함",
      "Read all 24 stories with answers",
      "全24問の解説と答え",
    ) + " →",
  );
  $("readerLink").href =
    "trail-book.html" +
    args() +
    "&site=1&city=" +
    q.id +
    "&album=" +
    state.album +
    "#set-" +
    (q.chapter + 1);
  put("newGame", t("새로 시작", "Start again", "最初から"));
  $("newGame").href = "trail-quest.html" + args() + "&city=" + lineup[0];
  $("collections").replaceChildren(
    ...chapters.map((area, j) => {
      const group = el("section");
      group.append(
        el("h3", chapterTitles()[j] + " · " + stats.byCourse[j] + " / 4"),
        row(area, q, state),
      );
      return group;
    }),
  );
  album.showModal();
  album.scrollTop = 0;
}
function render() {
  const q = puzzle(state.city),
    n = tally(state);
  nav(q, n);
  guess(q, state);
  solution(q, state, n);
  chapter(q, state, n);
  show(q, state);
  address(query(state));
  document.body.dataset.city = q.id;
  document.body.dataset.done = String(state.found);
  document.body.dataset.ready = "true";
}
$("showAlbum").onclick = $("nextChapter").onclick = openAlbum;
$("closeAlbum").onclick = () => album.close();
album.onclick = (e) => {
  const r = album.getBoundingClientRect();
  if (
    e.target === album &&
    (e.clientX < r.x ||
      e.clientX > r.right ||
      e.clientY < r.y ||
      e.clientY > r.bottom)
  )
    album.close();
};
$("badgeIcon").innerHTML = icon(
  '<rect x="6" y="4" width="15" height="16" rx="2"/><path d="M3 7v11M11 4v16M14 8h4M14 12h2"/>',
);
$("object").onclick = () => step(view(state, false));
$("locator").onclick = () => step(view(state, true));
render();
