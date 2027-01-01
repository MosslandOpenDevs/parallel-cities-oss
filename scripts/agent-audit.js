// No dependencies or external service. Input is a small local JSON receipt.
import { readFile, stat } from "node:fs/promises";
import { defaults, holdout, receipt, verify, replay } from "../agent-model.js";
import { recount } from "../agent-recount.js";
import { poolReplay, initialPool, verifyPool } from "../agent-pool.js";
import { evaluate } from "../agent-coverage.js";

async function readRecord(file) {
  const source = await stat(file);
  if (!source.isFile() || source.size > 131072)
    throw Error("Expected a regular JSON file, at most 128 KiB");
  const check = verify(await readFile(file, "utf8"));
  if (!check.ok) {
    const item =
      check.index >= 0
        ? " at week " + (check.index + 1)
        : check.event >= 0
          ? " at event " + (check.event + 1)
          : "";
    throw Error("Record rejected (" + check.code + ")" + item);
  }
  return check.policy;
}
function summary(policy) {
  const r = replay(policy);
  const checked = recount(policy, r);
  const filtered = evaluate(policy, { omit: 40 });
  const failure = checked
    .flatMap((item, i) =>
      item.wrong && r.day[i].ok && item.cost > 0
        ? [
            {
              date: r.day[i].d,
              fee: item.cost,
              unrealisedCards: item.shortfall,
              change: r.day[i].swing,
            },
          ]
        : [],
    )
    .sort((a, b) => b.unrealisedCards - a.unrealisedCards);
  return {
    policy,
    datesChecked: checked.length,
    charged: r.charged,
    reserved: r.held,
    available: r.available,
    freeScore: r.withNoCall,
    agentScore: r.net,
    netChange: r.delta,
    changedSite: r.changed,
    accepted: r.seen,
    missesAfterBuying: failure,
    comparisonIgnoringInjectedFaults: holdout(policy).results,
    reportingExample: {
      omitted: filtered.a.missing,
      reportedRank: filtered.visible,
      registeredRank: filtered.verified,
    },
  };
}
const [action, arg, extra] = process.argv.slice(2);
try {
  if (extra !== undefined) throw Error("Too many arguments");
  let value;
  if (action === "pool" && !arg) value = poolReplay(initialPool);
  else if (action === "verify-pool" && arg) {
    const src = await stat(arg);
    if (!src.isFile() || src.size > 16384) throw Error("Invalid shared log");
    const record = verifyPool(await readFile(arg, "utf8"));
    if (!record) throw Error("Invalid shared log");
    value = record.summary;
  } else if (action === "sample" && (!arg || ["2024", "2025"].includes(arg)))
    value = receipt({ ...defaults, year: arg ? Number(arg) : 2025 });
  else if (action === "verify" && arg) value = summary(await readRecord(arg));
  else if (action === "replay" && !arg)
    value = [2024, 2025].map((year) => summary({ ...defaults, year }));
  else
    throw Error(
      "Use sample [2024|2025], verify <receipt.json> replay, pool, or verify-pool <file>",
    );
  console.log(JSON.stringify(value, null, 2));
} catch (e) {
  console.error(e.code ? "Cannot read the receipt" : e.message);
  process.exitCode = 1;
}
