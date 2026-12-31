import { grouped } from "../examples/groups.js";
import { openBook } from "../sqlite.js";
import {
  policy,
  quoteAi,
  quoteRobot,
  ai,
  asset,
  packet,
} from "../examples/policy.js";
import { hashData } from "../index.js";
const [file, action, cap] = process.argv.slice(2);
const book = openBook(
  file,
  cap === "group" ? await grouped() : await policy(cap),
);
const actions = {
  quoteAi,
  quoteRobot,
  confirm: {
    ...ai,
    ...asset,
    type: "confirm",
    id: "commit",
    transaction: "tx",
    at: 10,
    amount: "0.300",
  },
  deliver: {
    ...ai,
    id: "body",
    type: "deliver",
    at: 7,
    digest: await hashData(packet),
  },
};
process.once("message", () => {
  const result = book.submit(actions[action]);
  book.close();
  process.send(result, () => process.disconnect());
});
process.send("ready");
