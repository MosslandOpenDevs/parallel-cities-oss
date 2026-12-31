import assert from "node:assert/strict";
import { browser, page, size, origin, faults } from "./guide-harness.js";
import { cities, compare, examples, policies } from "../plaza-model.js";
import { fork } from "../plaza-study.js";

const base = origin + "/plaza.html";
const state = async (p) =>
  await p.waitForSelector("body[data-ready=true] #lotGrid button");
async function verify(p, tag) {
  await state(p);
  await size(p, tag);
  const screen = await p.evaluate(() => {
    const rows = (id) =>
      Array.from(document.querySelectorAll("#" + id + " button"));
    return {
      config: Object.fromEntries(new URL(location.href).searchParams),
      active: document.querySelector("#payout [aria-pressed=true]").dataset
        .policy,
      counts: rows("payout").map((b) =>
        Number(b.querySelector("strong").textContent.match(/\d+/)[0]),
      ),
      tiles: rows("lotGrid").map((b) => b.dataset.tile),
      closes: rows("race").map((b) =>
        [...b.querySelectorAll("b")].map((e) => Number(e.innerText)),
      ),
      time: rows("race").findIndex(
        (b) => b.getAttribute("aria-current") === "true",
      ),
      tips: document.querySelector("#cause").innerText,
      compare: document.querySelector("#otherPolicy").value,
      extras: [
        ...document.querySelectorAll(
          "#district,#spark,#caption,#leader,#results,#explain,#rivals,#insight,#play,#peer,#ledger,#scene,#foot,#race,#terms,#tableHelp,.barLine,#timeControls",
        ),
      ]
        .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 2)
        .map((e) => [e.id, e.clientWidth, e.scrollWidth]),
    };
  });
  const q = screen.config;
  const rows = compare(q);
  const a = rows.find((t) => t.config.policy === q.policy),
    b = rows.find((t) => t.config.policy === q.compare);
  assert.ok(a && b && a !== b, JSON.stringify(q));
  assert.equal(screen.time, +q.turn, tag);
  assert.deepEqual(
    screen.counts,
    rows.map((t) => t.final.provided),
    tag,
  );
  assert.equal(screen.active, a.config.policy);
  assert.deepEqual(screen.tiles, a.frames[+q.turn].tiles, tag);
  assert.deepEqual(
    screen.closes,
    a.frames.map((x, n) => [x.open, b.frames[n].open]),
    tag,
  );
  assert.equal(screen.compare, b.config.policy);
  assert.deepEqual(screen.extras, [], tag);
  assert(screen.tips.trim().length);
  return q;
}
try {
  const p = await page({
    viewport: { width: 1350, height: 888 },
    reducedMotion: "reduce",
  });
  await p.goto(base + "?lang=ko&view=plan");
  for (const { id } of cities) {
    await p.selectOption("#city", id);
    const q = await verify(p, id);
    assert.equal(q.date, examples(id).rain.date);
    assert.equal(q.city, id);
    await p.click("#pair");
    assert.equal((await verify(p, id + " drier")).date, examples(id).dry.date);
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
    await context.goto(base + "?city=saopaulo&lang=" + lang);
    await context.waitForSelector("#market[data-painted]");
    const start = await verify(context, lang);
    assert.equal(start.city, "saopaulo");
    assert.equal(start.date, "2025-05-10");
    assert.equal(start.policy, "equal");
    const [a, b] = compare(start);
    const forked = fork(b, a);
    await context.tap("#startWork");
    assert.equal(+(await verify(context, "work")).turn, forked.work);
    if (forked.crossing !== forked.work) {
      await context.tap("#startGap");
      assert.equal(+(await verify(context, "gap")).turn, forked.crossing);
    }
    await context.selectOption("#otherPolicy", "effort");
    await context.tap("#switchRow");
    const swapped = await verify(context, "swap");
    assert.equal(swapped.policy, "effort");
    assert.equal(swapped.compare, "equal");
    await context.reload();
    assert.deepEqual(await verify(context, "reload"), swapped);
    await context.tap("#theme");
    await context.tap("#plan");
    await context.tap("#board button:nth-child(4)");
    assert.equal((await verify(context, "plan")).stall, "4");
    await context.tap("#spark button:nth-child(6)");
    await context.tap("#previous");
    assert.equal((await verify(context, "seek")).turn, "4");
    await context.tap("#next");
    await context.tap("#race button:nth-child(8)");
    assert.equal((await verify(context, "race")).turn, "7");
    await context.tap("#three");
    await context.tap("#compareDay");
    assert.equal((await verify(context, "continuous")).rule, "always");
    await context.selectOption("#rule", "trade");
    await context.selectOption("#threshold", "heavy");
    for (const policy of policies) {
      await context.tap("#payout [data-policy=" + policy + "]");
      const q = await verify(context, policy);
      assert.equal(q.policy, policy);
      assert.equal(q.rule, "trade");
      assert.equal(q.weather, "heavy");
    }
    await context.tap("#allHead");
    assert.equal(await context.locator("#library button").count(), 36);
    await context.tap("#library button[data-city=mumbai]");
    const next = await verify(context, "other");
    assert.equal(next.date, start.date);
    assert.equal(next.city, "mumbai");
    assert.match(await context.innerText("#now"), /:30/);
    await context.tap("#stories button[data-city=singapore]");
    const final = await verify(context, "Singapore");
    assert.equal(final.date, "2025-05-18");
    assert.equal(final.rule, "flat");
    assert.equal(final.turn, "11");
    await context.tap("#run");
    await context.waitForFunction(
      () => document.querySelector("#cursor").value === "1",
    );
    await context.tap("#run");
    await verify(context, "pause");
    await context.tap("#clear");
    await context.tap("#globe");
    await context.waitForSelector(
      "#study button[data-key=plaza-singapore][aria-pressed=true]",
    );
    await context.tap("#go");
    assert.equal((await verify(context, "return")).city, "singapore");
    await context.close();
    console.log("Market square", width, height, lang);
  }
  const off = await page({ viewport: { width: 360, height: 700 } });
  await off.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      return kind === "webgl2" ? null : real.call(this, kind, ...rest);
    };
  });
  await off.goto(
    base +
      "?city=__proto__&turn=900&weather=constructor&policy=toString&lang=ja&stall=400&rule=constructor&compare=equal",
  );
  const q = await verify(off, "fallback");
  assert.equal(q.city, "singapore");
  assert.equal(q.stall, "0");
  assert.equal(q.turn, "11");
  assert.equal(q.weather, "normal");
  assert.equal(await off.locator("#scene").getAttribute("data-format"), "plan");
  assert.equal(await off.isVisible("#mode"), false);
  await off.tap("#board button:nth-child(3)");
  assert.equal((await verify(off, "choose")).stall, "3");
  await off.close();
  assert.deepEqual(faults, []);
  console.log(
    "36 markets each on two dates, 7 layouts, 3 languages, chart and replay, return, WebGL fallback",
  );
} finally {
  await browser.close();
}
