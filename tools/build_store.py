"""The farm shop's data, its artwork module and the logo print files (cms/shop.js, tools/shop-worker/store.js).
Ported from the Open Hangar shop.

  python tools/build_store.py            (add --no-printful to keep data/site/store/products.json as it is)

Writes
  data/site/store/catalog.json      what the shop sells designs of: [key, name, form, year, flags, maker or species,
                                    country or origin, page, kind, group], featured first. Keys: "logo" (the Only Farms
                                    logo), "m:<slug>" (tractors and machines, data/cms/machines*.json) and "b:<slug>"
                                    (livestock breeds, data/cms/breeds.json). `form` is the drawing: tractor, crawler,
                                    steam, combine, implement, duster, a species (cow, horse, donkey, sheep, goat, pig,
                                    chicken, turkey, duck, goose, rabbit, buffalo) or logo; `flags` tunes it
  data/site/store/products.json     what can be ordered: each product's Printful variants (Printful's public catalogue,
                                    with their cost to us) and our retail prices in cents
  cms/shop-art.js                   the artwork generator for the browser (window.OFART), from tools/store/art.src.js
  tools/shop-worker/store-art.js    the same generator for the Worker (export ART), which serves the print files
  tools/shop-worker/store-data.js   the catalogue and products the Worker trusts (prices never come from the browser)
  tools/shop-worker/logo/*.png      the logo print files (shirt, mug and square, light and dark), from
                                    img/brand/only-farms-logo-white.png; small copies go into the artwork module for previews
The lettering is the Hershey stroke font (public domain; hersheytext's SVG fonts, MIT): lines, no font files needed.
"""
import base64, html, io, json, os, re, sys, unicodedata, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "site", "store")
FONTDIR = os.path.join(ROOT, "tools", "store", "fonts")
UA = {"User-Agent": "OnlyFarmsBuilder/1.0 (https://onlyfarms.tenshisystems.com)"}

SHIRT_COLORS = ["Black", "Navy", "Heather Midnight Navy", "Dark Grey Heather", "Forest", "Maroon", "Steel Blue", "Athletic Heather", "Natural", "White"]
SHIRT_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL"]
SHIRT_PRICE = {"XS": 2900, "S": 2900, "M": 2900, "L": 2900, "XL": 2900, "2XL": 3100, "3XL": 3300, "4XL": 3500}
HOODIE_COLORS = ["Black", "Heather Navy", "Forest", "Maroon", "Athletic Heather", "White"]
HOODIE_PRICE = {"S": 4900, "M": 4900, "L": 4900, "XL": 4900, "2XL": 5100}
# the 2027 calendar: the customer's design on the cover, then a farm year, one a month
CALENDAR_TITLES = ["Fordson Model F", "Holstein Friesian", "Farmall H", "Clydesdale horse", "John Deere Model A", "Suffolk sheep",
                   "Ferguson TE20", "Rhode Island Red", "Claas Lexion", "Hereford cattle", "Big Bud 747", "Berkshire pig"]
PRODUCTS = [
    {"id": "tee", "name": "T-shirt", "pf": 71, "kind": "shirt", "logo": True, "blurb": "Bella + Canvas 3001: soft, lightweight 100% ring-spun cotton (heathers are blended), unisex fit, printed to order.", "file": "default"},
    {"id": "mug", "name": "Coffee mug", "pf": 19, "kind": "mug", "logo": True, "blurb": "White glossy ceramic, printed all the way around. Dishwasher and microwave safe.", "file": "default",
     "variants": [[1320, "11 oz", 1900], [4830, "15 oz", 2200]]},
    {"id": "mug-black", "name": "Black coffee mug", "pf": 300, "kind": "mug", "dark": True, "logo": True, "blurb": "Black glossy ceramic, printed all the way around. Dishwasher and microwave safe.", "file": "default",
     "variants": [[9323, "11 oz", 2200], [9324, "15 oz", 2500]]},
    {"id": "magnet", "name": "Fridge magnet", "pf": 656, "kind": "magnet", "logo": True, "blurb": "Die-cut vinyl magnet, cut to the shape of the design. Strong enough for a fridge, a truck door or a toolbox in the shop.", "file": "default",
     "variants": [[16366, "3″ × 3″", 900], [16367, "4″ × 4″", 1100], [16465, "6″ × 6″", 1600]]},
    {"id": "poster", "name": "Poster", "pf": 1, "kind": "poster", "blurb": "Museum-quality enhanced matte paper, 189 g/m², printed with archival inks. Ships rolled in a tube.", "file": "default",
     "variants": [[1349, "12″ × 16″", 2900], [1, "18″ × 24″", 3900], [48500, "24″ × 32″", 5500]]},
    {"id": "framed", "name": "Framed poster", "pf": 2, "kind": "poster", "framed": True, "blurb": "The enhanced matte poster in a hardwood frame with shatterproof acrylic glass, ready to hang.", "file": "default",
     "variants": [[1350, "12″ × 16″ · Black frame", 6900], [10751, "12″ × 16″ · White frame", 6900], [15025, "12″ × 16″ · Red oak frame", 6900],
                  [3, "18″ × 24″ · Black frame", 9900], [10749, "18″ × 24″ · White frame", 9900], [15031, "18″ × 24″ · Red oak frame", 9900]]},
    {"id": "hoodie", "name": "Hoodie", "pf": 294, "kind": "hoodie", "art": "shirt", "logo": True, "blurb": "Bella + Canvas 3719: a soft, warm fleece pullover hoodie (cotton and polyester) with a front pouch pocket, unisex fit, printed to order.", "file": "default"},
    {"id": "ornament", "name": "Ornament", "pf": 881, "kind": "ornament", "art": "magnet", "styles": ["badge", "line"], "blurb": "A glossy ceramic circle ornament, printed on the front, with a gold ribbon for the tree. About 3 inches across.", "file": "default",
     "variants": [[22782, "Ceramic circle", 1600]]},
    {"id": "sticker", "name": "Sticker", "pf": 358, "kind": "sticker", "art": "magnet", "logo": True, "blurb": "A durable vinyl kiss-cut sticker, waterproof and scratch-resistant: truck windows, toolboxes, laptops, water bottles.", "file": "default",
     "variants": [[10163, "3″ × 3″", 600], [10164, "4″ × 4″", 700], [10165, "5.5″ × 5.5″", 800]]},
    {"id": "canvas", "name": "Canvas print", "pf": 3, "kind": "canvas", "art": "poster", "blurb": "Gallery-wrapped canvas on a solid wood frame, about 1.25″ deep, ready to hang. Fade-resistant inks.", "file": "default",
     "variants": [[5, "12″ × 16″", 4900], [7, "18″ × 24″", 6900], [19316, "24″ × 32″", 9900]]},
    {"id": "puzzle", "name": "Jigsaw puzzle", "pf": 534, "kind": "puzzle", "art": "wide", "blurb": "A glossy cardboard jigsaw puzzle that comes in a white box: a rainy-day project for the whole farm.", "file": "default",
     "variants": [[13431, "252 pieces", 3200], [13432, "520 pieces", 4200]]},
    {"id": "calendar", "name": "2027 calendar", "pf": 1656, "kind": "calendar", "art": "wide", "calendar": [], "blurb": "A Farm Year 2027: your design on the cover, then twelve months of the farm, each drawn from a real photograph. 10.8″ × 8.4″, semi-gloss, wire-bound to hang.", "file": "cover",
     "variants": [[52390, "10.8″ × 8.4″ wall calendar", 2500]]},
]
FEATURED = ["Farmall H", "Fordson Model F", "Ferguson TE20", "John Deere Model A", "Holstein Friesian", "Big Bud 747", "Lanz Bulldog", "Clydesdale horse",
            "John Deere Model D", "Hereford cattle", "Caterpillar D2", "Allis-Chalmers WD", "Jersey cattle", "Claas Lexion", "Oliver 70", "Suffolk sheep",
            "Massey Ferguson 35", "American Quarter Horse", "Advance-Rumely OilPull", "Case IH Steiger", "Rhode Island Red", "Berkshire pig", "Air Tractor AT-802",
            "Texas Longhorn", "Highland cattle", "Percheron", "Shire horse", "Merino", "Boer goat", "Leghorn chicken", "Case IH Magnum", "Gleaner A85",
            "Antonov An-2", "Duroc pig", "Toulouse goose", "Flemish Giant rabbit", "American Pekin", "Arabian horse", "Murrah buffalo", "John Deere 4020"]

SPECIES = {"Cattle": "cow", "Horses": "horse", "Donkeys": "donkey", "Sheep": "sheep", "Goats": "goat", "Pigs": "pig", "Chickens": "chicken",
           "Turkeys": "turkey", "Ducks": "duck", "Geese": "goose", "Rabbits": "rabbit", "Water buffalo": "buffalo"}
GROUP = {"cow": "cattle", "buffalo": "cattle", "horse": "horses", "donkey": "horses", "sheep": "sheep", "goat": "goats", "pig": "pigs",
         "chicken": "poultry", "turkey": "poultry", "duck": "poultry", "goose": "poultry", "rabbit": "rabbits"}
IMPLEMENTS = [("baler", r"\bbaler\b"), ("wagon", r"gravity wagon|hopper trailer|chaser bin|grain cart|mixer-wagon|feed mixer"), ("plough", r"plough|plow\b|subsoiler"),
              ("harrow", r"harrow|cultipacker|roller \(agricultural"), ("drill", r"seed drill|planter|seeder"), ("sprayer", r"\bsprayer"), ("spreader", r"spreader")]
BREED_LABEL = {"Cattle": "Cattle breed", "Horses": "Horse breed", "Donkeys": "Donkey breed", "Sheep": "Sheep breed", "Goats": "Goat breed", "Pigs": "Pig breed",
               "Chickens": "Chicken breed", "Turkeys": "Turkey breed", "Ducks": "Duck breed", "Geese": "Goose breed", "Rabbits": "Rabbit breed", "Water buffalo": "Water buffalo breed"}
IMPL_LABEL = {"baler": "Baler", "wagon": "Grain wagon", "plough": "Plough", "harrow": "Harrow", "drill": "Seed drill", "sprayer": "Sprayer", "spreader": "Spreader"}


def get(url):
    return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120))


def ascii_name(s):
    s = str(s or "").replace("Ø", "O").replace("ø", "o").replace("Æ", "AE").replace("æ", "ae").replace("ß", "ss").replace("Ł", "L").replace("ł", "l").replace("Đ", "D").replace("đ", "d").replace("ı", "i")
    s = s.replace("“", '"').replace("”", '"').replace("‘", "'").replace("’", "'").replace("–", "-").replace("—", "-")
    s = unicodedata.normalize("NFKD", s)
    return re.sub(r"\s+", " ", "".join(c for c in s if ord(c) < 128 and not unicodedata.combining(c))).strip()


def has(rx, t):
    return re.search(rx, t, re.I) is not None


def machine(x):
    """(form, flags, kind label) for a tractor or machine record, or None when the shop has no drawing for it."""
    name, d = x["title"], x["data"]
    kind, maker = d.get("kind") or "", d.get("maker") or ""
    t = name + " " + maker
    year = int((re.match(r"\d{4}", d.get("introduced") or "") or [0])[0] or 0)
    if kind == "Agricultural aircraft" or has(r"Air Tractor|Thrush|Pawnee|Dromader|Ag-?Cat|Ag Wagon|Fletcher|Cresco|Airtruck", t):
        if has(r"drone|helicopter|R-MAX|unmanned|Kamov|Mil |\bMi-\d", t + " " + (d.get("summary") or "")): return None
        return "duster", "b" if has(r"An-2\b|Antonov An-2|Ag-?Cat|Stearman|biplane|PZL-Mielec M-15|Kukuruznik|Po-2", t + " " + (d.get("summary") or "")[:200]) else "", "Agricultural aircraft"
    if kind == "Combines and harvesters" or has(r"combine|Lexion|Gleaner|Stalinets", name):
        if has(r"combine|Lexion|Gleaner|Fortschritt E|Mercator|axial-flow|Stalinets|All-Crop|Jaguar|Katana|BiG X|Forage harvester|Corn harvester|Matador|Selbstfahrer", name) and not has(r"International Harvester 1066", name):
            return "combine", "f" if has(r"Jaguar|Katana|BiG X|Forage", name) else "", "Forage harvester" if has(r"Jaguar|Katana|BiG X|Forage", name) else "Combine harvester"
        if not has(r"1066", name): return None
    if kind == "Machines and implements" or has(r"engine$|Ploughing engine|Portable engine", name):
        if has(r"Ploughing engine|Portable engine|traction engine", name): return "steam", "", "Steam engine"
        if has(r"Claas Matador|Claas Selbstfahrer", name): return "combine", "", "Combine harvester"
        if has(r"Massey Ferguson MF Centora", name): return "combine", "", "Combine harvester"
        for k, rx in IMPLEMENTS:
            if has(rx, name): return "implement", k, IMPL_LABEL[k]
        return None
    if has(r"two-wheel|walking tractor|seabed|amphibious|RNLI|machine gun|driverless|robot|A-tractor|Unimog|EGTS|SAM \(|Wide span|garden|protection|structure|locomotive|hitch|transmission|engine$", t): return None
    if has(r"steam", t): return "steam", "", "Steam traction engine"
    if has(r"Caterpillar|Cletrac|Holt|crawler|\bTD-?\d|Raupen|Chelyabinsk|ChTZ|Stalinets|\bDT-\d|Challenger MT[78]|Kharkiv.*T-74|Best\b|Fiat.*C\b|Bolinder.*Bandit", t) and not has(r"Challenger MT[56]\d\d\b", t):
        return "crawler", "d" if has(r"Caterpillar D\d|\bD\d{1,2}\b|dozer", name) else "", "Crawler tractor"
    if has(r"Steiger|Big Bud|Versatile|Quadtrac|\bSTX\b|\b9[0-9]{2}0\b|\b9R|\b8RX|Kirovets|K-700|K-701|K-7\d\d|Wagner|articulated|Rite|Muir-Hill", t):
        return "tractor", "a", "Four-wheel-drive tractor"
    if (year and year < 1926) or has(r"OilPull|Titan|Mogul|Waterloo Boy|Hart-Parr|Big Four|Twin City|Rumely|Huber|Avery|Ivel|Saunderson|Fordson Model F|Fordson F\b|Bull tractor|Wallis|Samson|Lauson|Emerson|Moline Universal|Fageol|Heider|Happy Farmer|Little Bull|Model D 15-27|Case 10-20|Case 12-20|Case 15-27|Case 22-40|IHC 8-16|IHC 10-20|IHC 15-30|\b\d{2}-\d{2}\b", t):
        return "tractor", "v" + ("p" if has(r"OilPull|Titan|Mogul|Hart-Parr|Big Four|Twin City|Rumely|Huber|Avery|Case \d+-\d+|IHC 15-30|Emerson|\b\d{2}-\d{2}\b", t) else ""), "Early tractor"
    if has(r"Lanz Bulldog|Lanz HR|Lanz D \d|Bulldog", t): return "tractor", "ub", "Hot-bulb tractor"
    modern = has(r"Case IH|New Holland|Claas|Deutz-Fahr|Valtra|Fendt|Kubota|Lovol|Solis|Mahindra|JCB|Lamborghini|McCormick X|Zetor|Massey Ferguson [5-8]\d{3}|MF [5-8]\d{3}|\b[5-8]\d{3}R\b|\b\d{3,4}[RM]\b|Series \d|\d Series|Vario|Axion|Arion|Magnum|Puma|Maxxum|Optum|Quantum|Farmall \d+[A-Z]|Belarus (8\d\d|9\d\d|1\d{3}|2\d{3}|3\d{3})|John Deere (6|7|8)\d{3}|Fastrac|Valmet|Same (Explorer|Iron|Virtus)|Renault (Ares|Ceres)|Same Diamond", t) \
        or (year and year >= 1985)
    if modern: return "tractor", "c", "Modern tractor"
    if has(r"IHC|Farmall|International|McCormick-Deering|Oliver|Allis-Chalmers|Minneapolis-Moline|Deere|John Deere|Massey-Harris|Cockshutt|^Case\b|Case [A-Z]{1,3}\b|J\.?I\.? Case|White|Co-op|Cooperative", t) and not has(r"McCormick (International )?(B|D|F)-?\d{3}|IHC 4\d\d|IHC [3-9]\d\d|IHC \d{4}|D-?\d{3}\b", t + " "):
        return "tractor", "r", "Row-crop tractor"
    return "tractor", "u", "Utility tractor"


def fonts():
    out = {}
    for key, f in [("sans", "HersheySans1.svg"), ("serif", "HersheySerifMed.svg")]:
        s = open(os.path.join(FONTDIR, f), encoding="utf-8").read()
        g = {}
        for m in re.finditer(r"<glyph\s+([^>]*?)/>", s, re.S):
            a = dict(re.findall(r'([\w-]+)="([^"]*)"', m.group(1)))
            if "unicode" not in a: continue
            ch = html.unescape(a["unicode"])
            if len(ch) != 1: continue
            strokes = []
            for part in re.split(r"\s*M\s*", a.get("d", "")):
                nums = re.findall(r"-?[\d.]+", part)
                if len(nums) >= 4: strokes.append(" ".join(str(round(float(n))) for n in nums))
            g[ch] = [round(float(a.get("horiz-adv-x", 500))), ";".join(strokes)]
        out[key] = g
    return out


def catalog():
    feat = {n: i for i, n in enumerate(FEATURED)}
    rows = [(-1e9, ["logo", "Only Farms", "logo", 2026, "", "Only Farms", "", "index.html", "The Only Farms logo", "logo"])]
    for src, base in [("machines.json", 3e6), ("machines_more.json", 1e6)]:
        for x in json.load(open(os.path.join(ROOT, "data", "cms", src), encoding="utf-8")):
            r = machine(x)
            if not r: continue
            form, flags, kind = r
            d = x["data"]; name = ascii_name(x["title"])
            if len(name) < 2 or len(name) > 60: continue
            year = int((re.match(r"\d{4}", d.get("introduced") or "") or [0])[0] or 0)
            group = "aircraft" if form == "duster" else "machines" if form in ("combine", "implement") else "tractors"
            score = (1e8 - feat[x["title"]]) if x["title"] in feat else base + len(d.get("story") or "")
            rows.append((-score, ["m:" + x["slug"], name, form, year, flags, ascii_name(d.get("maker"))[:40], ascii_name(d.get("country"))[:40],
                                  "machines-" + x["slug"] + ".html", kind, group]))
    for x in json.load(open(os.path.join(ROOT, "data", "cms", "breeds.json"), encoding="utf-8")):
        d = x["data"]; form = SPECIES.get(d.get("species"))
        if not form: continue
        name = ascii_name(x["title"])
        if len(name) < 2 or len(name) > 60: continue
        flags = ""
        if form == "cow" and has(r"Holstein|Friesian|Jersey|Guernsey|Ayrshire|Brown Swiss|dairy|Dairy|Montb|Normande|Milking", name + " " + (d.get("summary") or "")[:300]): flags += "u"
        if form == "cow" and has(r"Longhorn|Ankole|Watusi|Highland|Texas|Chianina|Corriente|horned", name): flags += "h"
        if form == "cow" and has(r"Angus|polled|Galloway|Red Poll", name): flags += "p"
        if form == "horse" and has(r"Clydesdale|Shire|Percheron|Belgian|Suffolk|draught|draft|Ardennes|Boulonnais|Noriker|Brabant|heavy|Comtois|Breton", name + " " + (d.get("summary") or "")[:200]): flags += "d"
        if form == "sheep" and has(r"Suffolk|Hampshire|Dorper|Blackface|black-faced|Shropshire|Oxford", name): flags += "k"
        if form == "chicken" and has(r"Bantam|Silkie|Polish|Brahma", name): flags += "s"
        score = (1e8 - feat[x["title"]]) if x["title"] in feat else 2e6 + len(d.get("story") or "")
        rows.append((-score, ["b:" + x["slug"], name, form, 0, flags, d.get("species") or "", ascii_name(d.get("origin"))[:40], "breeds-" + x["slug"] + ".html",
                              BREED_LABEL[d["species"]], GROUP[form]]))
    rows.sort(key=lambda r: r[0])
    out, seen = [], set()
    for _, r in rows:
        if r[0] in seen: continue
        seen.add(r[0]); out.append(r)
    return out


def products(cal):
    out = []
    for p in PRODUCTS:
        d = get("https://api.printful.com/products/%d" % p["pf"])["result"]
        cost = {v["id"]: float(v["price"]) for v in d["variants"]}
        q = {k: p[k] for k in p if k != "variants"}
        if p["id"] == "calendar": q["calendar"] = cal
        if p["id"] in ("tee", "hoodie"):
            names, prices = (SHIRT_COLORS, SHIRT_PRICE) if p["id"] == "tee" else (HOODIE_COLORS, HOODIE_PRICE)
            colors = []
            for c in names:
                vs = [v for v in d["variants"] if v["color"] == c and v["size"] in prices and v.get("in_stock", True)]
                if not vs: continue
                vs.sort(key=lambda v: SHIRT_SIZES.index(v["size"]))
                colors.append({"name": c, "hex": vs[0]["color_code"], "sizes": [[v["id"], v["size"], prices[v["size"]], float(v["price"])] for v in vs]})
            q["colors"] = colors
        else:
            q["variants"] = [[vid, label, price, cost.get(vid, 0)] for vid, label, price in p["variants"]]
            missing = [vid for vid, _, _ in p["variants"] if vid not in cost]
            if missing: raise SystemExit("missing Printful variants for %s %s" % (p["id"], missing))
        out.append(q)
    for q in out:   # never sell below cost: at least $5 over Printful's price before shipping ($3 for items costing under $3)
        rows = [s for c in q.get("colors", []) for s in c["sizes"]] + q.get("variants", [])
        for r in rows:
            if r[2] < r[3] * 100 + (300 if r[3] < 3 else 500): raise SystemExit("price too low: %s %s" % (q["id"], r))
    return out


LOGO_DARK = (47, 93, 58)   # the site's green, --of-navy #2F5D3A


def logos():
    """The logo print files (transparent PNGs, 150 dpi) and small previews (data URIs) for the artwork module."""
    from PIL import Image
    src = Image.open(os.path.join(ROOT, "img", "brand", "only-farms-logo-white.png")).convert("RGBA")
    bbox = src.getbbox(); src = src.crop(bbox)
    def tint(img, rgb):
        a = img.split()[3]; out = Image.new("RGBA", img.size, rgb + (0,)); out.putalpha(a); return out
    variants = {"light": src, "dark": tint(src, LOGO_DARK)}
    layouts = {"shirt": (1800, 2400, [(150, 160, 1500)]), "mug": (2700, 1050, [(150, 300, 1100), (1450, 300, 1100)]), "square": (1800, 1800, [(100, 600, 1600)])}
    os.makedirs(os.path.join(ROOT, "tools", "shop-worker", "logo"), exist_ok=True)
    previews = {}
    for kind, (W, H, places) in layouts.items():
        for v, img in variants.items():
            canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            for x, y, w in places:
                h = round(img.height * w / img.width)
                canvas.alpha_composite(img.resize((w, h), Image.LANCZOS), (x, y if kind != "square" else (H - h) // 2))
            canvas.save(os.path.join(ROOT, "tools", "shop-worker", "logo", "%s-%s.png" % (kind, v)), optimize=True)
            small = canvas.resize((W // 4, H // 4), Image.LANCZOS); buf = io.BytesIO(); small.save(buf, "PNG", optimize=True)
            previews[kind + "-" + v] = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()
    return previews


def modules(font, prev):
    src = open(os.path.join(ROOT, "tools", "store", "art.src.js"), encoding="utf-8").read()
    fj = json.dumps(font, separators=(",", ":")); pj = json.dumps(prev, separators=(",", ":"))
    head = "/* Only Farms shop artwork, built by tools/build_store.py from tools/store/art.src.js: edit that file, not this one. */\n"
    open(os.path.join(ROOT, "cms", "shop-art.js"), "w", encoding="utf-8", newline="\n").write(head + "(function () {\n" + src + "\nwindow.OFART = makeArt(" + fj + ", " + pj + ");\n})();\n")
    open(os.path.join(ROOT, "tools", "shop-worker", "store-art.js"), "w", encoding="utf-8", newline="\n").write(head + src + "\nexport const ART = makeArt(" + fj + ", {});\n")


# ---- photo line art (tools/store/photo_trace.py): the shop sells only designs traced from a real photograph
def traced(key):
    return key == "logo" or os.path.exists(os.path.join(ROOT, "data", "site", "store", "trace", re.sub(r"[^A-Za-z0-9_-]", "_", key) + ".json.gz"))


def only_traced(cat):
    out = [c for c in cat if traced(c[0])]
    cf = os.path.join(ROOT, "data", "site", "store", "curated.json")   # the designs checked one by one at full size
    if os.path.exists(cf):
        cur = json.load(open(cf, encoding="utf-8"))
        out = [c for c in out if c[0] == "logo" or c[0] in cur]
    print("photo line art:", len(out), "of", len(cat))
    return out


def pick_calendar(cat, wanted):
    """the calendar's twelve months: the wanted designs that have photo line art, then famous ones of other kinds"""
    keys = {c[0] for c in cat}; forms = {c[0]: c[2] for c in cat}
    cal = [k for k in wanted if k in keys]; used = {forms[k] for k in cal}
    for c in cat:
        if len(cal) >= 12: break
        if c[0] != "logo" and c[0] not in cal and c[2] not in used: cal.append(c[0]); used.add(c[2])
    for c in cat:
        if len(cal) >= 12: break
        if c[0] != "logo" and c[0] not in cal: cal.append(c[0])
    return cal[:12]


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    font = fonts()
    cat = catalog()
    cat = only_traced(cat)
    by = {}
    for c in cat: by.setdefault(c[1], c[0])
    cal = []
    for n in CALENDAR_TITLES:
        k = by.get(ascii_name(n))
        if k: cal.append(k)
    cal = pick_calendar(cat, cal)
    json.dump(cat, open(os.path.join(OUT, "catalog.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    from collections import Counter
    print("catalog:", len(cat), Counter(c[2] for c in cat).most_common())
    if "--no-printful" not in sys.argv:
        pr = [p for p in products(cal) if p["id"] != "calendar" or len(cal) >= 12]
        json.dump(pr, open(os.path.join(OUT, "products.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
        print("products:", [(p["id"], len(p.get("variants") or p.get("colors"))) for p in pr])
    prev = logos()
    modules(font, prev)
    open(os.path.join(ROOT, "tools", "shop-worker", "store-data.js"), "w", encoding="utf-8", newline="\n").write(
        "/* Built by tools/build_store.py. */\nexport const CATALOG = " + json.dumps(cat, ensure_ascii=False, separators=(",", ":")) +
        ";\nexport const PRODUCTS = " + open(os.path.join(OUT, "products.json"), encoding="utf-8").read() + ";\n")
    print("modules written")
