import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { stadium } from "../market-stadium.js";
import { readFileSync } from "node:fs";
import { resolve, sep } from "node:path";

const mapData = JSON.parse(readFileSync("seoul.json", "utf8"));
assert.ok(
  mapData.buildings.some(
    ([h, , , ring]) =>
      h === 11 && ring.every((v, i) => stadium.arena.outer[i] === v),
  ),
);
for (const [key, fields] of [
  ["baseball", 3],
  ["olympic", 1],
]) {
  const { outer, inner, pitches } = stadium[key];
  assert.equal(pitches.length, fields);
  for (const ring of [outer, inner, ...pitches]) {
    assert.ok(ring.length >= 6 && ring.length % 2 === 0);
    assert.ok(
      ring.every((v, i) =>
        i % 2 ? v > 950 && v < 1650 : v > -2700 && v < -2300,
      ),
    );
  }
}
const browser = await (process.env.BROWSER === "webkit"
  ? webkit.launch()
  : chromium.launch({ args: ["--enable-unsafe-swiftshader"] }));
try {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 1440, height: 900 },
  });
  const faults = [];
  page.on("pageerror", (e) => faults.push(e.message));
  await page.route("**/*", (route) => {
    const u = new URL(route.request().url()),
      path = resolve("." + u.pathname);
    if (u.hostname !== "demo.invalid" || !path.startsWith(process.cwd() + sep))
      return route.abort();
    if (u.pathname === "/test")
      return route.fulfill({
        contentType: "text/html",
        body: `<!DOCTYPE html>
      <script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>
      <div style="position:relative;overflow:hidden;width:710px;height:355px"></div>`,
      });
    return route.fulfill({ path });
  });
  await page.goto("https://demo.invalid/test");
  const elapsed = await page.evaluate(async () => {
    const { createMarketView } = await import("/market-view.js");
    const geometry = await fetch("/seoul.json").then((r) => r.json());
    const root = document.querySelector("div");
    const frame = {
      stations: [
        { name: "잠실새내", xz: [-1310.2, 1590.2], value: 97058 },
        { name: "종합운동장", xz: [-2410.2, 1664.1], value: 814 },
      ],
      unit: "명",
      max: 97058,
    };
    const modes = [],
      picks = [];
    const make = () =>
      createMarketView(root, geometry, {
        onMode: (m, info) => modes.push(info?.fallback ? "fallback" : m),
        onSelect: (i) => picks.push(i),
      });
    const t = performance.now(),
      view = make();
    view.update(frame);
    Object.assign(window, { root, view, frame, modes, picks, make });
    return performance.now() - t;
  });
  console.log("Initial setup ms", elapsed);
  assert.deepEqual(await page.evaluate(() => modes), ["3d"]);
  assert.equal(
    await page.evaluate(() =>
      root.dispatchEvent(
        new WheelEvent("wheel", { deltaY: 120, cancelable: true }),
      ),
    ),
    true,
  );
  const a = page.getByRole("button").first();
  await a.tap();
  await a.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  assert.deepEqual(await page.evaluate(() => picks), [0, 1]);
  for (const mode of ["3d", "2d"]) {
    await page.evaluate((m) => view.setMode(m), mode);
    for (const [width, w, h, lang] of [
      [390, 278, 193, "en"],
      [820, 650, 310, "ja"],
      [1440, 710, 355, "ko"],
    ]) {
      await page.setViewportSize({ width, height: 844 });
      await page.evaluate(
        ([w, h, lang]) => {
          Object.assign(root.style, { width: w + "px", height: h + "px" });
          const names = {
            ko: ["잠실새내", "종합운동장"],
            en: ["Jamsilsaenae", "Sports Complex"],
            ja: ["チャムシルセネ", "総合運動場"],
          };
          frame.stations.forEach((s, i) => (s.name = names[lang][i]));
          view.update({
            ...frame,
            lang,
            selected: 1,
            unit: lang === "en" ? "people" : "명",
            reducedMotion: true,
          });
          view.zoom(1.1);
        },
        [w, h, lang],
      );
      await page.waitForTimeout(100);
      const checkVenue = async () =>
        assert.equal(
          await page.evaluate(() => {
            const canvas = root.querySelector("canvas:last-of-type"),
              ctx = canvas.getContext("2d");
            const { width, height } = canvas;
            const pixels = ctx.getImageData(0, 0, width, height).data;
            const cards = [...root.querySelectorAll("button")].map((e) =>
              e.getBoundingClientRect(),
            );
            const box = root.getBoundingClientRect();
            let count = 0;
            for (let i = 0; i < pixels.length; i += 4) {
              if (
                pixels[i] !== 18 ||
                pixels[i + 1] !== 63 ||
                pixels[i + 2] !== 83 ||
                pixels[i + 3] !== 255
              )
                continue;
              const x = (i / 4) % width,
                y = Math.floor(i / 4 / width);
              if (!x || !y || x >= width - 1 || y >= height - 1)
                return "clipped";
              if (
                cards.some(
                  (b) =>
                    x + box.left > b.left &&
                    x + box.left < b.right &&
                    y + box.top > b.top &&
                    y + box.top < b.bottom,
                )
              )
                return "covered";
              count++;
            }
            return count > 20 ? "visible" : "missing";
          }),
          "visible",
          mode + lang,
        );
      for (const venue of ["baseball", "arena"]) {
        await page.evaluate((v) => view.setVenue(v), venue);
        await checkVenue();
      }
      await page.evaluate(() => view.setVenue(null));
      const start = await a.boundingBox(),
        b = page.getByRole("button").last(),
        before = await b.boundingBox();
      await page.mouse.move(30, h - 15);
      await page.mouse.down();
      await page.mouse.move(w - 30, h - 15);
      await page.mouse.up();
      const end = await a.boundingBox();
      if (mode === "3d")
        assert.ok(
          (await b.boundingBox()).y > before.y,
          "rightward drag rotates foreground right",
        );
      else assert.deepEqual(end, start);
      if (mode === "3d") {
        for (const venue of ["baseball", "arena"]) {
          await page.evaluate((v) => {
            view.setVenue(v);
            view.zoom(4);
          }, venue);
          await checkVenue();
        }
        await page.mouse.move(w - 25, h - 10);
        await page.mouse.down();
        await page.mouse.move(20, h - 10);
        await page.mouse.up();
        for (const venue of ["baseball", "arena"]) {
          await page.evaluate((v) => {
            view.setVenue(v);
            view.zoom(4);
          }, venue);
          await checkVenue();
        }
        await page.evaluate(() => {
          view.setVenue(null);
          view.reset();
        });
        const rotated = await b.boundingBox();
        await page.mouse.move(40, h - 12);
        await page.mouse.down();
        await page.mouse.move(40, h / 2);
        await page.mouse.up();
        const tilted = await a.boundingBox();
        const other = await page.getByRole("button").last().boundingBox();
        assert.ok(other.y !== rotated.y);
        await page.evaluate(() => {
          view.setMode("2d");
          view.setMode("3d");
        });
        assert.deepEqual(await a.boundingBox(), tilted);
        await page.evaluate(() => view.zoom(0.1));
        await page.evaluate(() => view.zoom(10));
        assert.equal(
          await page.evaluate(() => {
            const dots = [...root.querySelectorAll("canvas")].at(-1);
            const ctx = dots.getContext("2d");
            const data = ctx.getImageData(0, 0, dots.width, dots.height).data;
            const bounds = [Infinity, -1];
            for (let i = 3; i < data.length; i += 4)
              if (data[i]) {
                const y = Math.floor(i / 4 / dots.width);
                bounds[0] = Math.min(bounds[0], y);
                bounds[1] = Math.max(bounds[1], y);
              }
            return bounds[0] > 0 && bounds[1] < dots.height - 1;
          }),
          true,
        );
      }
      assert.equal(
        await page.evaluate(() => {
          const [a, b] = root.querySelectorAll("button"),
            box = root.getBoundingClientRect();
          return (
            b.getBoundingClientRect().right < a.getBoundingClientRect().left &&
            [a, b].every(
              (el) =>
                el.scrollWidth <= el.clientWidth + 1 &&
                el.getBoundingClientRect().top >= box.top &&
                el.getBoundingClientRect().bottom <= box.bottom,
            )
          );
        }),
        true,
        mode + lang,
      );
      await page.evaluate(() => view.setVenue("baseball"));
      await checkVenue();
      await page.evaluate(() => {
        view.setVenue(null);
        view.reset();
      });
      if (process.env.PREVIEW)
        await page
          .locator("div")
          .screenshot({ path: "output/market-" + mode + lang + ".png" });
    }
  }
  await page.evaluate(() => {
    view.setMode("3d");
    view.reset();
  });
  // Project the eastern station independently at the default camera angle.
  const front = 549.8 * Math.sin(-0.12) + 170.2 * Math.cos(-0.12);
  const px = 1 / (1180 / 355 - (front * Math.cos(0.69)) / (710 * 1.18));
  const x = 355 + (549.8 * Math.cos(-0.12) - 170.2 * Math.sin(-0.12)) * px;
  const y = 355 * 0.56 + front * Math.sin(0.69) * px;
  await page.touchscreen.tap(8 + x, 8 + y);
  assert.deepEqual(await page.evaluate(() => picks), [0, 1, 0]);
  // At maximum zoom the label is clamped inward. Hit the projected point,
  // not the center of the label, after a diagonal drag.
  await page.mouse.move(320, 305);
  await page.mouse.down();
  await page.mouse.move(430, 237);
  await page.mouse.up();
  await page.evaluate(() => view.zoom(8));
  const dot = await page.evaluate(() => {
    const ink = [...root.querySelectorAll("canvas")].at(-1);
    const ctx = ink.getContext("2d");
    for (let j = ink.height - 1; j > 0; j--) {
      const data = ctx.getImageData(0, j, ink.width, 1).data;
      for (let i = ink.width - 1; i > ink.width / 2; i--)
        if (data[i * 4 + 3] > 240 && data[i * 4 + 2] > data[i * 4] + 40)
          return [i + 8, j + 4];
    }
  });
  await page.touchscreen.tap(...dot);
  assert.deepEqual(await page.evaluate(() => picks), [0, 1, 0, 0]);
  await page.evaluate(() => view.reset());
  const originalBox = await a.boundingBox();
  await page.mouse.move(45, 315);
  await page.mouse.click(45, 315);
  await page.mouse.wheel(0, -150);
  await page.waitForFunction(
    (x) => document.querySelector("button").getBoundingClientRect().x > x,
    originalBox.x,
    { timeout: 3000 },
  );
  await page.evaluate(() => view.reset());
  assert.deepEqual(await a.boundingBox(), originalBox);
  if (process.env.BROWSER !== "webkit") {
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, x) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: x
          ? [
              { x: 100, y: 305 },
              { x, y: 305 },
            ]
          : [],
      });
    await page.evaluate(() => {
      document.body.style.height = "2000px";
    });
    for (const y of [320, 270, 205, 165]) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: y === 320 ? "touchStart" : "touchMove",
        touchPoints: [{ x: 320, y }],
      });
    }
    await touch("touchEnd");
    await page.waitForFunction(() => scrollY > 0);
    await page.evaluate(() => {
      document.body.style.height = "";
      scrollTo(0, 0);
    });
    await touch("touchStart", 245);
    await touch("touchMove", 320);
    await touch("touchEnd");
    assert.ok((await a.boundingBox()).x > originalBox.x);
  }
  assert.equal(
    await page.evaluate(() => {
      const original = root.querySelector("canvas:nth-child(2)");
      for (let i = 0; i < 80; i++)
        view.update({ ...frame, reducedMotion: true, selected: i % 2 });
      return original === root.querySelector("canvas:nth-child(2)");
    }),
    true,
  );
  await page.evaluate(() => {
    view.setMode("3d");
    view.update({ stations: [{ xz: [-1310, 1590], value: null }] });
  });
  assert.match(await a.innerText(), /—/);
  await page.evaluate(() => {
    view.update({});
    view.destroy();
    view.destroy();
  });
  assert.equal(await page.locator("div > *").count(), 0);
  await page.evaluate(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === "webgl2" ? null : get.call(this, type, ...args);
    };
    const fallback = make();
    fallback.update(frame);
    fallback.destroy();
  });
  assert.deepEqual(await page.evaluate(() => modes.slice(-3)), [
    "2d",
    "3d",
    "fallback",
  ]);
  assert.deepEqual(faults, []);
} finally {
  await browser.close();
}
