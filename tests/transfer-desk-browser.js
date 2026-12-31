import assert from "node:assert/strict";
import { browser, page, size, origin, faults } from "./guide-harness.js";
import { ids, periods } from "../transfer-model.js";
import { preview } from "../transfer-desk-model.js";

const wait = async (p) => {
  await p.waitForSelector("body[data-verified=true] main[aria-busy=false]", {
    state: "attached",
  });
  assert.equal(await p.isVisible("#warning"), false);
};
async function verifyUI(p, label) {
  await wait(p);
  await size(p, label);
  const data = await p.evaluate(() => ({
    input: Object.fromEntries(new URL(location.href).searchParams),
    orders: [...document.querySelectorAll("#requests>div")].map((row) => [
      row.dataset.report,
      row.dataset.status,
    ]),
    decided: document.querySelector("#directive").textContent,
    score: document.querySelector("#outcomeValue").dataset.tone,
    pay: document.querySelector("#spending").textContent,
    held: document.querySelector("#reserved").textContent,
    controls: [
      ...document.querySelectorAll(
        ".modes,#bench,.signalRow,#clockbar,#amounts,#action,#allocation,.trip-tools,#exhibit,#assess,#places,#directive,.opener,#periods button,#scrub,#navDesk",
      ),
    ]
      .filter(
        (n) =>
          n.clientWidth &&
          (n.scrollWidth > n.clientWidth + 2 ||
            n.scrollHeight > n.clientHeight + 2),
      )
      .map((n) => [
        n.id || n.className,
        n.clientWidth,
        n.scrollWidth,
        n.clientHeight,
        n.scrollHeight,
      ]),
  }));
  const ref = preview(data.input);
  assert.deepEqual(Object.fromEntries(data.orders), ref.status, label);
  assert.deepEqual(data.controls, [], label);
  assert.equal(
    data.score,
    ref.actual.balance > 0 ? "pos" : ref.actual.balance < 0 ? "neg" : "zero",
    label,
  );
  assert.ok(
    data.pay.includes(ref.spent) && data.held.includes(ref.held),
    label,
  );
  assert.ok(
    ref.advice.hold
      ? data.decided.includes(ref.advice.hold)
      : !/\d/.test(data.decided),
    label,
  );
}
try {
  const p = await page({
    viewport: { width: 1366, height: 768 },
    reducedMotion: "reduce",
  });
  await p.goto(origin + "/transfer-desk.html?lang=ko&view=map");
  for (const city of ids) {
    await p.selectOption("#city", city);
    for (const slot of periods) {
      await p.click("#" + slot);
      await verifyUI(p, city + "/" + slot);
      const url = new URL(p.url());
      assert.equal(url.searchParams.get("slot"), slot);
      assert.equal(url.searchParams.get("city"), city);
      assert.equal(await p.locator("#places button").count(), 16);
    }
  }
  await p.close();
  for (const [width, height, lang] of [
    [320, 686, "en"],
    [390, 844, "ko"],
    [740, 712, "ja"],
    [820, 1180, "ja"],
    [1024, 768, "en"],
    [1366, 768, "ko"],
    [844, 390, "ja"],
  ]) {
    const context = await page({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    await context.goto(origin + "/transfer-desk.html?lang=" + lang);
    await verifyUI(context, width + "-" + lang);
    assert.equal(
      await context.locator("#scene").getAttribute("data-mode"),
      "3d",
    );
    assert.equal(
      await context.locator("#outcomeValue").getAttribute("data-tone"),
      "neg",
    );
    await context.tap("#challenge");
    await verifyUI(context, width + "-raised");
    assert.equal(
      await context.locator("#outcomeValue").getAttribute("data-tone"),
      "zero",
    );
    await context.selectOption("#first", "selective");
    await context.selectOption("#incident", "wrong");
    await verifyUI(context, width + "-wrong");
    await context.tap("#challenge");
    await wait(context);
    await context.tap("#places button[data-city=belfast]");
    await verifyUI(context, width + "-Belfast");
    assert.equal(
      await context.locator("#outcomeValue").getAttribute("data-tone"),
      "pos",
    );
    await context.tap("#toMap");
    await context.waitForSelector("#routeMap[data-time]");
    await context.tap("#theme");
    await verifyUI(context, width + "-map-dark");
    await context.tap("#toScene");
    await context.tap("#run");
    const start = await context.innerText("#now");
    await context.waitForFunction(
      (time) => document.querySelector("#now").textContent !== time,
      start,
    );
    await context.tap("#run");
    await context.tap("#detailLink");
    await context.waitForSelector("#phase");
    assert.equal(new URL(context.url()).searchParams.get("city"), "belfast");
    await context.tap("#dispatcher");
    await verifyUI(context, width + "-return");
    await context.close();
    console.log("Transfer desk", width, lang);
  }
  const off = await page({ viewport: { width: 360, height: 700 } });
  await off.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, ...rest) {
      return k === "webgl2" ? null : get.call(this, k, ...rest);
    };
  });
  await off.goto(
    origin + "/transfer-desk.html?city=__proto__&riders=99&lang=en",
  );
  await verifyUI(off, "canvas");
  assert.equal(await off.isVisible("#toScene"), false);
  assert.equal(await off.isVisible("#routeMap"), true);
  await off.close();
  assert.deepEqual(faults, []);
  console.log(
    "48 transfers, 7 layouts, reports, map fallback and return routes verified.",
  );
} finally {
  await browser.close();
}
