import { chromium } from "playwright";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
mkdirSync("output", { recursive: true });
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 1200, height: 840 },
    locale: "ko-KR",
  });
  await p.goto("http://127.0.0.1:8743/street.html?render");
  await p.waitForFunction(() => window.seekStreet);
  await p.addStyleTag({
    content: "#board{width:1100px;height:410px;min-height:0}",
  });
  await p.evaluate(() => window.seekStreet(466, "cross"));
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
      "output/street-short.mp4",
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const done = once(ff, "exit");
  for (let i = 0; i < 240; i++) {
    if (i === 184) await p.click("#theme");
    const src = await p.evaluate((i) => {
      const t = 466 + i * 0.2;
      window.seekStreet(
        t,
        i < 70
          ? "cross"
          : i < 105
            ? "air"
            : i < 150
              ? "cross"
              : i < 184
                ? "driver"
                : "cross",
      );
      const c = document.createElement("canvas");
      c.width = 720;
      c.height = 1280;
      const g = c.getContext("2d"),
        screen = document.querySelector("#board canvas");
      g.fillStyle = "#08152a";
      g.fillRect(0, 0, 720, 1280);
      function text(str, x, y, size, color = "#fff", align = "center") {
        g.font = "bold " + size + "px system-ui";
        g.textAlign = align;
        g.fillStyle = color;
        g.fillText(str, x, y);
      }
      text(
        "LIVING CITY    /    잠실철교 북행   ·   합성 실험",
        360,
        52,
        22,
        "#68e8d3",
      );
      text(
        i < 70
          ? "한강 다리 하나를 닫으면?"
          : i < 105
            ? "진입로에 줄이 길어집니다"
            : i < 150
              ? "같은 신호에 차량이 출발합니다"
              : "두 도시의 출근길이 달라집니다",
        360,
        113,
        38,
      );
      for (const j of [0, 1]) {
        const y = 173 + j * 470;
        text(
          j ? "잠실대교 차단" : "기존 도시",
          72,
          y,
          24,
          j ? "#ffb376" : "#6af2de",
          "left",
        );
        text(
          document.querySelectorAll("#cards strong")[j].textContent,
          648,
          y,
          27,
          "white",
          "right",
        );
        g.drawImage(screen, 550 * j, 0, 550, 410, 85, y + 20, 550, 410);
      }
      text(
        document.querySelector("#phase b").textContent,
        360,
        1122,
        32,
        t < 490 ? "#ff9292" : "#65ebc9",
      );
      text(
        "가상 진입로 180m   ·   대기 대수는 구간 밖 포함",
        360,
        1188,
        23,
        "#b5c7df",
      );
      text(
        "수요 기반 지도 © OpenStreetMap contributors · ODbL",
        360,
        1245,
        18,
        "#9eb6da",
      );
      return c.toDataURL("image/jpeg", 0.96).split(",")[1];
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
    "output/street-short.mp4",
    "-filter_complex_threads",
    "1",
    "-filter_complex",
    "setpts=PTS/4,fps=10,scale=324:-1,split[a][b];[a]palettegen[p];[b][p]paletteuse",
    "output/street.gif",
  ]);
} finally {
  await b.close();
}
