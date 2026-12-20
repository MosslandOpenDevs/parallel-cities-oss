import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";

const docs = ["SEOUL.md","ATLAS.md"].map(f => readFileSync(f,"utf8")).join("\n");
for (const city of ["seoul","london","tokyo","paris","dubai","newyork","land"]) {
  const file = city+".json";
  const data = readFileSync(file);
  const hash = createHash("sha256").update(data).digest("hex");
  assert(docs.includes(hash),file+" digest differs from the documented snapshots");
  if (city !== "land") {
    const map = JSON.parse(data);
    assert.match(map.attribution,/OpenStreetMap/);
    assert.match(map.attribution,/ODbL/);
    assert.equal(map.buildings.every(b => b.length === 4 && b[3].every(Number.isFinite)),true);
  }
}
console.log("Seven snapshot digests and six city credits passed");
