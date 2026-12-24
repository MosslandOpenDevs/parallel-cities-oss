import { chromium } from "playwright";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
mkdirSync("output", { recursive: true });
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 1260, height: 920 },
    locale: "ko-KR",
  });
  await p.goto("http://127.0.0.1:8743/rush.html?render");
  await p.waitForFunction(() => window.seekRush);
  await p.evaluate(() => window.seekRush(0));
  await p.addStyleTag({ content: "#arena{height:455px;width:1200px}" });
  await p.waitForTimeout(300);
  const ff = spawn(
    "ffmpeg",
    [
      "-v",
      "error",
      "-y",
      "-f",
      "image2pipe",
      "-framerate",
      "12",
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
      "output/rush-short.mp4",
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const done = once(ff, "exit");
  for (let i = 0; i < 240; i++) {
    if (i === 112) await p.click("#auto");
    const src = await p.evaluate((i) => {
      const t =
        100 + (Math.min(i, 144) * 619.854) / 144 + Math.max(0, i - 155) * 1.35;
      window.seekRush(t);
      const c = document.createElement("canvas");
      c.width = 720;
      c.height = 1280;
      const g = c.getContext("2d"),
        screen = document.querySelector("#world canvas");
      g.fillStyle = "#071325";
      g.fillRect(0, 0, 720, 1280);
      function text(str, x, y, size, color = "#fff", align = "center") {
        g.textAlign = align;
        g.font = "bold " + size + "px system-ui";
        g.fillStyle = color;
        g.fillText(str, x, y);
      }
      text(
        "PARALLEL CITIES   /   잠실   ·   가상 실험",
        360,
        48,
        22,
        "#60ecd7",
      );
      text(
        i < 70
          ? "잠실대교 구간을 닫으면?"
          : i < 144
            ? "다른 길에 대기 차량이 몰립니다"
            : "한 진입점에 최대 541대 대기",
        360,
        112,
        39,
      );
      for (const j of [0, 1]) {
        const y = 175 + j * 470;
        text(
          j ? "평행 도시 · 잠실대교 차단" : "기존 도시 · 모두 개방",
          72,
          y,
          23,
          j ? "#ffb568" : "#61f4da",
          "left",
        );
        text(
          document.querySelectorAll("#cards strong")[j].textContent,
          648,
          y,
          24,
          "#fff",
          "right",
        );
        g.drawImage(screen, 600 * j, 0, 600, 455, 87, y + 15, 546, 414);
        for (const el of document.querySelectorAll(
          "#overlay span:not([hidden])",
        )) {
          const x = parseFloat(el.style.left) - 600 * j,
            z = parseFloat(el.style.top);
          if (x < 0 || x >= 600) continue;
          const u = 87 + x * 0.91,
            v = y + 15 + z * 0.91;
          g.fillStyle = "#d62242";
          g.beginPath();
          g.roundRect(u - 32, v - 27, 64, 28, 8);
          g.fill();
          text(el.textContent, u, v - 6, 18);
        }
      }
      text(
        i < 144
          ? "경과 시간  " + document.querySelector("#clock").textContent
          : "평균 통행시간   9.6분 → 18.0분",
        360,
        1129,
        32,
      );
      text(
        "가상 차량 2,040대   ·   수치는 실제 교통량과 다릅니다",
        360,
        1197,
        21,
        "#b8c9dd",
      );
      text(
        "© OpenStreetMap contributors  ·  ODbL 1.0",
        360,
        1248,
        18,
        "#93accb",
      );
      return c.toDataURL("image/jpeg", 0.94).split(",")[1];
    }, i);
    if (!ff.stdin.write(Buffer.from(src, "base64")))
      await once(ff.stdin, "drain");
  }
  ff.stdin.end();
  if ((await done)[0]) throw Error("encode");
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-y",
    "-threads",
    "1",
    "-i",
    "output/rush-short.mp4",
    "-filter_complex_threads",
    "1",
    "-filter_complex",
    "setpts=PTS/4,fps=10,scale=324:-1,split[a][b];[a]palettegen[p];[b][p]paletteuse",
    "output/rush.gif",
  ]);
} finally {
  await b.close();
}
