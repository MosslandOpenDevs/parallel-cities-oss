import { createBook, hashData, verify } from "../index.js";
import { packet, ai, asset, quoteAi, policy } from "./policy.js";

// The approved packet is known to the catalog. Hash what the buyer actually got.
const manifest = await policy();
const book = createBook(manifest);
book.submit(quoteAi);
const reply = await hashData(packet);
const checked = book.submit({
  ...ai,
  id: "received",
  type: "deliver",
  at: 2,
  digest: reply,
});
if (checked.code === "verified") {
  const confirmation = {
    ...ai,
    ...asset,
    id: "payment",
    type: "confirm",
    at: 3,
    transaction: "example-01",
    amount: "0.300",
  };
  book.submit(confirmation);
  book.submit(confirmation);
}
const log = book.exportLog();
if (!verify(manifest, log).ok) throw Error("Mismatched receipt");
console.log(
  process.argv.includes("--log")
    ? log
    : process.argv.includes("--policy")
      ? JSON.stringify(manifest)
      : JSON.stringify(book.snapshot(), null, 2),
);
