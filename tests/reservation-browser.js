import { chromium } from "playwright";
import assert from "node:assert/strict";
import { resolve, sep } from "node:path";
import { simulate } from "../reservation-model.js";
const browser = await chromium.launch();
try {
  const p = await browser.newPage({
    hasTouch: true,
    locale: "ja-JP",
    reducedMotion: "reduce",
  });
  const faults = [];
  p.on("pageerror", (e) => faults.push(e.message));
  await p.route("**/*", (r) => {
    const u = new URL(r.request().url()),
      path = resolve("." + u.pathname);
    if (u.host !== "demo.invalid" || !path.startsWith(process.cwd() + sep))
      return r.abort();
    return r.fulfill({ path });
  });
  await p.goto("https://demo.invalid/reservation.html");
  assert.equal(await p.getAttribute("html", "lang"), "ja");
  for (const [width, height] of [
    [320, 700],
    [390, 844],
    [844, 390],
    [820, 1180],
    [1366, 768],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width, height });
    for (const lang of ["ko", "en", "ja"]) {
      await p.selectOption("#language", lang);
      for (const name of ["conflict", "delivery"]) {
        await p.tap("#" + name);
        await p.waitForURL("**case=" + name);
        assert.equal(await p.getAttribute("html", "lang"), lang);
        assert.equal(await p.getAttribute("#" + name, "aria-current"), "page");
        await p.tap("#theme");
        if (name === "conflict") {
          await p.tap("#quick button:last-child");
          assert.equal(await p.locator("#auditContent button").count(), 4);
          assert.equal(await p.locator("#auditContent .busy").count(), 0);
          assert.equal(
            await p.locator("#jumps button").first().isDisabled(),
            true,
          );
          await p.tap("#quick button:first-child");
          assert.equal(await p.locator("#auditContent .busy").count(), 2);
          await p.locator("#auditContent button").first().tap();
          assert.equal(
            await p.evaluate(() => document.activeElement.id),
            "seek",
          );
        } else {
          for (const [k, n] of [
            [1, 4],
            [2, 0],
            [3, 0],
            [4, 0],
            [5, 4],
            [6, 0],
          ]) {
            await p.tap("#quick button:nth-child(" + k + ")");
            assert.equal(
              await p
                .locator("#summary")
                .innerText()
                .then((t) => t.split("✓").length - 1),
              n,
            );
          }
          await p.tap("#reset");
        }
        await p.focus("#b");
        await p.keyboard.press("ArrowLeft");
        assert.equal(await p.inputValue("#b"), "90");
        await p.selectOption("#tie", "B");
        await p.tap("#retry");
        await p.selectOption("#notice", "failed");
        await p.focus("#seek");
        await p.keyboard.press("End");
        assert.equal(
          await p
            .locator("#summary")
            .innerText()
            .then((t) => t.includes("✓")),
          false,
        );
        await p.tap("#reset");
        await p.focus("#seek");
        await p.keyboard.press("Home");
        await p.tap("#next");
        assert.equal(await p.inputValue("#seek"), "1");
        await p.tap("#prev");
        assert.equal(await p.inputValue("#seek"), "0");
        await p.tap("#play");
        await p.tap("#play");
        const overflow = await p.evaluate(() =>
          [
            ...document.querySelectorAll(
              "body,article,button,aside,#deck,select,svg",
            ),
          ]
            .filter((e) => e.scrollWidth > e.clientWidth + 1)
            .map((e) => e.id || e.tagName),
        );
        assert.deepEqual(
          overflow,
          [],
          [width, lang, name, ...overflow].join(" "),
        );
        assert.equal(
          await p.evaluate(
            () =>
              getComputedStyle(document.querySelector(".route,#packet0"))
                .animationName,
          ),
          "none",
        );
      }
    }
    console.log(width, "passed");
  }
  await p.click("#conflict");
  await p.focus("#b");
  await p.keyboard.press("ArrowLeft");
  await p.tap("#retry");
  await p.tap("#delivery");
  await p.waitForURL(/case=delivery.*b=90/);
  assert.equal(await p.inputValue("#b"), "90");
  assert.equal(await p.isChecked("#retry"), false);
  await p.selectOption("#notice", "mismatch");
  await p.focus("#delay");
  await p.keyboard.press("Home");
  await p.tap("#jumps button:nth-child(2)");
  assert.match(await p.innerText("#action"), /≠/);
  const received = p.waitForEvent("download");
  await p.click("#export");
  const file = await received;
  const chunks = [];
  for await (const chunk of await file.createReadStream()) chunks.push(chunk);
  const data = JSON.parse(Buffer.concat(chunks));
  assert.deepEqual(data.holdFirst, simulate(data.config, true));
  assert.deepEqual(data.payFirst, simulate(data.config, false));
  await p.click("#reset");
  const upload = async (buffer) => {
    await p.evaluate(
      () => (document.getElementById("fileStatus").textContent = ""),
    );
    await p.setInputFiles("#file", {
      name: "example.json",
      mimeType: "application/json",
      buffer,
    });
    await p.waitForFunction(
      () => document.getElementById("fileStatus").textContent,
    );
  };
  await upload(Buffer.concat(chunks));
  assert.equal(await p.inputValue("#b"), "90");
  assert.equal(await p.inputValue("#seek"), "0");
  assert.equal(await p.inputValue("#notice"), "mismatch");
  const ok = await p.innerText("#fileStatus");
  data.config.b = 200;
  for (const raw of [
    JSON.stringify(data),
    "not json",
    "",
    "0".repeat(131073),
  ]) {
    await upload(Buffer.from(raw));
    assert.notEqual(await p.innerText("#fileStatus"), ok);
    assert.equal(await p.inputValue("#b"), "90");
  }
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.click("#again");
  await p.waitForFunction(() => document.getElementById("seek").value === "1");
  await p.click("#play");
  assert.deepEqual(faults, []);
} finally {
  await browser.close();
}
