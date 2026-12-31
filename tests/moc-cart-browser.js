import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { chromium } from "playwright";
import { audit, amount, initial, replay, modes } from "../moc-cart-model.js";
import { verify } from "../sdk/moc-spend/index.js";
const host = "https://cities.invalid";
const address = host + "/moc-cart.html";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
async function open(locale, w, h, disable = false) {
  const p = await browser.newPage({
    locale,
    viewport: { width: w, height: h },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(6500);
  p.on("pageerror", (e) => errors.push(String(e.stack || e.message)));
  p.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text().slice(0, 142));
  });
  await p.route("**/*", (r) => {
    const url = new URL(r.request().url()),
      file = resolve("." + url.pathname);
    if (url.origin !== host || !file.startsWith(process.cwd() + sep)) {
      errors.push("unexpected request " + url.host);
      return r.abort();
    }
    return r.fulfill({ path: file });
  });
  if (disable)
    await p.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (k, ...args) {
        return k === "webgl2" ? null : original.apply(this, [k, ...args]);
      };
    });
  return p;
}
async function check(p, where) {
  await p.waitForFunction(
    () =>
      document.getElementById("session").getAttribute("aria-busy") !== "true",
  );
  assert.equal(await p.locator("#notice").innerText(), "");
  const overflow = await p.evaluate(() => {
    const xs = [];
    for (const e of document.querySelectorAll(
      "html,body,main,.config,select,.row,button,.prompt,.grid,.intro,.sheet,.sites,.tabs,#ranking,#events,#readReceipt,.quick,footer,pre",
    )) {
      if (e.clientWidth && e.scrollWidth > e.clientWidth + 2)
        xs.push([
          e.id || e.className || e.innerText.slice(0, 16),
          e.clientWidth,
          e.scrollWidth,
        ]);
    }
    if (
      /undefined|NaN|Infinity|\[object Object\]/.test(document.body.innerText)
    )
      xs.push("invalid text");
    return xs;
  });
  assert.deepEqual(overflow, [], where + " " + JSON.stringify(overflow));
  assert.deepEqual(errors, []);
}
async function get(p, id) {
  const [item] = await Promise.all([
    p.waitForEvent("download"),
    p.click("#" + id),
  ]);
  return readFile(await item.path(), "utf8");
}
try {
  const layouts = [
    [320, 660, "ko"],
    [390, 844, "en"],
    [412, 892, "ja"],
    [768, 1024, "ko"],
    [820, 1180, "ja"],
    [1024, 768, "en"],
    [1366, 768, "ko"],
    [1440, 900, "en"],
  ];
  for (const [w, h, lang] of layouts) {
    const p = await open(lang, w, h);
    await p.goto(address);
    await p.waitForSelector("#steps button");
    await check(p, String(w));
    assert.equal(await p.locator("html").getAttribute("lang"), lang);
    assert(await p.locator("#model").isVisible());
    for (const [j, mode] of modes.entries()) {
      await p.locator("#variants button").nth(j).tap();
      await check(p, w + " " + mode);
      const { decision, score } = await replay({ ...initial, mode });
      for (let i = 1; i < 5; i++) {
        await p.tap("#advance");
        assert.equal(
          await p.locator("#steps button").nth(i).getAttribute("aria-pressed"),
          "true",
        );
        if (i === 1) assert.equal(await p.textContent("#figureB"), "—");
        if (i === 2)
          assert.equal(
            await p.textContent("#figureB"),
            decision.advice === null ? "—" : (2832).toLocaleString(lang),
          );
        await check(p, w + " " + mode + "/" + i);
      }
      assert.equal(await p.textContent("#net"), amount(score.net));
      assert.equal(await p.textContent("#spent"), decision.price);
      assert.equal(await p.textContent("#clock"), "14:00");
      await p.tap("#runAll");
      assert(await p.locator("#ledger").isVisible());
      await check(p, w + " log");
      const raw = await get(p, "receipt");
      const policy = JSON.parse(await get(p, "rule"));
      assert.deepEqual(policy, decision.envelope);
      assert.equal(raw, decision.journal);
      assert(verify(policy, raw).ok);
      if (j === 0) {
        await p.setInputFiles("#readReceipt", {
          name: "order.json",
          mimeType: "application/json",
          buffer: Buffer.from(raw),
        });
        await p.waitForFunction(
          () => document.querySelector("#feedback").textContent.length > 2,
        );
        const ok = await p.textContent("#feedback");
        await p.setInputFiles("#readReceipt", {
          name: "changed.json",
          mimeType: "application/json",
          buffer: Buffer.from(
            raw.replace('"spent":"0.300"', '"spent":"1.000"'),
          ),
        });
        await p.waitForFunction(
          (v) => document.querySelector("#feedback").textContent !== v,
          ok,
        );
      }
      await p.tap("#again");
    }
    await p.tap("#demoTwo");
    await check(p, w + " demo2");
    await p.tap("#runAll");
    assert.equal(await p.textContent("#net"), "+0.500");
    await p.tap("#compare");
    await check(p, w + " comparison");
    assert((await p.textContent("#winner")).includes("+0.600"));
    assert.deepEqual((await p.textContent("#parts")).match(/\d+/g), [
      "13",
      "2",
      "27",
    ]);
    assert(!(await p.isVisible("#date")));
    assert(!(await p.isVisible("#slot")));
    for (const [btn, rel] of [
      ["largest", "1.800"],
      ["smallest", "0.600"],
    ]) {
      assert((await p.textContent("#" + btn)).includes(rel));
      await p.tap("#" + btn);
      const table = audit(initial);
      const selected =
        table.dates[14 + Number(await p.inputValue("#point"))].cells[
          Number(await p.inputValue("#inspectHour"))
        ];
      assert(selected.ask);
      assert.equal(
        amount(BigInt(selected.net) - BigInt(selected.free)),
        (btn === "largest" ? "+" : "−") + rel,
      );
      assert(
        (await p.textContent("#evidence")).includes(
          amount(selected.priorNetAdvantage),
        ),
      );
      assert((await p.textContent("#choice")).includes("AB"[selected.site]));
      assert(
        (await p.textContent("#observed")).includes(amount(selected.adaptive)),
      );
      await check(p, w + " " + btn);
    }
    await p.selectOption("#inspectHour", "2");
    await p.tap("#sample");
    await check(p, w + " sample");
    assert.equal(await p.inputValue("#slot"), "2");
    assert.equal(
      await p.inputValue("#date"),
      new URL(p.url()).searchParams.get("inspect"),
    );
    await p.tap("#compare");
    await p.focus("#point");
    await p.keyboard.press("Home");
    assert.equal(await p.inputValue("#point"), "0");
    assert.equal((await get(p, "csv")).trim().split("\n").length, 365);
    if (await p.isVisible("#adjust")) await p.tap("#adjust");
    await p.selectOption("#lag", "3");
    await check(p, w + " 3 hours");
    assert((await p.textContent("#winner")).includes("−4.700"));
    await p.selectOption("#rate", "3");
    await p.selectOption("#fee", "0.600");
    await check(p, w + " higher fee");
    assert(!(await p.isVisible("#breakdown")));
    assert.equal(await p.locator("#inspectHour option").count(), 11);
    assert(!(await p.textContent("#evidence")).includes("null"));
    await p.tap("#one");
    await p.tap("#runAll");
    assert.equal(await p.textContent("#spent"), "0.000");
    await p.tap("#theme");
    await p.tap("#rules");
    await check(p, w + " method");
    await p.keyboard.press("Escape");
    await p.tap("#view");
    assert(await p.isVisible("#diagram"));
    await p.tap("#view");
    await p.selectOption("#language", lang === "ko" ? "ja" : "ko");
    await check(p, w + " language");
    await p.tap("#cart");
    await p.waitForSelector("#mocCart");
    assert.equal(await p.inputValue("#lag"), "3");
    assert.equal(await p.inputValue("#rate"), "3");
    await p.tap("#mocCart");
    await p.waitForSelector("#steps button");
    assert.equal(await p.inputValue("#rate"), "3");
    await p.close();
    console.log(w, lang, "passed");
  }
  const p = await open("ko", 390, 844, true);
  await p.goto(host + "/guide.html?story=cart-melbourne&side=1&at=5");
  await p.tap("#cartPurchase");
  await p.waitForSelector("#diagram");
  await p.tap("#runAll");
  assert.equal(await p.textContent("#net"), "+0.500");
  await p.tap("#compare");
  await check(p, "fallback");
  await p.close();
  assert.deepEqual(errors, []);
  console.log("Receipt, controls, gallery, fallback passed");
} finally {
  await browser.close();
}
