"""Prepare the credited rural photography for the web.

Reads CATALOG.csv from the Tractor Photos folder (all Wikimedia Commons, each with photographer,
source page and license), picks a balanced set per category, and writes:
  img/photos/<name>.webp      1600px wide, EXIF stripped
  img/photos/<name>-sm.webp   640px wide
  data/photos.json            credits for every photo used (shown on credits.html and in captions)

Usage: python tools/photos.py "<path to Tractor Photos>"
"""
import csv, json, os, sys
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAPS = {"modern-field-work": 28, "vintage": 16, "sunset-scenic": 13, "snow": 10, "shows-events": 8, "details": 8}
# always include these (used by the homepage and example records)
MUST = set()

def main(src):
    rows = list(csv.DictReader(open(os.path.join(src, "CATALOG.csv"), encoding="utf-8-sig")))
    out_dir = os.path.join(ROOT, "img", "photos")
    os.makedirs(out_dir, exist_ok=True)
    picked, count = [], {}
    # landscape first, public-domain first, so the set is easy to use in bands and cards
    def rank(r):
        lic = r["license"].lower()
        pd = 0 if ("cc0" in lic or "public domain" in lic) else 1
        return (0 if r["orientation"] == "landscape" else 1, pd)
    for r in sorted(rows, key=rank):
        cat = r["category"]
        name = os.path.splitext(os.path.basename(r["filename"]))[0]
        if name not in MUST and count.get(cat, 0) >= CAPS.get(cat, 0):
            continue
        count[cat] = count.get(cat, 0) + 1
        picked.append((name, r))
    credits = []
    for i, (name, r) in enumerate(picked):
        path = os.path.join(src, r["filename"].replace("/", os.sep))
        big, small = os.path.join(out_dir, name + ".webp"), os.path.join(out_dir, name + "-sm.webp")
        if not (os.path.exists(big) and os.path.exists(small)):
            Image.MAX_IMAGE_PIXELS = None
            im = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
            for w, dest, q in ((1600, big, 74), (640, small, 70)):
                c = im.copy()
                c.thumbnail((w, w * 2), Image.LANCZOS)
                c.save(dest, "WEBP", quality=q, method=6)  # no exif= argument: metadata is dropped
            w0, h0 = im.size
        else:
            with Image.open(big) as b:
                w0, h0 = b.size
        with Image.open(big) as b:
            bw, bh = b.size
        credits.append({
            "id": name, "category": r["category"], "tags": [t.strip() for t in r["tags"].split(";") if t.strip()],
            "width": bw, "height": bh, "photographer": r["photographer"].strip(), "source": r["source site"],
            "url": r["source page URL"], "license": r["license"],
        })
        print(f"{i+1}/{len(picked)} {name}", flush=True)
    json.dump(credits, open(os.path.join(ROOT, "data", "photos.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print("done", len(credits))

if __name__ == "__main__":
    main(sys.argv[1])
