import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
mkdirSync("output", { recursive: true });
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 1200, height: 850 },
    locale: "ko-KR",
  });
  await p.goto("http://127.0.0.1:8743/seoul.html?render");
  await p.waitForFunction(() => window.frameAt);
  await p.addStyleTag({
    content: "#map{height:740px;width:900px;min-height:0}",
  });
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
      "15",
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
      "output/han-short.mp4",
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const done = once(ff, "exit");
  for (let i = 0; i < 300; i++) {
    if (i === 112) await p.click("#theme");
    const data = await p.evaluate((i) => {
      const s = i / 15;
      window.frameAt(s);
      const c = document.createElement("canvas");
      c.width = 720;
      c.height = 1280;
      const g = c.getContext("2d"),
        a = "#ffb169",
        b = "#61ede0";
      function text(str, x, y, size, color = "#f8faff", align = "center") {
        g.font = "bold " + size + "px system-ui";
        g.fillStyle = color;
        g.textAlign = align;
        g.fillText(str, x, y);
      }
      g.fillStyle = "#091729";
      g.fillRect(0, 0, 720, 1280);
      text("PARALLEL CITIES   /   SEOUL    •    합성 실험", 360, 62, 23, b);
      text(
        s < 4
          ? "한강에 다리를 하나 더 놓는다면?"
          : s < 7.5
            ? "최다 득표 A   vs   결선 B"
            : s < 15.3
              ? "같은 출발지, 다른 다리"
              : s < 18
                ? "A는 이미 도착했습니다"
                : "두 경로의 차이는 701 m",
        360,
        137,
        38,
      );
      g.drawImage(document.querySelector("canvas"), 0, 185, 720, 592);
      text(
        "잠실 · 한강    /    가상 통행 01    /    시속 30 km 가정",
        360,
        823,
        23,
        "#bfd1ee",
      );
      const elapsed = Math.min(3.593, Math.max(0, ((s - 4) / 14) * 3.593));
      for (const [j, col, site, len] of [
        [0, a, "A", 2.892],
        [1, b, "B", 3.593],
      ]) {
        const y = 903 + j * 120;
        text(
          site + " 가상교   " + len.toFixed(2) + " km",
          54,
          y,
          30,
          col,
          "left",
        );
        text(
          (len * 2).toFixed(1) + "분" + (elapsed >= len ? "  도착" : ""),
          666,
          y,
          29,
          col,
          "right",
        );
        g.fillStyle = "#314661";
        g.fillRect(54, y + 23, (612 * len) / 3.593, 13);
        g.fillStyle = col;
        g.fillRect(54, y + 23, (612 * Math.min(elapsed, len)) / 3.593, 13);
      }
      text("기존 도로만 이용하면 4.56 km", 360, 1150, 29);
      text(
        "© OpenStreetMap contributors  ·  ODbL 1.0",
        360,
        1234,
        19,
        "#9eafc6",
      );
      return c.toDataURL("image/jpeg", 0.95).split(",")[1];
    }, i);
    if (!ff.stdin.write(Buffer.from(data, "base64")))
      await once(ff.stdin, "drain");
  }
  ff.stdin.end();
  if ((await done)[0]) throw Error("encoding");
} finally {
  await b.close();
}
