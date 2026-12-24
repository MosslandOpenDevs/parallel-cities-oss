import { chromium } from "playwright";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
mkdirSync("output", { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1240, height: 970 },
    locale: "ko-KR",
  });
  await page.goto("http://127.0.0.1:8743");
  await page.waitForFunction(() => window.seek);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const unfold = () =>
    page.evaluate(() =>
      document.querySelectorAll("details").forEach((d) => (d.open = true)),
    );
  await unfold();
  await page.click("#focus");
  await page.locator("#insight").screenshot({ path: "output/impact.png" });
  await page.locator("#shift").focus();
  await page.keyboard.press("ArrowLeft");
  if (!(await page.innerText("#leader")).includes("132분"))
    throw Error("sweep");
  await page.click("#zero");
  await page.locator("#bars button").nth(4).click();
  if (!(await page.innerText("#answer")).includes("15분"))
    throw Error("trip replay");
  await page.selectOption("#person", { index: 0 });
  await page.click("#restore");
  await page.click("#pin");
  await page.selectOption("#demand", "east");
  await page.fill("#budget", "80");
  await page.click("#update");
  if (!(await page.innerText("#notice")).includes("예산"))
    throw Error("budget");
  await page.fill("#budget", "120");
  await page.click("#update");
  if (!(await page.innerText("#notice")).includes("놓")) throw Error("edit");
  await page.click("#recall");
  await page.click("#restore");
  await page.locator("#choices button").last().click();
  if ((await page.inputValue("#right")) !== "C") throw Error("candidate");
  await page.click("#restore");
  await page.click("#top");
  await page.click("#crowd");
  await page.click("#plus");
  await page.click("#minus");
  await page.click("#sunset");
  await page.click("#home");
  const png = page.waitForEvent("download");
  await page.click("#snapshot");
  if ((await png).suggestedFilename() !== "parallel-cities.png")
    throw Error("PNG");
  await page.click("#focus");
  if (
    !(await page
      .locator("#race")
      .innerText()
      .then((v) => v.includes("15분 남음") && v.includes("도착")))
  )
    throw Error("arrival");
  await page.click("#flip");
  if (
    await page
      .locator("#counts")
      .innerText()
      .then((v) => !v.includes("9명은 같습니다"))
  )
    throw Error("ballot flip");
  await page.click("#flip");
  await page.selectOption("#mode", { index: 1 });
  await page.selectOption("#person", { index: 2 });
  await page.setInputFiles("input[type=file] >> nth=1", "runoff.json");
  await page.waitForFunction(
    () => document.querySelector("#mode").selectedIndex === 4,
  );
  await page.selectOption("#left", "C");
  await page.click("#apply");
  await page.waitForFunction(
    () => document.querySelector("#mode").selectedIndex === 5,
  );
  await page.selectOption("#bank", "N");
  await page.selectOption("#sort", "-1");
  if ((await page.locator("#rows button").count()) !== 5) throw Error("filter");
  await page.locator("#rows button").first().click();
  const download = page.waitForEvent("download");
  await page.click("#csv");
  if ((await download).suggestedFilename() !== "trips.csv")
    throw Error("export");
  await page.setViewportSize({ width: 375, height: 812 });
  if (await page.evaluate(() => document.documentElement.scrollWidth > 375))
    throw Error("mobile overflow");
  await page.setViewportSize({ width: 1240, height: 970 });
  await page.reload();
  await page.waitForFunction(() => window.seek);
  await page.evaluate(() => {
    window.seek(13);
    window.scrollTo(0, 0);
  });
  await page.screenshot({ path: "output/cover.png" });
  await unfold();
  await page.screenshot({ path: "output/analysis.png", fullPage: true });
  await page.click("#theme");
  await page.screenshot({ path: "output/dark.png" });
  await page.click("#top");
  await page.screenshot({ path: "output/top.png" });
  await page.click("#home");
  if (errors.length) throw Error(errors.join());
  const proc = spawn(
    "ffmpeg",
    [
      "-loglevel",
      "error",
      "-y",
      "-f",
      "image2pipe",
      "-framerate",
      "20",
      "-i",
      "-",
      "-threads",
      "2",
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-crf",
      "17",
      "-movflags",
      "+faststart",
      "output/short.mp4",
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const done = once(proc, "exit");
  for (let frame = 0; frame < 400; frame++) {
    const data = await page.evaluate((f) => {
      const c = document.createElement("canvas");
      c.width = 720;
      c.height = 1280;
      const g = c.getContext("2d"),
        s = f / 20,
        t = Math.min(28, Math.max(0, (s - 3) * 2));
      window.seek(t);
      g.fillStyle = "#091221";
      g.fillRect(0, 0, 720, 1280);
      function text(str, y, size, col = "#ffffff") {
        g.fillStyle = col;
        g.font = "bold " + size + "px system-ui";
        g.textAlign = "center";
        g.fillText(str, 360, y);
      }
      text("PARALLEL CITIES    /    가상 실험", 68, 25, "#8cddff");
      const amber = "#ffab57",
        mint = "#49ffe0",
        violet = "#bc9aff";
      text(
        s < 3
          ? "두 표가 다리를 옮긴다면?"
          : s < 9.5
            ? "같은 집에서 동시에 출발"
            : s < 17
              ? "한쪽은 벌써 도착했습니다"
              : "같은 사람, 15분 차이",
        155,
        45,
      );
      const p = Math.min(1, Math.max(0, (s - 1.1) / 1.2));
      const q = p * p * (3 - 2 * p);
      function circle(x, y, color) {
        g.fillStyle = color;
        g.beginPath();
        g.arc(x, y, 14, 0, 7);
        g.fill();
      }
      for (let i = 0; i < 4; i++) circle(254 + i * 44, 242, amber);
      for (let i = 0; i < 3; i++) circle(254 + i * 44, 304, mint);
      for (let i = 0; i < 2; i++)
        circle(254 + i * 44 + 132 * q, 366 - 62 * q, q === 1 ? mint : violet);
      function row(y, l, color) {
        g.fillStyle = color;
        g.font = "bold 30px system-ui";
        g.textAlign = "left";
        g.fillText(l, 92, y + 10);
      }
      row(242, "A   4표", amber);
      row(304, q === 1 ? "B   5표" : "B   3표", mint);
      row(366, q === 1 ? "C   탈락" : "C   2표", violet);
      g.fillStyle = amber;
      g.textAlign = "left";
      g.font = "bold 27px system-ui";
      g.fillText("최다 득표", 480, 251);
      if (q === 1) {
        g.fillStyle = mint;
        g.fillText("결선 승리", 480, 313);
      } else {
        g.fillStyle = violet;
        g.fillText("2순위 B", 480, 375);
      }
      g.drawImage(document.querySelector("#scene"), 0, 414, 720, 296);
      text("주민 01   •   출발 후 " + t.toFixed(1) + "분", 784, 31);
      for (const [i, m, color] of [
        [0, 28, amber],
        [1, 13, mint],
      ]) {
        const y = 862 + i * 123;
        row(y, i ? "B 다리   13분" : "A 다리   28분", color);
        g.textAlign = "right";
        g.fillText(
          t >= m ? "도착 ✓" : Math.ceil(m - t) + "분 남음",
          627,
          y + 10,
        );
        g.fillStyle = "#293953";
        g.fillRect(92, y + 34, (536 * m) / 28, 16);
        g.fillStyle = color;
        g.fillRect(92, y + 34, (536 * Math.min(t, m)) / 28, 16);
      }
      text(
        s < 3
          ? "C를 고른 두 사람의 2순위는 B"
          : s < 9.5
            ? "두 경로의 목적지는 같은 상점입니다"
            : s < 17
              ? "A 경로는 아직 이동 중입니다"
              : "하지만 9명 중 3명은 더 오래 걸립니다",
        1130,
        30,
      );
      text("MOSSLAND     /     PARALLEL CITIES", 1220, 20, "#99acc9");
      return c.toDataURL().split(",")[1];
    }, frame);
    if (!proc.stdin.write(Buffer.from(data, "base64")))
      await once(proc.stdin, "drain");
  }
  proc.stdin.end();
  if ((await done)[0]) throw Error("encode");
  execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-y",
    "-threads",
    "1",
    "-i",
    "output/short.mp4",
    "-filter_complex_threads",
    "1",
    "-filter_complex",
    "setpts=PTS/4,fps=10,scale=324:-1,split[a][b];[a]palettegen[p];[b][p]paletteuse",
    "output/preview.gif",
  ]);
} finally {
  await browser.close();
}
