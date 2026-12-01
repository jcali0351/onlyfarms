"""Walk English Wikipedia's tractor categories (Category:Tractors, Category:Tractor manufacturers, and the
agricultural machinery manufacturers) to list article titles. -> data/tractors/tree.json {category: [articles]}"""
import json, time, urllib.parse, urllib.request
UA = {"User-Agent": "OnlyFarmsBuilder/1.0 (https://onlyfarms.tenshisystems.com)"}
def members(cat):
    out, cont = [], {}
    while True:
        q = {"action": "query", "list": "categorymembers", "cmtitle": cat, "cmlimit": 500, "format": "json", "cmtype": "page|subcat", **cont}
        r = json.load(urllib.request.urlopen(urllib.request.Request("https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode(q), headers=UA), timeout=60))
        out += r["query"]["categorymembers"]
        if "continue" not in r: return out
        cont = r["continue"]; time.sleep(0.3)
SKIP = ("in fiction", "people", "museums", "pulling", "accidents", "racing", "video games", "songs", "films", "stubs", "images", "lawn", "garden", "military", "artillery", "armoured", "logos")
tree, seen = {}, set()
def walk(cat, depth):
    if cat in seen or depth > 4: return
    seen.add(cat); ms = members(cat)
    tree[cat] = [m["title"] for m in ms if m["ns"] == 0]
    for m in ms:
        if m["ns"] == 14 and not any(s in m["title"].lower() for s in SKIP): walk(m["title"], depth + 1)
for root in ("Category:Tractors", "Category:Tractor manufacturers", "Category:Agricultural machinery manufacturers", "Category:Agricultural machinery", "Category:Combine harvesters"):
    walk(root, 0)
json.dump(tree, open("data/tractors/tree.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
arts = {a for v in tree.values() for a in v}
print(len(tree), "categories,", len(arts), "articles")
for c in sorted(tree, key=lambda c: -len(tree[c]))[:40]: print(len(tree[c]), c)
