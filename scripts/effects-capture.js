// Pictures of the policy effects page for the README. Needs npm start.
import { chromium } from "playwright";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const [lang, file] of [
    ["en", "docs/effects.png"],
    ["ko", "docs/effects-ko.png"],
  ]) {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 1200 },
      colorScheme: "light",
    });
    await page.goto(`http://127.0.0.1:8743/effects.html?lang=${lang}#london-0`);
    await page.waitForSelector("main[data-scenario]");
    const height = await page.evaluate(() => {
      const end = document.querySelector("#order").parentElement;
      return Math.ceil(end.getBoundingClientRect().bottom) + 24;
    });
    await page.setViewportSize({ width: 1200, height });
    await page.screenshot({ path: file });
    await page.close();
  }
} finally {
  await browser.close();
}
