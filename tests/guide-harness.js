import assert from "node:assert/strict";
import { resolve, sep } from "node:path";
import { chromium } from "playwright";

const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const origin = "https://parallel.invalid",
  url = origin + "/guide.html";
const faults = [];
async function page(opts = {}) {
  const p = await browser.newPage({ hasTouch: true, locale: "ko-KR", ...opts });
  p.setDefaultTimeout(9000);
  p.on("pageerror", (e) => faults.push(String(e.stack || e.message)));
  p.on("console", (m) => {
    if (m.type() === "error") faults.push(m.text());
  });
  await p.route("**/*", (route) => {
    const u = new URL(route.request().url()),
      file = resolve("." + u.pathname);
    if (u.origin !== origin || !file.startsWith(process.cwd() + sep)) {
      faults.push("nonlocal request " + u.origin);
      return route.abort();
    }
    return route.fulfill({ path: file });
  });
  return p;
}
const size = async (p, tag) => {
  const bad = await p.evaluate(() => {
    const result = [];
    for (const e of document.querySelectorAll(
      "html,body,.wrap,.bar,header,main,section,button,#scope,.feature,.tile,.numbers,footer,nav,#examples,.chart,#toolbar,.radio,.actions,#try,.reading,dialog[open],#tripRail,#tripClues,#tripDate,#tripActions,#tripChoices,#tripHead,.heading,.flip,#tripBars>div",
    )) {
      if (!e.clientWidth) continue;
      if (e.scrollWidth > e.clientWidth + 2)
        result.push([
          e.id || e.className || e.tagName,
          e.scrollWidth,
          e.clientWidth,
        ]);
    }
    if (
      /undefined|NaN|Infinity|\[object Object\]/.test(document.body.innerText)
    )
      result.push(["text"]);
    return result;
  });
  assert.deepEqual(bad, [], tag + " " + JSON.stringify(bad));
};
export { browser, origin, url, faults, page, size };
