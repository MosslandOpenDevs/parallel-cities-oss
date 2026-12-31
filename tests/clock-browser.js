import assert from "node:assert/strict";
import { page, browser, origin, faults, size } from "./guide-harness.js";
import { readFile } from "node:fs/promises";
import {
  ids,
  current,
  route,
  quiz,
  short,
  plain,
  calendarCSV,
  collectionCSV,
} from "../clock-model.js";
import { prompts } from "../clock-stories.js";
import { inspect } from "../clock-ledger.js";
const link = origin + "/clocks.html?motion=0";
let count = 0,
  orders = 0,
  stages = 0;
const params = (p) => Object.fromEntries(new URL(p.url()).searchParams);
const val = (p, q) => p.locator(q).textContent();
async function start(p, s = "") {
  await p.goto(link + s);
  await p.waitForSelector("#desk[data-ready]");
}
async function file(p, query) {
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click(query)]);
  const data = await readFile(await dl.path(), "utf8");
  await dl.delete();
  return data;
}
async function check(p) {
  const o = params(p),
    s = current(o),
    r = s.item;
  assert.equal(o.city, r.city);
  assert.equal(await p.getAttribute("#desk", "data-ready"), r.city);
  await size(p, "clock " + o.city + " " + o.lang);
  const actual = await p.evaluate(() => {
    const by = (id) => document.getElementById(id);
    const cells = [
      ...document.querySelectorAll("#flat button[aria-pressed=true] strong"),
    ];
    return {
      left: by("left").querySelector("b").textContent,
      right: by("right").querySelector("b").textContent,
      label: by("requested").textContent,
      question: by("prompt").textContent,
      clock: by("stage").dataset.cursor,
      player: by("utc").textContent,
      mode: by("stage").dataset.map,
      title: by("story").dataset.step,
      caption: by("oldStamp").hidden,
      cells: cells.map((x) => x.textContent),
      issues: [
        ...document.querySelectorAll(
          "#headScene,#caseHead,#tools,#flat,#cameraBand,#trip,#balance,#statusLine,#moment[open],#groups,#list,#proof,#checkBox,#contract,.evidence,#both,#playback,#caseTail, #actions,#story p,#story div,.bar",
        ),
      ]
        .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 2)
        .map((e) => [e.id || e.className, e.clientWidth, e.scrollWidth]),
    };
  });
  assert.deepEqual(actual.issues, []);
  assert.equal(actual.label, plain(s.booking?.event.left.wall ?? r.stamp));
  assert.equal(
    actual.caption,
    !s.booking || s.booking.event.left.wall === r.stamp,
  );
  assert.equal(
    actual.question,
    prompts[o.city][["ko", "en", "ja"].indexOf(o.lang)],
  );
  assert.equal(
    actual.title,
    s.booking ? "receipt" : s.solved ? "book" : "quiz",
  );
  assert.equal(actual.left, short(s.frame.left.wall));
  assert.equal(actual.right, short(s.frame.right.wall));
  assert.equal(actual.player, "UTC · " + plain(s.frame.stamp));
  assert.equal(actual.clock, String(s.frame.x));
  if (actual.mode === "2d")
    assert.deepEqual(actual.cells, [actual.left, actual.right]);
  assert.equal(
    new URL(
      await p.locator("#navDiscover").evaluate((e) => e.href),
    ).searchParams.get("study"),
    "clock-" + o.city,
  );
  count++;
}
async function phase(p, name, fee) {
  await p.waitForSelector("#receiptPane[data-result=" + name + "]");
  const paid = !["quote", "wrong"].includes(name);
  assert.equal(await val(p, '[data-sum="spent"] b'), paid ? fee : "0.000");
  assert.equal(await val(p, '[data-sum="held"] b'), paid ? "0.000" : fee);
  assert.equal(await p.locator('#events [data-state="paid"]').count(), +paid);
  assert.equal(
    await p.locator('#events [data-state="duplicate"]').count(),
    +["twice", "retry"].includes(name),
  );
  assert.equal(
    await p.locator('#proof [data-match="no"]').count(),
    +["twice", "fixed", "wrong"].includes(name),
  );
  assert.equal(await p.locator('#proof [data-match="yes"]').count(), +paid);
  stages++;
}
async function allOrders() {
  const p = await page({ viewport: { width: 1320, height: 840 } });
  await start(p, "&view=2d");
  await p.reload();
  await p.waitForSelector("#desk[data-ready]");
  for (const [i, city] of ids.entries()) {
    const r = route(city),
      q = quiz(r);
    await p.selectOption("#language", ["ko", "en", "ja"][i % 3]);
    await p.selectOption("#route", city);
    await check(p);
    for (const k of [0, 1, 2].filter((n) => n !== q.correct)) {
      await p.click('[data-guess="' + k + '"]');
      assert((await val(p, "#outcome")).length > 5);
      assert(!(await p.isVisible("#details")));
      assert(!(await p.isVisible("#offers")));
    }
    if (r.jump) {
      await p.click("#plus");
      assert.equal(+params(p).cursor, r.mid);
      await check(p);
    }
    await p.click('[data-guess="' + q.correct + '"]');
    await check(p);
    assert.equal(await p.locator("#offers button").count(), r.slots.length);
    for (const slot of r.slots) {
      await p.click('[data-choice="' + slot.id + '"]');
      await phase(p, "quote", r.price);
      await check(p);
      assert.equal(+params(p).cursor, slot.event.x);
      if (slot.id === "tomorrow") {
        assert.equal(params(p).range, "new");
        await p.click("#keyFrame");
        assert.equal(params(p).range, "original");
        assert.equal(+params(p).cursor, r.initial);
        await p.click("#keyFrame");
        assert.equal(+params(p).cursor, slot.event.x);
      }
      for (const state of [
        "wrong",
        "fixed",
        "twice",
        "quote",
        "sent",
        "retry",
      ]) {
        await p.click("[data-pay=" + state + "]");
        await phase(p, state, r.price);
        if (state === "twice" && slot === r.slots[0]) {
          const saved = await file(p, "#download");
          assert((await inspect(params(p), saved)).ok);
        }
      }
      await check(p);
      orders++;
      await p.click("#revise");
      assert(!(await p.isVisible("#details")));
      assert(await p.isVisible("#offers"));
    }
  }
  assert.equal(orders, 46);
  assert(await p.isDisabled("#notYet"));
  await p.reload();
  await p.waitForSelector("#desk[data-ready]");
  assert(await p.isDisabled("#notYet"));
  assert.equal(await file(p, "#allCSV"), collectionCSV());
  await p.click("#resetProgress");
  await p.click("#cancelReset");
  assert(await p.isDisabled("#notYet"));
  await p.click("#resetProgress");
  await p.click("#resetProgress");
  assert(await p.isEnabled("#notYet"));
  assert(await p.isDisabled("#resetProgress"));
  await p.click("#notYet");
  assert.equal(params(p).city, ids[0]);
  await p.close();
}
async function responsive() {
  for (const [i, [width, height]] of [
    [320, 670],
    [390, 844],
    [740, 770],
    [820, 1180],
    [844, 390],
    [1024, 768],
    [1366, 768],
    [1920, 1080],
  ].entries()) {
    const p = await page({
      viewport: { width, height },
      locale: ["ko", "en", "ja"][i % 3],
    });
    const r = route(i % 2 ? "apia" : "almaty");
    await start(p, "&city=" + r.city);
    await p.waitForSelector("#towers[data-painted=true]");
    assert.equal(await p.getAttribute("#stage", "data-map"), "3d");
    await check(p);
    await p.click("#theme");
    await p.click("#motion");
    await p.click("#motion");
    await p.click("#run");
    await p.waitForFunction(
      (mid) => Number(document.getElementById("stage").dataset.cursor) >= mid,
      r.mid,
    );
    await p.click("#run");
    await check(p);
    await p.focus("#towers");
    await p.keyboard.press("ArrowLeft");
    await p.keyboard.press("Home");
    await p.keyboard.press("Enter");
    assert(await p.isVisible("#moment"));
    await check(p);
    assert.equal(await file(p, "#hoursCSV"), calendarCSV(params(p)));
    await p.keyboard.press("Escape");
    await p.tap("#table");
    await p.tap("#flat button:nth-child(3)");
    await p.focus("#right");
    await p.keyboard.press("Enter");
    await p.waitForSelector("#moment[open]");
    await p.keyboard.press("Escape");
    await p.waitForFunction(() => document.activeElement?.id === "right");
    await p.tap("#right");
    await p.tap("#selectedRecord");
    await check(p);
    await p.tap('[data-guess="' + quiz(r).correct + '"]');
    await p.tap('[data-choice="' + r.slots[1].id + '"]');
    for (const bill of ["wrong", "fixed", "twice"]) {
      await p.tap("[data-pay=" + bill + "]");
      await phase(p, bill, r.price);
    }
    await check(p);
    await p.tap("#clockModel");
    await p.selectOption("#language", "ja");
    await p.reload();
    await phase(p, "twice", r.price);
    await check(p);
    await p.tap("#again");
    await p.tap("#next");
    await p.tap("#prev");
    assert.equal(params(p).city, r.city);
    for (let j = 0; j < 6; j++) {
      await p.tap('[data-group="' + j + '"]');
      assert.deepEqual(
        await p
          .locator(".routeCard")
          .evaluateAll((a) => a.map((b) => b.dataset.depart)),
        ids.slice(j * 5, j * 5 + 5),
      );
      await check(p);
    }
    await p.tap('[data-depart="riobranco"]');
    assert.equal(params(p).city, "riobranco");
    await p.close();
  }
}
async function noGPU() {
  const p = await page();
  await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, ...args) {
      return k === "webgl2" ? null : get.call(this, k, ...args);
    };
  });
  await start(p, "&city=unknown&guess=1&pick=first&bill=sent&cursor=1.5");
  assert.equal(await p.getAttribute("#stage", "data-map"), "2d");
  assert.equal(params(p).city, "apia");
  assert.equal(params(p).pick, "");
  assert(await p.isDisabled("#clockModel"));
  await check(p);
  await p.click('[data-guess="0"]');
  await p.click('[data-choice="after"]');
  await p.click('[data-pay="sent"]');
  await phase(p, "sent", "0.200");
  await check(p);
  await p.close();
}
try {
  await allOrders();
  await responsive();
  await noGPU();
  assert.deepEqual(faults, []);
  console.log("Clock pairs", { views: count, orders, stages });
} finally {
  await browser.close();
}
