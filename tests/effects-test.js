// The policy effects page against the model, on a phone, a tablet and a PC.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { policyEffects } from "../scripts/policy-effects.js";
import {
  base as standard,
  bin,
  cases,
  concentration,
  heightCuts,
  pace,
  speedIndex,
  timeCuts,
  tries,
} from "../effects-model.js";
import { cities } from "../atlas-model.js";
import { layout, steady } from "./layout.js";
const base = process.argv[2] || "http://127.0.0.1:8743/";
const { travel, heights } = policyEffects();
const files = {};
const load = (key) => (files[key] ??= JSON.parse(readFileSync(key + ".json")));
const saved = load("effects");
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const faults = [];
async function open(path, options) {
  const context = await browser.newContext({
    reducedMotion: "reduce",
    locale: "ko-KR",
    viewport: { width: 390, height: 664 },
    permissions: ["clipboard-read", "clipboard-write"],
    ...options,
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => faults.push(e.message));
  page.on("console", (m) => m.type() === "error" && faults.push(m.text()));
  await page.goto(base + path);
  return page;
}
const ready = (p, id) =>
  p.waitForSelector(`main[data-scenario="${id}"]:not([aria-busy])`, {
    timeout: 8000,
  });
const counts = async (p) =>
  (await p.locator("#bins strong").allTextContents()).map((text) =>
    Number(text.replaceAll(",", "")),
  );
const grouped = (values, cuts) => {
  const groups = Array(cuts.length + 2).fill(0);
  for (const value of values) groups[bin(value, cuts)]++;
  return groups;
};
const assume = (p, name, value) =>
  p
    .locator(`[data-name="${name}"] input`)
    .fill(String(tries[name].indexOf(value)));
try {
  for (const [width, height] of [
    [1440, 920],
    [820, 1180],
    [390, 844],
  ]) {
    const p = await open("earth.html", { viewport: { width, height } });
    await p.locator('a[href="effects.html"]').click();
    await ready(p, "seoul-0");
    const ids = await p
      .locator("#scenario option")
      .evaluateAll((a) => a.map((n) => n.value));
    assert.equal(ids.length, 12);
    for (const id of ids) {
      const [key, index] = id.split("-");
      const group = key === "dubai" ? heights : travel;
      const row = group.scenarios.filter((s) => s.city === key)[index];
      await p.selectOption("#scenario", id);
      await ready(p, id);
      const rows = cases(load(key), cities[key], Number(index)).sort(
        (a, b) => b.value - a.value || a.id - b.id,
      );
      const { top, share, ranks } = concentration(rows);
      assert.ok(
        (await p.innerText("#share")).includes((share * 100).toFixed(1) + "%"),
      );
      await p.click("#cutoff");
      const edge = rows[top - 1];
      assert.ok((await p.innerText("#case")).endsWith("#" + edge.id));
      assert.ok(
        (await p.getAttribute("#caseLink", "href")).endsWith(
          id + "/" + edge.id,
        ),
      );
      assert.equal(await p.inputValue("#position"), String(top - 1));
      await p.locator("#position").fill(String(rows.length - 1));
      const tail = ranks.get(rows.at(-1).id);
      if (tail.first !== tail.last)
        assert.ok(
          (await p.innerText("#rank")).includes(
            tail.first + "–" + tail.last + "위 동률",
          ),
        );
      assert.ok((await p.innerText("#case")).endsWith("#" + rows.at(-1).id));
      if (width === 1440)
        console.log(id, top, (share * 100).toFixed(1), edge.id);
      const expected = [row.unchanged, ...row.positiveBins];
      assert.deepEqual(await counts(p), expected);
      for (const [i, n] of expected.entries()) {
        const b = p.locator("#bins button").nth(i);
        // The class of the trip on screen stays selectable.
        if (!n) {
          assert.ok(await b.isDisabled());
          continue;
        }
        await b.click();
        assert.equal(await p.innerText("#count"), "1 / " + n);
        assert.match(
          await p.innerText("#answer"),
          new RegExp(`${n.toLocaleString("ko")}[건개]`),
        );
        const first = await p.innerText("#case");
        const delta = Number(await p.getAttribute("#delta", "data-value"));
        const edges = [0, ...group.boundaries, Infinity];
        assert.ok(i ? delta >= edges[i - 1] && delta < edges[i] : delta === 0);
        if (n > 1) {
          await p.click("#next");
          assert.notEqual(await p.innerText("#case"), first);
          await p.click("#prev");
          assert.equal(await p.innerText("#case"), first);
        }
      }
    }
    const link = await p.locator("#caseLink").evaluate((a) => a.href);
    const watched = await p.innerText("#case");
    await p.goto(link);
    await p.reload();
    await ready(p, ids.at(-1));
    assert.equal(await p.innerText("#case"), watched);
    console.log(width, ids.length, "scenarios passed");
    await p.context().close();
  }

  // The sentence, the bar, its classes and the speed share a phone screen.
  for (const lang of ["ko", "en", "ja"])
    for (const id of ["seoul-0", "seoul-1", "london-0", "tokyo-0", "dubai-0"]) {
      const p = await open(`effects.html?lang=${lang}#${id}`);
      await ready(p, id);
      const bottom = await p.evaluate(
        () =>
          document.querySelector("#controls input").getBoundingClientRect()
            .bottom,
      );
      assert.ok(bottom <= 664, `${lang} ${id}: the slider ends at ${bottom}`);
      await p.context().close();
    }

  // On a phone the two maps follow the bar and its controls, before the tables.
  // A wide window keeps the maps beside the bar.
  const tops = (p) =>
    p.evaluate(() =>
      ["result", "detail", "robust", "order"].map(
        (id) => document.getElementById(id).getBoundingClientRect().top,
      ),
    );
  const small = await open("effects.html#seoul-0");
  await ready(small, "seoul-0");
  const [result, detail, robust, order] = await tops(small);
  assert.ok(result < detail && detail < robust && robust < order);
  await small.context().close();
  const large = await open("effects.html#seoul-0", {
    viewport: { width: 1440, height: 920 },
  });
  await ready(large, "seoul-0");
  const [left, right, below] = await tops(large);
  assert.ok(Math.abs(left - right) < 40 && below > left);
  await large.context().close();

  // Every assumption moves the numbers the way the model does, and nothing on
  // the page changes its place meanwhile.
  let p = await open("effects.html");
  await ready(p, "seoul-0");
  assert.match(
    await p.innerText("#answer"),
    /240건 중 72건이 3~5분 늦어집니다/,
  );
  assert.match(await p.innerText("#spread"), /38~117건입니다\(가운데 90%\)/);
  const place = () =>
    p.evaluate(() =>
      ["controls", "robust"].map(
        (id) =>
          document.getElementById(id).getBoundingClientRect().top + scrollY,
      ),
    );
  for (const [id, options] of [
    ["seoul-0", tries.car.map((car) => ({ car }))],
    ["london-1", [{ size: 0.75 }, { size: 1.25 }, { car: 20 }]],
    [
      "newyork-0",
      [{ walk: 3 }, { walk: 7 }, { car: 10 }, { car: 10, walk: 7 }],
    ],
    ["dubai-0", tries.guess.map((guess) => ({ guess }))],
  ]) {
    const [key, index] = id.split("-"),
      city = cities[key],
      cuts = city.sky ? heightCuts : timeCuts;
    await p.goto(base + "effects.html#" + id);
    await ready(p, id);
    const before = await place();
    const standards = await counts(p);
    assert.ok(await p.isDisabled("#reset"));
    for (const chosen of options) {
      for (const [name, value] of Object.entries(chosen))
        if (name === "size")
          await p
            .locator('[data-name="size"] button')
            .nth(tries.size.indexOf(value))
            .click();
        else await assume(p, name, value);
      const values = cases(load(key), city, Number(index), chosen).map(
        (row) => row.value,
      );
      assert.deepEqual(await counts(p), grouped(values, cuts), id);
      assert.deepEqual(await place(), before, id + JSON.stringify(chosen));
      const marked = Object.entries(chosen).filter(
        ([name, value]) => value !== standard[name],
      );
      const hash = new URL(p.url()).hash;
      for (const [name, value] of marked)
        assert.ok(hash.includes(`&${name}=${value}`), hash);
      if (!marked.length) continue;
      // The same address shows the same numbers, and one press goes back.
      await p.reload();
      await ready(p, id);
      assert.deepEqual(await counts(p), grouped(values, cuts), hash);
      await p.click("#reset");
      assert.deepEqual(await counts(p), standards);
      assert.ok(!new URL(p.url()).hash.includes("&"));
    }
  }
  // Another 240 trips: the routes are new, the range of the 1,000 draws is not.
  await p.goto(base + "effects.html#paris-0");
  await ready(p, "paris-0");
  const spread = await p.innerText("#spread");
  for (const draw of [2, 3]) {
    await p.click('[data-name="draw"] button');
    const values = cases(load("paris"), cities.paris, 0, { draw }).map(
      (row) => row.value,
    );
    assert.deepEqual(await counts(p), grouped(values, timeCuts));
    assert.equal(await p.innerText("#spread"), spread);
  }
  // Another policy of the page keeps the assumptions it shares.
  await p.selectOption("#scenario", "paris-1");
  await ready(p, "paris-1");
  assert.equal(await p.innerText('[data-name="draw"] output'), "3번째 표본");
  await p.selectOption("#scenario", "dubai-1");
  await ready(p, "dubai-1");
  assert.ok(!new URL(p.url()).hash.includes("draw"));

  // The table holds the saved shares, and marks what no new draw explains.
  await p.goto(base + "effects.html#seoul-0");
  await ready(p, "seoul-0");
  const lines = () =>
    p.locator("#tries tbody tr").evaluateAll((rows) =>
      rows.map((row) => ({
        label: row.firstChild.textContent,
        share: row.lastChild.textContent,
        mark: /[▲▼]/.exec(row.lastChild.textContent)?.[0] ?? "",
      })),
    );
  const own = saved.seoul.areas[1],
    city = cities.seoul;
  for (const group of [3, 2, 0]) {
    await p.locator("#bins button").nth(group).click();
    const [low, high] =
      own.policies[0].sample[speedIndex(city, standard)][group];
    const rows = await lines();
    const part = (car) =>
      own.policies[0].all[speedIndex(city, { car })][group] / own.pairs;
    for (const [i, car] of [30, 20, 50].entries()) {
      const shown = part(car);
      assert.ok(
        rows[i].share.endsWith(
          shown > 0 && shown < 0.005 ? "<1%" : Math.round(shown * 100) + "%",
        ),
        `${rows[i].label} ${rows[i].share} ${shown}`,
      );
      const now = shown * 240;
      assert.equal(rows[i].mark, now < low ? "▼" : now > high ? "▲" : "");
    }
    const listed = await p.innerText("#verdict");
    for (const { label, mark } of rows)
      assert.equal(listed.includes(label), !!mark, `${group} ${label}`);
  }
  assert.equal((await lines()).length, 8);

  // The order of the closures: settled in Seoul and Paris, open in London.
  for (const [id, settled] of [
    ["seoul-1", true],
    ["paris-0", true],
    ["london-0", false],
  ]) {
    await p.goto(base + "effects.html#" + id);
    await ready(p, id);
    const text = await p.innerText("#winner");
    assert.match(text, settled ? /순위는 바뀌지 않습니다/ : /정할 수 없습니다/);
    if (!settled)
      assert.match(text, /388번은 웨스트민스터교, 612번은 워털루교/);
    // The larger mean of each row is the bold one.
    const means = saved[id.split("-")[0]].areas.map(({ policies }) =>
      policies.map(({ mean }) => mean * pace(cities.seoul, standard)),
    );
    const bold = await p
      .locator("#ranking tbody tr")
      .evaluateAll((rows) =>
        rows
          .slice(0, 3)
          .map((row) =>
            [...row.querySelectorAll("td:not(.wide)")].map(
              (cell) => cell.className === "more",
            ),
          ),
      );
    assert.deepEqual(
      bold,
      means.map(([a, b]) => [a > b, b > a]),
    );
  }
  for (const id of ["tokyo-0", "newyork-0"]) {
    await p.goto(base + "effects.html#" + id);
    await ready(p, id);
    assert.equal(await p.isVisible("#order"), false);
  }

  // The copied link repeats the view in another language and browser.
  await p.goto(base + "effects.html#london-1/13&car=20&size=1.25&draw=4");
  await ready(p, "london-1");
  await p.selectOption("#language", "ja");
  await p.click("#caseLink");
  const copied = await p.evaluate(() => navigator.clipboard.readText());
  assert.ok(copied.endsWith("?lang=ja#london-1/13&car=20&size=1.25&draw=4"));
  const other = await open(copied.slice(base.length), { locale: "en-US" });
  await ready(other, "london-1");
  for (const id of ["answer", "spread", "case", "delta", "verdict", "winner"])
    assert.equal(await other.innerText("#" + id), await p.innerText("#" + id));
  await other.context().close();
  // Values that do not exist fall back to the default ones.
  await p.goto(base + "effects.html?lang=ko#london-9/13&car=31&size=2&x=1");
  await ready(p, "seoul-0");
  assert.match(await p.innerText("#answer"), /72건이 3~5분/);
  assert.ok(await p.isDisabled("#reset"));
  await p.context().close();

  // Every policy in every language and width.
  for (const lang of ["ko", "en", "ja"])
    for (const width of [320, 390, 820, 1440]) {
      const p = await open("effects.html?lang=" + lang, {
        viewport: { width, height: 900 },
      });
      const ids = await p
        .locator("#scenario option")
        .evaluateAll((a) => a.map((n) => n.value));
      for (const id of ids) {
        await p.selectOption("#scenario", id);
        await ready(p, id);
        for (const i of [0, 1, 2]) {
          const button = p.locator("#bins button").nth(i);
          if (await button.isEnabled()) await button.click();
        }
        await layout(p, lang, `${lang} ${width} ${id}`);
        for (const text of await p.locator("th").allInnerTexts())
          assert.ok(!text.startsWith("the "), text);
        // The slider of the trips must not move under the finger.
        await p.locator("#bins button:enabled").last().click();
        assert.deepEqual(
          await p.evaluate(steady, { slider: "#position" }),
          [],
          `${lang} ${width} ${id}`,
        );
      }
      await p.context().close();
    }
  assert.deepEqual(faults, []);
  console.log("Assumptions, ranking, links, languages and layout passed");
} finally {
  await browser.close();
}
