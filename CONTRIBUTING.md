# Contributing · 기여하기

A small reproducible change is welcome. Describe what changed, why it matters, and what you ran. For visual work include the city, viewport and playback time so reviewers can compare the same frame.

## Find the right layer

| Area | Starting points |
| --- | --- |
| Synthetic elections | `model.js`, `run.js`, `tests/test.js` |
| Trips and queues | `atlas-model.js`, `block-model.js`, `rush-model.js` |
| Policy effects | `effects-model.js`, `effects.js`, `scripts/effects-data.js` |
| Header and page edge of every page | `header.css` |
| Paired rendering | `earth.js`, `atlas.js`, `han-view.js`, `daily.js` |
| Data conversion | `extract.py`, `london.py`, `regions.py`, [source notes](NOTICE.md) |
| Browser checks and media | `tests/`, `scripts/`, [experiment guide](GUIDE.md) |

## Local checks

From the repository root, run `npm ci` and `npm test`. Install Chromium with `npx playwright install chromium` and run `npm start`. In another terminal run `npm run test:browser`. The browser suite uses port 8743, renders sequentially and writes to ignored `output/`. `node tests/pages-test.js vote` checks one page, and `BROWSER=webkit` in front of it uses WebKit if Playwright has it installed. Use a WebGL 2 capable browser. Install a Korean font for representative screenshots.

After changing a map or the route model, run `node scripts/effects-data.js --write` to refresh `effects.json`. `npm test` fails when the file no longer matches the model. With the server running, `node scripts/effects-capture.js` redraws the pictures of that page.

To refresh the Shibuya previews, install FFmpeg and run `node scripts/preview.js` with the server running. Inspect both images, preserve attribution and keep large video files out of Git.

## Review checklist

- Keep inputs deterministic. Explain any change to a model assumption or expected result.
- Keep simulated effects and authored scenes distinguishable. Test portrait and landscape, seeking and reduced motion.
- For map changes, document the source, bounds, permission, transformation and checksum. Review [NOTICE.md](NOTICE.md). Keep raw XML, local imports, account details, secrets and recorded journeys out of commits.
- Submit your original code under [MIT](LICENSE). Identify any third-party material and its license separately.

## 한국어

변경한 동작과 이유, 실행한 검사를 적어 주세요. 화면 문구는 한국어·영어·일본어를 함께 고칩니다. `node tests/pages-test.js vote`처럼 한 화면만 검사할 수 있습니다. 화면 변경은 도시·화면 크기·재생 시점을 함께 남기면 검토자가 같은 장면을 다시 볼 수 있습니다. 모델 변경은 가정과 결과를 문서화하고, 지도 변경은 출처와 재배포 권한을 확인합니다. 지도나 경로 모형을 바꿨다면 `node scripts/effects-data.js --write`로 `effects.json`을 다시 만듭니다. 원본 XML, 로컬 입력, 계정 정보와 개인 이동 기록은 커밋하지 않습니다.

---

작성 방식: **AI 보조 · 사람 검토 예정** · [AI 생성 콘텐츠 표시 정책 v1.0](https://github.com/mossland/Disclosure-and-Materials/blob/main/disclosures/2026/2026-09-16_ai-content-labelling-policy.md)

Authoring: **AI-assisted · human review pending** · [AI-Generated Content Labelling Policy v1.0](https://github.com/mossland/Disclosure-and-Materials/blob/main/disclosures/2026/2026-09-16_ai-content-labelling-policy.md)
