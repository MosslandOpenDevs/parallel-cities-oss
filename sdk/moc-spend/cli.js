#!/usr/bin/env node
import { maxLogBytes, readRecord, verify } from "./index.js";
import { readFileSync, statSync } from "node:fs";

function read(file) {
  const info = statSync(file);
  if (!info.isFile() || info.size > maxLogBytes) throw Error("size");
  return new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(file));
}
const [policy, record, ...extras] = process.argv.slice(2);
if (!record || extras.length) {
  console.error("Usage: moc-replay <trusted-policy.json> <receipt.json>");
  process.exitCode = 2;
} else {
  let result;
  try {
    result = verify(readRecord(read(policy)), read(record));
  } catch {
    result = { ok: false, reason: "invalid_files" };
  }
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}
