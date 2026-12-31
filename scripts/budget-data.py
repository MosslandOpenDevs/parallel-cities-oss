"""Rebuild three independent civic datasets, retaining no names or addresses.

Supply a cache directory outside the repository. --fetch downloads official
public records into missing files. The default mode compares with the pinned
extracts. --write is for intentional refreshes after inspecting changes.
"""
import argparse
import csv
import json
from collections import Counter, defaultdict
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
NY = "https://data.cityofnewyork.us/resource/wwhr-5ven.csv?%24limit=5000"
HEL = "https://omastadi.hel.fi/api/"
PAR = "https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/bp_projets_gagnants/exports/csv"
QUERY = """{ participatoryProcesses { slug components { id ... on Budgets {
  budgets(first:20) { nodes { id title { translation(locale:"en") }
    total_budget projects { id budgetAmount selected }
  } }
} } } }"""
NY_CATEGORIES = [
    "Education", "Parks & Recreation", "Housing", "Arts, Culture & Community Facilities",
    "Streets", "Transit", "Public Safety", "Youth", "Seniors", "Environment",
]
HEL_AREAS = ["All", "Southern", "Eastern", "Southeastern", "Central",
             "Northeastern", "Western", "Northern"]
PAR_THEMES = [
    "Cadre de vie", "Education et jeunesse", "Environnement", "Culture et patrimoine",
    "Solidarités", "Sport", "Mobilités", "Prévention et sécurité", "Propreté", "Santé",
    "Attractivité et emploi",
]
PAR_STATUS = ["FIN", "LIVRAISON", "TRAVAUX", "PROCEDURES", "ETUDES", "(non démarré)", "ABANDONNÉ"]


def fetch(target, url):
    if target.is_file():
        return
    target.parent.mkdir(parents=True, exist_ok=True)
    query = json.dumps({"query": QUERY}).encode() if url == HEL else None
    request = Request(url, data=query, headers={"Content-Type": "application/json"} if query else {})
    with urlopen(request, timeout=45) as response:
        data = response.read()
    target.write_bytes(data)


def newyork(file):
    districts = defaultdict(list)
    with file.open(encoding="utf-8-sig", newline="") as stream:
        for item in csv.DictReader(stream):
            if item["vote_year"] == "2017":
                districts[item["council_district"]].append(item)
    kept = []
    skipped = []
    for name, group in districts.items():
        if not name.isdigit() or len({r["project_number"] for r in group}) != len(group):
            skipped.append(name)
            continue
        if any(not (r["votes"] and r["cost"] and r["category"] and r["project_number"])
               for r in group):
            skipped.append(name)
            continue
        data = []
        for r in group:
            price, ticks = int(r["cost"]), int(r["votes"])
            assert price > 0 and ticks >= 0 and r["winner"] in ("0", "1")
            data.append([int(r["project_number"]), NY_CATEGORIES.index(r["category"]),
                         price, ticks, int(r["winner"])])
        assert len({r[0] for r in data}) == len(data)
        kept.append([int(name), sorted(data)])
    assert set(skipped) == {"23", "27", "29", "32", "44", "39 Expense"}
    assert len(kept) == 26 and sum(len(g) for _, g in kept) == 328
    return sorted(kept)


def helsinki(file):
    budgets = []
    processes = json.loads(file.read_text(encoding="utf-8"))["data"]["participatoryProcesses"]
    for proc in processes:
        version = proc["slug"]
        if version not in ("osbu-2019", "osbu-2020", "osbu-2023", "osbu-2025"):
            continue
        for component in proc["components"]:
            if "budgets" not in component:
                continue
            for item in component["budgets"]["nodes"]:
                label = item["title"]["translation"]
                area = "All" if label in ("Entire Helsinki", "All of Helsinki") else label.split()[0]
                projects = sorted([int(p["id"]), int(p["budgetAmount"]), int(p["selected"])]
                                  for p in item["projects"])
                assert all(p[1] > 0 and p[2] in (0, 1) for p in projects)
                assert len({p[0] for p in projects}) == len(projects)
                budgets.append([int(version[-4:]), HEL_AREAS.index(area), int(item["id"]),
                                int(item["total_budget"]), projects])
    assert len(budgets) == len({tuple(b[:2]) for b in budgets}) == 30
    assert sum(len(b[-1]) for b in budgets) == 2031
    return sorted(budgets)


def paris(file):
    groups = defaultdict(Counter)
    ids = set()
    with file.open(encoding="utf-8-sig", newline="") as stream:
        for item in csv.DictReader(stream, delimiter=";"):
            ident = item["identifiant_projet_gagnant"]
            assert ident and ident not in ids
            ids.add(ident)
            year = int(item["edition"])
            citywide = item["echelle_bp"] == "Budget Participatif Tout Paris"
            assert citywide or item["echelle_bp"] == "Budget participatif d’arrondissement"
            # Use the scope first. Citywide records can also have a 75004 address.
            scope = 0 if citywide else int(item["arrondissement_projet_gagnant"])
            status = PAR_STATUS.index(item["avancement_projet"])
            category = PAR_THEMES.index(item["thematique"])
            cost = int(item["budget_global_projet_gagnant"])
            assert cost > 0
            row = groups[year, scope, category, status]
            row["total"] += cost
            row["count"] += 1
    assert len(ids) == 1447
    return [[*key, counts["count"], counts["total"]] for key, counts in sorted(groups.items())]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--write", action="store_true")
    parser.add_argument("--fetch", action="store_true")
    args = parser.parse_args()
    sources = [
        ("ny", "ny-votes.csv", NY, "NYC Council via NYC Open Data (wwhr-5ven), 2017", newyork),
        ("hel", "helsinki-votes.json", HEL, "City of Helsinki, OmaStadi. Adapted database, ODbL 1.0", helsinki),
        ("paris", "parisdata", PAR, "Ville de Paris, bp_projets_gagnants. Adapted database, ODbL 1.0", paris),
    ]
    for nickname, filename, url, credit, convert in sources:
        target = ROOT / ("budget-" + nickname + ".js")
        file = args.cache / filename
        if args.fetch:
            fetch(file, url)
        rows = convert(file)
        content = "// " + credit + ". See BUDGET.md.\n// " + url + "\n"
        if "ODbL" in credit:
            content += "// https://opendatacommons.org/licenses/odbl/1-0/\n"
        content += "export default [\n"
        content += "".join("  " + json.dumps(r, separators=(",", ":")) + ",\n" for r in rows)
        content += "];\n"
        if args.write:
            target.write_text(content, encoding="utf-8")
        elif target.read_text(encoding="utf-8") != content:
            raise ValueError("Extract changed. Review the source and filters: " + target.name)
        print(target.name, len(rows), "groups")


if __name__ == "__main__":
    main()
