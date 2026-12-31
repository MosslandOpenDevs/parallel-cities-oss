import { definePolicy, hashData } from "../index.js";
export const packet = '{"date":"2025-11-22","stadium":true,"arena":true}';
export const meter = (end = 300) => ({
  format: "mossland/charge-meter@1",
  station: "dock-07",
  job: "delivery-01",
  samples: Array.from({ length: end / 60 + 1 }, (_, i) => [i * 360, i * 60]),
  claimedWh: end,
  closed: true,
});
export const asset = { currency: "MOC", network: "simulation" };
export async function policy(budget = "1.500") {
  return definePolicy({
    id: "small-business",
    start: 0,
    end: 2400,
    budget,
    jobs: [
      {
        id: "day",
        buyer: "planning-ai",
        seller: "events-ai",
        item: "calendar",
        limit: "0.300",
        priceCeiling: "0.300",
        evidence: {
          kind: "data",
          digest: await hashData(packet),
          validFrom: 0,
          validUntil: 90,
        },
      },
      {
        id: "delivery-01",
        buyer: "robot",
        seller: "dock-07",
        item: "power",
        limit: "1.200",
        priceCeiling: "0.004",
        evidence: { kind: "meter", maxWh: 300, maxWatts: 600, maxGap: 360 },
      },
    ],
  });
}
export const ai = { job: "day", order: "order-a", seller: "events-ai" };
export const robot = {
  job: "delivery-01",
  order: "order-r",
  seller: "dock-07",
};
export const quoteAi = {
  type: "reserve",
  id: "q-a",
  ...ai,
  ...asset,
  buyer: "planning-ai",
  item: "calendar",
  units: 1,
  unitPrice: "0.300",
  at: 0,
  expiresAt: 110,
};
export const quoteRobot = {
  type: "reserve",
  id: "q-r",
  ...robot,
  ...asset,
  buyer: "robot",
  item: "power",
  units: 300,
  unitPrice: "0.004",
  at: 0,
  expiresAt: 2100,
};
