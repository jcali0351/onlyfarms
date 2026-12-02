"""The crops collection: 60 American crops, each with
  - national acres, production, yield and the price farmers received, every year since 2015, and the leading states in
    the latest year, from USDA NASS Quick Stats (data/nass/crops.tsv.gz, public domain);
  - nutrition per 100 g from USDA FoodData Central (Foundation or SR Legacy foods; public domain / CC0), when it is a food;
  - its story and photograph from English Wikipedia and Wikimedia Commons (tools/farm_wiki.py, credited).
The FoodData Central key is read from the environment, never from a file:
    USDA_API_KEY=... python tools/crops.py      -> data/crops/nass.json, data/crops/fdc.json, data/crops/titles.json"""
import gzip, json, os, re, sys, time, urllib.parse, urllib.request
from collections import defaultdict

# (Wikipedia article, name, group, NASS series, price series or None, FoodData Central search or None)
CROPS = [
    ("Maize", "Corn", "Grains and oilseeds", "CORN, GRAIN", None, "Corn grain, yellow"), ("Soybean", "Soybeans", "Grains and oilseeds", "SOYBEANS", None, "Soybeans, mature seeds, raw"),
    ("Wheat", "Wheat", "Grains and oilseeds", "WHEAT", None, "Wheat, hard red winter"), ("Sorghum bicolor", "Sorghum", "Grains and oilseeds", "SORGHUM, GRAIN", None, "Sorghum grain"),
    ("Rice", "Rice", "Grains and oilseeds", "RICE", None, "Rice, brown, long-grain, raw"), ("Barley", "Barley", "Grains and oilseeds", "BARLEY", None, "Barley, hulled"),
    ("Oat", "Oats", "Grains and oilseeds", "OATS", None, "Oats"), ("Rye", "Rye", "Grains and oilseeds", "RYE", None, "Rye grain"),
    ("Sunflower", "Sunflower", "Grains and oilseeds", "SUNFLOWER", None, "Seeds, sunflower seed kernels, dried"), ("Canola", "Canola", "Grains and oilseeds", "CANOLA", None, None),
    ("Flax", "Flaxseed", "Grains and oilseeds", "FLAXSEED", None, "Seeds, flaxseed"), ("Proso millet", "Proso millet", "Grains and oilseeds", "MILLET, PROSO", None, "Millet, raw"),
    ("Peanut", "Peanuts", "Grains and oilseeds", "PEANUTS", None, "Peanuts, all types, raw"),
    ("Cotton", "Cotton", "Fibre, sugar and forage", "COTTON", None, None), ("Hay", "Hay", "Fibre, sugar and forage", "HAY", None, None),
    ("Alfalfa", "Alfalfa", "Fibre, sugar and forage", "HAY, ALFALFA", None, None), ("Sugar beet", "Sugar beets", "Fibre, sugar and forage", "SUGARBEETS", None, None),
    ("Sugarcane", "Sugarcane", "Fibre, sugar and forage", "SUGARCANE, SUGAR & SEED", None, None), ("Tobacco", "Tobacco", "Fibre, sugar and forage", "TOBACCO", None, None),
    ("Hops", "Hops", "Fibre, sugar and forage", "HOPS", None, None),
    ("Common bean", "Dry beans", "Beans, peas and lentils", "BEANS, DRY EDIBLE, INCL CHICKPEAS", "BEANS, DRY EDIBLE, (EXCL CHICKPEAS)", "Beans, pinto, mature seeds, raw"),
    ("Chickpea", "Chickpeas", "Beans, peas and lentils", "CHICKPEAS", None, "Chickpeas (garbanzo beans, bengal gram), mature seeds, raw"), ("Lentil", "Lentils", "Beans, peas and lentils", "LENTILS", None, "Lentils, raw"),
    ("Pea", "Dry peas", "Beans, peas and lentils", "PEAS, DRY EDIBLE", None, "Peas, split, mature seeds, raw"),
    ("Potato", "Potatoes", "Vegetables", "POTATOES", None, "Potatoes, flesh and skin, raw"), ("Sweet potato", "Sweet potatoes", "Vegetables", "SWEET POTATOES", None, "Sweet potato, raw, unprepared"),
    ("Tomato", "Tomatoes", "Vegetables", "TOMATOES, IN THE OPEN", "TOMATOES", "Tomatoes, red, ripe, raw"), ("Lettuce", "Lettuce", "Vegetables", "LETTUCE, HEAD", None, "Lettuce, iceberg"),
    ("Onion", "Onions", "Vegetables", "ONIONS, DRY", None, "Onions, raw"), ("Carrot", "Carrots", "Vegetables", "CARROTS", None, "Carrots, raw"),
    ("Sweet corn", "Sweet corn", "Vegetables", "SWEET CORN", None, "Corn, sweet, yellow, raw"), ("Broccoli", "Broccoli", "Vegetables", "BROCCOLI", None, "Broccoli, raw"),
    ("Cucumber", "Cucumbers", "Vegetables", "CUCUMBERS", None, "Cucumber, with peel, raw"), ("Bell pepper", "Bell peppers", "Vegetables", "PEPPERS, BELL", None, "Peppers, sweet, red, raw"),
    ("Cabbage", "Cabbage", "Vegetables", "CABBAGE", None, "Cabbage, raw"), ("Pumpkin", "Pumpkins", "Vegetables", "PUMPKINS", None, "Pumpkin, raw"),
    ("Watermelon", "Watermelons", "Vegetables", "MELONS, WATERMELON", None, "Watermelon, raw"), ("Cantaloupe", "Cantaloupes", "Vegetables", "MELONS, CANTALOUP", None, "Melons, cantaloupe, raw"),
    ("Spinach", "Spinach", "Vegetables", "SPINACH", None, "Spinach, raw"), ("Celery", "Celery", "Vegetables", "CELERY", None, "Celery, raw"),
    ("Garlic", "Garlic", "Vegetables", "GARLIC", None, "Garlic, raw"), ("Asparagus", "Asparagus", "Vegetables", "ASPARAGUS", None, "Asparagus, raw"),
    ("Green bean", "Snap beans", "Vegetables", "BEANS, SNAP", None, "Beans, snap, green, raw"), ("Squash (plant)", "Squash", "Vegetables", "SQUASH", None, "Squash, summer, all varieties, raw"),
    ("Apple", "Apples", "Fruit and nuts", "APPLES", None, "Apples, raw, with skin"), ("Orange (fruit)", "Oranges", "Fruit and nuts", "ORANGES", None, "Oranges, raw, all commercial varieties"),
    ("Grape", "Grapes", "Fruit and nuts", "GRAPES", None, "Grapes, red or green"), ("Strawberry", "Strawberries", "Fruit and nuts", "STRAWBERRIES", None, "Strawberries, raw"),
    ("Blueberry", "Blueberries", "Fruit and nuts", "BLUEBERRIES, TAME", None, "Blueberries, raw"), ("Peach", "Peaches", "Fruit and nuts", "PEACHES", None, "Peaches, yellow, raw"),
    ("Pear", "Pears", "Fruit and nuts", "PEARS", None, "Pears, raw"), ("Cherry", "Sweet cherries", "Fruit and nuts", "CHERRIES, SWEET", None, "Cherries, sweet, raw"),
    ("Lemon", "Lemons", "Fruit and nuts", "LEMONS", None, "Lemons, raw, without peel"), ("Grapefruit", "Grapefruit", "Fruit and nuts", "GRAPEFRUIT", None, "Grapefruit, raw, pink and red"),
    ("Avocado", "Avocados", "Fruit and nuts", "AVOCADOS", None, "Avocados, raw, California"), ("Cranberry", "Cranberries", "Fruit and nuts", "CRANBERRIES", None, "Cranberries, raw"),
    ("Almond", "Almonds", "Fruit and nuts", "ALMONDS", None, "Nuts, almonds"), ("Walnut", "Walnuts", "Fruit and nuts", "WALNUTS, ENGLISH", None, "Nuts, walnuts, english"),
    ("Pecan", "Pecans", "Fruit and nuts", "PECANS", None, "Nuts, pecans"), ("Pistachio", "Pistachios", "Fruit and nuts", "PISTACHIOS", None, "Nuts, pistachio nuts, raw"),
]
STATES = {}
for line in open("tools/state_pages.py", encoding="utf-8"):
    for st, nm in re.findall(r'"([A-Z]{2})": "([A-Za-z ]+)"', line): STATES[st] = nm

def series(rows, base, kinds):
    """first series of base whose description matches one of kinds, in order"""
    for k in kinds:
        for d in sorted(rows):
            if re.fullmatch(re.escape(base) + k, d): return d
    return None
def pull_nass():
    want = {c[3] for c in CROPS} | {c[4] for c in CROPS if c[4]}
    nat, st = defaultdict(dict), defaultdict(dict)
    for line in gzip.open("data/nass/crops.tsv.gz", "rt", encoding="utf-8"):
        src, d, lv, sa, ca, cn, y, v = line.rstrip("\n").split("\t")
        if src != "S" or lv not in ("N", "S"): continue
        base = d.split(" - ")[0]
        if base.replace(", UTILIZED", "") not in want: continue
        try: val = float(v.replace(",", ""))
        except ValueError: continue
        (nat if lv == "N" else st)[d][(y, sa)] = val
    out = {}
    for wt, name, group, base, pbase, _ in CROPS:
        keys = set(nat)
        ac = series(keys, base, [r" - ACRES HARVESTED", r" - ACRES BEARING"])
        pr = series(keys, base, [r" - PRODUCTION, MEASURED IN (BU|CWT|LB|TONS|480 LB BALES|BOXES|BARRELS)", r", UTILIZED - PRODUCTION, MEASURED IN (CWT|LB|TONS|BOXES|BARRELS)"])
        yl = series(keys, base, [r" - YIELD, MEASURED IN [A-Z0-9 ]+ / ACRE", r", UTILIZED - YIELD, MEASURED IN [A-Z0-9 ]+ / ACRE"])
        pc = series(keys, pbase or base, [r" - PRICE RECEIVED, MEASURED IN \$ / [A-Z0-9 ,]+"])
        rec = {"name": name, "group": group, "series": {}}
        for k, d in (("acres", ac), ("production", pr), ("yield", yl), ("price", pc)):
            if not d: continue
            ys = {y: v for (y, _), v in nat[d].items() if int(y) >= 2015}
            if ys: rec["series"][k] = {"desc": d, "unit": d.split("MEASURED IN ")[-1] if "MEASURED IN" in d else "ACRES", "years": dict(sorted(ys.items()))}
        if pr and pr in st:
            last = max(y for (y, _) in st[pr])
            top = sorted(((STATES.get(sa, sa), v) for (y, sa), v in st[pr].items() if y == last and sa in STATES), key=lambda x: -x[1])
            tot = rec["series"].get("production", {}).get("years", {}).get(last)
            rec["top_states"] = {"year": last, "unit": rec["series"]["production"]["unit"], "states": [[s, v, round(v / tot * 100, 1) if tot else None] for s, v in top[:8]]}
        out[wt] = rec
        print(name, list(rec["series"]), len(rec.get("top_states", {}).get("states", [])), flush=True)
    os.makedirs("data/crops", exist_ok=True)
    json.dump(out, open("data/crops/nass.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

NUTR = {1008: ("Energy", "kcal"), 1003: ("Protein", "g"), 1004: ("Fat", "g"), 1005: ("Carbohydrate", "g"), 1079: ("Fibre", "g"), 2000: ("Sugars", "g"),
        1087: ("Calcium", "mg"), 1089: ("Iron", "mg"), 1092: ("Potassium", "mg"), 1162: ("Vitamin C", "mg"), 2047: ("Energy", "kcal"), 2048: ("Energy", "kcal"), 1063: ("Sugars", "g")}
def pull_fdc():
    key = os.environ.get("USDA_API_KEY") or sys.exit("set USDA_API_KEY in the environment")
    out = {}
    for wt, name, group, base, pbase, q in CROPS:
        if not q: continue
        # the food must start with the named description (USDA's own wording) and be the raw product, never flour or juice
        BAD = re.compile(r"flour|puffed|canned|juice|cooked|boiled|frozen|dehydrated|bran|germ|oil|meal|flakes|sprouted|baby|roasted|toasted|pickled|organic", re.I)
        for dt in ("SR Legacy", "Foundation"):
            url = "https://api.nal.usda.gov/fdc/v1/foods/search?" + urllib.parse.urlencode({"api_key": key, "query": q.replace(",", " "), "dataType": dt, "pageSize": 50})
            try: r = json.load(urllib.request.urlopen(url, timeout=60))
            except Exception as e: print("failed", name, str(e)[:60].replace(key, "…")); time.sleep(3); continue
            foods = [f for f in (r.get("foods") or []) if f["description"].lower().startswith(q.lower()) and not BAD.search(f["description"][len(q):])]
            if not foods: continue
            f = sorted(foods, key=lambda f: len(f["description"]))[0]; n = {}
            for x in f.get("foodNutrients", []):
                k = NUTR.get(x.get("nutrientId"))
                if k and x.get("value") is not None and k[0] not in n: n[k[0]] = [round(x["value"], 2), k[1]]
            if "Energy" not in n: continue
            out[wt] = {"fdcId": f["fdcId"], "description": f["description"], "dataType": dt, "nutrients": n}
            print(name, "→", f["description"], "(" + dt + ")", flush=True)
            break
        else:
            print(name, "→ no exact match", flush=True)
        time.sleep(0.3)
    json.dump(out, open("data/crops/fdc.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

if __name__ == "__main__":
    os.makedirs("data/crops", exist_ok=True)
    json.dump([{"title": c[0], "group": c[2]} for c in CROPS], open("data/crops/titles.json", "w", encoding="utf-8"), ensure_ascii=False)
    pull_nass()
    pull_fdc()
