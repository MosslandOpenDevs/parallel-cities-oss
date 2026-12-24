import { chromium } from "playwright";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 1540, height: 910 },
    locale: "ko-KR",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(0, 650));
  });
  await p.goto("http://127.0.0.1:8743/seoul.html");
  await p.waitForSelector("#loading", { state: "detached", timeout: 15000 });
  await p.click("#arrival");
  for (const name of ["river", "night", "tower", "plan"]) {
    if (name === "night") await p.click("#theme");
    else await p.click('[data-cam="' + name + '"]');
    await p.waitForTimeout(260);
    await p.screenshot({ path: "output/han-" + name + ".png" });
  }

  await p.click("#split");
  await p.waitForTimeout(350);
  await p.screenshot({ path: "output/han-split.png" });
  await p.selectOption("#person", { index: 3 });
  if (!/^B\s가상교로 가면/.test(await p.innerText("#diff"))) throw Error("B route");
  await p.selectOption("#routes select >> nth=0", "base");
  await p.click("#vote");
  await p.click("#split");
  await p.click("#film");
  await p.waitForTimeout(300);
  await p.click("#film");
  await p.click("#method");
  const download = p.waitForEvent("download");
  await p.click("#export");
  if ((await download).suggestedFilename() !== "han-study.json")
    throw Error("export");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click('[data-cam="river"]');
  if (await p.evaluate(() => document.documentElement.scrollWidth > 390))
    throw Error("overflow");
  if (errors.length) throw Error(errors.join());
} finally {
  await browser.close();
}
