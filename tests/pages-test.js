// Every page but the policy effects: languages, widths, sizes, and what a
// visitor does on them.
//   node tests/pages-test.js [ride] [trip] [rush] [portal] [street] [flow]
//     [seoul] [wind] [drawn] [landing] [early] [past] [missing] [vote]
//   BROWSER=webkit node tests/pages-test.js
import * as playwright from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cities } from "../atlas-model.js";
import { address, base as standard, cases } from "../effects-model.js";
import { population, solve } from "../flow-model.js";
import { experiment } from "../han-model.js";
import { compare, simulate, vote } from "../model.js";
import { studio } from "../portal-model.js";
import { peak, prepare, simulateRush } from "../rush-model.js";
import { canvasText, layout, steady } from "./layout.js";
const base = "http://127.0.0.1:8743/";
const engine = process.env.BROWSER || "chromium";
const read = (name) => JSON.parse(readFileSync(name + ".json"));
const languages = ["ko", "en", "ja"],
  widths = [
    [320, 640],
    [390, 844],
    [820, 1180],
    [1440, 900],
  ];
const browser = await playwright[engine].launch(
  engine === "chromium" ? { args: ["--enable-unsafe-swiftshader"] } : {},
);
const faults = [],
  // Everything that is wrong in some language and width, listed at the end.
  wrong = [];
async function open(path, options) {
  const context = await browser.newContext({
    reducedMotion: "reduce",
    locale: "ko-KR",
    viewport: { width: 390, height: 844 },
    ...options,
  });
  await context.addInitScript(canvasText);
  const page = await context.newPage();
  page.on("pageerror", (e) => faults.push(e.message));
  page.on("console", (m) => m.type() === "error" && faults.push(m.text()));
  await page.goto(base + path);
  return page;
}
/**
 * Check one state of a page at every width and in every language. `frame` is a
 * map inside the page, `slider` the one that must not move anything.
 */
async function everywhere(page, state, labels, { frame, slider, bars } = {}) {
  for (const [width, height] of widths) {
    await page.setViewportSize({ width, height });
    // Let the page draw for the new width before the labels are collected.
    await page.waitForTimeout(150);
    for (const lang of languages) {
      for (const part of page.frames())
        await part.evaluate(() => window.drawn?.clear());
      await page.selectOption("#language", lang);
      await page.waitForTimeout(120);
      const options = { labels, bars, type: width < 760 ? 14 : 13 },
        label = `${state} ${width} ${lang}`;
      for (const [part, name] of [
        [page, label],
        [frame, label + " map"],
      ])
        if (part)
          await layout(part, lang, name, options).catch((e) =>
            wrong.push(
              ...(e.actual ?? [e.message]).map((x) => name + ": " + x),
            ),
          );
      if (slider)
        for (const x of await (frame ?? page).evaluate(steady, {
          slider,
          ignore: ".pin",
        }))
          wrong.push(label + ": " + x);
    }
  }
  await page.selectOption("#language", "ko");
  await page.setViewportSize({ width: 390, height: 844 });
}
const bottom = (page, id) =>
  page.evaluate(
    (id) => document.querySelector(id).getBoundingClientRect().bottom,
    id,
  );
/** Where things stand on the page, to see that nothing jumps. */
const places = (page, ids) =>
  page.evaluate(
    (ids) =>
      ids.map((id) => {
        const { top, height } = document
          .querySelector(id)
          .getBoundingClientRect();
        return [id, Math.round(top + scrollY), Math.round(height)].join(" ");
      }),
    ids,
  );
/** No choice of an option may move the controls and the map under the answer. */
async function still(page, state, parts, choices) {
  for (const [width, height] of widths) {
    await page.setViewportSize({ width, height });
    for (const lang of languages) {
      await page.selectOption("#language", lang);
      await page.waitForTimeout(100);
      let before;
      for (const [name, choose] of choices) {
        await choose();
        const now = await places(page, parts);
        before ??= now;
        if (String(now) !== String(before))
          wrong.push(`${state} ${width} ${lang} ${name}: ${before} -> ${now}`);
      }
    }
  }
  await page.selectOption("#language", "ko");
  await page.setViewportSize({ width: 390, height: 844 });
}
/** The chosen language reaches the address, the storage and the next page. */
async function language(path, texts) {
  const page = await open(path, { locale: "en-US" });
  await page.waitForFunction(() => document.querySelector("h1").textContent);
  assert.equal(await page.locator("h1").first().innerText(), texts.en);
  await page.selectOption("#language", "ja");
  assert.equal(await page.locator("h1").first().innerText(), texts.ja);
  assert.equal(await page.getAttribute("html", "lang"), "ja");
  assert.equal(new URL(page.url()).searchParams.get("lang"), "ja");
  await page.goto(base + path);
  await page.waitForFunction(() => document.querySelector("h1").textContent);
  assert.equal(await page.locator("h1").first().innerText(), texts.ja);
  await page.context().close();
  // The address wins over the stored choice and the browser.
  const other = await open(path + "?lang=ko", { locale: "ja-JP" });
  await other.waitForFunction(() => document.querySelector("h1").textContent);
  assert.equal(await other.locator("h1").first().innerText(), texts.ko);
  assert.equal(await other.inputValue("#language"), "ko");
  await other.context().close();
}

/** The links to the other experiments, all in the language of the page. */
async function others(page) {
  assert.doesNotMatch(await page.innerText("#more"), /Korean/);
  const links = await page
    .locator("#more a")
    .evaluateAll((a) => a.map((e) => e.getAttribute("href")));
  assert.ok(links.length >= 4, String(links));
  for (const href of links) {
    const next = await page.request.get(new URL(href, page.url()).href);
    assert.equal(next.status(), 200, href);
  }
}
/** The text of a part, with ordinary spaces. */
const plain = async (page, id) =>
  (await page.innerText(id)).replaceAll("\u00a0", " ");
const unfold = (page) =>
  page.evaluate(() =>
    document.querySelectorAll("details").forEach((d) => (d.open = true)),
  );

const checks = {
  async ride() {
    // The stage of the ride and the map in the explorer.
    const labels = "#view, main:has(#map)";
    const p = await open("earth.html");
    await p.waitForSelector("#space canvas");
    await everywhere(p, "globe", labels);
    await p.click("#goSeoul");
    await p.locator("#controls").waitFor();
    const seek = (s) =>
      p.locator("#seek").evaluate((e, s) => {
        e.value = s;
        e.dispatchEvent(new Event("input"));
      }, s);
    for (const s of [9, 25]) {
      await seek(s);
      // The whole ride is walked once. Each step draws two cities.
      await everywhere(p, "ride " + s, labels, s === 25 && { slider: "#seek" });
    }
    await p.click("#enter");
    await p.waitForTimeout(500);
    const frame = p.frames().find((f) => f.url().includes("atlas.html"));
    await everywhere(p, "explorer", labels, { frame, slider: "#time" });
    // The ride speaks the language that was chosen beside the map.
    await p.selectOption("#language", "en");
    await p.click("#back");
    await layout(p, "en", "globe after the explorer", { labels });
    await p.click("#goLondon");
    await p.locator("#controls").waitFor();
    await layout(p, "en", "London after the explorer", { labels, type: 14 });
  },
  /** One trip on the effects page, in the city and back again. */
  async trip() {
    for (const [city, assumptions] of [
      ["seoul-0", {}],
      ["london-1", { car: 20, size: 1.25, draw: 4 }],
      ["newyork-0", { walk: 7 }],
    ]) {
      // The most delayed trip under these assumptions.
      const [key, index] = city.split("-"),
        rows = cases(read(key), cities[key], Number(index), assumptions),
        { id } = rows.reduce((a, b) => (b.value > a.value ? b : a));
      const p = await open(
        "effects.html?lang=en" +
          address(city, id, { ...standard, ...assumptions }),
      );
      const effects = () =>
        p.waitForSelector(`main[data-scenario="${city}"]:not([aria-busy])`);
      await effects();
      const delay = await p.innerText("#delta"),
        answer = await p.innerText("#answer"),
        { hash } = new URL(p.url());
      await p.click("#ride");
      await p.locator("#controls").waitFor({ timeout: 60000 });
      assert.equal(new URL(p.url()).hash, hash);
      assert.equal(new URL(p.url()).searchParams.get("lang"), "en");
      assert.match(
        await p.locator("#traveler option:checked").innerText(),
        new RegExp("#" + id),
      );
      await p.locator("#seek").evaluate((e) => {
        e.value = 25;
        e.dispatchEvent(new Event("input"));
      });
      assert.ok(
        (await p.innerText("#status")).includes(
          delay.replace(/ (later|longer)$/, ""),
        ),
        `${await p.innerText("#status")} / ${delay}`,
      );
      await p.click("#outcome");
      await effects();
      assert.equal(new URL(p.url()).hash, hash);
      assert.ok((await p.innerText("#case")).endsWith("#" + id));
      assert.equal(await p.innerText("#answer"), answer);
      assert.equal(await p.innerText("#delta"), delay);
      await p.context().close();
    }
    // A height limit has no traveler to follow.
    const p = await open("effects.html#dubai-0");
    await p.waitForSelector('main[data-scenario="dubai-0"]:not([aria-busy])');
    assert.equal(await p.isVisible("#ride"), false);
    await p.context().close();
  },
  async rush() {
    await language("rush.html", {
      ko: "다리를 닫으면 어디가 막힐까?",
      en: "Close a bridge: what jams?",
      ja: "橋を閉じると、どこが混む？",
    });
    const p = await open("rush.html");
    const ready = () => p.waitForSelector("#load", { state: "hidden" });
    await ready();
    await everywhere(p, "rush", "#arena, .key", { slider: "#time" });
    // The answer, both maps and the button to play share a phone screen.
    for (const lang of languages) {
      await p.selectOption("#language", lang);
      assert.ok((await bottom(p, "#play")) <= 844, lang);
    }
    await p.selectOption("#language", "en");
    // Every closure says what the model says.
    const drivers = prepare(read("seoul").nodes);
    const spoken = (seconds) => {
      const s = Math.round(seconds),
        m = Math.floor(s / 60);
      return [m && m + " min", s % 60 && (s % 60) + " s"]
        .filter(Boolean)
        .join(" ");
    };
    for (const [closed, factor, adaptive] of [
      [0, 1, true],
      [1, 1, true],
      [2, 1.5, true],
      [3, 1, true],
      [0, 1, false],
      [-1, 0.75, true],
    ]) {
      await p.selectOption("#close", String(closed));
      await p.selectOption("#cap", String(factor).replace(/^0/, ""));
      await p.selectOption("#route", adaptive ? "on" : "off");
      const [a, b] = [-1, closed].map((k) =>
          simulateRush(drivers, k, factor, adaptive),
        ),
        text = (await p.innerText("#answer")).replaceAll("\u00a0", " ");
      assert.ok(
        text.includes(`holds ${peak(b).count.toLocaleString("en")} cars`),
        text,
      );
      const late = b.mean - a.mean;
      if (closed < 0) assert.match(text, /two cities are the same/);
      else if (Math.abs(late) < 0.05) assert.match(text, /unchanged/);
      else
        assert.ok(
          text.includes(
            `${spoken(Math.abs(late))} ${late > 0 ? "longer" : "shorter"}`,
          ),
          `${text} / ${late}`,
        );
      assert.equal(
        (await p.innerText("#facts dd >> nth=0")).replaceAll("\u00a0", " "),
        `${spoken(a.mean)} → ${spoken(b.mean)}`,
      );
    }
    // Without a later car there is no most delayed one to follow.
    assert.equal(await p.innerText("#facts dd >> nth=2"), "None");
    assert.equal(await p.isDisabled("#driver"), true);
    // The address keeps the experiment.
    await p.selectOption("#close", "1");
    await p.selectOption("#cap", "1.5");
    await p.selectOption("#route", "on");
    const kept = await p.innerText("#answer");
    assert.equal(new URL(p.url()).hash, "#close=1&cap=1.5");
    await p.reload();
    await ready();
    assert.equal(await p.innerText("#answer"), kept);
    await still(
      p,
      "rush, closed bridge",
      ["#road", "#arena", "#track"],
      ["0", "1", "2", "3", "-1"].map((k) => [
        k,
        () => p.selectOption("#close", k),
      ]),
    );
    await p.selectOption("#language", "en");
    // Moving through the morning changes numbers, not places.
    const parts = ["#answer", "#arena", "#track", "#views", "#graph", "#facts"];
    const before = await places(p, parts);
    for (const time of [0, 300, 700, 1500, 2600]) {
      await p.locator("#time").evaluate((e, t) => {
        e.value = t;
        e.dispatchEvent(new Event("input"));
      }, time);
      assert.deepEqual(await places(p, parts), before, String(time));
    }
    await p.selectOption("#close", "0");
    await p.selectOption("#cap", "1");
    await p.click("#peak");
    assert.equal(await p.innerText("#clock"), "11:59");
    assert.match(await p.locator("#overlay").innerText(), /541 cars/);
    await others(p);
    await p.context().close();
  },
  async portal() {
    await language("portal.html", {
      ko: "한강 다리가 사라진다면?",
      en: "What if the bridges vanished?",
      ja: "漢江の橋が消えたら？",
    });
    const { nodes } = read("seoul"),
      model = studio(nodes),
      all = model.run(15);
    const p = await open("portal.html");
    await p.waitForSelector("#load", { state: "hidden" });
    await everywhere(p, "portal", "#arena", { slider: "#time" });
    await p.click("#me");
    await everywhere(p, "portal, one person", "#arena", { slider: "#time" });
    await p.click("#portal");
    await p.selectOption("#language", "en");
    const text = async (id) =>
      (await p.innerText(id)).replaceAll("\u00a0", " ");
    assert.equal(
      await text("#answer"),
      "With every bridge closed, none of 680 people can cross.",
    );
    // Every single bridge, and two of them, against the model.
    for (const mask of [1, 2, 4, 8, 5]) {
      await p.click("#none");
      for (let i = 0; i < 4; i++)
        if (mask & (1 << i)) await p.locator(".bridge").nth(i).click();
      const { count, mean } = model.run(mask);
      const seconds = mean - all.mean;
      const [, crossed, minutes, rest] = (await text("#answer")).match(
        /open, (\d+) of 680 get across, (?:(\d+) min ?)?(?:([\d.]+) s )?later/,
      );
      assert.equal(Number(crossed), count);
      assert.ok(
        Math.abs(Number(minutes ?? 0) * 60 + Number(rest ?? 0) - seconds) < 0.6,
        `${await text("#answer")} / ${seconds}`,
      );
    }
    // Three bridges that carry everyone as fast as all four.
    await p.click("#none");
    for (const i of [0, 1, 2]) await p.locator(".bridge").nth(i).click();
    assert.equal(model.run(7).mean, all.mean);
    assert.match(await text("#answer"), /all 680 people .* in the same time/);
    // The address keeps the bridges.
    assert.equal(new URL(p.url()).hash, "#open=1,2,3");
    await p.reload();
    await p.waitForSelector("#load", { state: "hidden" });
    assert.match(await text("#answer"), /all 680 people .* in the same time/);
    await p.click("#none");
    assert.equal(new URL(p.url()).hash, "");
    await still(p, "portal, bridges", ["#bridges", "#none", "#arena", "#track"], [
      ["none", () => p.click("#none")],
      ...[0, 1, 2, 3, 0].map((i) => [
        "press " + i,
        () => p.locator(".bridge").nth(i).click(),
      ]),
      ["all", () => p.click("#all")],
      ["best", () => p.click("#best")],
    ]);
    await p.selectOption("#language", "en");
    await p.click("#all");
    assert.match(await text("#answer"), /two cities are the same/);
    await others(p);
    await p.context().close();
  },
  /** The street behind one signal, and the flight from the river to a car. */
  async street() {
    await language("street.html", {
      ko: "초록불 한 번에 차가 몇 대나 지나갈까?",
      en: "How many cars cross on one green?",
      ja: "青信号一回で何台渡れる？",
    });
    const labels = "#board",
      p = await open("street.html");
    await p.waitForSelector("#load", { state: "hidden" });
    await unfold(p);
    await everywhere(p, "street", labels, { slider: "#time" });
    await p.click("#one");
    await everywhere(p, "street, one driver", labels);
    await p.selectOption("#language", "en");
    // On green nobody stands in the street while hundreds wait outside it.
    await p.locator("#time").evaluate((e) => {
      e.value = 660;
      e.dispatchEvent(new Event("input"));
    });
    assert.match(
      await plain(p, "#stats tr:nth-child(4)"),
      /^Standing queue in the 180 m street\s+0\.0 m\s+0\.0 m$/,
    );
    // The numbers of the model, as in the first version of the page.
    const text = await plain(p, "#answer");
    for (const amount of ["27", "472", "14:11", "27:22"])
      assert.ok(text.includes(amount), `${amount}: ${text}`);
    assert.match(await plain(p, "#gap"), /15 min 12\.2 s/);
    assert.equal(await p.inputValue("#person"), "1276");
    await still(p, "street, view", ["#road", "#board", "#track", "#views"], [
      ["crossing", () => p.click("#cross")],
      ["air", () => p.click("#air")],
      ["car", () => p.click("#driver")],
      ["driver", () => p.click("#one")],
    ]);
    await others(p);
    await p.context().close();
    const q = await open("street.html?lang=en#fly");
    await q.waitForSelector("#cinema");
    await everywhere(q, "flight", labels, { slider: "#seek" });
    // One play button at a time: that of the flight, then that of the street.
    assert.equal(await q.isVisible("#play"), false);
    await q.click("#skip");
    assert.equal(await q.isVisible("#cinema"), false);
    assert.equal(await q.isVisible("#play"), true);
    await q.context().close();
  },
  /** 680 people and one new bridge. */
  async flow() {
    await language("flow.html", {
      ko: "다리를 어디에 놓으면 출근 시간이 더 줄어들까?",
      en: "One new bridge: who gets there sooner?",
      ja: "橋が一本増えると、誰が早く着く？",
    });
    const p = await open("flow.html");
    await p.waitForSelector("#zones button");
    await p.waitForFunction(() => !document.querySelector("[inert]"));
    await unfold(p);
    for (const layer of ["flow", "live", "gain"]) {
      await p.click("#" + layer);
      await everywhere(
        p,
        "flow, " + layer,
        "#pair, .credit, #credit",
        layer === "flow" && { slider: "#time" },
      );
    }
    await p.click("#sky");
    await p.waitForSelector(".is3d");
    await everywhere(p, "flow, 3D", "#pair, .credit, #credit");
    await p.click("#flow");
    await p.selectOption("#language", "en");
    // The minutes come from the model.
    const nodes = read("seoul").nodes,
      { people } = population(nodes),
      { edges } = experiment(read("seoul"), read("city")),
      total = (edge) =>
        solve(nodes, people, edge).reduce((sum, r) => sum + r.seconds, 0) / 60,
      saved = (key) => total() - total(edges[key]);
    for (const [i, key] of ["A", "B"].entries())
      assert.ok(
        (await plain(p, "#total" + i)).startsWith(saved(key).toFixed(1)),
        `${await plain(p, "#total" + i)} / ${saved(key)}`,
      );
    await still(p, "flow, layer", ["#pair", "#track"], [
      ["volume", () => p.click("#flow")],
      ["crowded", () => p.click("#live")],
    ]);
    await others(p);
    await p.context().close();
  },
  /** Two new bridges and other buildings, on the map in 3D. */
  async seoul() {
    await language("seoul.html", {
      ko: "한강에 새 다리 하나, 어디가 더 빠를까?",
      en: "One new Han River bridge: which site is faster?",
      ja: "漢江に橋を一本。どこが速い？",
    });
    const p = await open("seoul.html");
    const ready = (page) => page.waitForSelector("#loading", { state: "detached" });
    await ready(p);
    await everywhere(p, "seoul", "#map", { slider: "#time" });
    await p.click("#split");
    await everywhere(p, "seoul, side by side", "#map");
    await p.click("#split");
    await p.selectOption("#language", "en");
    // Both buttons say that the flight runs, and the lower one stops it.
    await p.click("#film");
    await p.waitForFunction(() => parseFloat(document.querySelector("#time").value) > 0, null, { timeout: 15000 });
    assert.match(await p.innerText("#play"), /Pause/);
    await p.click("#play");
    assert.match(await p.innerText("#play"), /Play/);
    assert.match(await p.innerText("#film"), /Fly/);
    await p.click("#reset");
    // Every trip gets the sentence of the model.
    const { trips } = experiment(read("seoul"), read("city"));
    for (const [i, trip] of trips.entries()) {
      await p.selectOption("#person", { index: i });
      const [a, b] = [trip.A.meters, trip.B.meters],
        minutes = (m) => ((m * 0.06) / 30).toFixed(1) + " min",
        text = await plain(p, "#diff");
      if (Math.abs(a - b) < 0.01)
        assert.equal(text, `Both routes are equally long: ${minutes(a)}.`);
      else
        assert.ok(
          text.startsWith(
            `Bridge ${a < b ? "A" : "B"}: ${Math.round(Math.abs(a - b)).toLocaleString("en")} m shorter. It takes ${minutes(Math.min(a, b))},`,
          ),
          `${text} / ${a} ${b}`,
        );
    }
    await still(
      p,
      "seoul, trip",
      ["#choose", "#routes", "#map", "#track"],
      trips.map((_, i) => [
        "trip " + (i + 1),
        () => p.selectOption("#person", { index: i }),
      ]),
    );
    await others(p);
    await p.context().close();
    // The buildings, the cars they bring and a file that cannot be read.
    const q = await open("seoul.html#demand");
    await ready(q);
    await q.waitForSelector("#outcome:not([hidden])", { timeout: 20000 });
    await q.setInputFiles("#cityFile", {
      name: "wrong.json",
      mimeType: "application/json",
      buffer: Buffer.from("{}"),
    });
    await q.waitForSelector("#layerError:not(:empty)");
    await unfold(q);
    await everywhere(q, "seoul, buildings", "#map", { slider: "#cut" });
    await q.selectOption("#language", "en");
    assert.match(await plain(q, "#metrics"), /174 → 348 cars/);
    // The flight opens in the language of the page.
    await q.click("#flightCity");
    const frame = q.frameLocator("#cityFrame");
    await frame
      .locator("#alt")
      .filter({ hasText: "Synthetic 200%" })
      .waitFor({ timeout: 20000 });
    assert.equal(await frame.locator("html").getAttribute("lang"), "en");
    await q.context().close();
  },
  /** The wind in New York: saved reports, no connection and a wrong reply. */
  async wind() {
    const marks = "#pin, #credit, #windHours";
    const visit = async () => {
      const p = await open("atlas.html#newyork");
      await p.waitForSelector("#wind");
      await p.waitForFunction(() => !document.querySelector("[inert]"));
      return p;
    };
    const p = await visit();
    await everywhere(p, "wind", marks);
    await p.selectOption("#language", "en");
    assert.match(await plain(p, "#windLimits"), /direction is not used/);
    assert.match(await plain(p, "#stats"), /Chosen trip: difference/);
    await p.click("#archiveWind");
    await unfold(p);
    await everywhere(p, "wind, saved reports", marks, {
      slider: "#windTime",
      bars: "#windBars",
    });
    await p.selectOption("#language", "en");
    // Another language keeps the report, the factor and the walk.
    const before = await plain(p, "#windResult");
    assert.match(before, /4\.17 km\/h · mean 24 min 37 s \(\+4 min 5 s/);
    await p.selectOption("#language", "ja");
    await p.selectOption("#language", "en");
    assert.equal(await plain(p, "#windResult"), before);
    await p.context().close();
    for (const [name, reply] of [
      ["no connection", (route) => route.fulfill({ status: 429, body: "" })],
      [
        "wrong reports",
        (route) =>
          route.fulfill({
            json: {
              features: [
                {
                  properties: { timestamp: "?", windSpeed: { value: 1 } },
                },
              ],
            },
          }),
      ],
    ]) {
      const q = await visit();
      await q.route("**api.weather.gov/**", reply);
      await q.selectOption("#language", "en");
      await q.click("#queryWind");
      await q.getByText(/saved reports in use/).first().waitFor();
      await everywhere(q, "wind, " + name, marks, { bars: "#windBars" });
      await q.context().close();
    }
    // The requests were answered with a fault on purpose.
    faults.length = 0;
  },
  /** No page shows words of another language before its own. */
  async drawn() {
    for (const path of ["street.html", "street.html#fly", "flow.html", "seoul.html", "atlas.html#newyork"])
      for (const [lang, foreign] of [
        ["en", /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/],
        ["ja", /[\uac00-\ud7af]/],
      ]) {
        const p = await open("effects.html", { locale: lang });
        await p.addInitScript(() => {
          window.shown = new Set();
          new MutationObserver(() => {
            for (const e of document.querySelectorAll("title, body *"))
              if (!e.closest("script, style, #language"))
                for (const n of e.childNodes)
                  if (n.nodeType === 3 && n.data.trim()) window.shown.add(n.data);
          }).observe(document, {
            childList: true,
            subtree: true,
            characterData: true,
          });
        });
        await p.goto(base + path);
        await p.waitForFunction(() => document.querySelector("h1")?.textContent);
        await p.waitForTimeout(2500);
        const shown = await p.evaluate(() => [...window.shown]);
        assert.ok(shown.length > 20, path);
        assert.deepEqual(
          shown.filter((text) => foreign.test(text)),
          [],
          `${path} ${lang}`,
        );
        assert.ok(
          (await p.getAttribute('meta[name="description"]', "content")).length > 20,
        );
        await p.context().close();
      }
  },
  /** A shared link opens with the drawing it names on the screen. */
  async landing() {
    for (const [path, box, controls = box] of [
      ["street.html", "h1", "#play"],
      ["flow.html", "h1", "#play"],
      ["rush.html", "h1", "#play"],
      ["portal.html", "h1", "#play"],
      ["seoul.html", "h1", "#play"],
      ["street.html#me", "#board"],
      ["street.html#fly", "#board", "#hold"],
      ["seoul.html#jamsil", "#map", "#half"],
      ["seoul.html#compare", "#map", "#cut"],
      ["seoul.html#demand", "#map", "#cut"],
    ])
      for (const [width, height] of widths) {
        const p = await open(path, { viewport: { width, height } });
        await p.waitForFunction(() => !document.querySelector("[inert]"));
        await p.waitForTimeout(500);
        // Without a screenshot, which makes Safari draw what it had left out.
        const seen = await p.evaluate(
          ([box, controls]) => {
            const { top, bottom } = document
              .querySelector(box)
              .getBoundingClientRect();
            return [
              top > -1 && bottom < innerHeight + 1,
              document
                .querySelector(controls)
                .checkVisibility({ visibilityProperty: true }),
            ];
          },
          [box, controls],
        );
        assert.deepEqual(seen, [true, true], `${path} at ${width}`);
        await p.context().close();
      }
  },
  /**
   * The question, the labels and the language menu do not wait for the 3D
   * library or the map, and nothing moves when the map appears.
   */
  async early() {
    const places = (p) =>
      p.evaluate(() =>
        [...document.querySelectorAll("h1, button, select, input")]
          .filter((e) => e.checkVisibility() && !e.closest("details"))
          .map((e) => {
            const { left, top } = e.getBoundingClientRect(),
              name = e.id || "no. " + [...e.parentNode.children].indexOf(e);
            return [name, Math.round(left), Math.round(top + scrollY)].join(" ");
          }),
      );
    for (const path of [
      "rush.html",
      "portal.html",
      "atlas.html",
      "atlas.html#newyork",
      "atlas.html#dubai",
      "street.html",
      "flow.html",
      "seoul.html",
    ])
      for (const [width, height] of [
        [390, 844],
        [1440, 900],
      ]) {
        const p = await open("effects.html", { viewport: { width, height } });
        let send;
        const held = new Promise((done) => (send = done));
        // These wait for the map data as well.
        const late = /^(street|flow|seoul)/.test(path)
          ? /\/three\/|seoul\.json/
          : /\/three\//;
        await p.route(late, async (route) => {
          await held;
          await route.continue();
        });
        await p.goto(base + path, { waitUntil: "commit" });
        await p.waitForFunction(
          () =>
            document.querySelector("#language")?.value &&
            document.querySelector("h1").textContent,
          null,
          { timeout: 5000 },
        );
        assert.equal(
          await p
            .locator("button:visible")
            .evaluateAll((all) => all.filter((e) => !e.innerText.trim()).length),
          0,
          path,
        );
        const before = await places(p);
        send();
        await p.waitForFunction(() => !document.querySelector("[inert]"));
        await p.waitForTimeout(300);
        const after = await places(p);
        assert.deepEqual(
          before.filter((x) => !after.includes(x)),
          [],
          `${path} at ${width}`,
        );
        // An address that names a city still opens at the top of the page.
        assert.equal(await p.evaluate(() => scrollY), 0, path);
        await p.context().close();
      }
  },
  /**
   * A finger that scrolls past a map leaves the map alone. Sideways, it moves
   * the map and not the page.
   */
  async past() {
    if (engine !== "chromium") return;
    for (const [path, map] of [
      ["rush.html", "#world canvas"],
      ["atlas.html", "#map canvas"],
      ["flow.html", "#pair canvas"],
      ["seoul.html", "#world canvas"],
      ["street.html", "#board canvas"],
    ]) {
      const p = await open(path, { hasTouch: true, isMobile: true });
      await p.waitForSelector(map);
      await p.waitForTimeout(1500);
      const scene = p.locator(map).first(),
        touch = await p.context().newCDPSession(p);
      await scene.evaluate((e) =>
        e.scrollIntoView({ block: "center", behavior: "instant" }),
      );
      const { x, y, width, height } = await scene.boundingBox();
      const swipe = async (dx, dy) => {
        const send = (type, touchPoints) =>
          touch.send("Input.dispatchTouchEvent", { type, touchPoints });
        const from = { x: x + width / 2, y: y + height / 2 };
        await send("touchStart", [from]);
        for (let i = 1; i <= 12; i++)
          await send("touchMove", [
            { x: from.x + (dx * i) / 12, y: from.y + (dy * i) / 12 },
          ]);
        await send("touchEnd", []);
        await p.waitForTimeout(500);
      };
      const top = () => p.evaluate(() => scrollY);
      const start = await top(),
        still = await scene.screenshot();
      await swipe(10, -140);
      assert.ok((await top()) > start + 60, `${path} does not scroll`);
      await p.evaluate(
        (top) => scrollTo({ top, behavior: "instant" }),
        start,
      );
      await p.waitForTimeout(200);
      // These two draw nothing by themselves while the clock stands.
      if (/^(rush|atlas)/.test(path)) {
        assert.ok(still.equals(await scene.screenshot()), `${path} moved`);
        await swipe(100, 5);
        assert.equal(await top(), start, path);
        assert.ok(!still.equals(await scene.screenshot()), `${path} is stuck`);
      }
      await p.context().close();
    }
  },
  /** A data file that does not arrive: the page says so in every language. */
  async missing() {
    const texts = {
      ko: /불러오지 못했습니다/,
      en: /did not load/,
      ja: /読み込めませんでした/,
    };
    for (const [path, file] of [
      ["rush.html", "seoul"],
      ["portal.html", "seoul"],
      ["index.html", "city"],
      ["atlas.html", "london"],
      ["atlas.html#dubai-0", "dubai"],
      ["earth.html#seoul-0", "seoul"],
      ["effects.html", "effects"],
      ["flow.html", "city"],
      ["street.html", "seoul"],
      ["seoul.html", "seoul"],
    ]) {
      const p = await open("effects.html");
      await p.route(`**/${file}.json`, (route) =>
        route.fulfill({ status: 503, body: "" }),
      );
      await p.goto(base + path);
      const say = (lang) =>
        p.getByText(texts[lang]).first().waitFor({ timeout: 15000 });
      await say("ko");
      // No button without a name is left over.
      if (!/^(earth|effects)/.test(path))
        assert.equal(await p.locator("button:visible").count(), 0, path);
      // The page of the city stays out of sight behind the globe.
      if (path.startsWith("earth"))
        assert.equal(await p.isVisible("#city"), false);
      else
        for (const lang of ["en", "ja"]) {
          await p.selectOption("#language", lang);
          await say(lang);
        }
      await p.context().close();
    }
    // These faults were asked for.
    faults.length = 0;
  },
  async vote() {
    await language("index.html", {
      ko: "투표 방식에 따라 출근길이 달라질까?",
      en: "Same votes, different commute?",
      ja: "同じ票で、通勤が変わる？",
    });
    const p = await open("index.html");
    await p.waitForFunction(() => window.seek);
    // The question, the answer, the map with both trips and the button to play
    // share a phone screen, and the page behind them is short.
    for (const lang of languages) {
      await p.selectOption("#language", lang);
      assert.ok((await bottom(p, "#play")) <= 844, lang);
      const height = await p.evaluate(() => document.body.scrollHeight);
      assert.ok(height < 1700, `${lang}: ${height}px`);
    }
    await everywhere(p, "vote", "#none", { slider: "#timeline" });
    await p.selectOption("#language", "en");
    const city = read("city");
    const text = async (id) =>
      (await p.innerText(id)).replaceAll("\u00a0", " ");
    const elections = ["plurality", "runoff"].map((rule) => vote(city, rule));
    const trips = elections.map((election) => simulate(city, election).trips);
    // Every resident gets the sentence of the model.
    for (const [i, { id, minutes }] of trips[0].entries()) {
      await p.selectOption("#person", String(id));
      const gap = minutes - trips[1][i].minutes;
      assert.equal(
        await text("#answer"),
        `Plurality builds bridge ${elections[0].winner}, a runoff bridge ${elections[1].winner}. With bridge ${elections[1].winner}, resident ${id} gets to work ${Math.abs(gap)} min ${gap > 0 ? "sooner" : "later"}.`,
      );
    }
    await p.selectOption("#person", "1");
    // One second choice, and back. The map stays where it is.
    for (const lang of languages) {
      await p.selectOption("#language", lang);
      const still = await places(p, ["#ask", "#scene", "#race", "#track"]);
      for (let i = 0; i < 2; i++) {
        await p.click("#flip");
        assert.deepEqual(
          await places(p, ["#ask", "#scene", "#race", "#track"]),
          still,
          lang,
        );
      }
    }
    await p.selectOption("#language", "en");
    await p.click("#flip");
    assert.match(await text("#answer"), /^Both cities build bridge A\./);
    assert.match(await text("#why"), /A wins the runoff 5 to 4/);
    await p.click("#flip");
    assert.match(await text("#answer"), /a runoff bridge B\./);
    // Another site keeps the vote of the left city, and one press goes back.
    await p.locator("#choices button").nth(2).click();
    assert.match(
      await text("#answer"),
      /^The left city builds bridge A, the right one bridge C\./,
    );
    assert.match(await text("#race"), /Plurality → bridge A/);
    assert.equal(await text("#flip"), "Back to the first vote");
    await p.click("#flip");
    assert.match(await text("#answer"), /a runoff bridge B\./);
    // Nothing changes its place while the two residents travel.
    const parts = ["#answer", "#scene", "#race", "#track", "#choices", "#lab"];
    const before = await places(p, parts);
    for (const time of [0, 6, 13, 20, 28]) {
      await p.evaluate((t) => window.seek(t), time);
      assert.deepEqual(await places(p, parts), before, String(time));
    }
    const timeline = p.locator("#timeline");
    await timeline.press("Home");
    for (const [key, minutes] of [["ArrowRight", 1], ["PageUp", 6], ["ArrowLeft", 5], ["PageDown", 0], ["ArrowDown", 0]]) {
      await timeline.press(key);
      assert.equal(Number(await timeline.inputValue()), minutes);
    }
    await timeline.press("End");
    const lastTime = await timeline.inputValue();
    await p.click("#minuteNext");
    assert.equal(await timeline.inputValue(), lastTime);
    await p.click("#minuteBack");
    assert.ok(Math.abs(+lastTime - Number(await timeline.inputValue()) - 1) < 0.011);
    await timeline.press("ArrowUp");
    assert.equal(await timeline.inputValue(), lastTime);
    await timeline.press("Home");
    await p.click("#minuteBack");
    assert.equal(Number(await timeline.inputValue()), 0);
    await p.click("#minuteNext");
    assert.equal(Number(await timeline.inputValue()), 1);
    await p.click("#minuteBack");
    assert.deepEqual(await places(p, parts), before);
    // The tools are folded, and a link opens the one it names.
    const unfolded = () =>
      p
        .locator("main > details[open]")
        .evaluateAll((parts) => parts.map((part) => part.id));
    assert.deepEqual(await unfolded(), []);
    for (const [hash, id] of [
      ["insight", "insight"],
      ["lab", "lab"],
      ["twins", "twins"],
      ["rows", "residents"],
      ["data", "data"],
    ]) {
      const q = await open("index.html?lang=en#" + hash);
      await q.waitForFunction(() => window.seek);
      assert.deepEqual(
        await q
          .locator("main > details[open]")
          .evaluateAll((parts) => parts.map((part) => part.id)),
        [id],
      );
      const top = await q.evaluate(
        (id) => document.getElementById(id).getBoundingClientRect().top,
        id,
      );
      assert.ok(top >= -1 && top < 700, `${hash} starts at ${top}`);
      await q.context().close();
    }
    // The chart follows the model, and a resident plays on the map above.
    await others(p);
    await p.click("#insight summary");
    await p.locator("#shift").evaluate((e) => {
      e.value = 1;
      e.dispatchEvent(new Event("input"));
    });
    assert.equal(await text("#shiftLabel"), "1 block east");
    await p.locator("#bars button").nth(4).click();
    assert.equal(await p.inputValue("#person"), "5");
    assert.match(await text("#why"), /^Workplaces: 1 block east/);
    const shown = await p.evaluate(() =>
      ["#answer", "#scene"].map(
        (id) => document.querySelector(id).getBoundingClientRect().top,
      ),
    );
    assert.ok(
      shown.every((top) => top >= 0 && top < 844),
      String(shown),
    );
    await p.click("#flip");
    // The rows hold the comparison of the model.
    await p.click("#residents summary");
    const { rows } = compare(elections.map((e) => simulate(city, e)));
    assert.deepEqual(
      (await p.locator("#rows button").allInnerTexts()).map(
        (row) => row.replace("−", "-").match(/(-?\d+)\smin$/)[1],
      ),
      rows.map(({ delta }) => String(delta)),
    );
    // A new vote answers beside the button, without moving the page.
    await p.click("#lab summary");
    await p.locator("#update").scrollIntoViewIfNeeded();
    await p.selectOption("#pref", "CBA");
    const spots = () =>
      p.evaluate(() =>
        ["#update", "#editor"].map((id) =>
          Math.round(document.querySelector(id).getBoundingClientRect().top),
        ),
      );
    const spot = await spots();
    await p.click("#update");
    for (const [i, top] of (await spots()).entries())
      assert.ok(Math.abs(top - spot[i]) <= 1, `${top} instead of ${spot[i]}`);
    const [asked, told] = await Promise.all(
      ["#update", "#notice"].map((id) => p.locator(id).boundingBox()),
    );
    assert.ok(told.y > asked.y && told.y - asked.y < 240, told.y - asked.y);
    assert.equal(await text("#notice"), await text("#answer"));
    await p.fill("#budget", "80");
    await p.click("#update");
    assert.match(await text("#notice"), /Enter a budget/);
    await p.click("#restore");
    // Every tool, unfolded, in every language and width.
    await p.evaluate(() =>
      document.querySelectorAll("details").forEach((d) => (d.open = true)),
    );
    await everywhere(p, "vote unfolded", "#none");
    await p.context().close();
  },
};
try {
  const chosen = process.argv.slice(2);
  for (const name of chosen.length ? chosen : Object.keys(checks)) {
    await checks[name]();
    assert.deepEqual(faults, [], name);
    assert.deepEqual(wrong, [], name);
    console.log(engine, name, "passed");
  }
} finally {
  await browser.close();
}
