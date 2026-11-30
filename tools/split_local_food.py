"""Splits data/sources/usda-local-food.json (the USDA Local Food Directories, processed in the browser by
tools/usda_local_food.js) into one file per state for the site's Local food directory:
    data/localfood/<ST>.json   the listings of one state, A to Z
    data/localfood/index.json  counts per state and directory, the source and the date it was fetched
The CMS builder uploads these into the template, so the published site serves them at localfood/<ST>.json."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
src = json.loads((ROOT / "data/sources/usda-local-food.json").read_text(encoding="utf-8"))
out = ROOT / "data/localfood"; out.mkdir(parents=True, exist_ok=True)
for old in out.glob("*.json"): old.unlink()
import re
def key(r):
    norm = lambda v: re.sub(r"[^a-z0-9]", "", (v or "").lower())
    return (r["d"], norm(r["n"]), norm(r.get("a")), norm(r.get("c")))
dropped = 0
for st, rows in list(src["states"].items()):
    best = {}
    for r in rows:
        k = key(r)
        if k not in best or (r.get("u") or "") > (best[k].get("u") or ""): best[k] = r
    dropped += len(rows) - len(best)
    src["states"][st] = sorted(best.values(), key=lambda r: r["n"].lower())
    c = {}
    for r in src["states"][st]: c[r["d"]] = c.get(r["d"], 0) + 1
    src["counts"][st] = c
print("duplicates dropped:", dropped)
for st, rows in sorted(src["states"].items()):
    (out / f"{st}.json").write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
index = {"source": "USDA Agricultural Marketing Service, Local Food Directories (usdalocalfoodportal.com)", "fetched": src["fetched"],
         "total": sum(len(v) for v in src["states"].values()), "counts": src["counts"]}
(out / "index.json").write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(index["total"], "listings in", len(src["states"]), "states and territories")
