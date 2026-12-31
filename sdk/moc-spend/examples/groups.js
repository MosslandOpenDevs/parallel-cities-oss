import { policy, quoteRobot, quoteAi } from "./policy.js";
import { createBook, definePolicy } from "../index.js";

// Both jobs would fit in the policy. The owner assigned them a smaller
// shared budget. Each child can request its whole allowance individually.
export async function grouped(limit = "1.200") {
  return definePolicy({
    ...(await policy("1.500")),
    groups: [
      { id: "today", parent: null, limit, jobs: [] },
      {
        id: "delivery",
        parent: "today",
        limit: "1.200",
        jobs: ["delivery-01"],
      },
      { id: "planning", parent: "today", limit: "0.300", jobs: ["day"] },
    ],
  });
}

export async function tryBoth(robotFirst = true) {
  const book = createBook(await grouped());
  const orders = robotFirst ? [quoteRobot, quoteAi] : [quoteAi, quoteRobot];
  const replies = orders.map((order) => book.submit(order).code);
  return { replies, ...book.snapshot() };
}
