import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
mkdirSync("output", { recursive: true });
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.goto("http://127.0.0.1:8743/portal.html?render");
  await p.waitForFunction(() => window.story);
  await p.addStyleTag({ content: "#screen{height:540px;width:1200px}" });
  await p.waitForTimeout(300);
  const ff = spawn(
    "ffmpeg",
    [
      "-loglevel",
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
      "output/portal-short.mp4",
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const done = once(ff, "exit");
  for (let i = 0; i < 300; i++) {
    const src = await p.evaluate((i) => {
      const s = i / 15;
      window.story(Math.min(20, s * 1.08));
      const c = document.createElement("canvas");
      c.width = 720;
      c.height = 1280;
      const g = c.getContext("2d"),
        a = "#67ffe0",
        b = "#ffb671",
        screen = document.querySelector("#scene");
      const time = s * 1.08;
      g.fillStyle = "#081326";
      g.fillRect(0, 0, 720, 1280);
      function text(str, y, size, col = "#fff", x = 360) {
        g.textAlign = "center";
        g.fillStyle = col;
        g.font = "bold " + size + "px system-ui";
        g.fillText(str, x, y);
      }
      text("PARALLEL CITIES   /   잠실 일대 · 합성 실험", 61, 23, a);
      text(
        time < 6
          ? "한강 다리가 사라진다면?"
          : time < 9
            ? "올림픽대교만 복구한다면?"
            : "평행 도시의 또 다른 나",
        144,
        43,
      );
      if (time < 9) {
        text("기존 도시", 232, 28, a, 180);
        text("평행 도시", 232, 28, b, 540);
        text("680명 연결", 299, 38, a, 180);
        text(time < 6 ? "0명 연결" : "680명 연결", 299, 38, b, 540);
        g.drawImage(screen, 210, 0, 780, 540, 0, 354, 720, 498);
        text(
          time < 6
            ? "지도 안의 횡단 구간 4곳이 끊어집니다"
            : "한 구간으로 모두 건널 수 있습니다",
          952,
          30,
        );
        text(
          time < 6
            ? "680명의 출근길은 어떻게 될까요?"
            : "평균 이동시간은 8.7분에서 11.7분으로",
          1017,
          27,
          "#b5c4df",
        );
      } else {
        for (const j of [0, 1]) {
          const y = 206 + j * 435;
          text(
            j ? "평행 도시   ·   13.0분" : "기존 도시   ·   7.3분",
            y + 22,
            28,
            j ? b : a,
          );
          g.drawImage(screen, j * 600, 0, 600, 540, 150, y + 38, 420, 378);
        }
        text(
          time < 15.18
            ? "같은 출발지, 같은 목적지"
            : time < 19.95
              ? "한쪽은 도착하고 한쪽은 아직 이동 중"
              : "시민 1번의 출근길은 5.7분 더 길어집니다",
          1136,
          30,
        );
      }
      text(
        "가상 시민 680명   ·   지도 밖 우회 및 정체 제외",
        1202,
        21,
        "#a5b7d6",
      );
      text(
        "© OpenStreetMap contributors  ·  ODbL 1.0",
        1250,
        18,
        "#90a6ce",
      );
      return c.toDataURL("image/jpeg", 0.95).split(",")[1];
    }, i);
    if (!ff.stdin.write(Buffer.from(src, "base64")))
      await once(ff.stdin, "drain");
  }
  ff.stdin.end();
  if ((await done)[0]) throw Error("encoding");
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-y",
    "-threads",
    "1",
    "-i",
    "output/portal-short.mp4",
    "-filter_complex_threads",
    "1",
    "-filter_complex",
    "setpts=PTS/4,fps=10,scale=324:-1,split[a][b];[a]palettegen[p];[b][p]paletteuse",
    "output/portal.gif",
  ]);
} finally {
  await b.close();
}
