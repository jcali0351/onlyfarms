"""Step 3 of the tractor models: CMS entries for the Tractors and machines collection, one per tractor model Wikimedia
Commons keeps a category for (data/tractors/commons_models.json), leaving out the models already in data/cms/machines.json.
Facts are Wikidata statements (CC0) where the category is linked to an item; the overview is the English Wikipedia lead
(CC BY-SA 4.0) where there is an article; otherwise the entry says only what Commons itself shows (the maker's category
and the number of photographs). Nothing is guessed. The photograph keeps the licence and author its Commons page states.
-> data/cms/machines_more.json, img/tractors/<slug>.webp     python tools/tractor_models.py"""
import io, json, os, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "open-hangar", "tools"))
from wd_query import sparql

UA = {"User-Agent": "OnlyFarmsBuilder/1.0 (https://onlyfarms.tenshisystems.com)"}
esc = lambda s: str(s or "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")
slugify = lambda s: re.sub(r"[^a-z0-9]+", "-", s.lower().replace("&", " and ").replace("'", "")).strip("-")[:70].strip("-")
WP_LIC = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>'

C = json.load(open("data/tractors/commons_models.json", encoding="utf-8"))
OLD = json.load(open("data/cms/machines.json", encoding="utf-8"))
old_slugs = {e["slug"] for e in OLD}
old_q = set(re.findall(r"wikidata\.org/wiki/(Q\d+)", json.dumps(OLD)))
old_titles = {e["title"].lower() for e in OLD}

# Wikidata: a Commons category is often linked to a category item; follow it to its main topic (P301)
qids = sorted({v["qid"] for v in C.values() if v["qid"]})
topic = {}
for n in range(0, len(qids), 200):
    for b in sparql("SELECT ?c ?t WHERE { VALUES ?c { %s } OPTIONAL { ?c wdt:P301 ?t } }" % " ".join("wd:" + q for q in qids[n:n + 200])):
        c = b["c"]["value"].rsplit("/", 1)[1]
        topic[c] = b["t"]["value"].rsplit("/", 1)[1] if "t" in b else c
    time.sleep(1)
items = sorted(set(topic.values()))
F = {}
for n in range(0, len(items), 150):
    q = """SELECT ?x ?xl ?p31l ?makerl ?countryl ?start ?end ?produced ?power ?mass ?wp WHERE { VALUES ?x { %s }
      OPTIONAL { ?x rdfs:label ?xl FILTER(lang(?xl)="en") } OPTIONAL { ?x wdt:P31 ?p31 . ?p31 rdfs:label ?p31l FILTER(lang(?p31l)="en") }
      OPTIONAL { ?x wdt:P176 ?m . ?m rdfs:label ?makerl FILTER(lang(?makerl)="en") }
      OPTIONAL { ?x wdt:P495 ?c . ?c rdfs:label ?countryl FILTER(lang(?countryl)="en") }
      OPTIONAL { ?x wdt:P571|wdt:P729|wdt:P580 ?start } OPTIONAL { ?x wdt:P2669|wdt:P730|wdt:P582 ?end }
      OPTIONAL { ?x wdt:P1092 ?produced } OPTIONAL { ?x p:P2109/psn:P2109/wikibase:quantityAmount ?power }
      OPTIONAL { ?x p:P2067/psn:P2067/wikibase:quantityAmount ?mass }
      OPTIONAL { ?wp schema:about ?x; schema:isPartOf <https://en.wikipedia.org/> } }""" % " ".join("wd:" + x for x in items[n:n + 150])
    for b in sparql(q):
        x = b["x"]["value"].rsplit("/", 1)[1]; f = F.setdefault(x, {"p31": set()})
        for k in ("xl", "makerl", "countryl", "start", "end", "produced", "power", "mass", "wp"):
            if k in b and k not in f: f[k] = b[k]["value"]
        if "p31l" in b: f["p31"].add(b["p31l"]["value"])
    time.sleep(1)
# the English description (CC0) and the Wikipedia articles in other languages
LANG = {"de": "German", "fr": "French", "it": "Italian", "nl": "Dutch", "pl": "Polish", "ru": "Russian", "sv": "Swedish", "fi": "Finnish", "cs": "Czech",
        "es": "Spanish", "pt": "Portuguese", "da": "Danish", "no": "Norwegian", "nb": "Norwegian", "hu": "Hungarian", "uk": "Ukrainian", "be": "Belarusian", "ja": "Japanese", "tr": "Turkish", "et": "Estonian", "lt": "Lithuanian", "lv": "Latvian", "sk": "Slovak", "sl": "Slovenian", "hr": "Croatian", "sr": "Serbian", "ro": "Romanian", "bg": "Bulgarian"}
for n in range(0, len(items), 40):
    q = """SELECT ?x ?d ?a ?lang WHERE { VALUES ?x { %s } OPTIONAL { ?x schema:description ?d FILTER(lang(?d)="en") }
      OPTIONAL { ?a schema:about ?x; schema:inLanguage ?lang; schema:isPartOf/wikibase:wikiGroup "wikipedia" } }""" % " ".join("wd:" + x for x in items[n:n + 40])
    for b in sparql(q) or []:
        f = F.setdefault(b["x"]["value"].rsplit("/", 1)[1], {"p31": set()})
        if "d" in b: f["desc"] = b["d"]["value"]
        if "a" in b and b["lang"]["value"] in LANG and b["lang"]["value"] != "en": f.setdefault("wikis", {})[b["lang"]["value"]] = b["a"]["value"]
    time.sleep(1)
print("wikidata items", len(F), "with enwiki", sum(1 for f in F.values() if f.get("wp")), flush=True)

def wiki_lead(url):
    title = urllib.parse.unquote(url.rsplit("/", 1)[1])
    q = {"action": "query", "prop": "extracts", "exintro": 1, "explaintext": 1, "redirects": 1, "titles": title, "format": "json"}
    for i in range(6):
        try:
            r = json.load(urllib.request.urlopen(urllib.request.Request("https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode(q), headers=UA), timeout=60))
            p = next(iter(r["query"]["pages"].values()))
            return p.get("title", title), [s.strip() for s in p.get("extract", "").split("\n") if len(s.strip()) > 40]
        except Exception: time.sleep(5 * (i + 1))
    return title, []

year = lambda v: v[:4] if v and re.match(r"\d{4}", v) else ""
num = lambda v: f"{float(v):,.0f}" if v else ""
rows = []
for cat, v in C.items():
    if not v["photos"]: continue
    name = cat[9:]
    item = topic.get(v["qid"], "") if v["qid"] else ""
    f = F.get(item, {}) if item else {}
    title = name
    slug = slugify(title)
    if slug in old_slugs or (item and item in old_q) or title.lower() in old_titles or (f.get("xl", "").lower() in old_titles): continue
    rows.append((cat, v, item, f, title, slug))
seen = set(); rows = [r for r in rows if not (r[5] in seen or seen.add(r[5]))]

leads = {}
with ThreadPoolExecutor(3) as ex:
    for (cat, v, item, f, title, slug), res in zip(rows, ex.map(lambda r: wiki_lead(r[3]["wp"]) if r[3].get("wp") else None, rows)):
        if res: leads[slug] = res

os.makedirs("img/tractors", exist_ok=True)
def photo(r):
    cat, v, item, f, title, slug = r
    for p in v["photos"]:
        dst = f"img/tractors/{slug}.webp"
        if not os.path.exists(dst):
            for i in range(5):
                try:
                    raw = urllib.request.urlopen(urllib.request.Request(p["thumb"], headers=UA), timeout=90).read()
                    im = Image.open(io.BytesIO(raw)).convert("RGB")
                    if im.width > 1200: im = im.resize((1200, round(im.height * 1200 / im.width)), Image.LANCZOS)
                    im.save(dst, "WEBP", quality=78, method=4); break
                except Exception: time.sleep(4 * (i + 1))
        if os.path.exists(dst): return p
    return None
with ThreadPoolExecutor(4) as ex: pics = list(ex.map(photo, rows))

out = []
for (cat, v, item, f, title, slug), p in zip(rows, pics):
    if not p: continue
    brand = v["brand"]
    maker = f.get("makerl") or brand
    intro = year(f.get("start", "")); ended = year(f.get("end", ""))
    lead = leads.get(slug)
    commons = "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(cat.replace(" ", "_"))
    if lead and lead[1]:
        summary = lead[1][0][:600]
        story = "".join(f"<p>{esc(s)}</p>" for s in lead[1][:6])
    else:
        bits = [f"The {title} is a tractor model from {maker}"]
        if intro: bits.append(f", introduced in {intro}" + (f" and built until {ended}" if ended and ended != intro else ""))
        summary = "".join(bits) + "."
        d = f.get("desc", "")
        if d and not re.fullmatch(r"(tractor|tractor model|agricultural tractor|model of tractor)", d, re.I): summary += f" Wikidata describes it as: {d}."
        story = f"<p>{esc(summary)}</p>"
    more = []
    if f.get("countryl"): more.append(f"<li>Country of origin: {esc(f['countryl'])}</li>")
    if f.get("produced"): more.append(f"<li>Number built: {num(f['produced'])}</li>")
    if f.get("mass"): more.append(f"<li>Mass: {num(f['mass'])} kg</li>")
    if f.get("wikis") and not (lead and lead[1]):
        links = ", ".join(f'<a href="{esc(u)}">{LANG[l]}</a>' for l, u in sorted(f["wikis"].items(), key=lambda kv: LANG[kv[0]]))
        more.append(f"<li>Wikipedia articles about it: {links}</li>")
    story += (f"<ul>{''.join(more)}</ul>" if more else "") + \
        f'<p>Wikimedia Commons keeps {v["files"]} photograph{"s" if v["files"] != 1 else ""} of the {esc(title)}: <a href="{commons}">see them all</a>.</p>'
    src = []
    if item: src.append(f'<li>Facts: <a href="https://www.wikidata.org/wiki/{item}">Wikidata {item}</a> (CC0).</li>')
    if lead and lead[1]:
        src.append(f'<li>Text: <a href="https://en.wikipedia.org/wiki/{urllib.parse.quote(lead[0].replace(" ", "_"))}">Wikipedia: {esc(lead[0])}</a> ({WP_LIC}).</li>')
    src.append(f'<li>Photographs: <a href="{commons}">Wikimedia Commons, {esc(cat)}</a>.</li>')
    photo_rec = {"author": p["author"], "license": p["license"], "license_url": p["license_url"], "page": p["page"], "file": f"img/tractors/{slug}.webp"}
    lic = f'<a href="{esc(p["license_url"])}">{esc(p["license"])}</a>' if p["license_url"] else esc(p["license"])
    out.append({"title": title, "slug": slug, "photo": photo_rec, "data": {
        "kind": "Tractors", "maker": maker, "country": f.get("countryl", ""), "introduced": intro, "summary": summary, "story": story,
        "photo_credit": f'<p>Photo: {esc(p["author"])}, {lic}, via <a href="{esc(p["page"])}">Wikimedia Commons</a>.</p>',
        "sources": "<ul>" + "".join(src) + "</ul>"}})
out.sort(key=lambda e: e["title"].lower())
json.dump(out, open("data/cms/machines_more.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(out), "new tractor models;", sum(1 for e in out if "Wikipedia:" in e["data"]["sources"]), "with a Wikipedia overview;",
      sum(1 for e in out if "Wikidata" in e["data"]["sources"]), "with Wikidata facts")
