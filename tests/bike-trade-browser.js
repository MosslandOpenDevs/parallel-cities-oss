import assert from "node:assert/strict";
import { browser, page, origin, faults, size } from "./guide-harness.js";

const ready = (p) => p.waitForSelector("#order[aria-busy=false][data-step]");
async function select(p, id, value) {
  await p.selectOption("#" + id, value);
  await ready(p);
}
let count = 0;
try {
  for (const [width, height, lang] of [
    [1366, 860, "ko"],
    [820, 1180, "ja"],
    [390, 844, "ko"],
    [320, 650, "en"],
    [844, 390, "ja"],
    [1024, 768, "en"],
  ]) {
    const p = await page({
      viewport: { width, height },
      reducedMotion: width === 320 ? "reduce" : "no-preference",
    });
    const el = (x) => p.locator("#" + x);
    await p.goto(origin + "/bike-trade.html?lang=" + lang);
    await ready(p);
    assert.equal(await el("town").inputValue(), "montreal");
    await p.waitForSelector("#view[data-painted]");
    assert.equal(await el("audit").isVisible(), false);
    await size(p, "offer " + width);
    await el("methodOpen").tap();
    await p.waitForSelector("dialog[open]");
    await size(p, "dialog " + width);
    await el("close").click();
    await el("proceed").tap();
    assert.equal(await p.locator("#clues .signal b").count(), 3);
    await el("proof").click();
    assert.equal(await p.locator("#records tbody tr").count(), 3);
    await el("proof").click();
    await el("route").tap();
    await size(p, "route " + width);
    assert.match(await el("headline").textContent(), /A → B/);
    await el("proceed").click();
    assert.equal(await el("headline").textContent(), "+0.500 MOC");
    assert.equal(await el("overall").textContent(), "−64.700 MOC");
    assert.equal(
      await p.locator("#clockBtns [aria-pressed=true] b").textContent(),
      "18",
    );
    await el("branch").click();
    assert.equal(
      await p.locator("#clockBtns [aria-pressed=true] b").textContent(),
      "26",
    );
    await p.locator("#clockBtns button").first().click();
    assert.equal(
      await p.locator("#clockBtns [aria-pressed=true] b").textContent(),
      "0",
    );
    await el("variant").click();
    assert.equal(await el("plan").isVisible(), true);
    await p.locator("#plan button").last().tap();
    assert.match(await el("station").textContent(), /^C/);
    await size(p, "score " + width);
    await el("negative").click();
    await ready(p);
    await el("score").click();
    assert.equal(await el("headline").textContent(), "−1.500 MOC");
    await el("twenty").click();
    await ready(p);
    assert.equal(await el("headline").textContent(), "−0.900 MOC");
    assert.equal(await el("tie").count(), 0);
    await el("twentyOne").click();
    await ready(p);
    assert.equal(await el("headline").textContent(), "+0.300 MOC");
    await p.locator("#metros button").nth(1).click();
    await ready(p);
    await p.locator('#tradingDays [data-day="18"]').click();
    await ready(p);
    assert.equal(await el("day").inputValue(), "18");
    await el("check").click();
    for (const [mode, events] of [
      ["repeat", 4],
      ["changed", 3],
      ["late", 3],
      ["skip", 0],
      ["select", 0],
      ["buy", 3],
    ]) {
      await select(p, "mode", mode);
      assert.equal(await p.locator("#records tbody tr").count(), events);
      await size(p, mode + " " + width);
    }
    await select(p, "fee", "0.600");
    assert.equal(await p.locator("#records tbody tr").count(), 1);
    await select(p, "fee", "0.100");
    assert.equal(await el("overall").textContent(), "−19.900 MOC");
    await el("theme").click();
    await el("score").click();
    await select(p, "language", lang === "en" ? "ko" : "en");
    await size(p, "theme " + width);
    assert.equal(await p.locator("#tradingDays button").count(), 14);
    assert.equal(await p.locator("#metros button").count(), 16);
    assert.match(await el("full").getAttribute("href"), /^bike.html/);
    await p.close();
    count++;
  }
  assert.deepEqual(faults, []);
  console.log(count, "interactive layouts with offline module routing.");
} finally {
  await browser.close();
}
