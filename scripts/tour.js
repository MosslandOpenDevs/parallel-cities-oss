import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
mkdirSync("output", { recursive: true });
const b = await chromium.launch();
try {
  const p = await b.newPage({
    viewport: { width: 1440, height: 960 },
    locale: "ko-KR",
  });
  await p.goto("http://127.0.0.1:8743");
  await p.waitForFunction(() => window.seek);
  // The theme is one of the settings folded under the map.
  await p.click("#camera summary");
  const process = spawn(
    "ffmpeg",
    [
      "-y",
      "-loglevel",
      "error",
      "-f",
      "image2pipe",
      "-framerate",
      "12",
      "-i",
      "-",
      "-filter_complex_threads",
      "1",
      "-filter_complex",
      "split[a][b];[a]palettegen=max_colors=192[p];[b][p]paletteuse=dither=bayer",
      "output/tour.gif",
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const done = once(process, "exit");
  for (let i = 0; i < 96; i++) {
    if (i === 48) await p.click("#theme");
    const src = await p.evaluate(async (i) => {
      const scene = document.querySelector("#scene");
      window.seek((i * 28) / 95);
      const el = document.createElement("canvas");
      el.width = 832;
      el.height = 405;
      const g = el.getContext("2d");
      g.fillStyle = i < 48 ? "#f1f5f9" : "#122339";
      g.fillRect(0, 0, 832, 405);
      g.drawImage(scene, 0, 0, 832, 342);
      g.font = "bold 18px system-ui";
      g.fillStyle = i < 48 ? "#122339" : "white";
      g.fillText("Parallel Cities   /   합성 실험", 22, 380);
      g.fillStyle = i < 48 ? "#bb410a" : "#ffb168";
      g.fillText("A  ·  28분", 340, 380);
      g.fillStyle = i < 48 ? "#064bc4" : "#55fadc";
      g.fillText("B  ·  13분", 470, 380);
      g.fillStyle = i < 48 ? "#122339" : "white";
      g.fillText("출발 후 " + ((i * 28) / 95).toFixed(1) + "분", 646, 380);
      return el.toDataURL().split(",")[1];
    }, i);
    if (!process.stdin.write(Buffer.from(src, "base64")))
      await once(process.stdin, "drain");
    if (i === 0 || i === 48) {
      await p.mouse.move(500, 390);
      await p.mouse.down();
    }
    const u = ((i % 48) + 1) / 48,
      sign = i < 48 ? 1 : -1;
    await p.mouse.move(
      500 + (sign * 100 * (1 - Math.cos(u * Math.PI))) / 2,
      390 + (sign * 60 * (1 - Math.cos(u * Math.PI))) / 2,
    );
    await p.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => resolve())),
    );
    if (i === 47 || i === 95) await p.mouse.up();
  }
  process.stdin.end();
  if ((await done)[0]) throw Error("GIF");
} finally {
  await b.close();
}
