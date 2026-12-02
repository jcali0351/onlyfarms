"""Fuel for the farm from the U.S. Energy Information Administration's API v2 (public domain): the weekly on-highway diesel
price in the U.S. and each of its five regions (PADDs), and the propane prices of the heating-season survey (October to March),
the fuel that dries grain and heats barns.
The key is read from the environment, never from a file:   EIA_KEY=... python tools/eia_pull.py
-> data/eia/fuel.json  {"updated", "diesel": {area name: [[week, $/gal], ...]}, "propane": {series name: [[week, $/gal], ...]}}"""
import json, os, sys, time, urllib.parse, urllib.request
KEY = os.environ.get("EIA_KEY") or sys.exit("set EIA_KEY (an EIA API key) in the environment")
def get(path, q):
    url = "https://api.eia.gov/v2/" + path + "?" + urllib.parse.urlencode(dict(q, api_key=KEY), doseq=True)
    for i in range(6):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "OnlyFarmsBuilder/1.0"}), timeout=90))["response"]
        except Exception as e: print("retry", str(e)[:80].replace(KEY, "…"), flush=True); time.sleep(4 * (i + 1))
    raise SystemExit("gave up on " + path)
def rows(path, facets, start):
    out, off = [], 0
    while True:
        r = get(path, {"frequency": "weekly", "data[0]": "value", "start": start, "sort[0][column]": "period", "sort[0][direction]": "asc", "offset": off, "length": 5000,
                       **{f"facets[{k}][]": v for k, v in facets.items()}})
        out += r.get("data") or []
        off += 5000
        if off >= int(r.get("total") or 0): return out
AREAS = {"NUS": "United States", "R10": "East Coast", "R20": "Midwest", "R30": "Gulf Coast", "R40": "Rocky Mountain", "R50": "West Coast"}
out = {"updated": time.strftime("%Y-%m-%d"), "diesel": {}, "propane": {}}
for r in rows("petroleum/pri/gnd/data/", {"product": ["EPD2D"], "duoarea": list(AREAS)}, "2016-01-01"):
    if r.get("value") is None: continue
    out["diesel"].setdefault(AREAS[r["duoarea"]], []).append([r["period"], round(float(r["value"]), 3)])
print("diesel:", {k: (len(v), v[-1]) for k, v in out["diesel"].items()}, flush=True)
for r in rows("petroleum/pri/wfr/data/", {"product": ["EPLLPA"], "duoarea": ["NUS"]}, "2016-01-01"):
    if r.get("value") is None: continue
    out["propane"].setdefault(r["series-description"], []).append([r["period"], round(float(r["value"]), 3)])
print("propane:", {k: (len(v), v[-1]) for k, v in out["propane"].items()}, flush=True)
os.makedirs("data/eia", exist_ok=True)
json.dump(out, open("data/eia/fuel.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(round(os.path.getsize("data/eia/fuel.json") / 1024), "KB")
