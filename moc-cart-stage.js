import { streetScene } from "./guide-stage.js";

// The two counters are not adjacent in Melbourne. The paired models keep
// both alternatives in one camera. Only one kiosk opens after the decision.
export function cartScene(id, kit) {
  const { live, group, box, ball, post, rod } = kit;
  const walkers = streetScene("melbourne", kit);
  const ink = 0x193348,
    mint = 0x03ae8f,
    ice = 0xf9fffd,
    plum = 0x6b53c6,
    gold = 0xf3ae3c;
  // A small pontoon separates the two agents from crossing pedestrians.
  box(live, 1.26, 0.093, 2.025, 1.46, 0.19, 1.02, 0x99664a, true);
  for (let i = 0; i < 5; i++)
    box(live, 1.26, 0.19, 1.629 + 0.194 * i, 1.44, 0.063, 0.17, 0xe7b778, true);
  for (const x of [0.59, 1.93]) post(live, x, 0.14, 2.48, 0.049, 0.4, ink);
  const actors = [];
  for (let i = 0; i < 2; i++) {
    const bot = group(live, i ? 1.24 : -1.24, 0.057, 2.02);
    const paint = i ? plum : mint;
    box(bot, 0, 0.32, 0, 0.64, 0.55, 0.48, paint, true);
    box(bot, 0, 0.82, 0, 0.84, 0.61, 0.64, ice, true);
    box(bot, 0, 0.82, 0.32, 0.756, 0.48, 0.05, ink, true);
    for (const k of [-1, 1]) {
      ball(bot, k * 0.143, 0.867, 0.358, 0.05, 0.068, 0.03, ice);
      box(bot, k * 0.368, 0.33, 0, 0.109, 0.228, 0.303, ice, true);
      post(bot, k * 0.199, 0.107, 0, 0.13, 0.308, ink).rotation.x = Math.PI / 2;
    }
    box(bot, 0, 0.7, 0.353, 0.104, 0.025, 0.024, mint);
    post(bot, 0.208, 1.186, -0.006, 0.016, 0.154, ink);
    ball(bot, 0.208, 1.277, -0.006, 0.06, 0.06, 0.06, paint);
    bot.rotation.y = i ? -0.244 : 0.244;
    actors.push(bot);
  }
  const parcel = group(live);
  box(parcel, 0, 0, 0, 0.5, 0.382, 0.114, ice, true);
  for (let k = 0; k < 3; k++) {
    const h = [0.128, 0.209, 0.144][k];
    box(
      parcel,
      -0.129 + k * 0.131,
      -0.106 + h / 2,
      0.067,
      0.08,
      h,
      0.023,
      plum,
    );
  }
  const coin = group(live);
  post(coin, 0, 0, 0, 0.25, 0.078, gold, 1, 32).rotation.x = Math.PI / 2;
  for (let i = 0; i < 2; i++) {
    const x = i ? 0.105 : -0.105;
    box(coin, x, 0, 0.043, 0.043, 0.213, 0.021, ice);
    rod(coin, [x, 0.096, 0.045], [0, -0.03, 0.045], 0.024, ice);
  }
  const pointer = group(live);
  post(pointer, 0, 0, 0, 0.148, 0.26, mint, 0.01, 18).rotation.x = Math.PI;
  ball(pointer, 0, 0.189, 0, 0.153, 0.153, 0.153, mint);
  ball(pointer, 0, 0.194, 0.116, 0.063, 0.067, 0.061, ice);
  return (f, t) => {
    walkers(f, t);
    const phase = (t * 0.672) % 1;
    const x = Math.sin(Math.PI * (phase - 0.5)) * 0.784;
    const y = 1.039 + 0.35 * Math.sin(phase * Math.PI);
    for (const [i, a] of actors.entries())
      a.position.y = (i ? 0.225 : 0.06) + 0.023 * Math.sin(t * 3 + i);
    parcel.visible = f.step === 2;
    coin.visible = f.step === 3 && f.paid;
    parcel.position.set(-x, y, 2.12);
    coin.position.set(x, y, 2.13);
    coin.rotation.y = 0.44 * Math.sin(t * 5);
    pointer.visible = f.step >= 3;
    pointer.position.set(
      f.selected ? 2.71 : -2.57,
      2.5 + 0.075 * Math.sin(t * 3),
      -0.5,
    );
  };
}
