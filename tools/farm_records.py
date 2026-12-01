"""CMS entries for the three new collections, from tools/farm_wiki.py output:
  Tractors and machines (data/tractors/records.json: tractor models, combines, implements, crop-dusting aircraft),
  Machinery makers (the companies and brands in the same file), and Livestock breeds (data/breeds/records.json).
Every fact is a Wikidata statement (CC0) or the Wikipedia article (CC BY-SA 4.0), both credited; photographs keep the
licence and author their Commons page states. -> data/cms/{machines,makers,breeds}.json   python tools/farm_records.py"""
import json, os, re, sys, time, urllib.parse
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "open-hangar", "tools"))
from wd_query import sparql

R = lambda p: json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}
TR, BR = R("data/tractors/records.json"), R("data/breeds/records.json")
esc = lambda s: str(s or "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")
slugify = lambda s: re.sub(r"[^a-z0-9]+", "-", s.lower().replace("&", " and ").replace("'", "")).strip("-")[:70].strip("-")
WP_LIC = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>'

# labels of every linked Wikidata item
ids = sorted({i for r in list(TR.values()) + list(BR.values()) for k in ("p31", "maker", "country", "hq", "species") for i in r.get(k, [])})
lab = {}
for n in range(0, len(ids), 300):
    for b in sparql('SELECT ?x ?l WHERE { VALUES ?x { %s } ?x rdfs:label ?l FILTER(lang(?l)="en") }' % " ".join("wd:" + x for x in ids[n:n + 300])):
        lab[b["x"]["value"].rsplit("/", 1)[1]] = b["l"]["value"]
    time.sleep(1)
L = lambda xs, k=3: ", ".join(dict.fromkeys(lab[x] for x in xs if x in lab))[:200] if xs else ""

COMPANY = re.compile(r"business|company|enterprise|manufacturer|corporation|organization|brand|conglomerate|subsidiary|cooperative|joint venture", re.I)
DROP = re.compile(r"human|building|magazine|decision|strike|lockout|labor dispute|historic district|single|factory|tug$|album|film|song|television|person|family name|museum|video game|event|lawsuit|"
                  r"city|census-designated|unincorporated|festival|community area|neighborhood|house|visitor center|aspect of history|industry|motorsport|list article|combustible liquid|"
                  r"procedure|transport infrastructure|combat vehicle|military vehicle|farmstead|architectural ensemble|hovercraft|human settlement|village|town", re.I)
MACHINE = re.compile(r"tractor|machine|harvester|aircraft|airplane|helicopter|plough|plow|engine|tool|device|press|robot|implement|equipment|loader|skidder|trailer|coupling|component|vehicle model|mill|cotton gin", re.I)
def dropped(r):
    ls = [lab.get(x, "") for x in r["p31"]]
    return any(DROP.search(l) for l in ls) and not any(MACHINE.search(l) for l in ls)

def first_sentences(t, n=320):
    out = ""
    for s in re.split(r"(?<=[.!?])\s+(?=[A-Z])", t or ""):
        if out and len(out) + len(s) > n: break
        out = (out + " " + s).strip()
    return out[:600]

def credit(r):
    p = r.get("photo")
    if not p: return ""
    lic = f'<a href="{esc(p["license_url"])}">{esc(p["license"])}</a>' if p.get("license_url") else esc(p["license"])
    return f'<p>Photo: {esc(p["author"])}, {lic}, via <a href="{esc(p["page"])}">Wikimedia Commons</a>.</p>'

def story(r):
    if not r.get("html"): return ""
    return r["html"] + f'<p><small>From the Wikipedia article <a href="{esc(r["url"])}">{esc(r["title"])}</a>, licensed {WP_LIC}. Read the full article for its references.</small></p>'

def sources(r):
    return ("<ul>" + (f'<li>Facts: <a href="https://www.wikidata.org/wiki/{r["qid"]}">Wikidata {r["qid"]}</a> (CC0).</li>' if r.get("qid") else "")
            + f'<li>Text: <a href="{esc(r["url"])}">Wikipedia: {esc(r["title"])}</a> ({WP_LIC}).</li>'
            + ("<li>Photograph: the Wikimedia Commons file linked above, under its own licence.</li>" if r.get("photo") else "") + "</ul>"
            + '<p><small>Spotted an error? <a href="contact.html">Send a correction with a source</a>.</small></p>')

def year(xs):
    ys = sorted(int(y) for y in xs if re.fullmatch(r"\d{4}", y or "") and 1700 < int(y) < 2100)
    return str(ys[0]) if ys else ""

machines, makers, breeds = [], [], []
for r in TR.values():
    if r.get("missing") or not r.get("html"): continue
    kinds = " ".join(lab.get(x, "") for x in r["p31"])
    if dropped(r) or re.search(r"\(band\)|\(film\)|people|^List", r["title"]): continue
    company = bool(COMPANY.search(kinds)) or (not kinds and re.search(r"manufacturers", r["group"], re.I))
    if company:
        makers.append({"title": r["title"], "slug": slugify(r["title"]), "photo": r.get("photo"), "data": {
            "country": L(r["country"]), "founded": year(r["inception"]), "ended": year(r["end"]), "headquarters": L(r["hq"]), "website": (r["website"] or [""])[0],
            "summary": first_sentences(r.get("lead")) or r.get("desc", ""), "story": story(r), "photo_credit": credit(r), "sources": sources(r)}})
        continue
    g = (kinds + " " + r["group"] + " " + r["title"]).lower()
    kind = ("Agricultural aircraft" if re.search(r"aircraft", g) else "Combines and harvesters" if re.search(r"combine|harvest", g)
            else "Tractors" if re.search(r"tractor|bulldozer|crawler", g) else "Machines and implements")
    machines.append({"title": r["title"], "slug": slugify(r["title"]), "photo": r.get("photo"), "data": {
        "kind": kind, "maker": L(r["maker"]), "country": L(r["country"]), "introduced": year(r["start"] + r["inception"]),
        "summary": first_sentences(r.get("lead")) or r.get("desc", ""), "story": story(r), "photo_credit": credit(r), "sources": sources(r)}})

for r in BR.values():
    if r.get("missing") or not r.get("html"): continue
    breeds.append({"title": r["title"], "slug": slugify(r["title"]), "photo": r.get("photo"), "data": {
        "species": r["group"], "origin": L(r["country"]), "summary": first_sentences(r.get("lead")) or r.get("desc", ""),
        "story": story(r), "photo_credit": credit(r), "sources": sources(r)}})

os.makedirs("data/cms", exist_ok=True)
for name, rows in (("machines", machines), ("makers", makers), ("breeds", breeds)):
    seen = set(); out = []
    for e in sorted(rows, key=lambda e: e["title"]):
        if e["slug"] in seen: continue
        seen.add(e["slug"]); out.append(e)
    json.dump(out, open(f"data/cms/{name}.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(name, len(out), "with photo", sum(1 for e in out if e["photo"]))
from collections import Counter
print(Counter(e["data"]["kind"] for e in machines))
