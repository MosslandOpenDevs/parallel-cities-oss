import { lang, tr as t, setLanguage } from "./site.js";
import { country } from "./discovery-search.js";
import { chapterTitles } from "./trail-themes.js";
import { chapters, puzzle, clean } from "./trail-quiz.js";

// The standalone edition embeds the same 24 images into one page.
const pictures = null;
const $ = (id) => document.getElementById(id);
const opt = Object.fromEntries(new URLSearchParams(location.search));
const album = clean(opt);
const linked = opt.site === "1";
const href = (id) =>
  "trail-quest.html?lang=" +
  lang +
  "&city=" +
  id +
  "&album=" +
  album.album +
  (opt.theme === "dark" ? "&theme=dark" : "") +
  (opt.motion === "0" ? "&motion=0" : "");
const image = (id) => pictures?.[id] ?? "assets/clue-" + id + ".jpg";
const make = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
const pad = (n) => String(n).padStart(2, "0");
const link = (text, url, cls = "") => {
  const a = make("a", text, cls);
  a.href = url;
  if (url.startsWith("https://")) {
    a.rel = "noopener noreferrer";
    a.target = "_blank";
  }
  return a;
};
const openers = () => [
  t(
    "물줄기와 꽃잎, 대나무 마디를 찾아보세요. 마지막 건물은 지붕 안쪽이 힌트입니다.",
    "Look for streams, petals and bamboo joints. For the last building, imagine looking up from inside.",
    "水の流れ、花びら、竹の節を探してみましょう。最後は建物の中から天井を見上げてみてください。",
  ),
  t(
    "하늘과 대포로 시간을 재던 도시에서 배와 기차로 사람들이 모이던 도시까지 가봅니다.",
    "Start with a cannon and a sundial. Then follow travellers off a ferry and onto a train.",
    "大砲と日時計で時刻を知る街から、船と列車で人が集まる街へ。",
  ),
  t(
    "전시실 밖으로 나가 보세요. 계단과 천장, 시인의 집에도 이야기가 있습니다.",
    "Art leaves the gallery. Find it on a staircase, overhead and in a poet’s house.",
    "展示室の外にも芸術があります。階段、天井、そして詩人の家をたどります。",
  ),
  t(
    "하늘에서 본 요새의 모양부터 성벽 속 터널까지, 시점을 바꿔 보면 보이는 게 달라집니다.",
    "One fort makes sense from the air. To understand the next, step inside its walls.",
    "空から見ると形が分かる要塞もあれば、壁の中に入って分かるものもあります。",
  ),
  t(
    "장을 보던 곳과 세금을 걷던 곳, 금화를 만들던 곳이 어떻게 여행지가 됐을까요?",
    "From a produce market to a customs house and a mint, what happens when a workplace becomes a destination?",
    "市場、税関、造幣局。かつての仕事場は、どのように旅の目的地になったのでしょう。",
  ),
  t(
    "계단 수와 기둥 수를 세고, 벽돌 한 장과 정원의 흔적을 살펴보세요.",
    "Count steps and columns, then trace a reused brick and the outlines of a garden.",
    "階段と柱を数え、再び使われたれんがや、庭の面影を探します。",
  ),
];
const riddles = () => [
  [
    t(
      "꽃이 건물이 되고, 대나무가 돌이 된 두 도시는?",
      "Which cities turned a flower into a building and bamboo into stone?",
      "花が建物に、竹が石になった二つの街は？",
    ),
    t(
      "도하에서는 장미 모양 결정이 건물 전체의 형태를 정했어요. 호찌민시에서는 대나무 마디가 햇빛을 가리는 무늬가 됐습니다.",
      "In Doha, a rose-shaped crystal inspired the whole museum. In Ho Chi Minh City, a bamboo pattern filters the light.",
      "ドーハではバラの形の結晶が建物全体のモデルに。ホーチミン市では竹の節が日よけの模様になりました。",
    ),
  ],
  [
    t(
      "에든버러 항구에서 포성을 듣고 한 시 정각에 맞추면?",
      "What if a sailor set a watch to one o’clock on hearing the gun?",
      "港で大砲の音を聞いて、時計を午後1時に合わせたら？",
    ),
    t(
      "손목시계가 약 10초 늦어져요. 성에서 한 시에 대포를 쏘면 항구에 소리가 닿을 때는 이미 한 시 10초쯤이니까요.",
      "The watch would be about ten seconds slow. By the time the sound reached the harbour, it was already about 1:00:10.",
      "時計は約10秒遅れます。城で午後1時に撃った音が港に届くころには、もう1時10秒ごろです。",
    ),
  ],
  [
    t(
      "개관 전부터 건물의 용도가 바뀐 곳은?",
      "Which building changed purpose before it even opened?",
      "開館前に建物の用途が変わったのは？",
    ),
    t(
      "마드리드의 프라도 미술관입니다. 반면 시카고의 문화센터는 실제로 도서관으로 쓰인 뒤 지금의 역할을 맡았어요.",
      "The Prado in Madrid. Chicago’s Cultural Center served as a public library before its conversion.",
      "マドリードのプラド美術館です。シカゴ文化センターは実際に図書館として使われた後で役割が変わりました。",
    ),
  ],
  [
    t(
      "지도 한 장으로 보기 어려운 요새의 비밀은?",
      "What detail would a bird’s-eye view of the forts miss?",
      "空から見るだけでは分からない要塞の秘密は？",
    ),
    t(
      "퀘벡 요새의 별 모양은 위에서 잘 보여요. 카르타헤나에서는 벽 안으로 들어가야 터널이 어디로 이어지는지 알 수 있죠.",
      "Québec’s star shape is easy to trace from above. Cartagena’s tunnels call for a view inside the walls.",
      "ケベックの星形は空からよく見えます。カルタヘナのトンネルをたどるには壁の内側を見る必要があります。",
    ),
  ],
  [
    t(
      "브리즈번 엑스포에는 한 달에 몇 명이 왔을까요?",
      "What was the average monthly attendance at Brisbane’s expo?",
      "ブリスベンの万博に1か月で何人が訪れたのでしょう？",
    ),
    t(
      "약 1,800만을 여섯 달로 나누면 월평균 약 300만 명입니다. 한 사람이 여러 번 방문했을 수도 있어요.",
      "About 18 million visits in six months gives an average of 3 million per month. One visitor could have made several trips.",
      "延べ約1,800万人を6か月で割ると、月平均は約300万人です。同じ人が何度も訪れた可能性があります。",
    ),
  ],
  [
    t(
      "부다페스트의 계단 한 단은 정말 1m일까요?",
      "Does the staircase in Budapest really rise one metre per step?",
      "ブダペストの階段は1段の高さが1メートル？",
    ),
    t(
      "96m는 돔 꼭대기까지의 높이예요. 96단짜리 계단이 거기까지 이어진다는 뜻은 아니어서 한 단의 높이는 알 수 없습니다.",
      "The 96 metres measure the height of the dome above ground. To work out the height of a step we would need the rise of the staircase itself.",
      "96メートルは地上からドームの頂点までの高さです。1段の高さを知るには、階段そのものの高低差が必要です。",
    ),
  ],
];
function takeaway(i) {
  const [headline, explanation] = riddles()[i];
  const area = make("aside");
  const b = make("button");
  const tag = make("b", t("생각해 보기", "One more question", "考えてみよう"));
  const text = make("span", headline),
    toggle = make("i", "＋");
  toggle.setAttribute("aria-hidden", "true");
  const answer = make("p", explanation);
  answer.id = "why-" + i;
  answer.hidden = true;
  b.type = "button";
  b.append(tag, text, toggle);
  b.setAttribute("aria-controls", answer.id);
  b.setAttribute("aria-expanded", "false");
  b.onclick = () => {
    answer.hidden = !answer.hidden;
    b.setAttribute("aria-expanded", String(!answer.hidden));
    toggle.textContent = answer.hidden ? "＋" : "−";
    if (!answer.hidden) {
      const rect = area.getBoundingClientRect();
      if (rect.bottom > innerHeight) area.scrollIntoView({ block: "nearest" });
    }
  };
  area.append(b, answer);
  return area;
}

function article(id) {
  const q = puzzle(id),
    p = q.goal.site;
  const a = make("article");
  a.id = "card-" + id;
  const hd = make("div", null, "place");
  hd.append(
    make("b", pad(q.index + 1)),
    make("span", q.city[lang]),
    make("small", country(q.city.code, lang)),
  );
  const img = make("img");
  img.src = image(id);
  img.width = 584;
  img.height = 332;
  img.alt = q.story.prompt[lang];
  const links = make("div", null, "sources");
  links.append(
    link(q.story.source + " ↗", q.story.url),
    link(
      t("위치", "Location", "位置") + " ↗",
      "https://www.wikidata.org/wiki/" + p.q,
    ),
  );
  if (linked)
    links.append(link(t("퀴즈", "Quiz", "クイズ") + " →", href(id), "quiz"));
  a.append(hd, img, make("h3", p[lang]), make("p", q.story.note[lang]), links);
  return a;
}
function render() {
  document.documentElement.classList.toggle("dark", opt.theme === "dark");
  $("language").value = lang;
  $("language").setAttribute("aria-label", t("언어", "Language", "言語"));
  if (!pictures) {
    const home = document.querySelector(".tools .brand");
    home.href = "earth.html?lang=" + lang;
    home.setAttribute("aria-label", "Parallel Cities");
  }
  $("return").hidden = !linked;
  if (linked) {
    $("return").href = href(album.city);
    $("return").textContent = t("← 퀴즈", "← Quiz", "← クイズ");
  }
  $("contents").textContent = t("목차", "Contents", "目次");
  $("printText").textContent = t("인쇄", "Print", "印刷");
  $("print").setAttribute(
    "aria-label",
    t("여섯 장으로 인쇄", "Print six sheets", "6枚に印刷"),
  );
  $("eyebrow").textContent = t(
    "도시 해설집  /  건축과 사람",
    "Field notes  /  People and buildings",
    "街の読みもの  /  建築と人々",
  );
  $("title").textContent = t(
    "스물네 도시를 가까이서",
    "24 cities, up close",
    "24の街を、すぐそばで",
  );
  document.title = $("title").textContent + " · Parallel Cities";
  $("intro").textContent = t(
    "시카고의 옛 도서관에서 책 대신 천장을 보세요. 색유리 돔이 두 개나 있습니다. 여섯 가지 주제를 따라 도시마다 다른 풍경을 만나 보세요.",
    "Look up from the books in Chicago’s former library and you’ll see two stained-glass domes. Six short chapters take you from temple waterfalls to the clocks above a harbour.",
    "シカゴのかつての図書館で、天井を見上げてみてください。ステンドグラスのドームが二つもあります。六つのテーマで街ごとの風景を巡ります。",
  );
  const cover = $("cover").querySelector("img");
  cover.src = image("chicago");
  $("lead").textContent =
    "11   /   " +
    puzzle("chicago").city[lang] +
    "   ·   " +
    puzzle("chicago").goal.site[lang] +
    " →";
  $("start").textContent =
    t("교토에서 시작", "Start in Kyoto", "京都から出発") + " ↓";
  const toc = $("toc");
  const label = make("h2", t("여섯 개의 주제", "Six chapters", "六つのテーマ"));
  label.id = "chapters";
  const names = chapterTitles(),
    notes = openers();
  toc.replaceChildren(label);
  $("issues").replaceChildren(
    ...chapters.map((row, i) => {
      const id = "set-" + (i + 1);
      const entry = link("", "#" + id);
      entry.append(
        make("b", pad(i + 1)),
        make("span", names[i]),
        make("i", "↓"),
      );
      toc.append(entry);
      const part = make("section");
      part.id = id;
      const head = make("div", null, "heading");
      head.append(
        make(
          "small",
          "Parallel Cities    /    " + pad(i + 1) + "  /  06",
          "cap",
        ),
        make("h2", names[i]),
        make("p", notes[i]),
      );
      const list = make("div", null, "cards");
      list.append(...row.map(article));
      const signature = make("div", null, "pageNote");
      signature.append(
        make("span", $("title").textContent),
        make(
          "span",
          t(
            "그림은 특징을 살려 재구성한 모형입니다.",
            "Original illustrations · source links below each card",
            "各地の特徴を表現した模型です。",
          ),
        ),
        make("b", pad(i + 1)),
      );
      part.append(head, list, takeaway(i), signature);
      return part;
    }),
  );
  $("back").textContent = t("처음으로", "Back to top", "先頭へ") + " ↑";
  $("scope").textContent = t(
    "그림은 건물의 특징을 살려 재구성한 모형입니다. 출처와 Wikidata 위치 정보는 인터넷에 연결했을 때 열립니다.",
    "The illustrations are original interpretations. Open the source and Wikidata links with an internet connection.",
    "イラストは建物の特徴を表現した模型です。出典とWikidataの位置情報を開くにはネット接続が必要です。",
  );
  document.body.dataset.ready = "true";
}
$("language").onchange = () => {
  const from = [...document.querySelectorAll("section")].find(
    (e) =>
      e.getBoundingClientRect().top < 100 &&
      e.getBoundingClientRect().bottom > 100,
  );
  try {
    setLanguage($("language").value);
  } catch {
    /* File URL storage may be disabled. */
  }
  render();
  if (from) $(from.id).scrollIntoView({ block: "start" });
};
$("print").onclick = () => window.print();
render();
const jump = location.hash.slice(1);
if (/^(?:set-[1-6]|card-[a-z]+|toc|top)$/.test(jump))
  requestAnimationFrame(() => $(jump)?.scrollIntoView({ block: "start" }));
