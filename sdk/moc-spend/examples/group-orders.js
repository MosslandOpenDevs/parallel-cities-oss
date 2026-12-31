import { tryBoth } from "./groups.js";
for (const robotFirst of [true, false]) {
  const { replies, groups, held, available } = await tryBoth(robotFirst);
  console.log(JSON.stringify({ robotFirst, replies, groups, held, available }));
}
