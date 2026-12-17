"""Refresh the offline picker from Statistics Canada's NAICS Canada 2022 v1.0."""
import csv
import io
import json
from pathlib import Path
from urllib.request import urlopen

api = "https://open.canada.ca/data/api/3/action/package_show?id=980d598c-73c9-4003-b6e1-78a9a3081b6c"
with urlopen(api, timeout=30) as response:
    resources = json.load(response)["result"]["resources"]
url = next(r["url"] for r in resources if r["url"].endswith("/naics-scian-2022-structure-v1-eng.csv"))
# The catalogue still uses the retired /eng/ path.
url = url.replace("www.statcan.gc.ca/eng/", "www.statcan.gc.ca/en/")
with urlopen(url, timeout=30) as response:
    rows = list(csv.DictReader(io.TextIOWrapper(response, encoding="utf-8-sig", newline="")))

# Keep the three picker levels. Resolve the two intermediate levels via official parents.
parents = {row["Code"]: row["Parent"] for row in rows}
sectors = {}
subsectors = {}
industries = {}
for row in rows:
    code, parent, title = row["Code"], row["Parent"], row["Class title"].strip()
    if row["Level"] == "1":
        sectors[code] = {"name": title, "children": []}
    elif row["Level"] == "2":
        subsectors[code] = {"name": title, "children": []}
        sectors[parent]["children"].append(subsectors[code])
    elif row["Level"] == "5":
        industries[code] = f"{title} ({code})"
        subsectors[parents[parents[parent]]]["children"].append(industries[code])

counts = len(sectors), len(subsectors), len(industries)
if counts != (20, 99, 923) or len(parents) != len(rows):
    raise ValueError(f"Unexpected NAICS 2022 structure: {counts}")
target = Path(__file__).resolve().parents[1] / "src/flow/naics.json"
target.write_text(json.dumps(list(sectors.values()), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("Sectors, subsectors, Canadian industries:", counts)
