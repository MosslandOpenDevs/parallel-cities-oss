import { readFileSync } from "node:fs";
import { simulate } from "./model.js";
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const [, , city = "city.json", result = "plurality.json"] = process.argv;
console.log(JSON.stringify(simulate(read(city), read(result)), null, 2));
