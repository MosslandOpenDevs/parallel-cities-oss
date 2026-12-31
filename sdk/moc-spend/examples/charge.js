import { createBook, parseMoc, formatMoc, readRecord } from "../index.js";
import { robot, asset, quoteRobot, policy, meter } from "./policy.js";
import { readFileSync, statSync } from "node:fs";

const [input] = process.argv.slice(2);
const manifest = await policy();
const book = createBook(manifest);
book.submit(quoteRobot);
let record = meter(120);
if (input && input !== "--log") {
  const info = statSync(input);
  if (!info.isFile() || info.size > 32768)
    throw Error("Expected a meter file up to 32 KiB");
  record = readRecord(
    new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(input)),
  );
}
const receipt = book.submit({
  ...robot,
  type: "meter",
  id: "evidence",
  at: 1800,
  record,
});
if (receipt.code === "verified") {
  const amount = formatMoc(
    parseMoc(quoteRobot.unitPrice) * BigInt(record.claimedWh),
  );
  book.submit({
    ...robot,
    ...asset,
    type: "confirm",
    id: "dock-payment",
    at: 1801,
    amount,
    transaction: "dock-tx",
  });
}
console.log(
  process.argv.includes("--log")
    ? book.exportLog()
    : JSON.stringify({ check: receipt.code, ...book.snapshot() }, null, 2),
);
