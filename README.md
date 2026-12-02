# Only Farms

**The Open Database for American Agriculture.** A free, public database and directory of agricultural land,
equipment, livestock and farm services. Browse it, map it, submit to it, download it.

Live: https://onlyfarms.tenshisystems.com/ (Tenshi CMS site 72)

A free public project from Tenshi Systems. It is a database and a directory: not a broker, not an auction house,
and not a party to any sale.

## How it works

Since 2026-11-30 Only Farms is a native site in the Tenshi CMS (cms.tenshisystems.com, site 72, template "only-farms":
a copy of Atlas plus `cms/farm.css` and `cms/farm.js`). It combines the two earlier Only Farms sites: this open
database and the tractor gallery that lived at tenshisystems.com/only-farms/ (that address now redirects here).
Pages: Home, Database (records on a map and by category), Tractors (all 378 gallery photos, filter by the work and
the era), Through the decades, Journal, About, plus Data sources, Open data, Guidelines, Photo credits, Submit,
Contact, Privacy and Terms. Edit text and records in the CMS, or change the files here and re-run the builder:

```
python tools/cms_site.py      # writes tools/cms-build.js from data/ and pages/
```

then, in a browser tab signed in to the CMS (after pushing):

```js
window.OF = { siteId: 72, raw: "https://raw.githubusercontent.com/jcali0351/onlyfarms/<commit>/", deploy: true };
eval(await (await fetch(OF.raw + "tools/cms-build.js")).text())
```

It updates entries by slug and copies the tractor photos from the CMS stock library once, with their credits.

| Path | What it is |
| --- | --- |
| `data/categories.json` | The four categories, their record types and their fields. |
| `data/listings/*.json` | Published records, one file each. Public, non-personal fields only. |
| `data/organizations/*.json` | Dealer / co-op / sale-barn profiles. |
| `data/tractor-photos.json` | The tractor gallery's 378 photos: title, kinds of work, year, make, credit (from the CMS stock library). |
| `data/photos.json` | Credits for the database's own photos (all of them are in the tractor set too). |
| `data/schema.json`, `data/latest.json`, `data/export-*.json` | The record schema and the open exports, linked from the Open data page. |
| `pages/*.html` | Page text the builder carries into the CMS (About, Sources, Data, Guidelines, Privacy, Terms, the Journal). |
| `cms/`, `img/brand/`, `tools/cms_site.py`, `tools/make_logo.py` | The CMS template add-ons, logo and builder. |

The original static build (`node tools/build.mjs`, the built root pages and the record folders) is kept for the
exports and as a fallback; it is no longer what the address serves.


### Soil lookup

The Soil lookup page (soils.html) asks USDA NRCS Soil Data Access, live from the visitor's browser, for the SSURGO map units
in a square about 1 km across around a place (the same rounding as record points): share of the square, farmland class,
capability class and drainage (cms/farm.js, section 8). Land record pages link to it for their county. Nothing is stored.
Pages and template only, no full rebuild: run `tools/cms_soils.js` in a signed-in CMS tab (instructions at its top).

### Local food directory

The Local food page lists the USDA Local Food Directories (USDA AMS, usdalocalfoodportal.com): about 27,000 farmers
markets, on-farm markets, CSAs, food hubs and agritourism farms, one state at a time (farm.js). To refresh it, open
https://www.usdalocalfoodportal.com/fe/datasharing/ in a browser, paste `tools/usda_local_food.js` into the console
(the bulk endpoint only answers a browser), move the saved `usda-local-food.json` to `data/sources/`, run
`python tools/split_local_food.py` and then the CMS builder. Kept: public business fields only (no personal names,
phones or emails); street addresses only for markets and food hubs; farm points rounded to about 1 km.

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
