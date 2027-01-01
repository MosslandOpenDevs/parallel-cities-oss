export const sampleVote = () => ({
  schema: "mossland.decisions.v1",
  kind: "ballots",
  rows: [
    ["G1", 12, 5],
    ["G2", 1, 3],
    ["G3", 2, 4],
  ],
});
const keys = ["schema", "kind", "rows"];
export function readVote(bytes) {
  if (!bytes.byteLength || bytes.byteLength > 65536) throw Error("File size");
  const raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const ballot = JSON.parse(raw);
  const tokens = raw.replace(/"(?:[^"\\]|\\.)*"/g, "");
  if (
    tokens.split(":").length !== keys.length + 1 ||
    /[.eE]/.test(tokens) ||
    Object.keys(ballot).length !== keys.length ||
    !keys.every((k) => Object.hasOwn(ballot, k)) ||
    ballot.schema !== "mossland.decisions.v1" ||
    ballot.kind !== "ballots" ||
    !Array.isArray(ballot.rows) ||
    ballot.rows.length > 100 ||
    ballot.rows.length < 1 ||
    !ballot.rows.every(
      (r, i) =>
        Array.isArray(r) &&
        r.length === 3 &&
        r[0] === "G" + (i + 1) &&
        r
          .slice(1)
          .every((n) => Number.isSafeInteger(n) && n >= 0 && n <= 5_000_000),
    )
  )
    throw Error("Ballot mismatch");
  return ballot;
}
export function voteResult(ballot) {
  const totals = [0, 0],
    wins = [0, 0];
  const leader = ([a, b]) => (a === b ? null : a > b ? 0 : 1);
  for (const [, a, b] of ballot.rows) {
    totals[0] += a;
    totals[1] += b;
    if (a !== b) wins[a > b ? 0 : 1]++;
  }
  return { totals, wins, choices: [leader(totals), leader(wins)] };
}
