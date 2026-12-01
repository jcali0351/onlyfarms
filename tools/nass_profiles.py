"""State and county farm profiles from USDA NASS Quick Stats (public domain; data/nass/*.tsv.gz from tools/nass_pull.py):
the 2022 Census of Agriculture (with 2017 for change) and the annual surveys for production since 2015.
-> data/stats/US.json, data/stats/<ST>.json (state + its counties) and data/stats/index.json.
Values NASS withholds to protect a farm's privacy, "(D)", are kept as null and shown as withheld.
    python tools/nass_profiles.py"""
import gzip, json, os, re
from collections import defaultdict

def num(v):
    v = v.replace(",", "").strip()
    return float(v) if re.fullmatch(r"-?\d+(\.\d+)?", v) else None

KEY = {   # profile key -> Census short description
    "farms": "FARM OPERATIONS - NUMBER OF OPERATIONS", "acres": "FARM OPERATIONS - ACRES OPERATED",
    "avg_size": "FARM OPERATIONS - AREA OPERATED, MEASURED IN ACRES / OPERATION", "median_size": "FARM OPERATIONS - AREA OPERATED, MEASURED IN ACRES / OPERATION, MEDIAN",
    "cropland": "AG LAND, CROPLAND - ACRES", "irrigated": "AG LAND, IRRIGATED - ACRES",
    "sales": "COMMODITY TOTALS - SALES, MEASURED IN $", "crop_sales": "CROP TOTALS - SALES, MEASURED IN $", "animal_sales": "ANIMAL TOTALS, INCL PRODUCTS - SALES, MEASURED IN $",
    "net_income": "INCOME, NET CASH FARM, OF OPERATIONS - NET INCOME, MEASURED IN $", "net_income_per": "INCOME, NET CASH FARM, OF OPERATIONS - NET INCOME, MEASURED IN $ / OPERATION",
    "producers": "PRODUCERS - NUMBER OF PRODUCERS", "female": "PRODUCERS, FEMALE - NUMBER OF PRODUCERS", "young": "PRODUCERS, AGE LT 35 - NUMBER OF PRODUCERS",
    "new": "PRODUCERS, NEW & BEGINNING, ON ANY OPERATION LE 10 YEARS - NUMBER OF PRODUCERS",
    "tractors": "TRACTORS - INVENTORY", "tractors_new": "TRACTORS, LT 5 YEARS OLD - INVENTORY", "big_tractors": "TRACTORS, GE 100 PTO HP - INVENTORY",
    "combines": "COMBINES - INVENTORY", "trucks": "TRUCKS, INCL PICKUPS - INVENTORY", "machinery_value": "MACHINERY TOTALS - ASSET VALUE, MEASURED IN $",
    "govt": "GOVT PROGRAMS, FEDERAL - RECEIPTS, MEASURED IN $",
    "cattle": "CATTLE, INCL CALVES - INVENTORY", "beef_cows": "CATTLE, COWS, BEEF - INVENTORY", "milk_cows": "CATTLE, COWS, MILK - INVENTORY", "hogs": "HOGS - INVENTORY",
    "sheep": "SHEEP, INCL LAMBS - INVENTORY", "goats": "GOATS - INVENTORY", "layers": "CHICKENS, LAYERS - INVENTORY", "broilers": "CHICKENS, BROILERS - INVENTORY",
    "turkeys": "TURKEYS - INVENTORY", "horses": "EQUINE, HORSES & PONIES - INVENTORY",
}
SALES = {  # Census commodity groups for "what the state sells" (the Census's own market-value table)
    "CORN": "Corn", "SOYBEANS": "Soybeans", "WHEAT": "Wheat", "SORGHUM": "Sorghum", "BARLEY": "Barley", "RICE": "Rice", "COTTON, LINT & SEED": "Cotton", "COTTON": "Cotton",
    "TOBACCO": "Tobacco", "FIELD CROPS, OTHER, INCL HAY": "Hay and other field crops", "VEGETABLE TOTALS, INCL SEEDS & TRANSPLANTS, IN THE OPEN": "Vegetables and melons",
    "FRUIT & TREE NUT TOTALS": "Fruit and tree nuts", "BERRY TOTALS": "Berries", "HORTICULTURE TOTALS, (EXCL CUT TREES & VEGETABLE SEEDS & TRANSPLANTS)": "Nursery, greenhouse and flowers",
    "CUT CHRISTMAS TREES & SHORT TERM WOODY TREES": "Christmas trees", "MAPLE SYRUP": "Maple syrup", "CATTLE, INCL CALVES": "Cattle and calves", "HOGS": "Hogs",
    "POULTRY TOTALS, INCL EGGS": "Poultry and eggs", "MILK": "Milk", "SHEEP & GOATS TOTALS, INCL WOOL & MOHAIR & MILK": "Sheep, goats, wool and mohair",
    "EQUINE, (HORSES & PONIES) & (MULES & BURROS & DONKEYS)": "Horses, ponies, mules and donkeys", "AQUACULTURE TOTALS": "Aquaculture",
    "SPECIALTY ANIMAL TOTALS, (EXCL EQUINE)": "Other animals", "PEANUTS": "Peanuts", "SUGARBEETS": "Sugar beets", "SUGARCANE, SUGAR & SEED": "Sugarcane",
}
SALES_DESC = {k + " - SALES, MEASURED IN $": v for k, v in SALES.items()}
PRODUCTION = {  # survey production series, latest years
    "CORN, GRAIN - PRODUCTION, MEASURED IN BU": ("Corn for grain", "bu"), "SOYBEANS - PRODUCTION, MEASURED IN BU": ("Soybeans", "bu"),
    "WHEAT - PRODUCTION, MEASURED IN BU": ("Wheat", "bu"), "COTTON, UPLAND - PRODUCTION, MEASURED IN 480 LB BALES": ("Upland cotton", "bales"),
    "HAY - PRODUCTION, MEASURED IN TONS": ("Hay", "tons"), "SORGHUM, GRAIN - PRODUCTION, MEASURED IN BU": ("Sorghum", "bu"),
    "RICE - PRODUCTION, MEASURED IN CWT": ("Rice", "cwt"), "PEANUTS - PRODUCTION, MEASURED IN LB": ("Peanuts", "lb"), "MILK - PRODUCTION, MEASURED IN LB": ("Milk", "lb"),
    "CATTLE, INCL CALVES - INVENTORY": ("Cattle (Jan. 1)", "head"), "HOGS - INVENTORY": ("Hogs (Dec. 1)", "head"),
}
ACRES_HARV = re.compile(r"^([A-Z][A-Z ,&()-]+?) - ACRES HARVESTED$")
SKIP_CROP = re.compile(r"TOTALS|^FIELD CROPS|^HAY & HAYLAGE$|, (IRRIGATED|NON-IRRIGATED|ORGANIC)|^GRAIN$|^VEGETABLE|^BERRY|^ORCHARDS", re.I)

C = defaultdict(dict)      # (state, county) -> {short_desc+year: value}
S = defaultdict(lambda: defaultdict(dict))   # (state) -> desc -> {year: value}
names = {}
for part in ("economics", "demographics", "animals_products", "crops"):
    for line in gzip.open(f"data/nass/{part}.tsv.gz", "rt", encoding="utf-8"):
        src, d, lv, st, ca, cn, y, v = line.rstrip("\n").split("\t")
        key = ("US", "") if lv == "N" else (st, "") if lv == "S" else (st, ca)
        if lv == "C":
            if not ca or ca == "998": continue
            names[key] = cn.title()
        if src == "C":
            C[key][d + "|" + y] = num(v) if v.strip() not in ("(D)", "(Z)") else ("D" if v.strip() == "(D)" else 0)
        elif lv in ("S", "N") and d in PRODUCTION:
            S[key[0]][d][y] = num(v)
    print(part, "read", flush=True)

def profile(key, counties=False):
    c = C.get(key, {})
    g = lambda d, y="2022": c.get(d + "|" + y)
    out = {k: g(d) for k, d in KEY.items()}
    out["was"] = {k: g(KEY[k], "2017") for k in ("farms", "acres", "sales", "producers", "net_income", "cattle", "hogs")}
    sales = sorted(((SALES_DESC[d.split("|")[0]], v) for d, v in c.items() if d.endswith("|2022") and d.split("|")[0] in SALES_DESC and isinstance(v, float) and v > 0), key=lambda x: -x[1])
    seen, top = set(), []
    for n, v in sales:
        if n not in seen: seen.add(n); top.append([n, v])
    out["top_sales"] = top[:10]
    crops = []
    for d, v in c.items():
        if not d.endswith("|2022"): continue
        m = ACRES_HARV.match(d.split("|")[0])
        if m and not SKIP_CROP.search(m.group(1)) and isinstance(v, float) and v > 0: crops.append([m.group(1).title().replace("&", "and"), v])
    have = {n for n, _ in crops}
    crops = [c for c in crops if "(" not in c[0] and not ("," in c[0] and c[0].split(",")[0] in have) and not c[0].startswith("Haylage,")]   # no sub-varieties of a crop already listed
    out["top_acres"] = sorted(crops, key=lambda x: -x[1])[:10]
    return {k: v for k, v in out.items() if v not in (None, [], {})}

STATES = sorted({k[0] for k in C if k[0] != "US" and len(k[0]) == 2})
os.makedirs("data/stats", exist_ok=True)
STATE_NAMES = json.load(open("data/stats/state_names.json", encoding="utf-8")) if os.path.exists("data/stats/state_names.json") else {}
index = {}
for st in ["US"] + STATES:
    p = profile((st, ""))
    if not p.get("farms"): continue
    p["production"] = {PRODUCTION[d][0]: {"unit": PRODUCTION[d][1], "years": {y: v for y, v in sorted(ys.items()) if v}} for d, ys in S[st].items() if any(ys.values())}
    if st != "US":
        p["counties"] = sorted(([ca, names.get((st, ca), ""), profile((st, ca))] for (s, ca) in C if s == st and ca), key=lambda x: x[1])
    json.dump(p, open(f"data/stats/{st}.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    index[st] = {"farms": p.get("farms"), "acres": p.get("acres"), "sales": p.get("sales"), "counties": len(p.get("counties", []))}
json.dump(index, open("data/stats/index.json", "w", encoding="utf-8"), indent=1)
print(len(index) - 1, "states;", sum(v["counties"] for v in index.values()), "counties")
