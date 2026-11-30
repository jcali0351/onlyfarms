# Only Farms

**The Open Database for American Agriculture.** A free, public database and directory of agricultural land,
equipment, livestock and farm services. Browse it, map it, submit to it, download it.

Live: https://onlyfarms.tenshisystems.com/

A free public project from Tenshi Systems. It is a database and a directory: not a broker, not an auction house,
and not a party to any sale.

## How it works

A static site on GitHub Pages (main branch, site root, custom domain onlyfarms.tenshisystems.com via the CNAME file). Node 20+ builds the pages; there are no packages.

```
node tools/build.mjs          # build pages, record pages, exports, search index, sitemap
node tools/build.mjs --check  # validate records only (the GitHub Action runs this)
```

| Path | What it is |
| --- | --- |
| `pages/**/*.html` | Hand-written page bodies with a JSON header comment. **Edit these, not the built root pages.** |
| `data/categories.json` | The four categories, their record types and their fields. |
| `data/listings/*.json` | Published records, one file each. Public, non-personal fields only. |
| `data/organizations/*.json` | Dealer / co-op / sale-barn profiles. |
| `data/photos.json` | Credits for every photo (built by `tools/photos.py` from the photo catalog). |
| `data/schema.json` | JSON Schema for one record. |
| `land/ equipment/ livestock/ services/ organizations/` | Built. Each record has an `.html` page and a `.json` file. |
| `data/latest.json`, `data/export-*.json`, `data/index.json` | Built: the open export, dated snapshots, the slim map index. |
| `sitemap.xml`, `robots.txt` | Built. |

## Records

Every record is reviewed by a person before it is added. The build refuses any record that has an email address, a
phone number, an address field, or a map point finer than two decimal places (about 1 km) unless the contributor
consented to an exact point. Livestock is always county level.

The twelve records today are examples (`"example": true`), written by `tools/seed_examples.py` to show the format.
The site labels them as illustrations. Delete them when real records replace them.

Submissions and messages reach the project inbox through FormSubmit; the address is stored scrambled in `js/site.js`
(put FormSubmit's random alias in `ALIAS` there once it arrives).

## Licenses

Database: ODbL 1.0. Original text and contributor photos: CC BY 4.0 unless a record says otherwise. Site photography
is from Wikimedia Commons, each photo under its own license and credited on `credits.html`. Fonts: Roboto Slab and
Source Sans 3 (SIL OFL). Map: MapLibre GL JS (BSD-3), tiles by OpenFreeMap, © OpenStreetMap contributors.
