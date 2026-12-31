// Rebuild the small, local February 2024 E1a extract. See OBSERVATORY.md.
// This tool reads ZIP members as streams. It never extracts a supplied path.
import assert from "node:assert/strict";
import { readFile, writeFile, mkdir, stat } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
const [dir, out, source] = process.argv.slice(2);
if (!dir || !out || !source || source.startsWith("-"))
  throw Error(
    "Provide data-cache, output and hyparquet directory. Add --fetch to request missing files.",
  );
const { parquetReadObjects } = await import(
  pathToFileURL(createRequire(resolve(source, "read.cjs")).resolve("hyparquet"))
    .href
);
const root = fileURLToPath(new URL(".", import.meta.url));
const choices = JSON.parse(
  await readFile(join(root, "observatory-areas.json")),
);
const endpoint =
  "https://eeadmz1-downloads-api-appservice.azurewebsites.net/ParquetFile/dynamic";
const start = "2024-02-01T00:00:00Z",
  end = "2024-03-01T00:00:00Z";
const length = 29 * 24,
  hour = 3600000;
const hash = (b) => createHash("sha256").update(b).digest("hex");
const json = JSON.stringify;
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const sites = {},
  areas = {},
  audit = [];
const valid = (x) => x === "1" || x === "2" || x === "3";
assert.equal(choices.length, 30);
await mkdir(dir, { recursive: true });
await mkdir(out, { recursive: true });
for (const city of choices) {
  const { id, area, code } = city;
  assert(
    /^[a-z]+$/.test(id) &&
      !sites[id] &&
      typeof area === "string" &&
      area.length > 0 &&
      /^[A-Z]{2}$/.test(code),
  );
  const file = resolve(dir, id + ".zip");
  const param = {
    countries: [code],
    cities: [area],
    pollutants: ["NO2"],
    dataset: 2,
    source: "API",
    method: "dynamic",
    dateTimeStart: start,
    dateTimeEnd: end,
    aggregationType: "hour",
    compress: true,
  };
  try {
    const s = await stat(file);
    assert(s.isFile() && s.size < 520001);
  } catch (e) {
    if (e.code !== "ENOENT" || !process.argv.includes("--fetch")) throw e;
    await wait(1200);
    const result = execFileSync(
      "curl",
      [
        "-fsS",
        "--max-time",
        "55",
        "--max-filesize",
        "520000",
        "--connect-timeout",
        "12",
        "-H",
        "Content-Type: application/json",
        "-d",
        json(param),
        endpoint,
      ],
      { maxBuffer: 525000 },
    );
    assert.equal(result.subarray(0, 2).toString(), "PK");
    await writeFile(file, result, { flag: "wx" });
  }
  const streams = [];
  const names = execFileSync("unzip", ["-Z1", file], {
    encoding: "utf8",
    maxBuffer: 65536,
  })
    .trim()
    .split(/\r?\n/)
    .sort(compare);
  assert.equal(new Set(names).size, names.length);
  assert(names.length > 1 && names.length < 80);
  for (const name of names) {
    assert(/^E1a\/[a-zA-Z0-9_.-]+\.parquet$/.test(name));
    const raw = execFileSync("unzip", ["-p", file, name], {
      maxBuffer: 270000,
    });
    const data = await parquetReadObjects({
      file: Uint8Array.from(raw).buffer,
    });
    const point = data[0]?.Samplingpoint;
    const flags = Array(length).fill("-"),
      values = Array(length).fill(null);
    for (const row of data) {
      assert(
        typeof point === "string" &&
          point.startsWith(code + "/") &&
          point === row.Samplingpoint,
      );
      assert.equal(row.Pollutant, 8);
      assert.equal(row.Unit, "ug.m-3");
      assert.equal(row.AggType, "hour");
      assert.equal(row.End - row.Start, hour);
      const n = (row.Start - Date.parse(start)) / hour;
      assert(Number.isInteger(n) && n >= 0 && n < length);
      assert.equal(flags[n], "-", "Conflicting slot in " + id);
      const tag =
        row.Verification !== 1
          ? "?"
          : row.Validity === -99
            ? "M"
            : row.Validity === -1
              ? "X"
              : String(row.Validity);
      assert(
        ["?", "M", "X", "1", "2", "3"].includes(tag),
        "Check the provider's latest code definitions",
      );
      flags[n] = tag;
      if (valid(tag)) {
        assert(Number.isFinite(row.Value));
        // Keep negative values as supplied. Zero, below limit and missing differ.
        values[n] = row.Value;
      }
    }
    const count = flags.filter(valid).length;
    const record = {
      point: point ?? null,
      file: name,
      rows: data.length,
      valid: count,
      sha256: hash(raw),
      series: hash(json([point, flags.join(""), values])),
    };
    streams.push({ record, point, count, flags: flags.join(""), values });
  }
  const live = streams
    .filter((s) => s.count >= length / 2)
    .sort((a, b) => compare(a.point, b.point));
  assert(live.length >= 2, "Not enough qualifying series for " + id);
  assert.equal(new Set(live.map((v) => v.point)).size, live.length);
  const selected = live.slice(0, 3);
  sites[id] = selected.map(({ point, flags, values }) => ({
    point,
    flags,
    values,
  }));
  areas[id] = city;
  audit.push({
    id,
    param,
    inputs: streams.map((s) => s.record),
    selected: selected.map((v) => v.point),
  });
}
const file = async (name, body) => writeFile(join(out, name), body + "\n");
const body = (o) =>
  "{\n" +
  Object.entries(o)
    .map(([k, v]) => "  " + json(k) + ": " + json(v))
    .join(",\n") +
  "\n}";
await file(
  "observatory-data.js",
  "// European Environment Agency, E1a. Adapted under CC BY 4.0. See OBSERVATORY.md.\nexport const channels = " +
    body(sites) +
    ";",
);
await file(
  "observatory-cities.js",
  "// Reference points from Natural Earth, 1:10m populated places. City names use the EEA city filter.\nexport const locations = " +
    body(areas) +
    ";",
);
await file(
  "observatory-inputs.json",
  json({ endpoint, start, end, hours: length, audit }, null, 2),
);
console.log(
  choices.length,
  "areas",
  audit.reduce((n, s) => n + s.inputs.length, 0),
  "inputs",
  Object.values(sites).flat().length,
  "selected",
);
