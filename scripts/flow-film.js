import { chromium } from "playwright";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 990 },
    locale: "ko-KR",
    colorScheme: "dark",
  });
  await p.goto("http://127.0.0.1:8743/flow.html?render");
  await p.waitForFunction(() => window.seekFlow);
  await p.click("#peak");
  await p.click("#sky");
  await p.waitForSelector(".is3d");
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
      "output/flow-short.mp4",
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const done = once(ff, "exit");
  for (let i = 0; i < 300; i++) {
    const src = await p.evaluate((i) => {
      const s = i / 15,
        m = s < 5 ? "sky" : s < 10 ? "flow" : s < 15 ? "live" : "gain",
        t = 90 + Math.min(15, s) * 19;
      window.seekFlow(t, m);
      const c = document.createElement("canvas");
      c.width = 720;
      c.height = 1280;
      const g = c.getContext("2d");
      g.fillStyle = "#081326";
      g.fillRect(0, 0, 720, 1280);
      function text(str, x, y, size, col = "#fff", align = "center") {
        g.textAlign = align;
        g.fillStyle = col;
        g.font = "bold " + size + "px system-ui";
        g.fillText(str, x, y);
      }
      text(
        "PARALLEL CITIES    /    한강   •   합성 실험",
        360,
        44,
        21,
        "#76d9ed",
      );
      text(
        {
          sky: "680명이 건너는 두 개의 한강",
          flow: "어느 길로 가장 많이 갈까요?",
          live: "지금 사람이 몰리는 곳은?",
          gain: "우리 동네는 몇 초 빨라질까요?",
        }[m],
        360,
        105,
        38,
      );
      const prefix = ["A   최다 득표", "B   결선 투표"];
      for (const j of [0, 1]) {
        const y = 158 + j * 508;
        text(prefix[j], 63, y, 26, j ? "#62eee4" : "#ffb769", "left");
        text(
          m === "gain"
            ? ["총 261.1분 단축", "총 167.0분 단축"][j]
            : document.getElementById("moving" + j).textContent + " 이동 중",
          660,
          y,
          24,
          "#cbe3f7",
          "right",
        );
        if (m === "sky") {
          const image = document.querySelector("#skyline canvas");
          g.drawImage(
            image,
            (j * image.width) / 2,
            0,
            image.width / 2,
            image.height,
            61,
            y + 17,
            598,
            448,
          );
        } else
          g.drawImage(
            document.querySelectorAll("#pair canvas")[j],
            81,
            y + 17,
            558,
            450,
          );
      }
      text(
        {
          sky: "흰 점 하나가 가상 시민 한 명입니다",
          flow: "붉은 도로일수록 통과한 시민이 많습니다",
          live: "빨강은 100m 격자 안에 12명 이상",
          gain: "S21 구역은 A가 평균 40.3초 유리합니다",
        }[m],
        360,
        1195,
        26,
      );
      text(
        "© OpenStreetMap contributors  ·  ODbL 1.0",
        360,
        1250,
        18,
        "#9eafc6",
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
    "output/flow-short.mp4",
    "-filter_complex_threads",
    "1",
    "-filter_complex",
    "setpts=PTS/4,fps=10,scale=360:-1,split[a][b];[a]palettegen[p];[b][p]paletteuse",
    "output/flow-preview.gif",
  ]);
} finally {
  await browser.close();
}
