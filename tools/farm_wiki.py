"""Records from English Wikipedia articles, with Wikidata facts and a free photograph: for each title, its Wikidata item
(P31 kind, maker, country, dates, headquarters, website, species, origin), the article's free lead image (Wikipedia's
page image limited to free licences, else the Wikidata picture), that file's author and licence from Commons, a 1600 px
WebP copy (no location data) and up to WORDS words of the article as HTML (CC BY-SA 4.0, credited).

    python tools/farm_wiki.py <titles.json: [{"title":..., "group":...}]> <out.json> <img dir> [WORDS]
Cached and resumable: an existing out.json is reused."""
import html, io, json, os, re, sys, time, urllib.parse, urllib.request
from PIL import Image, ImageOps
from concurrent.futures import ThreadPoolExecutor

SRC, OUT, IMG = sys.argv[1], sys.argv[2], sys.argv[3]
WORDS = int(sys.argv[4]) if len(sys.argv) > 4 else 1000
UA = {"User-Agent": "OnlyFarmsBuilder/1.0 (https://onlyfarms.tenshisystems.com; public non-commercial farm database)"}
FREE = re.compile(r"^(cc0|cc[- ]?zero|public domain|pd\b|pd-|cc by(-sa)?( \d\.\d)?|attribution|copyrighted free use|no restrictions|gfdl|fal|free art|ogl|kogl|pdm)", re.I)
NOT_FREE = re.compile(r"\b(nc|nd)\b|non-?commercial|no ?deriv|fair use", re.I)
SKIPSEC = re.compile(r"^(see also|references|notes|footnotes|citations|sources|bibliography|further reading|external links|gallery|literature|works cited|notes and references|references and notes|explanatory notes|media|links|"
                     r"in popular culture|popular culture)$", re.I)

def get(url, raw=False):
    for i in range(6):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90)
            return r.read() if raw else json.load(r)
        except Exception as e:
            print("  retry", str(e)[:80], flush=True); time.sleep(8 * (i + 1))
    return None
clean = lambda v: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", v or ""))).strip()
esc = lambda s: s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
wc = lambda s: len(s.split())

def shape(text):
    blocks, skip = [], False
    for line in text.split("\n"):
        line = line.strip()
        if not line: continue
        h = re.match(r"^(={2,6})\s*(.*?)\s*\1$", line)
        if h:
            lvl = len(h.group(1))
            if lvl == 2: skip = bool(SKIPSEC.match(h.group(2)))
            elif SKIPSEC.match(h.group(2)): skip = True
            if not skip: blocks.append(("h", 2 if lvl == 2 else 3, h.group(2)))
            continue
        if skip or re.search(r"\\displaystyle|\{\\", line): continue
        blocks.append(("li" if wc(line) < 14 and not re.search(r"[.!?:\"”)]$", line) else "p", 0, line))
    out, n, ul = [], 0, []
    def flush():
        if ul: out.append("<ul>" + "".join(f"<li>{esc(x)}</li>" for x in ul) + "</ul>"); ul.clear()
    for i, (k, lvl, t) in enumerate(blocks):
        if n >= WORDS: break
        if k == "h":
            flush()
            nxt = next((b for b in blocks[i + 1:] if b[0] != "h" or b[1] <= lvl), None)
            if nxt and nxt[0] != "h": out.append(f"<h{lvl}>{esc(t)}</h{lvl}>")
        elif k == "li": ul.append(t); n += wc(t)
        else: flush(); out.append(f"<p>{esc(t)}</p>"); n += wc(t)
    flush()
    while out and out[-1].startswith("<h"): out.pop()
    return "".join(out), n

items = json.load(open(SRC, encoding="utf-8"))
recs = json.load(open(OUT, encoding="utf-8")) if os.path.exists(OUT) else {}
os.makedirs(IMG, exist_ok=True)
todo = [x for x in items if x["title"] not in recs]
print(len(items), "titles,", len(todo), "to fetch", flush=True)
for b in range(0, len(todo), 20):
    batch = todo[b:b + 20]; titles = [x["title"] for x in batch]
    # Wikidata items
    wd = get("https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode({"action": "wbgetentities", "sites": "enwiki", "titles": "|".join(titles), "props": "claims|descriptions|sitelinks",
             "languages": "en", "sitefilter": "enwiki", "format": "json"})) or {"entities": {}}
    ents = {e["sitelinks"]["enwiki"]["title"]: e for k, e in wd.get("entities", {}).items() if k.startswith("Q") and "enwiki" in e.get("sitelinks", {})}
    # page images (free only) and canonical titles
    pi = get("https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "prop": "pageimages|info", "piprop": "name", "pilicense": "free", "inprop": "url",
             "titles": "|".join(titles), "redirects": 1, "format": "json", "formatversion": 2})) or {"query": {"pages": []}}
    back = {}
    for x in pi["query"].get("normalized", []) + pi["query"].get("redirects", []): back[x["to"]] = back.get(x["from"], x["from"])
    pages = {back.get(p["title"], p["title"]): p for p in pi["query"]["pages"]}
    for x in batch:
        t = x["title"]; p = pages.get(t) or {}
        if p.get("missing"): recs[t] = {"title": t, "missing": True}; continue
        canon = p.get("title", t); e = ents.get(canon) or ents.get(t) or {}
        claims = e.get("claims", {})
        def ids(prop): return [c["mainsnak"]["datavalue"]["value"]["id"] for c in claims.get(prop, []) if c["mainsnak"].get("datavalue") and isinstance(c["mainsnak"]["datavalue"]["value"], dict) and "id" in c["mainsnak"]["datavalue"]["value"]]
        def years(prop): return [c["mainsnak"]["datavalue"]["value"]["time"][1:5] for c in claims.get(prop, []) if c["mainsnak"].get("datavalue")]
        def strs(prop): return [c["mainsnak"]["datavalue"]["value"] for c in claims.get(prop, []) if c["mainsnak"].get("datavalue") and isinstance(c["mainsnak"]["datavalue"]["value"], str)]
        img = p.get("pageimage", "").replace("_", " ") or (strs("P18") or [""])[0]
        recs[t] = {"title": canon, "group": x.get("group", ""), "url": p.get("fullurl", ""), "qid": e.get("id", ""), "desc": e.get("descriptions", {}).get("en", {}).get("value", ""),
                   "p31": ids("P31"), "p279": ids("P279"), "maker": ids("P176"), "country": ids("P17") + ids("P495"), "hq": ids("P159"), "species": ids("P4743") + ids("P171"),
                   "inception": years("P571"), "end": years("P576") + years("P2669"), "start": years("P580") + years("P729") + years("P606"), "website": strs("P856")[:1],
                   "image": img, **{k: v for k, v in x.items() if k not in ("title", "group")}}
    # article text, a few at a time
    def text_of(x):
        r = recs[x["title"]]
        if r.get("missing"): return
        a = get("https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "prop": "extracts", "explaintext": 1, "exsectionformat": "wiki", "redirects": 1,
                "titles": r["title"], "format": "json", "formatversion": 2}))
        txt = ((a or {}).get("query", {}).get("pages") or [{}])[0].get("extract", "")
        r["html"], r["words"] = shape(txt)
        r["lead"] = next((l.strip() for l in txt.split("\n") if wc(l) > 12), "")[:900]
    with ThreadPoolExecutor(5) as ex: list(ex.map(text_of, batch))
    # photo credits and copies
    names = [recs[x["title"]]["image"] for x in batch if recs[x["title"]].get("image")]
    if names:
        ci = get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "prop": "imageinfo", "iiprop": "extmetadata|url|size|mime", "iiurlwidth": 1600,
                 "iiextmetadatafilter": "Artist|LicenseShortName|LicenseUrl", "titles": "|".join("File:" + n for n in names), "format": "json", "formatversion": 2, "redirects": 1})) or {"query": {"pages": []}}
        bk = {y["to"]: y["from"] for y in ci["query"].get("normalized", [])}
        meta = {}
        for pg in ci["query"]["pages"]:
            if pg.get("missing") or not pg.get("imageinfo"): continue
            ii = pg["imageinfo"][0]; m = ii.get("extmetadata", {})
            meta[bk.get(pg["title"], pg["title"])[5:]] = {"author": clean(m.get("Artist", {}).get("value"))[:160] or "See the file page", "license": clean(m.get("LicenseShortName", {}).get("value")),
                "license_url": m.get("LicenseUrl", {}).get("value", ""), "page": ii.get("descriptionurl", ""), "thumb": (ii.get("thumburl") or ii.get("url") or "").split("?")[0], "mime": ii.get("mime", "")}
        def photo_of(x):
            r = recs[x["title"]]; m = meta.get(r.get("image", ""))
            if not m or not FREE.search(m["license"]) or NOT_FREE.search(m["license"]) or m["mime"] not in ("image/jpeg", "image/png", "image/webp"):
                r.pop("image", None); return
            slug = re.sub(r"[^a-z0-9]+", "-", r["title"].lower()).strip("-")[:70]
            dst = f"{IMG}/{slug}.webp"
            if not os.path.exists(dst):
                data = get(m["thumb"], raw=True)
                try:
                    im = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGB")
                    if im.width > 1600: im = im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS)
                    im.save(dst, "WEBP", quality=78, method=4)
                except Exception as e:
                    print("  bad image", r["title"], e); r.pop("image", None); return
            r["photo"] = {**{k: m[k] for k in ("author", "license", "license_url", "page")}, "file": dst}
        with ThreadPoolExecutor(4) as ex: list(ex.map(photo_of, batch))
    json.dump(recs, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(min(b + 20, len(todo)), "/", len(todo), flush=True)
    time.sleep(0.3)
print(len(recs), "records,", sum(1 for r in recs.values() if r.get("photo")), "with a photo")
