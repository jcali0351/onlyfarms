"""Labels for the tractor gallery, read from each photo's own Wikimedia Commons record (data/tractor-photos.json lists
the source of every photo; 375 of the 378 are Commons files):
  - make and model, from the file's Commons categories (e.g. "Fendt 716 Vario", "John Deere 4020"), else its title;
  - what it shows: the first sentence of the English description, when there is one;
  - when it was photographed (the year the Commons record gives) and where, when a category names a place.
Nothing is guessed: a label Commons doesn't give stays empty. -> data/tractor-labels.json (keyed by the photo's file)."""
import html, json, re, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = {"User-Agent": "OnlyFarmsBuilder/1.0 (public non-commercial farm gallery; https://github.com/jcali0351/onlyfarms)"}
T = json.loads((ROOT / "data/tractor-photos.json").read_text(encoding="utf-8"))
MAKES = ["John Deere", "Massey Ferguson", "Massey-Harris", "Massey Harris", "New Holland", "Case IH", "J.I. Case", "Allis-Chalmers", "Allis Chalmers", "Minneapolis-Moline",
         "Minneapolis Moline", "David Brown", "Field Marshall", "Deutz-Fahr", "Deutz Fahr", "International Harvester", "McCormick-Deering", "McCormick", "Farmall",
         "Fordson", "Ford", "Fendt", "Claas", "Kubota", "Challenger", "Ferguson", "Deutz", "Belarus", "MTZ", "Zetor", "Steyr", "Fiat", "Iseki", "Oliver", "Rumely",
         "Cletrac", "Caterpillar", "Lister", "Nuffield", "Leyland", "Twin City", "Lanz", "Hanomag", "Porsche", "Lamborghini", "SAME", "Landini", "Valtra", "Valmet",
         "Hürlimann", "Renault", "Ursus", "Kramer", "Eicher", "Güldner", "Schlüter", "Mahindra", "Yanmar", "JCB", "Versatile", "Hart-Parr", "Huber",
         "Waterloo Boy", "Cockshutt", "Lovol", "Sheppard", "Lauson", "Moline", "LTZ", "Buehrer", "Bukh", "Volvo BM", "Bolinder-Munktell", "T-150", "Kirovets"]
MAKE_RE = re.compile(r"\b(" + "|".join(re.escape(m) for m in sorted(MAKES, key=len, reverse=True)) + r")\b", re.I)
NORMAL = {"massey harris": "Massey-Harris", "allis chalmers": "Allis-Chalmers", "minneapolis moline": "Minneapolis-Moline", "deutz fahr": "Deutz-Fahr",
          "mccormick-deering": "McCormick-Deering", "same": "SAME", "case": "Case"}
NOT_MODEL = re.compile(r"tractors? (in|by|at|of)|photographs|images|files|taken|uploaded|license|cc-|pd-|media|quality|self-published|people|logos|pages|in the united|in germany|"
                       r"in france|in england|in the netherlands|in austria|in poland|in sweden|in finland|in norway|in denmark|in ireland|in scotland|in wales|in italy|in canada|"
                       r"in australia|in new zealand|steam|museum|show|rally|festival|exhibition|ploughing|plowing|harvest", re.I)

def get(url):
    for i in range(6):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60))
        except Exception as e:
            print("retry", e); time.sleep(8 * (i + 1))
    raise RuntimeError(url)

def clean(v):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", v or ""))).strip()

def first_sentence(t):
    t = t.strip()
    m = re.search(r"(?<!\b[A-Z])(?<!\bNo)(?<!\bMk)(?<!\bSt)\.\s+(?=[A-Z0-9])", t)
    return (t[:m.start()] if m else t).strip(" .")

files = {}
for t in T:
    if "commons.wikimedia.org/wiki/" in t["src"]:
        files["File:" + urllib.parse.unquote(t["src"].split("/wiki/File:", 1)[1]).replace("_", " ")] = t["f"]
names, meta = list(files), {}
for i in range(0, len(names), 40):
    r = get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
        "action": "query", "prop": "imageinfo|categories", "iiprop": "extmetadata", "iiextmetadatafilter": "ImageDescription|DateTimeOriginal",
        "cllimit": "max", "clshow": "!hidden", "titles": "|".join(names[i:i + 40]), "format": "json", "formatversion": 2, "redirects": 1}))
    norm = {n["to"]: n["from"] for n in r["query"].get("normalized", [])}
    redir = {n["to"]: n["from"] for n in r["query"].get("redirects", [])}
    for p in r["query"]["pages"]:
        title = redir.get(p["title"], p["title"]); title = norm.get(title, title)
        m = (p.get("imageinfo") or [{}])[0].get("extmetadata") or {}
        if not isinstance(m, dict): m = {}
        meta[files.get(title) or files.get(p["title"], p["title"])] = {
            "desc": clean(m.get("ImageDescription", {}).get("value")), "date": clean(m.get("DateTimeOriginal", {}).get("value")),
            "cats": [c["title"][9:] for c in p.get("categories", [])]}
    time.sleep(1)
    print(min(i + 40, len(names)), "of", len(names), flush=True)

out = {}
for t in T:
    m = meta.get(t["f"], {"desc": "", "date": "", "cats": []})
    cats = m["cats"]
    # make: a category naming one, else the photo's own title
    make = ""
    own = MAKE_RE.search(t["t"])                     # the photo's own title wins when it names a make
    if own: make = NORMAL.get(own.group(1).lower(), own.group(1))
    for text in ([] if make else cats):
        hit = MAKE_RE.search(text)
        if hit: make = NORMAL.get(hit.group(1).lower(), hit.group(1)); break
    if make.lower() == "case" and re.search(r"case ih", " ".join(cats + [t["t"]]), re.I): make = "Case IH"
    # model: a category that starts with the make and carries a model number or name, without place or event words
    model = ""
    for c in cats:
        if make and c.lower().startswith(make.lower().replace("-", " ")) or (make and c.lower().startswith(make.lower())):
            rest = c[len(make):].strip(" -")
            if rest and re.search(r"\d|[A-Z]{2,}", rest) and not NOT_MODEL.search(c) and len(c) <= 40:
                model = c; break
    # what it shows: the English description (Commons stores languages side by side; keep English-looking text)
    desc = m["desc"]
    desc = re.sub(r"^(English|en)\s*:\s*", "", desc)
    shows = first_sentence(desc)[:200] if desc and re.search(r"[A-Za-z]{3}", desc) and not re.search(r"[Ѐ-ӿ぀-ヿ一-鿿]", desc[:80]) else ""
    if re.fullmatch(r"(DSC|IMG|P\d|DSCF|DSCN)[_ -]?\d+.*", shows or "", re.I) or len(shows) < 12: shows = ""
    # English only: a few common English words, none of the common German, Dutch or French ones
    low = " " + shows.lower() + " "
    if shows and (not re.search(r" (the|a|an|with|at|in|on|and|of|near|during) ", low) or re.search(r" (mit|und|der|die|das|im|een|het|op|avec|dans|une|le|la|les) ", low)
                  or re.search(r"item id|collection contains|uploaded|flickr", low)): shows = ""
    year = (re.search(r"\b(18|19|20)\d{2}\b", m["date"]) or [""])[0]
    place = next((c for c in cats if re.match(r"^(Agricultural|Tractor|Farm) (shows?|museums?|events?) in |^[A-Z][\w .'-]+ (County|Shire|Province|District)$", c)), "")
    out[t["f"]] = {"make": make or t["m"], "model": model, "shows": shows, "photographed": year, "where": place,
                   "categories": [c for c in cats if not NOT_MODEL.search(c) or make.lower() in c.lower()][:8]}
(ROOT / "data/tractor-labels.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
n = lambda k: sum(1 for v in out.values() if v[k])
print(len(out), "photos:", n("make"), "with a make,", n("model"), "a model,", n("shows"), "a description,", n("photographed"), "a year photographed")
