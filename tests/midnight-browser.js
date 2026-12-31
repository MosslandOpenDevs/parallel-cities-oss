import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { page, origin, browser, size, faults } from "./guide-harness.js";
import { plan, slots, when, atlas } from "../midnight-model.js";
const url = origin + "/midnight.html?motion=0";
let count = 0,
  lists = 0,
  files = 0;
async function verify(p, key) {
  await size(p, key);
  const a = await p.evaluate(() => {
    const q = (id) => document.getElementById(id);
    const v = new URL(location.href);
    return {
      t: +q("moment").value,
      n: +q("total").textContent,
      live: q("rightNow").dataset.live,
      clock: q("utcNow").innerText,
      event: v.searchParams.get("mode") === "event",
      month: +(v.searchParams.get("month") === "7"),
      kind: q("window").selectedIndex,
      areas: q("table").childElementCount,
      overflow: document.documentElement.scrollWidth - innerWidth,
    };
  });
  const exact = when(a.t, a.month, Math.max(0, a.kind));
  assert.equal(a.n, a.event ? exact.open : exact.reached);
  assert.ok(a.overflow < 2, key);
  assert.equal(a.live, "false");
  count++;
  return a;
}
async function download(p) {
  const [d] = await Promise.all([
    p.waitForEvent("download"),
    p.tap("#download"),
  ]);
  const data = await readFile(await d.path(), "utf8");
  await d.delete();
  const lines = data.trim().split("\r\n");
  assert.equal(lines.length, 201);
  assert.ok(lines.every((x) => x.split('","').length === 22));
  files++;
}
try {
  for (const [w, h, l] of [
    [320, 568, "ja"],
    [390, 844, "ko"],
    [568, 320, "en"],
    [844, 390, "ko"],
    [820, 1180, "ja"],
    [1280, 720, "en"],
    [1440, 900, "ko"],
  ]) {
    const p = await page({ viewport: { width: w, height: h }, locale: l });
    await p.goto(url + "&lang=" + l);
    await p.waitForSelector('#planetPanel[data-mode="globe"]');
    assert.equal((await verify(p, "first")).n, 5);
    assert.equal(await p.innerText("#day0"), "01/01");
    assert.equal(await p.innerText("#day1"), "12/31");
    assert.equal(await p.innerText("#time0"), await p.innerText("#time1"));
    await p.tap("#go1");
    assert.equal((await verify(p, "last")).n, 200);
    await p.tap("#seoul");
    assert.equal((await verify(p, "Korea")).n, 19);
    await p.tap("#where");
    assert.equal(await p.locator("#slotList button").count(), slots(0).length);
    await p.keyboard.press("Escape");
    lists++;
    await p.tap('[data-sample="1"]');
    assert.equal(await p.innerText("#time1"), "23:45");
    await p.tap('[data-sample="2"]');
    assert.equal(await p.innerText("#time1"), "11:00");
    await p.tap("#july");
    assert.equal(await p.innerText("#time1"), "10:00");
    await p.tap("#go0");
    assert.equal(await p.innerText("#time1"), "09:00");
    await p.tap("#globe2");
    await p.waitForSelector('[data-mode="flat"]');
    await p.tap("#theme");
    await p.tap("#meeting");
    for (const month of [1, 0]) {
      await p.tap(month ? "#july" : "#january");
      for (const k of [0, 1, 2]) {
        await p.selectOption("#window", String(k));
        const { best, both, full, missed } = plan(month, k);
        assert.equal((await verify(p, "single")).n, best.n);
        for (const j of [1, 2]) {
          await p.locator("#choices button").nth(j).tap();
          assert.equal(
            (await verify(p, "pair " + j)).n,
            j === 1 ? both.first : both.second,
          );
        }
        await p.tap("#everyone");
        await p.waitForSelector("#timeline[open]");
        assert.equal(await p.locator("#slotList button").count(), full.length);
        assert.ok(
          (await p.innerText("#missedLabel")).includes(String(missed.length)),
        );
        await p.locator("#slotList button").last().tap();
        await p.waitForSelector("#timeline", { state: "hidden" });
        assert.equal((await verify(p, "third")).t, full.at(-1));
        lists++;
        await p.selectOption("#only", "missed");
        assert.equal(await p.locator("#table a").count(), 200 - both.n);
        await p.selectOption("#only", "any");
      }
    }
    await download(p);
    await p.fill("#find", "Medellin");
    assert.equal(await p.locator("#table a").count(), 1);
    await p.tap("#table a");
    assert.equal(new URL(p.url()).searchParams.get("city"), "medellin");
    await p.tap("#waves");
    assert.equal(await p.inputValue("#place0"), "medellin");
    assert.equal(await p.locator("#place1 option").count(), atlas.length);
    await p.tap("#globe3");
    await p.waitForSelector('[data-mode="globe"]');
    await p.tap("#mainToggle");
    await p.waitForFunction(
      () => +document.getElementById("moment").value > 312,
    );
    await p.tap("#mainToggle");
    await verify(p, "pause");
    assert.equal(
      new URL(
        await p.getAttribute("#navAtlas", "href"),
        origin,
      ).searchParams.get("city"),
      "medellin",
    );
    assert.ok(await p.isVisible("#navAtlas"));
    const focusAfterDismiss = await p.evaluate(async () => {
      const timeline = document.getElementById("timeline");
      const trigger = document.getElementById("where");
      const atlas = document.getElementById("navAtlas");
      trigger.focus();
      trigger.click();
      const closed = new Promise((resolve) =>
        timeline.addEventListener("close", resolve, { once: true }),
      );
      timeline.close();
      atlas.focus();
      await closed;
      return document.activeElement.id;
    });
    assert.equal(focusAfterDismiss, "navAtlas");
    await p.tap("#navAtlas");
    await p.waitForSelector("#timeWave");
    assert.equal(new URL(p.url()).searchParams.get("city"), "medellin");
    await p.close();
  }
  const p2 = await page({ viewport: { width: 375, height: 740 } });
  await p2.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...p) {
      return t === "webgl2" ? null : original.call(this, t, ...p);
    };
  });
  await p2.goto(url + "&city=apia&other=pagopago&minute=-541");
  await p2.waitForSelector('#planetPanel[data-mode="flat"]');
  assert.equal((await verify(p2, "software")).n, 14);
  assert.ok(await p2.isDisabled("#globe3"));
  await p2.tap("#later");
  assert.equal((await verify(p2, "later")).n, 19);
  await p2.close();
  assert.deepEqual(faults, []);
  console.log(JSON.stringify({ count, lists, files }));
} finally {
  await browser.close();
}
