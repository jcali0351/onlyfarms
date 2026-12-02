"""The long view: every year USDA NASS has on record for the 60 crops of the Crops collection (acres harvested, yield,
production and price received, national level, annual), from the Quick Stats API (public domain). Some series reach back
to 1866. The key is read from the NASS_KEY environment variable (or the Windows user environment); it is never written
to any file.  -> data/stats/history.json   python tools/nass_history.py"""
import json, os, re, sys, time, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(__file__))
from crops import CROPS, series

KEY = os.environ.get("NASS_KEY")
if not KEY and os.name == "nt":
    import winreg
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as k: KEY = winreg.QueryValueEx(k, "NASS_KEY")[0]
if not KEY: sys.exit("set NASS_KEY")
UA = {"User-Agent": "OnlyFarmsBuilder/1.0 (https://onlyfarms.tenshisystems.com)"}

def qs(**q):
    url = "https://quickstats.nass.usda.gov/api/api_GET/?" + urllib.parse.urlencode({"key": KEY, "format": "JSON", **q})
    for i in range(6):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120)).get("data", [])
        except urllib.error.HTTPError as e:
            if e.code == 400: return []          # "no data" comes back as 400
            time.sleep(5 * (i + 1))
        except Exception: time.sleep(5 * (i + 1))
    return []

def num(v):
    v = v.replace(",", "").strip()
    return float(v) if re.fullmatch(r"-?\d+(\.\d+)?", v) else None

out = {}
for wt, name, group, base, pbase, _ in CROPS:
    rows = {}
    for b in dict.fromkeys([base, pbase or base]):
        commodity = b.split(",")[0]
        for cat in ("AREA HARVESTED", "AREA BEARING", "YIELD", "PRODUCTION", "PRICE RECEIVED"):
            # prices are mostly kept by marketing year (back to 1866); the calendar-year series only starts in 1996
            per = {} if cat == "PRICE RECEIVED" else {"reference_period_desc": "YEAR"}
            got = qs(source_desc="SURVEY", agg_level_desc="NATIONAL", freq_desc="ANNUAL", domain_desc="TOTAL",
                     commodity_desc=commodity, statisticcat_desc=cat, **per)
            for r in sorted(got, key=lambda r: r["reference_period_desc"] == "MARKETING YEAR"):
                v = num(r["Value"])
                if v is not None and r["reference_period_desc"] in ("YEAR", "MARKETING YEAR"): rows.setdefault(r["short_desc"], {})[r["year"]] = v
            time.sleep(0.4)
    keys = set(rows)
    pick = {"acres": series(keys, base, [r" - ACRES HARVESTED", r" - ACRES BEARING"]),
            "yield": series(keys, base, [r" - YIELD, MEASURED IN [A-Z0-9 ]+ / ACRE", r", UTILIZED - YIELD, MEASURED IN [A-Z0-9 ]+ / ACRE"]),
            "production": series(keys, base, [r" - PRODUCTION, MEASURED IN (BU|CWT|LB|TONS|480 LB BALES|BOXES|BARRELS)", r", UTILIZED - PRODUCTION, MEASURED IN (CWT|LB|TONS|BOXES|BARRELS)"]),
            "price": series(keys, pbase or base, [r" - PRICE RECEIVED, MEASURED IN \$ / [A-Z0-9 ,]+"])}
    rec = {"name": name, "group": group, "series": {}}
    for k, d in pick.items():
        if d and rows.get(d):
            ys = dict(sorted((int(y), v) for y, v in rows[d].items()))
            rec["series"][k] = {"desc": d, "unit": d.split("MEASURED IN ")[-1] if "MEASURED IN" in d else "ACRES", "years": ys}
    out[name] = rec
    first = min((min(s["years"]) for s in rec["series"].values()), default=None)
    print(name, {k: len(s["years"]) for k, s in rec["series"].items()}, "from", first, flush=True)
json.dump(out, open("data/stats/history.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
