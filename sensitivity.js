import { simulate } from "./model.js";
export function sweep(city) {
  const shops = [...new Set(city.shops)].sort((a, b) => a - b);
  const keys = [..."ABC"].filter((k) => city.cost[k] <= city.budget);
  return Array.from({ length: shops.length * 2 - 1 }, (_, j) => {
    const offset = j - shops.length + 1;
    const input = {
      ...city,
      residents: city.residents.map(([rank, bank, home, work]) => [
        rank,
        bank,
        home,
        shops[
          Math.min(shops.length - 1, Math.max(0, shops.indexOf(work) + offset))
        ],
      ]),
    };
    const outcomes = Object.fromEntries(
      keys.map((winner) => {
        const r = simulate(input, { rule: "scenario", winner, rounds: [] });
        return [
          winner,
          {
            ...r,
            saved: +(r.districts.N.saved + r.districts.S.saved).toFixed(8),
          },
        ];
      }),
    );
    const best = Math.max(...keys.map((k) => outcomes[k].saved));
    return {
      offset,
      input,
      outcomes,
      leaders: keys.filter((k) => outcomes[k].saved === best),
    };
  });
}
