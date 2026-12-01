"""USDA NASS Quick Stats, the whole database as published (public domain, https://www.nass.usda.gov/datasets/), streamed
and cut down to what the state and county farm profiles use: totals (no domain breakdowns), national, state and county
level, annual figures and the inventories counted at the end of December or on January 1; Census of Agriculture 2017 and 2022, survey years 2015 on. -> data/nass/<part>.tsv.gz with columns
source, short_desc, level, state, county_ansi, county, year, value.   python tools/nass_pull.py [YYYYMMDD [parts…]]"""
import csv, gzip, io, os, re, sys, urllib.request
STAMP = sys.argv[1] if len(sys.argv) > 1 else None
BASE = "https://www.nass.usda.gov/sites/default/files/datasets/"
UA = {"User-Agent": "Mozilla/5.0 (OnlyFarmsBuilder/1.0; https://onlyfarms.tenshisystems.com)"}
if not STAMP:
    page = urllib.request.urlopen(urllib.request.Request("https://www.nass.usda.gov/datasets", headers=UA), timeout=60).read().decode("utf-8", "replace")
    STAMP = re.search(r"qs\.crops_(\d{8})\.txt\.gz", page).group(1)
csv.field_size_limit(10 ** 7)
os.makedirs("data/nass", exist_ok=True)
for part in (sys.argv[2:] or ("economics", "demographics", "animals_products", "crops")):
    url = f"{BASE}qs.{part}_{STAMP}.txt.gz"
    src = gzip.GzipFile(fileobj=urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300))
    rd = csv.reader(io.TextIOWrapper(src, encoding="utf-8", errors="replace"), delimiter="\t")
    h = {k: i for i, k in enumerate(next(rd))}
    g = lambda r, k: r[h[k]].strip()
    n = kept = 0
    with gzip.open(f"data/nass/{part}.tsv.gz", "wt", encoding="utf-8") as out:
        for r in rd:
            n += 1
            if len(r) < len(h) or g(r, "DOMAIN_DESC") != "TOTAL" or g(r, "AGG_LEVEL_DESC") not in ("NATIONAL", "STATE", "COUNTY"): continue
            fr, rp = g(r, "FREQ_DESC"), g(r, "REFERENCE_PERIOD_DESC")
            if not ((fr == "ANNUAL" and rp in ("YEAR", "MARKETING YEAR")) or (fr == "POINT IN TIME" and rp in ("END OF DEC", "FIRST OF JAN"))): continue
            y, s = int(g(r, "YEAR") or 0), g(r, "SOURCE_DESC")
            if not ((s == "CENSUS" and y in (2017, 2022)) or (s == "SURVEY" and y >= 2015)): continue
            out.write("\t".join([s[0], g(r, "SHORT_DESC"), g(r, "AGG_LEVEL_DESC")[0], g(r, "STATE_ALPHA"), g(r, "COUNTY_ANSI"), g(r, "COUNTY_NAME"), str(y), g(r, "VALUE")]) + "\n")
            kept += 1
    print(part, n, "rows read,", kept, "kept", flush=True)
