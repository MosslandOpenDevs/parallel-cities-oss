import assert from "node:assert/strict";
import { page, origin, size, browser, faults } from "./guide-harness.js";
import { citiesWithStories as cities } from "../discover-model.js";
import { routes as exhibitions } from "../moc-fair-routes.js";
const cityUrl = origin + "/discover.html";
const params = (p) => new URL(p.url()).searchParams;
const state = (p, mode) =>
  p.waitForSelector('#viewPort[data-ready="' + mode + '"]');
async function check(p, tag) {
  await size(p, tag);
  const bad = await p.evaluate(() =>
    Array.from(
      document.querySelectorAll(
        "#choice,#study,#query,#chapters a,.cityTop,.intro,.searchBox,.hintBar,#go, #also,#flag,#start",
      ),
    )
      .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.id || el.className),
  );
  assert.deepEqual(bad, [], tag);
}
async function markers(p, n) {
  const map = await p.locator("#dots i:not([hidden])").evaluateAll((list) =>
    list.map((el) => {
      const r = el.getBoundingClientRect();
      return {
        id: el.dataset.city,
        members: el.dataset.members.split(" "),
        n: Number(el.dataset.count),
        x: r.x + r.width / 2,
        y: r.y + r.height / 2,
        w: r.width,
      };
    }),
  );
  const expected = await p
    .locator("#places button")
    .evaluateAll((buttons) => buttons.map((b) => b.dataset.city));
  const shown = map.flatMap((group) => group.members);
  assert.equal(shown.length, n);
  assert.deepEqual(shown.sort(), expected.sort());
  for (const [i, r] of map.entries()) {
    assert.equal(r.n, r.members.length);
    for (const v of map.slice(i + 1))
      assert(Math.hypot(v.x - r.x, v.y - r.y) >= (v.w + r.w) / 2 - 0.02);
  }
  return map;
}
async function sweep() {
  const p = await page();
  await p.goto(cityUrl + "?lang=ko&motion=0&map=plan");
  await state(p, "plan");
  assert.equal(await p.locator("#places button").count(), 200);
  await markers(p, 200);
  assert(!(await p.isVisible("#reel")));
  const groups = await p.evaluate(async () => {
    const button = document.getElementById("showGroup");
    const modal = document.getElementById("nearby");
    const list = document.getElementById("nearList");
    button.click();
    const n = list.children.length;
    const closed = new Promise((resolve) =>
      modal.addEventListener("close", resolve, { once: true }),
    );
    modal.close();
    button.click();
    await closed;
    return [n, list.children.length, modal.open];
  });
  assert.ok(groups[0] > 1);
  assert.deepEqual(groups, [groups[0], groups[0], true]);
  await p.fill("#nearQuery", "xxxunknowncity");
  assert(await p.isVisible("#nearNoMatch"));
  await p.click("#nearReset");
  await p.fill("#nearQuery", "Brüssels");
  await p.press("#nearQuery", "Enter");
  assert.equal(params(p).get("city"), "brussels");
  for (const [i, city] of cities.entries()) {
    await p.selectOption("#language", ["ko", "en", "ja"][i % 3]);
    const button = p.locator('#places button[data-city="' + city.id + '"]');
    await button.click();
    assert.equal(params(p).get("city"), city.id);
    const exhibit = exhibitions.find((row) =>
      row.slice(0, 3).includes(city.id),
    );
    const fair = new URL(await p.locator("#firstFair").evaluate((a) => a.href));
    assert.equal(fair.pathname, "/moc-fair.html");
    assert.equal(fair.searchParams.get("city"), exhibit?.[0] ?? "medellin");
    assert.equal(fair.searchParams.get("back"), city.id);
    assert.equal(fair.searchParams.get("backStudy"), city.stories[0].id);
    for (const [id, param] of [
      ["timeWave", "back"],
      ["planShow", "city"],
    ]) {
      const dst = new URL(await p.locator("#" + id).evaluate((a) => a.href));
      assert.equal(dst.pathname, "/midnight.html");
      assert.equal(dst.searchParams.get(param), city.id);
    }
    const trail = city.stories[0].kind === "trail";
    const depot = new URL(
      await p.locator("#depotEntry").evaluate((e) => e.href),
    );
    assert.equal(
      depot.searchParams.get("city"),
      city.route ? city.id : "mexico",
    );
    assert.equal(await p.isVisible("#match"), !!city.route || trail);
    const quiz = new URL(await p.locator("#cityQuiz").evaluate((e) => e.href));
    assert.equal(quiz.pathname, "/trail-quest.html");
    assert.equal(quiz.searchParams.get("city"), trail ? city.id : "kyoto");
    if (trail)
      assert.equal(
        await p.locator("#match").evaluate((e) => e.href),
        quiz.href,
      );
    if (city.route)
      assert.equal(
        new URL(
          await p.locator("#match").evaluate((e) => e.href),
        ).searchParams.get("route"),
        String(city.route),
      );
    assert.equal(await p.locator("#study button").count(), city.stories.length);
    for (const study of city.stories) {
      await p.click('#study button[data-key="' + study.id + '"]');
      assert.equal(params(p).get("study"), study.id);
      assert(
        (await p.getAttribute("#go", "href")).startsWith(study.href + "&"),
      );
      await p.evaluate(() => document.getElementById("art").decode());
      assert.equal(await p.getAttribute("#art", "src"), study.image);
      if (study.kind === "festival") {
        const dest = new URL(await p.locator("#shop").evaluate((e) => e.href));
        assert.equal(dest.pathname, "/festival.html");
        assert.equal(dest.searchParams.get("city"), city.id);
        assert.equal(dest.searchParams.get("mode"), "profile");
      }
      if (study.kind === "clock") {
        const dest = new URL(await p.locator("#shop").evaluate((e) => e.href));
        assert.equal(dest.pathname, "/clocks.html");
        assert.equal(dest.searchParams.get("city"), city.id);
        assert.equal(dest.searchParams.get("view"), "2d");
      }
      if (study.kind === "observatory") {
        const dest = new URL(await p.locator("#shop").evaluate((e) => e.href));
        assert.equal(dest.pathname, "/observatory.html");
        assert.equal(dest.searchParams.get("city"), city.id);
        assert.equal(dest.searchParams.get("example"), "range");
      }
      if (i < 6) await check(p, study.id);
    }
  }
  await p.selectOption("#subject", "trail");
  assert.equal(await p.locator("#places button").count(), 24);
  await markers(p, 24);
  await p.click("#next");
  assert.match(params(p).get("study"), /^trail-/);
  await p.fill("#lookup", "清水寺");
  await p.press("#lookup", "Enter");
  assert.equal(params(p).get("study"), "trail-kyoto");
  await p.click("#shop");
  await p.waitForSelector("body[data-ready=true] #receipts button");
  assert.equal(new URL(p.url()).hash, "#till");
  await p.click("#mapLink");
  await state(p, "globe");
  assert.equal(params(p).get("study"), "trail-kyoto");
  await p.selectOption("#subject", "plaza");
  assert.equal(await p.locator("#places button").count(), 36);
  await p.fill("#lookup", "상파울루");
  await p.press("#lookup", "Enter");
  assert.equal(params(p).get("study"), "plaza-saopaulo");
  const q = await p.innerText("#query");
  await p.click("#go");
  await p.waitForSelector("body[data-ready=true]");
  assert.equal(await p.innerText("#question"), q);
  await p.click("#globe");
  await state(p, "globe");
  assert.equal(params(p).get("study"), "plaza-saopaulo");
  await p.fill("#lookup", "뉴욕 예산");
  assert.equal(await p.locator("#places button").count(), 1);
  await p.press("#lookup", "Enter");
  assert.equal(params(p).get("study"), "budget-newyork");
  await p.click("#go");
  await p.waitForSelector("#prompt");
  assert.equal(params(p).get("city"), "ny");
  await p.click("#stories");
  await state(p, "globe");
  assert.equal(params(p).get("study"), "budget-newyork");
  await p.click('#study [data-key="streets-newyork"]');
  await p.click("#go");
  await p.waitForSelector("#book");
  assert.equal(params(p).get("story"), "streets-newyork");
  await p.click("#book");
  await state(p, "globe");
  assert.equal(params(p).get("study"), "streets-newyork");
  await p.selectOption("#subject", "budget");
  await p.selectOption("#zone", "1");
  assert.equal(await p.locator("#places button").count(), 2);
  await p.fill("#lookup", "not a place");
  assert(await p.isVisible("#empty"));
  await p.click("#clear");
  await p.fill("#lookup", "MOC");
  assert.equal(await p.locator("#places button").count(), 137);
  await p.click('#places [data-city="taipei"]');
  assert.match(
    await p.locator("#shop").getAttribute("href"),
    /^bike-trade\.html\?city=taipei/,
  );
  await p.click('#places [data-city="melbourne"]');
  assert(await p.isVisible("#shop"));
  assert.equal(params(p).get("city"), "melbourne");
  await p.click("#clear");
  await p.selectOption("#subject", "library");
  assert.equal(await p.locator("#places button").count(), 36);
  await p.fill("#lookup", "키갈리");
  await p.press("#lookup", "Enter");
  assert.equal(params(p).get("city"), "kigali");
  await p.click("#go");
  await p.waitForSelector("#columns[data-drawn]");
  await p.click("#mapLink");
  await state(p, "globe");
  assert.equal(params(p).get("study"), "library-kigali");
  await p.close();
}
async function shapes() {
  const p = await page();
  await p.goto(cityUrl + "?lang=ko&motion=0");
  await state(p, "globe");
  for (const [width, height] of [
    [320, 699],
    [375, 741],
    [390, 844],
    [568, 320],
    [740, 860],
    [820, 1024],
    [1024, 740],
    [1366, 879],
  ]) {
    await p.setViewportSize({ width, height });
    for (const lang of ["ko", "en", "ja"]) {
      await p.selectOption("#language", lang);
      await check(p, width + " " + lang);
      await p.click("#theme");
      await p.click("#next");
      await p.click("#prev");
      assert.equal(params(p).get("city"), "paris");
    }
    await p.tap("#toggleView");
    await state(p, "plan");
    await markers(p, 200);
    await p
      .locator("#viewPort")
      .evaluate((e) => e.scrollIntoView({ block: "center" }));
    const map = await markers(p, 200);
    const group = map.find((c) => c.id === "paris");
    assert(group.members.includes("brussels"));
    await p.focus("#viewPort");
    await p.keyboard.press("Enter");
    assert(await p.isVisible("#nearby"));
    assert.equal(await p.locator("#nearList button").count(), group.n);
    await p.keyboard.press("Escape");
    assert(!(await p.isVisible("#nearby")));
    const pin = map.find((c) => c.members.includes("saopaulo"));
    await p.touchscreen.tap(pin.x, pin.y);
    if (pin.n > 1) {
      assert.equal(params(p).get("city"), "paris");
      const ids = await p
        .locator("#nearList button")
        .evaluateAll((rows) => rows.map((x) => x.dataset.pick));
      assert.deepEqual(ids.sort(), pin.members.sort());
      await p.tap('[data-pick="saopaulo"]');
    }
    assert.equal(params(p).get("city"), "saopaulo");
    await p.tap("#toggleView");
    await state(p, "globe");
    await p.fill("#lookup", "Paris");
    await p.click("#places button");
    await p.click("#clear");
    await p.evaluate(() => window.scrollTo(0, 0));
  }
  const b = await p.locator("#viewPort").boundingBox();
  const at = async () => p.locator('#dots i[data-city="paris"]').boundingBox();
  const first = await at();
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await p.mouse.down();
  await p.mouse.move(b.x + b.width / 2 + 40, b.y + b.height / 2 + 34, {
    steps: 5,
  });
  await p.mouse.up();
  const moved = await at();
  assert(moved.x > first.x + 5 && moved.y > first.y + 5);
  await p.click("#plus");
  const closer = await at();
  assert(closer.x > moved.x);
  await p.click("#center");
  assert(Math.abs((await at()).x - first.x) < 0.3);
  await p.focus("#viewPort");
  await p.keyboard.press("ArrowLeft");
  assert((await at()).x < first.x);
  await p.keyboard.press("Home");
  assert(Math.abs((await at()).x - first.x) < 0.3);
  await p.close();
}
async function fallback() {
  const p = await page();
  await p.addInitScript(() =>
    Object.defineProperty(window, "WebGL2RenderingContext", { value: null }),
  );
  await p.goto(cityUrl + "?city=helsinki&lang=ko");
  await state(p, "plan");
  assert(!(await p.isVisible("#toggleView")));
  await markers(p, 200);
  assert.equal(params(p).get("study"), "budget-helsinki");
  await p.click("#showGroup");
  assert(await p.isVisible("#nearby"));
  await p.click("#nearClose");
  await check(p, "no webgl");
  await p.close();
}
try {
  await sweep();
  await shapes();
  await fallback();
  assert.deepEqual(faults, []);
  console.log(
    "200 cities, 267 entry links, story/budget returns, 8 layouts, 3 languages, map picks, zoom, fallback",
  );
} finally {
  await browser.close();
}
