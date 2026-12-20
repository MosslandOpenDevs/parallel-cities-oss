function check(ok) {
  if (!ok) throw Error("Invalid scenario or election");
}
export function vote(city, rule) {
  const count = (keys) =>
    Object.fromEntries(
      [...keys].map((k) => [
        k,
        city.residents.filter(
          ([p]) => [...p].find((x) => keys.includes(x)) === k,
        ).length,
      ]),
    );
  const rank = (r) =>
    Object.keys(r).sort((a, b) => r[b] - r[a] || a.localeCompare(b));
  const rounds = [count("ABC")],
    top = rank(rounds[0]);
  if (rule === "runoff" && rounds[0][top[0]] <= city.residents.length / 2)
    rounds.push(count(top.slice(0, 2)));
  return { rule, winner: rank(rounds.at(-1))[0], rounds };
}
export function simulate(c, election) {
  const { winner: w, rounds, rule } = election;
  const { sites, cost, budget, roads: r, residents, shops } = c;
  const pos = (n) => Number.isInteger(n) && n >= 1 && n <= 9;
  check(
    typeof rule === "string" &&
      /^[\w-]{1,20}$/.test(rule) &&
      ["A", "B", "C"].includes(w) &&
      Array.isArray(rounds) &&
      (rule === "scenario" ? rounds.length === 0 : rounds.length > 0) &&
      rounds.every(
        (row) =>
          Object.keys(row).length &&
          Object.entries(row).every(
            ([k, v]) =>
              ["A", "B", "C"].includes(k) && Number.isSafeInteger(v) && v >= 0,
          ),
      ) &&
      (rule === "scenario" || Object.hasOwn(rounds.at(-1), w)),
  );
  check(
    Number.isSafeInteger(c.seed) &&
      r.existing === 0 &&
      [budget, r.north, r.south, r.cross].every(
        (x) => Number.isFinite(x) && x > 0,
      ) &&
      new Set("ABC".split("").map((k) => sites[k])).size === 3 &&
      [..."ABC"].every(
        (k) => pos(sites[k]) && Number.isFinite(cost[k]) && cost[k] >= 0,
      ) &&
      cost[w] <= budget &&
      shops.every(pos) &&
      residents.length,
  );
  const districts = { N: { count: 0, saved: 0 }, S: { count: 0, saved: 0 } };
  const trips = residents.map(([prefs, bank, home, work], i) => {
    check(
      typeof prefs === "string" &&
        [...prefs].sort().join("") === "ABC" &&
        ["N", "S"].includes(bank) &&
        pos(home) &&
        shops.includes(work),
    );
    const north = bank === "N" ? home : work,
      south = bank === "S" ? home : work;
    const time = (x) =>
      Math.abs(north - x) * r.north + Math.abs(south - x) * r.south + r.cross;
    const baseline = time(0),
      via = time(sites[w]) < baseline ? sites[w] : 0,
      minutes = time(via);
    districts[bank].count++;
    districts[bank].saved += baseline - minutes;
    return { id: i + 1, bank, home, work, via, minutes, baseline };
  });
  return {
    election,
    spent: cost[w],
    balance: budget - cost[w],
    trips,
    districts,
  };
}

export function compare([left, right]) {
  const rows = left.trips.map((trip, i) => {
    const other = right.trips[i];
    return {
      id: trip.id,
      bank: trip.bank,
      left: trip.minutes,
      right: other.minutes,
      delta: +(other.minutes - trip.minutes).toFixed(8),
    };
  });
  const delta = rows.reduce((sum, r) => sum + r.delta, 0);
  return {
    rows,
    delta: +delta.toFixed(8),
    average: +(delta / rows.length).toFixed(2),
    faster: rows.filter((r) => r.delta < 0).length,
    slower: rows.filter((r) => r.delta > 0).length,
    unchanged: rows.filter((r) => !r.delta).length,
    extraCost: +(right.spent - left.spent).toFixed(8),
  };
}
