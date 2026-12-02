"""Writes tools/cms-build.js: the script that builds (or refreshes) Only Farms as one native site in the Tenshi CMS
(cms.tenshisystems.com), combining the two earlier Only Farms sites:

  - the open farm database (this repository: data/listings, data/organizations, pages/*.html), and
  - the tractor gallery that lived at tenshisystems.com/only-farms/ (378 photos from the CMS stock library;
    data/tractor-photos.json is its photos.json, written by tenshisystemsengineering/tools/only-farms.py).

Run it in a browser tab signed in to the CMS:
    window.OF = { raw: "https://raw.githubusercontent.com/jcali0351/onlyfarms/<commit>/" };   // optional: siteId, deploy
    eval(await (await fetch(OF.raw + "tools/cms-build.js")).text());
Progress is in window.OF_LOG; window.OF_DONE turns true at the end. It never deletes a site. Run again on the same site
(OF.siteId) and it updates what it made: stock photos are copied once per site, entries are matched by slug."""
import html, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
R = lambda p: json.loads((ROOT / p).read_text(encoding="utf-8"))
CATS = R("data/categories.json")
LISTINGS = sorted((json.loads(p.read_text(encoding="utf-8")) for p in (ROOT / "data/listings").glob("*.json")), key=lambda r: r["id"])
ORGS = [json.loads(p.read_text(encoding="utf-8")) for p in sorted((ROOT / "data/organizations").glob("*.json"))]
PHOTOS = {p["id"]: p for p in R("data/photos.json")}            # the database's 83 photos (all are in the tractor set too)
TRACTORS = R("data/tractor-photos.json")                        # the gallery's 378 photos
LABELS = R("data/tractor-labels.json") if (ROOT / "data/tractor-labels.json").exists() else {}   # tools/label_tractors.py
esc = lambda s: html.escape(str(s if s is not None else ""), quote=True)
REPO = "https://github.com/jcali0351/onlyfarms/blob/main/"

by_src = {t["src"]: t for t in TRACTORS}
def tractor_for(photo_id):
    p = PHOTOS.get(photo_id)
    return by_src.get(p["url"]) if p else None
def find(prefix):
    return next(t for t in TRACTORS if t["f"].startswith(prefix))

def slug_of(t):
    return re.sub(r"-[0-9a-f]{8}\.webp$", "", t["f"])[:60].strip("-")
seen = {}
for t in TRACTORS:
    s = slug_of(t); n = seen.get(s, 0); seen[s] = n + 1
    t["slug"] = s if not n else f"{s[:56]}-{n + 1}"

def credit_html(t):
    lic = f'<a href="{esc(t["licUrl"])}">{esc(t["lic"])}</a>' if t.get("licUrl") else esc(t["lic"])
    where = "Wikimedia Commons" if "commons.wikimedia.org" in t["src"] else "source"
    return f'{esc(t["by"] or "Unknown photographer")}, {lic}, via <a href="{esc(t["src"])}">{where}</a>'

# ----------------------------------------------------------------------------------------- tractor photos
WORK = [("field", "In the field"), ("harvest", "Hay and harvest"), ("winter", "Winter work"), ("shows", "Shows and rallies"), ("details", "Up close")]
WORK_NAMES = [w for _, w in WORK] + ["Around the farm"]
ERA = {"vintage": "Vintage iron", "modern": "Modern machines"}

def tractor_entry(t):
    work = next((name for k, name in WORK if k in t["k"]), "Around the farm")
    era = ERA["vintage" if "vintage" in t["k"] else "modern"]
    rights = (f"<p>Photo: {credit_html(t)}.</p>"
              "<p>The license above applies to this photograph. Reuse it on those terms and credit the photographer as shown.</p>"
              '<p><small>Think this file appears in error? <a href="contact.html">Write to us</a> with the address of this page.</small></p>')
    lb = LABELS.get(t["f"], {})
    make = lb.get("make") or t["m"] or ""
    return {"title": t["t"], "slug": t["slug"], "data": {"picture": {"tractor": t["f"]}, "make": make if make in MAKES_ALL else "", "model": lb.get("model", ""),
            "year": str(t["y"] or ""), "work": work, "era": era, "photographed": lb.get("photographed", ""), "shows": lb.get("shows", ""),
            "photographer": t["by"], "license": t["lic"], "rights": rights}}

def alt_text(t):
    lb = LABELS.get(t["f"], {})
    return (lb.get("shows") or t["t"])[:300]

MAKES_ALL = sorted({(LABELS.get(t["f"], {}).get("make") or t["m"]) for t in TRACTORS} - {""}, key=str.lower)
TR_FIELDS = [
    {"name": "picture", "label": "Photograph", "type": "media"},
    {"name": "make", "label": "Make", "type": "select", "options": MAKES_ALL, "filter": True, "show": True},
    {"name": "model", "label": "Model", "type": "text", "show": True},
    {"name": "year", "label": "Tractor's year", "type": "text", "show": True},
    {"name": "work", "label": "The work", "type": "select", "options": WORK_NAMES, "filter": True, "show": False},
    {"name": "era", "label": "Era", "type": "select", "options": list(ERA.values()), "filter": True, "show": False},
    {"name": "photographed", "label": "Photographed", "type": "text", "show": False},
    {"name": "photographer", "label": "Photographer", "type": "text", "show": False},
    {"name": "license", "label": "License", "type": "text", "show": False},
    {"name": "shows", "label": "What the photograph shows", "type": "textarea", "show": False},
    {"name": "rights", "label": "Credit and license", "type": "rich", "show": False},
]

# ----------------------------------------------------------------------------------------- database records
SHOWN = {"land": {"acres"}, "equipment": {"year", "hours"}, "livestock": {"head"}, "services": {"service_area"}}
def rec_fields(cat):
    c = CATS[cat]
    f = [{"name": "picture", "label": "Photograph", "type": "media"},
         {"name": "kind", "label": "Type", "type": "select", "options": c["types"], "filter": True, "show": True},
         {"name": "place", "label": "Where", "type": "text", "show": True}]
    for a in c["attributes"]:
        f.append({"name": a["key"], "label": a["label"], "type": "text", "show": a["key"] in SHOWN[cat]})
    f += [{"name": "price", "label": "Price", "type": "text", "show": False},
          {"name": "precision", "label": "Map point", "type": "text", "show": False},
          {"name": "contributor", "label": "Contributor", "type": "text", "show": False},
          {"name": "organization", "label": "Organization", "type": "text", "show": False},
          {"name": "record_id", "label": "Record id", "type": "text", "show": False},
          {"name": "updated", "label": "Last updated", "type": "text", "show": False},
          {"name": "summary", "label": "Summary", "type": "textarea", "show": False, "required": True},
          {"name": "details", "label": "About this record", "type": "rich", "show": False},
          {"name": "context", "label": "Official context", "type": "rich", "show": False},
          {"name": "photo", "label": "Photo credit", "type": "rich", "show": False}]
    return f

PRECISION = {"county": "County level", "approximate": "Rounded to about a kilometre", "exact_consented": "Exact point, with the contributor's consent"}
def fmt(a, v):
    if v in (None, ""): return ""
    if a["type"] == "number":
        v = f"{v:,}" if isinstance(v, int) and v >= 10000 else str(v)
        return f'{v} {a["unit"]}' if a.get("unit") else v
    return str(v)

orgs = {o["id"]: o for o in ORGS}
def record_entry(r):
    c = CATS[r["category"]]
    d = {"kind": r["type"], "place": f'{r["county"]}, {r["state"]}'}
    for a in c["attributes"]:
        d[a["key"]] = fmt(a, r["attributes"].get(a["key"]))
    t = tractor_for(r["photos"][0]) if r.get("photos") else None
    d["picture"] = {"tractor": t["f"]} if t else ""
    o = orgs.get(r.get("org"))
    d.update(price=r.get("price_text", ""), precision=PRECISION.get(r["location_precision"], ""), contributor=r["contributor"],
             organization=o["name"] if o else "", record_id=r["id"], updated=r["updated_at"], summary=r["summary"])
    paras = "".join(f"<p>{esc(p)}</p>" for p in r["description"].split("\n\n") if p.strip())
    note = ('<p class="of-note"><span class="of-example">Example</span> This record is an illustration of the format, '
            "not a real tract, machine, herd or service. Real records replace the examples as people submit them.</p>") if r.get("example") else ""
    d["details"] = note + paras + ("<p>Every value above is the contributor's own statement. Only Farms reviews records for scope, spam, "
                                   'scams and privacy, but does not inspect land, machines or animals. Spot a problem? <a href="contact.html">Report this record</a> '
                                   f"and quote its id, {esc(r['id'])}.</p>")
    ctx = []
    if r["category"] == "land":
        ctx += [f'<li><a href="https://websoilsurvey.nrcs.usda.gov/app/">USDA NRCS Web Soil Survey</a>: soil map units and farmland class for {esc(r["county"])}.</li>',
                f'<li><a href="https://www.nass.usda.gov/Quick_Stats/">USDA NASS Quick Stats</a>: county agricultural statistics (FIPS {esc(r.get("fips", ""))}).</li>',
                '<li><a href="https://www.nass.usda.gov/Research_and_Science/Cropland/Release/index.php">USDA NASS Cropland Data Layer</a>: what was grown in the area, year by year.</li>']
    if r["category"] == "livestock":
        ctx.append("<li>Livestock records publish the county only, never a farm, barn or pasture point, for biosecurity and theft reasons. Follow your state's rules on moving and selling animals.</li>")
    ctx.append(f'<li>This record as open data: <a href="{REPO}data/listings/{esc(r["id"])}.json">data/listings/{esc(r["id"])}.json</a> (ODbL 1.0; record text CC BY 4.0).</li>')
    d["context"] = "<ul>" + "".join(ctx) + "</ul>"
    d["photo"] = (f'<p>Photo: {credit_html(t)}. The photograph illustrates the kind of record; it is not of this example.</p>' if t and r.get("example")
                  else (f"<p>Photo: {credit_html(t)}.</p>" if t else ""))
    return {"title": r["title"], "slug": r["slug"], "data": d}

ORG_FIELDS = [{"name": "kind", "label": "Kind", "type": "text", "show": True}, {"name": "place", "label": "Where", "type": "text", "show": True},
              {"name": "summary", "label": "About", "type": "textarea", "show": False, "required": True},
              {"name": "records", "label": "Records", "type": "rich", "show": False}]
def org_entry(o):
    recs = [r for r in LISTINGS if r.get("org") == o["id"]]
    note = '<p class="of-note"><span class="of-example">Example</span> An illustration of an organization profile, not a real business.</p>' if o.get("example") else ""
    return {"title": o["name"], "slug": o["slug"], "data": {"kind": o["kind"], "place": f'{o["county"]}, {o["state"]}', "summary": o["bio"],
            "records": note + "<ul>" + "".join(f'<li><a href="{r["category"]}-{r["slug"]}.html">{esc(r["title"])}</a></li>' for r in recs) + "</ul>"}}

CONTENT = {"tractors": {"name": "Tractor photos", "singular": "Tractor photo", "slug": "tractor", "fields": TR_FIELDS}}
for cat in ("land", "equipment", "livestock", "services"):
    CONTENT[cat] = {"name": CATS[cat]["title"], "singular": CATS[cat]["singular"], "slug": cat, "fields": rec_fields(cat)}
CONTENT["orgs"] = {"name": "Organizations", "singular": "Organization", "slug": "organizations", "fields": ORG_FIELDS}

ENTRIES = {"tractors": [tractor_entry(t) for t in TRACTORS], "orgs": [org_entry(o) for o in ORGS]}
for cat in ("land", "equipment", "livestock", "services"):
    ENTRIES[cat] = [record_entry(r) for r in LISTINGS if r["category"] == cat]

# ----------------------------------------------------------------------------------------- page text from pages/*.html
FIX = [(r'href="(?:\{\{pre\}\})?browse\.html[^"]*"', 'href="database.html"'), (r'href="(?:\{\{pre\}\})?(land|equipment|livestock|services)/"', 'href="database.html"'),
       (r'href="(?:\{\{pre\}\})?contact\.html\?topic=[a-z]+"', 'href="contact.html"'), (r'href="data/([a-z]+\.json)"', rf'href="{REPO}data/\1"'),
       (r"\{\{pre\}\}", ""), (r"\{\{icon:[a-z-]+\}\}\s*", ""), (r'href="credits\.html"', 'href="credits.html"')]
def prose(name):
    s = (ROOT / f"pages/{name}.html").read_text(encoding="utf-8")
    h1 = re.search(r"<h1>(.*?)</h1>", s, re.S).group(1)
    lead = (re.search(r'<p class="lead">(.*?)</p>', s, re.S) or [None, ""])[1]
    body = re.search(r'<div class="wrap narrow prose">(.*)</div>\s*$', s, re.S).group(1)
    for a, b in FIX: body = re.sub(a, b, body)
    return h1, lead, re.sub(r"\n\s*", "\n", body).strip()

TEXT = {n: prose(n) for n in ("about", "sources", "data", "guidelines", "privacy", "terms")}
def swap(name, old, new):
    h, l, b = TEXT[name]; assert old in b, (name, old); TEXT[name] = (h, l, b.replace(old, new))
swap("about", "<p>The site is a static website on GitHub Pages. Published records live as public JSON in the",
     "<p>The site runs on the Tenshi CMS, the same system as Tenshi Systems' other public projects. Published records also live as public JSON in the")
swap("about", "<h2>Who stewards it</h2>",
     "<h2>The tractor gallery</h2>\n<p>Only Farms began as two sites: this database and a gallery of tractors at work. They are one site now. The "
     '<a href="tractors.html">tractor gallery</a> holds ' + str(len(TRACTORS)) + " photographs of farm tractors, from 1920s steel-wheeled giants to "
     "today's GPS-guided field machines, out ploughing, haying, harvesting and clearing snow. Every one comes from an open collection such as "
     "Wikimedia Commons and carries its photographer and license on its own page.</p>\n<h2>Who stewards it</h2>")
swap("sources", "<p>The map is drawn with <a href=\"https://maplibre.org/\">MapLibre GL JS</a> (BSD license) using tiles from <a href=\"https://openfreemap.org/\">OpenFreeMap</a>, built from <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a> data (© OpenStreetMap contributors, ODbL). We do not use the openstreetmap.org tile servers, following the OSM Foundation's tile usage policy.</p>",
     "<p>The map of records is the embedded <a href=\"https://www.openstreetmap.org/\">OpenStreetMap</a> map (© <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap contributors</a>, ODbL). Points are county centres or rounded to about a kilometre, never a house or a barn.</p>")
swap("sources", "<p>The photographs on the site are from Wikimedia Commons, each credited with its photographer and license. See <a href=\"credits.html\">Photo credits</a>.</p>",
     f"<p>The photographs on the site, including all {len(TRACTORS)} in the <a href=\"tractors.html\">tractor gallery</a>, come from Wikimedia Commons and other open collections. Each one is credited with its photographer and license on its own page. See <a href=\"credits.html\">Photo credits</a>.</p>")
swap("privacy", "<p>The site has no accounts, no advertising and no tracking cookies. Like every website, the host (GitHub Pages) keeps standard server logs. The map loads tiles from OpenFreeMap, which sees the map area your browser asks for.</p>",
     "<p>The site has no accounts, no advertising and no tracking cookies. Like every website, the host (Tenshi Systems) keeps standard server logs. The record map is OpenStreetMap's embedded map, which sees the map area your browser asks for.</p>")
swap("privacy", "the form sends what you typed (including your name and email) to the project inbox through <a href=\"https://formsubmit.co/\">FormSubmit</a>, an email-forwarding service.",
     "the form sends what you typed (including your name and email) to the project inbox.")
# the data page's snapshot table is filled by script on the old site; here it links the snapshot list instead
h, l, b = TEXT["data"]
b = re.sub(r'<div class="callout">.*?</div>\s*</div>', f'<p><a class="btn" href="{REPO}data/latest.json">Open latest.json</a> &nbsp; {len(LISTINGS)} published records.</p>', b, flags=re.S)
b = re.sub(r'<table id="d-snaps">.*?</table>', f'<p>The list of snapshots, with counts and checksums, is <a href="{REPO}data/exports.json">data/exports.json</a>.</p>', b, flags=re.S)
b = b.replace("<td><code>&lt;category&gt;/&lt;record&gt;.json</code></td>", f'<td><a href="{REPO}data/listings">data/listings/</a></td>')
TEXT["data"] = (h, l, b)

journal = (ROOT / "pages/journal/the-gate-is-open.html").read_text(encoding="utf-8")
jbody = re.search(r'<p class="lead">.*?</article>', journal, re.S).group(0).replace("</article>", "")
jbody = re.sub(r"<figure.*?</figure>", "", jbody, flags=re.S)
for a, b2 in FIX: jbody = re.sub(a, b2, jbody)
jbody = jbody.replace('<p class="lead">', "<p>").replace(
    "<li>Twelve example records,", f'<li>The <a href="tractors.html">tractor gallery</a>: {len(TRACTORS)} photographs of tractors at work, each credited.</li>\n<li>Twelve example records,')

# ----------------------------------------------------------------------------------------- pictures
HERO = [find(p)["f"] for p in ("tractor-ploughing-at-autumn-sunset", "silage-windrows-and-tractor-1", "fendt-716-vario", "baling-hay-with-accumulator",
                                "farmer-and-tractor-planting", "massey-ferguson-263as-in-the-snow", "field-marshall-tractor-green")]
DECADES = [("1920s", "1920-moline-tractor-with-plough"), ("1920s", "1929-john-deere-tractor"), ("1930s", "1930-farmall-regular"), ("1940s", "1942-mccormick-deering-farmall-h"),
           ("1940s", "1947-mccormick-farmall-cub"), ("1960s", "1967-john-deere-model-4020"), ("1970s", "deutz-d10006-1972"), ("1980s", "massey-ferguson-274s-from-1985"),
           ("2000s", "fendt-924-vario"), ("2020s", "john-deere-8r-410"), ("2020s", "2023-cox-farms-tractor")]
DECADES = [(lab, find(p)) for lab, p in DECADES]
SEASONS = [("Spring", "Ground is worked and seed goes in.", "farmer-and-tractor-planting"), ("Summer", "Hay is cut, rowed, baled and stacked.", "baling-hay-with-accumulator"),
           ("Autumn", "Grain ripens and the harvest comes in.", "farm-equipment-hero-1"), ("Winter", "The tractor clears the lane and feeds the stock.", "massey-ferguson-263as-in-the-snow")]
SEASONS = [(a, b, find(c)) for a, b, c in SEASONS]
CAT_PIC = {"land": "tractor-and-farm-in-farlev-sweden", "equipment": "fendt-716-vario", "livestock": "tractor-moving-a-hay-bale-past-cattle", "services": "baling-hay-with-accumulator"}
CAT_PIC = {k: find(v)["f"] for k, v in CAT_PIC.items()}
PLACES = [{"name": r["title"][:80], "address": f'{r["county"]}, {r["state"]}', "latitude": str(r["location_public"]["lat"]), "longitude": str(r["location_public"]["lng"])}
          for r in LISTINGS][:12]
counts = {"tractors": len(TRACTORS), "makes": len({t["m"] for t in TRACTORS if t["m"]}), "records": len(LISTINGS),
          "work": {name: sum(1 for e in ENTRIES["tractors"] if e["data"]["work"] == name) for name in WORK_NAMES}}

LF = R("data/localfood/index.json")
LF_FILES = sorted(p.name for p in (ROOT / "data/localfood").glob("*.json"))
lf_kind = {}
for c in LF["counts"].values():
    for k, n in c.items(): lf_kind[k] = lf_kind.get(k, 0) + n
counts["lf"] = {"total": LF["total"], "states": len(LF["counts"]), "fetched": LF["fetched"], **lf_kind}

swap("sources", "<tr><td><a href=\"https://www.data.gov/\">data.gov</a></td>",
     '<tr><td><a href="https://www.usdalocalfoodportal.com/">USDA AMS Local Food Directories</a></td><td>The U.S. Department of Agriculture&rsquo;s directories of farmers markets, on-farm markets, CSAs, food hubs and agritourism operations, listed by the operations themselves and offered for public download.</td>'
     '<td>The <a href="local-food.html">Local food</a> directory, credited to USDA AMS. Names, towns, products, seasons and payment only: no personal names, phones or emails; street addresses only for markets and food hubs.</td></tr>\n'
     "<tr><td><a href=\"https://www.data.gov/\">data.gov</a></td>")
swap("data", "<tr><td><a href=\"https://github.com/jcali0351/onlyfarms/blob/main/data/schema.json\">",
     f'<tr><td><a href="{REPO}data/localfood">data/localfood/</a></td><td>The Local food directory: one file per state, from the USDA Local Food Directories (fetched {LF["fetched"]}), and index.json with the counts. Credit USDA AMS when you reuse it.</td></tr>\n'
     "<tr><td><a href=\"https://github.com/jcali0351/onlyfarms/blob/main/data/schema.json\">")
swap("privacy", "<h2>What we collect</h2>",
     "<h2>The Local food directory</h2>\n<p>The <a href=\"local-food.html\">Local food</a> directory republishes listings that markets and farms placed in the USDA Local Food Directories for the public. We keep the business name, town, products, season and payment details. We leave out personal names, phone numbers and email addresses, show a street address only for farmers markets and food hubs, and round a farm's map point to about a kilometre. To change a listing, update it at the USDA directory; to have it removed here, <a href=\"contact.html\">write to us</a> with its listing number.</p>\n<h2>What we collect</h2>")

DATA = {"content": CONTENT, "lf_files": LF_FILES, "entries": ENTRIES, "tractors": [{"f": t["f"], "src": t["src"], "t": t["t"], "alt": alt_text(t)} for t in TRACTORS], "hero": HERO,
        "decades": [{"label": lab, "f": t["f"], "title": t["t"], "slug": t["slug"]} for lab, t in DECADES],
        "seasons": [{"name": a, "text": b, "f": t["f"]} for a, b, t in SEASONS], "catpic": CAT_PIC, "places": PLACES, "text": TEXT, "journal": jbody,
        "counts": counts, "cats": {k: {"title": v["title"], "blurb": v["blurb"]} for k, v in CATS.items()}}

ZILLOW = ('<p>Only Farms doesn’t copy commercial listings, but these links open Zillow’s own search of land and lots for sale in each state, '
          'where farmland, ranches and acreage are listed by agents and owners. Zillow and its listing agents own those listings; Only Farms has no part in them and gets nothing from them.</p>'
          '<ul class="of-states">' + "".join(f'<li><a href="https://www.zillow.com/{k.lower()}/land/" target="_blank" rel="noopener">{v}</a></li>' for k, v in {'AL': 'Alabama', 'AK': 'Alaska', 'AZ': 'Arizona', 'AR': 'Arkansas', 'CA': 'California', 'CO': 'Colorado', 'CT': 'Connecticut', 'DE': 'Delaware', 'DC': 'District of Columbia', 'FL': 'Florida', 'GA': 'Georgia', 'HI': 'Hawaii', 'ID': 'Idaho', 'IL': 'Illinois', 'IN': 'Indiana', 'IA': 'Iowa', 'KS': 'Kansas', 'KY': 'Kentucky', 'LA': 'Louisiana', 'ME': 'Maine', 'MD': 'Maryland', 'MA': 'Massachusetts', 'MI': 'Michigan', 'MN': 'Minnesota', 'MS': 'Mississippi', 'MO': 'Missouri', 'MT': 'Montana', 'NE': 'Nebraska', 'NV': 'Nevada', 'NH': 'New Hampshire', 'NJ': 'New Jersey', 'NM': 'New Mexico', 'NY': 'New York', 'NC': 'North Carolina', 'ND': 'North Dakota', 'OH': 'Ohio', 'OK': 'Oklahoma', 'OR': 'Oregon', 'PA': 'Pennsylvania', 'RI': 'Rhode Island', 'SC': 'South Carolina', 'SD': 'South Dakota', 'TN': 'Tennessee', 'TX': 'Texas', 'UT': 'Utah', 'VT': 'Vermont', 'VA': 'Virginia', 'WA': 'Washington', 'WV': 'West Virginia', 'WI': 'Wisconsin', 'WY': 'Wyoming'}.items()) + "</ul>")
DATA["zillow"] = ZILLOW
PAGES_JS = r"""
  const SOILS_BLOCKS = () => [
    nb("text", { heading: "Soil lookup", body: "<p>What's in the ground at a farm, a field or an address: the USDA soil map units within about a kilometre, how much of that is prime farmland, each soil's land capability class and its drainage. Type a place or use your location.</p>" }),
    nb("html", { html: '<div class="of-soil"><p>The soil lookup needs JavaScript. Use the USDA <a href="https://websoilsurvey.nrcs.usda.gov/app/">Web Soil Survey</a>.</p></div>' }),
    nb("text", { heading: "", body: "<p><small>Sources: the <a href=\"https://www.nrcs.usda.gov/resources/data-and-reports/soil-survey-geographic-database-ssurgo\">Soil Survey Geographic Database</a> of the USDA Natural Resources Conservation Service and the National Cooperative Soil Survey, through <a href=\"https://sdmdataaccess.nrcs.usda.gov/\">Soil Data Access</a> (public domain); place search by <a href=\"https://nominatim.org/\">Nominatim</a>, © OpenStreetMap contributors. Your location is sent only to those services, and only when you ask.</small></p>" }),
  ];
  const C = DATA.counts, T = DATA.text;
  const prosePage = (k) => [nb("text", { heading: T[k][0], body: T[k][1] ? "<p>" + T[k][1] + "</p>" : "" }), nb("html", { html: '<div class="of-prose">' + T[k][2] + "</div>" })];
  const cat = (k, link) => ({ image: String(media[DATA.catpic[k]] || ""), heading: DATA.cats[k].title, text: "<p>" + DATA.cats[k].blurb + "</p>", button_text: DATA.cats[k].title + " records", button_link: link });
  order.push(await page("index", "Home", [
    nb("hero", { kicker: "The open database for American agriculture", heading: "Only Farms",
      text: "Land, equipment, livestock and farm services in one public place you can browse, submit to and download, and a gallery of " + C.tractors + " tractors at work, from 1920s steel-wheeled giants to today's GPS-guided field machines.",
      button_text: "Browse the database", button_link: "database", call_button: false, image: media[DATA.hero[0]] || "", layout: "background" }),
    nb("gallery", { heading: "", source: "tag", tag: "hero-slide", layout: "grid", columns: "4", captions: true, lightbox: true, limit: 8 }),
    nb("columns", { heading: "Four kinds of record", style: "cards", picture: "wide", areas: [cat("land", "database"), cat("equipment", "database"), cat("livestock", "database"), cat("services", "database")] }),
    nb("text", { heading: "Find local food near you", body: "<p>" + C.lf.total.toLocaleString("en-US") + " farmers markets, on-farm markets, CSAs, food hubs and agritourism farms in " + C.lf.states + " states and territories, from the USDA Local Food Directories. Choose a state, narrow it to markets that take SNAP, or search for honey, apples or grass-fed beef.</p><p><a class=\"btn\" href=\"local-food.html\">Open the local food directory</a></p>" }),
    nb("columns", { heading: "How the database works", style: "lined", areas: [
      { heading: "Browse", text: "<p>Search by place and category. Open any published record. No account is required to look.</p>", button_text: "Browse the database", button_link: "database" },
      { heading: "Submit", text: "<p>Farmers, landowners, dealers and groups can add a record. A person reviews every new record before it goes public.</p>", button_text: "Submit a record", button_link: "submit" },
      { heading: "Download", text: "<p>Published records are open data, with a written license and a documented schema. Official USDA and Census layers are credited, never relabeled as ours.</p>", button_text: "Open data", button_link: "data" } ] }),
    nb("text", { heading: "The database is just opening", body: "<p>The " + C.records + " records here today are examples, each marked Example, that show what a land, equipment, livestock and service record looks like. Real records go up as people submit them and they pass review.</p><p><small>Only Farms is a free public project from Tenshi Systems. It is a database and a directory, not a broker, not an auction house, and not a party to any sale.</small></p>" }),
    coll("tractors", { heading: "From the tractor gallery", intro: "Ploughing, haying, harvest, winter work and county shows, " + C.tractors + " photographs in all, every one credited to its photographer.", columns: "4", limit: 8, search: false, filters: false }),
    nb("columns", { heading: "Every season has its job", style: "plain", picture: "wide", areas: DATA.seasons.map((s) => ({ image: String(media[s.f] || ""), heading: s.name, text: "<p>" + s.text + "</p>", button_text: "", button_link: "" })) }),
    nb("text", { heading: "Built on public sources, and honest about them", body: "<p>Reference links and county context draw on public sources, including USDA soil and crop-cover data and U.S. Census TIGER/Line county boundaries. In 2025 the United States had 1,865,000 farms and 873,950,000 acres in farms (USDA NASS), and in 2026 average farm real estate was worth $4,500 an acre (USDA NASS). Those figures describe American agriculture; they are not a count of records on Only Farms. See <a href=\"sources.html\">Data sources</a> for every link and license.</p>" }),
    nb("cta", { heading: "Have a tract, a machine, a herd or a service to list?", text: "Send it for review. Your email never goes on the site, and the map shows the county, not your house.", button_text: "Submit a record", button_link: "submit" }),
  ], { in_menu: true, seo_title: "Only Farms — The Open Database for American Agriculture", seo_description: "A free, open database of American farmland, equipment, livestock and farm services, and a gallery of " + C.tractors + " tractor photographs, every one credited." }));
  order.push(await page("database", "Database", [
    nb("text", { heading: "Browse the database", body: "<p>Every published record, by category. Open a record for its full details, its official context and its open-data file. Filter each list by type or search it.</p><p class=\"of-note\"><span class=\"of-example\">Example</span> The records today are examples that show the format. Real records replace them as they pass review.</p>" }),
    nb("map", { heading: "Records on the map", provider: "openstreetmap", places: DATA.places, zoom: 4, height: "large", directions_button: false, directions_link: false, show_list: true }),
    coll("land", { heading: "Land", intro: DATA.cats.land.blurb, filters: true, search: true }),
    nb("text", { heading: "Land for sale on Zillow", body: DATA.zillow }),
    coll("equipment", { heading: "Equipment", intro: DATA.cats.equipment.blurb, filters: true, search: true }),
    coll("livestock", { heading: "Livestock", intro: DATA.cats.livestock.blurb + " Livestock records always publish the county only.", filters: true, search: true }),
    coll("services", { heading: "Services", intro: DATA.cats.services.blurb, filters: true, search: true }),
    coll("orgs", { heading: "Organizations", intro: "Dealers, co-ops and sale barns that publish their records here, with one shared inbox instead of a salesperson's personal phone number.", layout: "list", filters: false, search: false }),
  ], { seo_description: "Browse Only Farms records of American farmland, equipment, livestock and farm services, on a map and by category." }));
  order.push(await page("local-food", "Local food", [
    nb("text", { heading: "Local food directory", body: "<p>" + C.lf.total.toLocaleString("en-US") + " places to buy straight from farmers: " + C.lf.farmersmarket.toLocaleString("en-US") + " farmers markets, " + C.lf.onfarmmarket.toLocaleString("en-US") + " on-farm markets, " + C.lf.csa.toLocaleString("en-US") + " CSAs, " + C.lf.foodhub.toLocaleString("en-US") + " food hubs and " + C.lf.agritourism.toLocaleString("en-US") + " agritourism farms. Choose a state, then narrow by kind, by SNAP or by a word such as a town, a product or a growing method.</p><p><small>From the <a href=\"https://www.usdalocalfoodportal.com/\">USDA Local Food Directories</a> (USDA Agricultural Marketing Service), where markets and farms list themselves; fetched " + C.lf.fetched + ". Listings change with the seasons: check dates and hours with the market or farm before you go. Run a market or farm? Update your listing at the USDA directory.</small></p>" }),
    nb("html", { html: '<div class="of-lf" id="directory"><p>Loading the directory. It needs JavaScript; the same data is in the <a href="data.html">open data</a>.</p></div>' }),
  ], { seo_description: "Farmers markets, on-farm markets, CSAs, food hubs and agritourism farms across the United States, by state, from the USDA Local Food Directories." }));
  order.push(await page("weather", "Farm weather", [
    nb("text", { heading: "Farm weather", body: "<p>The National Weather Service forecast and any active alerts (frost, freeze, storms, heat) for a farm, a town or a ZIP code, with this week's U.S. Drought Monitor map for the state. Type a place or use your location; the page remembers it for next time, in this browser only.</p>" }),
    nb("html", { html: '<div class="of-wx"><p>The weather needs JavaScript. Use <a href="https://www.weather.gov/">weather.gov</a> and the <a href="https://droughtmonitor.unl.edu/">U.S. Drought Monitor</a>.</p></div>' }),
    nb("text", { heading: "", body: "<p><small>Sources: forecasts and alerts from the <a href=\"https://www.weather.gov/\">National Weather Service</a> (NOAA, public domain); drought maps from the <a href=\"https://droughtmonitor.unl.edu/\">U.S. Drought Monitor</a>, produced by the National Drought Mitigation Center at the University of Nebraska–Lincoln with USDA and NOAA; place search by <a href=\"https://nominatim.org/\">Nominatim</a>, © OpenStreetMap contributors. Your location is sent only to those services, and only when you ask.</small></p>" }),
  ], { seo_description: "National Weather Service forecasts, frost and freeze alerts and the U.S. Drought Monitor map for any U.S. farm or town." }));
  order.push(await page("soils", "Soil lookup", SOILS_BLOCKS(), { in_menu: false, seo_description: "The USDA soil map units, prime farmland share, capability class and drainage around any U.S. farm, field or address, from the NRCS soil survey." }));
  order.push(await page("tractors", "Tractors", [
    nb("text", { heading: "Every tractor in the barn", body: "<p>" + C.tractors + " photographs of farm tractors and the work they do, from " + C.makes + " makes, Allis to Zetor: in the field (" + C.work["In the field"] + "), at hay and harvest (" + C.work["Hay and harvest"] + "), in winter (" + C.work["Winter work"] + "), at shows and rallies (" + C.work["Shows and rallies"] + ") and up close (" + C.work["Up close"] + "). Filter by the work or the era, or search by make. Open any photograph for its photographer and license.</p>" }),
    coll("tractors", { heading: "The gallery", columns: "4", filters: true, search: true }),
  ], { seo_description: C.tractors + " tractor photographs from open collections, by the work they do and by era, every one credited." }));
  order.push(await page("decades", "Through the decades", [
    nb("text", { heading: "A hundred years on four wheels", body: "<p>From steel lugs and kerosene to cabs, tracks and computers. Each photograph below is dated by its title or its source; open one for its full record, or see the whole <a href=\"tractors.html\">gallery</a>.</p>" }),
    ...[[0, 4], [4, 8], [8, 11]].map(([a, b]) => nb("columns", { heading: "", style: "cards", picture: "wide", areas: DATA.decades.slice(a, b).map((d) => ({ image: String(media[d.f] || ""), heading: d.label, text: "<p>" + d.title + "</p>", button_text: "Open", button_link: "tractor-" + d.slug })) })),
  ], { seo_description: "Farm tractors through the decades, from the 1920s to the 2020s, in openly licensed photographs." }));
  order.push(await page("journal", "Journal", [
    nb("text", { heading: "The gate is open", body: "<p><small>November 29, 2026 · Release</small></p>" + DATA.journal }),
  ], { seo_description: "Only Farms is live: a free, open database for American land, equipment, livestock and farm services. What is on day one, and how to help." }));
  order.push(await page("about", "About", prosePage("about")));
  order.push(await page("sources", "Data sources", prosePage("sources"), { in_menu: false }));
  order.push(await page("data", "Open data", prosePage("data"), { in_menu: false }));
  order.push(await page("guidelines", "Contributor guidelines", prosePage("guidelines"), { in_menu: false }));
  order.push(await page("credits", "Photo credits", [nb("text", { heading: "Photo credits", body: "<p>Every photograph on Only Farms comes from Wikimedia Commons or another open collection. Each one has its own page in the <a href=\"tractors.html\">tractor gallery</a> with the photographer's name, the license and a link to the source file; record pages credit their photo too. Most are CC0, public domain, CC BY or CC BY-SA.</p><p>Reuse a photograph on the terms of its own license and credit the photographer as shown. The database license doesn't relicense any photo.</p><p>Think a file appears in error? <a href=\"contact.html\">Write to us</a> with the address of its page.</p>" })], { in_menu: false }));
  order.push(await page("submit", "Submit a record", [
    nb("text", { heading: "Submit a record", body: "<p>A tract, a machine, a herd or a service. A person reviews every record before it is published, and may write to ask for changes. Your name and email stay private; the record shows the display name you choose.</p><p>Please read the <a href=\"guidelines.html\">contributor guidelines</a> first. Don't put an exact address or the location of a house, barn or pasture in any field.</p>" }),
    nb("contact_form", { preset: "custom", heading: "Your record", success_message: "Thank you. Your record is in the review queue; we'll write if we have questions.", consent: true,
      consent_text: "I have the right to share this record, it is true to the best of my knowledge, and its public fields may be published under the ODbL 1.0 (my text under CC BY 4.0).",
      fields: [{ label: "Category", type: "select", required: true, options: "Land, Equipment, Livestock, Services" },
               { label: "Type (for example Farmland, Tractor, Cattle, Custom field work)", type: "text", required: true },
               { label: "Title", type: "text", required: true }, { label: "Short summary", type: "textarea", required: true },
               { label: "Details: acres, make, model, year, hours, breed, head or service area", type: "textarea" },
               { label: "Price, if you want to state one", type: "text" },
               { label: "State", type: "text", required: true }, { label: "County", type: "text", required: true },
               { label: "How precise should the public map point be?", type: "select", options: "County level (the default), Approximate: rounded to about a kilometre" },
               { label: "Your name (private)", type: "text", required: true }, { label: "Your email (private)", type: "email", required: true },
               { label: "Name to show on the record", type: "text" }] }),
  ], { in_menu: false }));
  order.push(await page("contact", "Contact", [
    nb("text", { heading: "Contact", body: "<p>Report a record (scam, stolen equipment, privacy, wrong details), change or withdraw your record, publish records as an organization, ask about the data, or send a tractor story. A person reads every message, and reports of scams, stolen equipment and privacy problems are handled first.</p>" }),
    nb("contact_form", { preset: "custom", heading: "Send a message", success_message: "Thank you. A person will read your message and reply by email.",
      fields: [{ label: "What is this about?", type: "select", required: true, options: "Report a record, Change or withdraw my record, Publish records as an organization, Data license or schema question, A tractor story or photo, Press, Something else" },
               { label: "Record id, if this is about a record", type: "text" }, { label: "Your name", type: "text", required: true },
               { label: "Your email", type: "email", required: true }, { label: "Message", type: "textarea", required: true }] }),
  ], { in_menu: false }));
  order.push(await page("privacy", "Privacy", prosePage("privacy"), { in_menu: false }));
  order.push(await page("terms", "Terms", prosePage("terms"), { in_menu: false }));
"""

script = f"""/* Only Farms → Tenshi CMS builder. Generated by tools/cms_site.py; run in a tab signed in to the CMS. */
(async () => {{
  const DATA = {json.dumps(DATA, ensure_ascii=False)};
  const OF = Object.assign({{ deploy: true, raw: "https://raw.githubusercontent.com/jcali0351/onlyfarms/main/" }}, window.OF || {{}});
  const LOG = (window.OF_LOG = []); window.OF_DONE = false;
  const say = (m) => {{ LOG.push(m); console.log("[Only Farms]", m); }};
  async function api(method, url, body, form) {{
    for (let i = 0; i < 5; i++) {{
      const r = await fetch(url, {{ method, headers: form ? {{ "X-Tenshi": "1" }} : {{ "X-Tenshi": "1", "Content-Type": "application/json" }}, body: form || (body ? JSON.stringify(body) : undefined), credentials: "same-origin" }});
      const t = await r.text();
      if (r.ok) {{ try {{ return t ? JSON.parse(t) : {{}}; }} catch (e) {{ return t; }} }}
      if (r.status === 429 || r.status >= 500) {{ await new Promise((res) => setTimeout(res, 2000 * (i + 1))); continue; }}
      throw new Error(method + " " + url + " → " + r.status + " " + t.slice(0, 400));
    }}
    throw new Error(method + " " + url + " failed after retries");
  }}
  async function pool(items, n, fn) {{
    let i = 0;
    await Promise.all(Array.from({{ length: n }}, async () => {{ while (i < items.length) {{ const k = i++; try {{ await fn(items[k], k); }} catch (e) {{ say("error: " + e.message); }} }} }}));
  }}
  const raw = (p) => fetch(OF.raw + p).then((r) => {{ if (!r.ok) throw new Error(p + " " + r.status); return r; }});
  const nb = (type, data) => ({{ id: Math.random().toString(16).slice(2, 10), type, data }});

  // 1. the template: a copy of Atlas with the Only Farms styles, script and tab icon (never edits Atlas itself)
  const TPL = "only-farms";
  const tl = await (await fetch("/templates")).text();
  if (!tl.includes('/templates/' + TPL + '"')) {{ const t = await api("POST", "/api/templates", {{ name: "Only Farms", from: "atlas" }}); say("template " + t.id); }}
  const atlasCss = await (await fetch("/t/atlas/style.css")).text(), atlasJs = await (await fetch("/t/atlas/site.js")).text();
  await api("PUT", "/api/templates/" + TPL + "/file", {{ path: "style.css", text: atlasCss + "\\n" + await (await raw("cms/farm.css")).text() }});
  await api("PUT", "/api/templates/" + TPL + "/file", {{ path: "site.js", text: atlasJs + "\\n" + await (await raw("cms/farm.js")).text() }});
  await api("PUT", "/api/templates/" + TPL + "/file", {{ path: "favicon.svg", text: await (await raw("img/brand/favicon.svg")).text() }});
  await pool(DATA.lf_files, 4, async (f) => {{ await api("PUT", "/api/templates/" + TPL + "/file", {{ path: "localfood/" + f, text: await (await raw("data/localfood/" + f)).text() }}); }});
  say("local food files: " + DATA.lf_files.length);
  const lh = new DOMParser().parseFromString(await (await fetch("/templates/" + TPL + "?file=layout.html.j2")).text(), "text/html").querySelector("textarea");
  if (lh && lh.value) {{
    const ICON = '  <link rel="icon" href="{{{{ asset(' + "'favicon.svg'" + ') }}}}" type="image/svg+xml">';
    const lay = lh.value.split(String.fromCharCode(10)).map((l) => l.includes('rel="icon"') ? ICON : l).join(String.fromCharCode(10));
    if (lay !== lh.value) await api("PUT", "/api/templates/" + TPL + "/file", {{ path: "layout.html.j2", text: lay }});
  }}
  await api("PATCH", "/api/templates/" + TPL, {{ name: "Only Farms", description: "Field green, harvest gold and cream for Only Farms, the open database for American agriculture. Copied from Atlas." }}).catch(() => {{}});
  say("template ready");

  // 2. the site
  let sid = OF.siteId;
  if (!sid) {{
    const r = await api("POST", "/api/sites", {{ name: "Only Farms", template: TPL, subdomain: "onlyfarms",
      description: "The open database for American agriculture, and a gallery of tractors at work." }});
    sid = r.site.id; say("created site " + sid);
  }}
  window.OF_SITE = sid;
  await api("POST", "/api/sites/" + sid + "/settings", {{ template: TPL, theme: {{ colors: {{ primary: "#2F5D3A", accent: "#C8962E", surface: "#FAF7F0", ink: "#2A2420" }}, fonts: {{ heading: "bitter", body: "inter" }}, radius: 6, style: "bold" }} }});
  say("theme set");

  // 3. pictures: the tractor photos from the CMS stock library (copied with their credits), and the logo
  const media = {{}};
  const stock = {{}};
  for (const cat of ["tractors", "farm-equipment"]) {{
    for (let p = 1; p < 20; p++) {{
      const r = await api("GET", "/api/stock?category=" + cat + "&per=200&page=" + p);
      for (const it of r.items || []) if (it.source_url) stock[it.source_url] = it.id;
      if (!r.items || r.items.length < 200) break;
    }}
  }}
  say("stock photos found: " + Object.keys(stock).length);
  let copied = 0, missing = [];
  await pool(DATA.tractors, 4, async (t) => {{
    const id = stock[t.src];
    if (!id) {{ missing.push(t.f); return; }}
    const m = await api("POST", "/api/sites/" + sid + "/stock/" + id);
    media[t.f] = m.id;
    if (m.alt !== t.alt) await api("PATCH", "/api/media/" + m.id, {{ alt: t.alt }});
    if (++copied % 50 === 0) say("photos in the site: " + copied);
  }});
  say("photos: " + copied + (missing.length ? ", not in the stock library: " + missing.join(", ") : ""));
  for (const f of DATA.hero) if (media[f]) await api("PATCH", "/api/media/" + media[f], {{ tags: "tractors, stock, hero-slide" }});
  const have = {{}};
  for (const m of ((await api("GET", "/api/sites/" + sid + "/media")).items || [])) if (m.title) have[m.title] = m.id;
  if (have["only-farms-logo"]) media.logo = have["only-farms-logo"];
  else {{
    const fd = new FormData(); fd.append("files", new File([await (await raw("img/brand/only-farms-logo.png")).blob()], "only-farms-logo.png", {{ type: "image/png" }}));
    const res = await api("POST", "/api/sites/" + sid + "/media", null, fd);
    media.logo = res.items[0].id;
    await api("PATCH", "/api/media/" + media.logo, {{ title: "only-farms-logo", alt: "Only Farms", caption: "Only Farms logo", category: "Brand", tags: "" }});
  }}

  // 4. business data
  await api("POST", "/api/sites/" + sid + "/profile", {{ company: {{ name: "Only Farms", tagline: "The open database for American agriculture", logo_media: media.logo || "",
    description: "Only Farms is a free, open database of American farmland, equipment, livestock and farm services, with a gallery of tractors at work. A public project from Tenshi Systems: not a broker, not an auction house, and not a party to any sale." }},
    seo: {{ title: "Only Farms — The Open Database for American Agriculture", description: "A free, open database of American farmland, equipment, livestock and farm services, and a gallery of tractors at work." }} }});

  // 5. content types and entries
  const typeIds = {{}};
  const ctHtml = await (await fetch("/sites/" + sid + "/content")).text();
  for (const [k, t] of Object.entries(DATA.content)) {{
    const m = ctHtml.match(new RegExp('/sites/' + sid + '/content/(\\\\d+)"><b>' + t.name + '</b>'));
    const body = {{ name: t.name, singular: t.singular, slug: t.slug, detail_pages: true, fields: t.fields }};
    const saved = m ? await api("PUT", "/api/content-types/" + m[1], body) : await api("POST", "/api/sites/" + sid + "/content-types", body);
    typeIds[k] = saved.id || +m[1];
  }}
  say("content types: " + JSON.stringify(typeIds));
  for (const [k, list] of Object.entries(DATA.entries)) {{
    const pg = await (await fetch("/sites/" + sid + "/content/" + typeIds[k])).text();
    const jm = pg.match(/<script id="en-data" type="application\\/json">([\\s\\S]*?)<\\/script>/);
    const had = {{}}; for (const e of (jm ? JSON.parse(jm[1]).entries || [] : [])) had[e.slug] = e.id;
    let n = 0;
    await pool(list, 4, async (e) => {{
      const data = Object.assign({{}}, e.data);
      for (const f of Object.keys(data)) if (data[f] && typeof data[f] === "object") data[f] = String(media[data[f].tractor] || "");
      const body = {{ title: e.title, slug: e.slug, data, status: "published" }};
      if (had[e.slug]) await api("PUT", "/api/entries/" + had[e.slug], body); else await api("POST", "/api/content-types/" + typeIds[k] + "/entries", body);
      n++;
    }});
    say(k + ": " + n);
  }}

  // 6. pages
  const list = await (await fetch("/sites/" + sid + "/pages")).text();
  const pages = {{}};
  list.replace(/data-id="(\\d+)"[\\s\\S]*?<small>\\/([a-z0-9-]*?)(?:\\.html)? ·/g, (_, id, slug) => {{ pages[slug || "index"] = +id; return ""; }});
  async function page(slug, title, blocks, opts) {{
    let id = pages[slug];
    if (!id) {{ const r = await api("POST", "/api/sites/" + sid + "/pages", {{ title, slug }}); id = r.id; pages[slug] = id; }}
    await api("PATCH", "/api/pages/" + id, Object.assign({{ title, blocks, in_menu: true }}, opts || {{}}));
    return id;
  }}
  const coll = (k, extra) => nb("collection", Object.assign({{ type_id: typeIds[k], layout: "cards", columns: "3", sort: "manual", limit: 0, filters: true, search: true }}, extra || {{}}));
  const order = [];
{PAGES_JS}
  for (const slug of ["services", "work"]) if (pages[slug]) {{ await api("DELETE", "/api/pages/" + pages[slug]); delete pages[slug]; }}
  const ids = Object.values(pages);
  await api("POST", "/api/sites/" + sid + "/pages/order", {{ ids: order.concat(ids.filter((i) => order.indexOf(i) < 0)) }}).catch((e) => say("order: " + e.message));
  say("pages: " + Object.keys(pages).join(", "));

  // 7. header and footer
  try {{
    const ch = await api("GET", "/api/sites/" + sid + "/chrome");
    ch.header = Object.assign(ch.header || {{}}, {{ enabled: true, cta_text: "Submit a record", cta_link: "submit", show_phone: false, show_name: false, logo_media: media.logo || null, menu: "pages" }});
    ch.footer = Object.assign(ch.footer || {{}}, {{ enabled: true, show_contact: false,
      about: "The open database for American agriculture, and a gallery of tractors at work. A free public project from Tenshi Systems: a database and a directory, not a broker, not an auction house, and not a party to any sale.",
      columns: [{{ heading: "Database", links: [{{ label: "Browse the database", link: "database" }}, {{ label: "Local food directory", link: "local-food" }}, {{ label: "Farm weather", link: "weather" }}, {{ label: "Submit a record", link: "submit" }}, {{ label: "Open data", link: "data" }}, {{ label: "Data sources", link: "sources" }}, {{ label: "Contributor guidelines", link: "guidelines" }}] }},
                {{ heading: "Tractors", links: [{{ label: "The gallery", link: "tractors" }}, {{ label: "Through the decades", link: "decades" }}, {{ label: "Photo credits", link: "credits" }}, {{ label: "Journal", link: "journal" }}] }},
                {{ heading: "About", links: [{{ label: "About Only Farms", link: "about" }}, {{ label: "Privacy", link: "privacy" }}, {{ label: "Terms", link: "terms" }}, {{ label: "Contact", link: "contact" }}] }}],
      copyright: "© {{year}} Tenshi Systems · Database under the ODbL 1.0 · Text CC BY 4.0 unless noted · Photographs under the license on each file" }});
    await api("PUT", "/api/sites/" + sid + "/chrome", ch);
    say("header and footer set");
  }} catch (e) {{ say("chrome: " + e.message); }}

  // 8. publish
  if (OF.deploy) {{ const d = await api("POST", "/api/sites/" + sid + "/deploy", {{ note: "Only Farms: the database and the tractor gallery, built from the onlyfarms repository" }}); say("deployed: " + JSON.stringify(d.build && d.build.status) + " " + d.url); }}
  window.OF_DONE = true;
  return {{ site: sid, pages, typeIds }};
}})().catch((e) => {{ (window.OF_LOG = window.OF_LOG || []).push("STOPPED: " + e.message); window.OF_DONE = true; }});
"""
(ROOT / "tools/cms-build.js").write_text(script, encoding="utf-8")
(ROOT / "data/cms/text.json").write_text(json.dumps({"text": TEXT}, ensure_ascii=False, indent=1), encoding="utf-8")
print("wrote tools/cms-build.js", round(len(script) / 1024), "KB:", {k: len(v) for k, v in ENTRIES.items()}, "tractors", len(TRACTORS))
