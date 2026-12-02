"""Pages from the USDA data pulled with the owner's api.data.gov key (no key needed here):
  data/cms/crops.json         the Crops collection (NASS statistics, FoodData Central nutrition, Wikipedia story and photo)
  data/cms/finances.html      the Farm finances page (ERS ARMS: income statement, balance sheet, households, 1996 on)
  data/cms/state_finance.json a Farm finances section for each of the 15 ARMS survey states' "Farming in" pages
    python tools/usda_pages.py"""
import json, re
R = lambda p: json.load(open(p, encoding="utf-8"))
NASS, FDC, WIKI, ARMS = R("data/crops/nass.json"), R("data/crops/fdc.json"), R("data/crops/records.json"), R("data/ers/arms.json")
esc = lambda s: str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")
slugify = lambda s: re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
WP_LIC = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>'
UNIT = {"BU": "bushels", "CWT": "hundredweight (100 lb)", "LB": "pounds", "TONS": "tons", "480 LB BALES": "480-lb bales", "BOXES": "boxes", "BARRELS": "barrels", "ACRES": "acres"}
PUNIT = {"BU": "bushel", "CWT": "hundredweight", "LB": "pound", "TON": "ton", "TONS": "ton", "BOX, ON TREE EQUIV": "box (on-tree)", "BOX, PHD EQUIV": "box (packinghouse door)", "BARREL": "barrel"}
def big(v):
    if v is None: return "—"
    for d, w in ((1e9, " billion"), (1e6, " million")):
        if abs(v) >= d: return f"{v / d:,.2f}".rstrip("0").rstrip(".") + w
    return f"{v:,.0f}" if abs(v) >= 100 else f"{v:,.2f}".rstrip("0").rstrip(".")
def money(v):
    if v is None: return "—"
    s = "−" if v < 0 else ""; v = abs(v)
    for d, w in ((1e9, " billion"), (1e6, " million")):
        if v >= d: return f"{s}${v / d:,.1f}{w}"
    return f"{s}${v:,.0f}"
def latest(ser):
    if not ser or not ser["years"]: return None, None
    y = max(ser["years"]); return y, ser["years"][y]
SRC_NASS = '<a href="https://quickstats.nass.usda.gov/">USDA NASS Quick Stats</a>'

# ------------------------------------------------------------------------------------------------ crops
crops = []
for wt, n in NASS.items():
    w = WIKI.get(wt, {}); f = FDC.get(wt); s = n["series"]
    ya, ac = latest(s.get("acres")); yp, pr = latest(s.get("production")); yy, yl = latest(s.get("yield")); yc, pc = latest(s.get("price"))
    pu = s["production"]["unit"] if "production" in s else ""
    priceu = s["price"]["unit"].replace("$ / ", "") if "price" in s else ""
    acres_word = "bearing acres" if "BEARING" in s.get("acres", {}).get("desc", "") else "acres harvested"
    data = {"group": n["group"], "acres": f"{big(ac)} {acres_word} ({ya})" if ac else "", "production": f"{big(pr)} {UNIT.get(pu, pu.lower())} ({yp})" if pr else "",
            "price": f"${pc:,.2f} per {PUNIT.get(priceu, priceu.lower())} ({yc})" if pc else "",
            "top_state": n["top_states"]["states"][0][0] if n.get("top_states", {}).get("states") else ""}
    lead = w.get("lead", "")
    sents = re.split(r"(?<=[.!?])\s+(?=[A-Z])", lead); summ = ""
    for x in sents:
        if summ and len(summ) + len(x) > 300: break
        summ = (summ + " " + x).strip()
    data["summary"] = summ
    # USDA statistics, year by year
    years = sorted({y for k in ("acres", "production", "yield", "price") if k in s for y in s[k]["years"]})[-10:]
    rows = [(k, lab) for k, lab in (("acres", acres_word.capitalize()), ("production", "Production, " + UNIT.get(pu, pu.lower())), ("yield", "Yield, " + (s["yield"]["unit"].lower() if "yield" in s else "")),
            ("price", "Price received, $ per " + PUNIT.get(priceu, priceu.lower()))) if k in s]
    h = ""
    if years and rows:          # a list, not a table: the CMS's rich-text fields keep lists but drop tables
        def cell(k, y):
            v = s[k]["years"].get(y)
            if v is None: return None
            return ("$" + format(v, ",.2f") + " per " + PUNIT.get(priceu, priceu.lower())) if k == "price" else (big(v) + " " + {"acres": acres_word, "production": UNIT.get(pu, pu.lower()), "yield": s["yield"]["unit"].lower() if "yield" in s else ""}[k])
        h += ("<p>The United States crop, from NASS's annual surveys: how much was grown, how much each acre gave and what farmers were paid.</p><ul class=\"of-yr\">"
              + "".join("<li><strong>" + y + "</strong> " + " · ".join(c for c in (cell(k, y) for k, _ in rows) if c) + "</li>" for y in reversed(years)) + "</ul>")
    ts = n.get("top_states")
    if ts and ts["states"]:
        mx = ts["states"][0][1]
        h += (f"<h3>Where it grows</h3><p>The leading states in {ts['year']}, by production.</p><ol class=\"of-st-bars\">"
              + "".join(f'<li><span class="of-st-l">{esc(st)}</span><span class="of-st-b"><i style="width:{max(2, v / mx * 100):.1f}%"></i></span><span class="of-st-v">{big(v)}{f" · {sh:g}%" if sh else ""}</span></li>' for st, v, sh in ts["states"]) + "</ol>")
    if h: h += f"<p><small>Source: {SRC_NASS}, USDA National Agricultural Statistics Service (public domain). A dash means NASS published no figure that year.</small></p>"
    data["usda"] = h
    if f:
        order = ["Energy", "Protein", "Fat", "Carbohydrate", "Fibre", "Sugars", "Calcium", "Iron", "Potassium", "Vitamin C"]
        data["nutrition"] = ("<p>Per 100 grams of " + esc(f["description"].split(" (Includes")[0].lower()) + ".</p><ul class=\"of-nut\">"
            + "".join(f"<li><strong>{k}</strong> {f['nutrients'][k][0]:g} {f['nutrients'][k][1]}</li>" for k in order if k in f["nutrients"])
            + f'</ul><p><small>Source: <a href="https://fdc.nal.usda.gov/food-details/{f["fdcId"]}/nutrients">USDA FoodData Central, {esc(f["dataType"])} {f["fdcId"]}</a> (public domain).</small></p>')
    else: data["nutrition"] = ""
    if w.get("html"):
        data["story"] = w["html"] + f'<p><small>From the Wikipedia article <a href="{esc(w["url"])}">{esc(w["title"])}</a>, licensed {WP_LIC}. Read the full article for its references.</small></p>'
    p = w.get("photo")
    data["photo_credit"] = (f'<p>Photo: {esc(p["author"])}, ' + (f'<a href="{esc(p["license_url"])}">{esc(p["license"])}</a>' if p.get("license_url") else esc(p["license"])) + f', via <a href="{esc(p["page"])}">Wikimedia Commons</a>.</p>') if p else ""
    data["sources"] = ("<ul><li>Acres, production, yield, prices and states: " + SRC_NASS + " (public domain).</li>"
        + (f'<li>Nutrition: <a href="https://fdc.nal.usda.gov/">USDA FoodData Central</a> (public domain).</li>' if f else "")
        + (f'<li>Story: <a href="{esc(w["url"])}">Wikipedia: {esc(w["title"])}</a> ({WP_LIC}).</li>' if w.get("url") else "")
        + ("<li>Photograph: the Wikimedia Commons file linked above, under its own licence.</li>" if p else "") + "</ul>")
    crops.append({"title": n["name"], "slug": slugify(n["name"]), "photo": p, "data": data})
crops.sort(key=lambda c: c["title"])
json.dump(crops, open("data/cms/crops.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(crops), "crops;", sum(1 for c in crops if c["data"]["nutrition"]), "with nutrition")

# ------------------------------------------------------------------------------------------------ farm finances
Y = ARMS["years"]; L = str(ARMS["latest"]); a = Y[L]
LAB = ARMS["labels"]
def card(k, v): return f'<div class="of-st-card"><b>{v}</b><span>{k}</span></div>'
def bars(items, fmt=money):
    items = [x for x in items if x[1] is not None]; mx = max(abs(v) for _, v in items) or 1
    return "<ol class=\"of-st-bars\">" + "".join(f'<li><span class="of-st-l">{esc(k)}</span><span class="of-st-b"><i style="width:{max(1, abs(v) / mx * 100):.1f}%"></i></span><span class="of-st-v">{fmt(v)}</span></li>' for k, v in items) + "</ol>"
SRC = ('<p class="of-st-src"><small>Source: USDA Economic Research Service and NASS, <a href="https://www.ers.usda.gov/data-products/arms-farm-financial-and-crop-production-practices/">Agricultural '
       'Resource Management Survey (ARMS)</a>, through the ERS data API; public domain. Figures are survey estimates for farms in the 48 contiguous states, per farm or per household; '
       '“median” is the farm in the middle. Net cash farm income is cash income minus cash expenses, before depreciation.</small></p>')
debt_ratio = a["dtot"] / a["atot"] * 100 if a.get("atot") else None
h = [f'<div class="of-st"><p>The Agricultural Resource Management Survey asks thousands of farms about their books every year. In {L} it counted <strong>{a["kount"]:,.0f} farms</strong>. '
     f'The average farm took in <strong>{money(a["igcfi"])}</strong> in cash, spent {money(a["etot"])} and kept <strong>{money(a["incfi"])}</strong> as net cash farm income. '
     f'But averages flatter: the farm in the middle of the pack, the median, <strong>{"lost " + money(-a["incfi_med"]) if a.get("incfi_med", 0) < 0 else "made " + money(a.get("incfi_med"))}</strong> on farming, '
     f'and the typical farm household earned most of its income off the farm.</p>',
     '<div class="of-st-cards">' + card("Average net cash farm income", money(a["incfi"])) + card("Median net cash farm income", money(a.get("incfi_med")))
     + card("Average farm assets", money(a["atot"])) + card("Average farm debt", money(a["dtot"])) + card("Debt as a share of assets", f"{debt_ratio:.1f}%" if debt_ratio else "—")
     + card("Median farm household income", money(a.get("tothhi_med"))) + "</div>"]
exp = [(LAB.get(k, k), a.get(k)) for k in ("evfeed", "evfertc", "evlabor", "efrent", "evseedp", "evmainr", "endepr", "evfuelo", "efint", "efins", "eftaxes")]
h.append(f"<h2>Where a farm's money goes</h2><p>Average cash expenses per farm in {L} ({money(a['etot'])} in all), with depreciation.</p>" + bars(sorted(exp, key=lambda x: -(x[1] or 0))))
inc = [(LAB.get(k, k), a.get(k)) for k in ("icrop", "iliv", "iothfm", "igovt")]
h.append(f"<h2>Where it comes from</h2><p>Average gross cash farm income: {money(a['igcfi'])}.</p>" + bars(inc))
h.append(f"<h2>Farm households</h2><p>Most farm families earn their living mainly off the farm. In {L} the median farm household's income was <strong>{money(a.get('tothhi_med'))}</strong>: "
         f"{money(a.get('farmhhi_med'))} from farming and {money(a.get('totofi_med'))} from jobs, businesses, pensions and investments off the farm. "
         f"The average farm household had {money(a.get('tothhi'))}, {a.get('fmhhtot', 0):.0f}% of the average American household's income.</p>")
def table(cat, title, intro, rename=lambda k: k, skip=()):
    rows = [(rename(k), v) for k, v in ARMS["by"].get(cat, {}).items() if k not in skip and v.get("kount")]
    rows.sort(key=lambda r: -(r[1].get("incfi") or 0))
    return (f"<h2>{title}</h2><p>{intro}</p><div class=\"of-st-scroll\"><table class=\"of-st-t\"><thead><tr><th></th><th>Farms</th><th>Average net cash income</th><th>Median</th><th>Average equity</th></tr></thead><tbody>"
            + "".join(f"<tr><th scope=\"row\">{esc(k)}</th><td>{v['kount']:,.0f}</td><td>{money(v.get('incfi'))}</td><td>{money(v.get('incfi_med'))}</td><td>{money(v.get('netw'))}</td></tr>" for k, v in rows) + "</tbody></table></div>")
h.append(table("economic class", "By size", f"Farms grouped by their sales in {L}.", lambda k: "Sales " + k.replace("Less than", "under")))
h.append(table("farm typology", "By kind of farm", "USDA's farm typology: small family farms by the operator's main job, then midsize, large and very large family farms and nonfamily farms.",
               lambda k: k.replace(" (2011 to present)", ""), skip=[k for k in ARMS["by"].get("farm typology", {}) if "1996" in k or k in ("Residence farms", "Intermediate farms", "Commercial farms")]))
h.append(table("production specialty", "By what the farm grows", "Farms grouped by the product that brings in most of their sales."))
yrs = sorted(Y, key=int)
mx = max((Y[y].get("incfi") or 0) for y in yrs)
h.append("<h2>Thirty years of farm books</h2><p>The average farm's net cash income each year, then the full figures.</p><ol class=\"of-st-bars\">"
         + "".join(f'<li><span class="of-st-l">{y}</span><span class="of-st-b"><i style="width:{max(1, (Y[y].get("incfi") or 0) / mx * 100):.1f}%"></i></span><span class="of-st-v">{money(Y[y].get("incfi"))}</span></li>' for y in reversed(yrs)) + "</ol>"
         + "<div class=\"of-st-scroll\"><table class=\"of-st-t of-st-wide\"><thead><tr><th>Year</th><th>Farms</th><th>Gross cash income</th><th>Net cash income</th><th>Median net cash income</th><th>Assets</th><th>Debt</th><th>Median household income</th></tr></thead><tbody>"
         + "".join(f"<tr><th scope=\"row\">{y}</th><td>{Y[y].get('kount', 0):,.0f}</td><td>{money(Y[y].get('igcfi'))}</td><td>{money(Y[y].get('incfi'))}</td><td>{money(Y[y].get('incfi_med'))}</td><td>{money(Y[y].get('atot'))}</td><td>{money(Y[y].get('dtot'))}</td><td>{money(Y[y].get('tothhi_med'))}</td></tr>" for y in reversed(yrs))
         + "</tbody></table></div><p><small>Dollars as reported each year, not adjusted for inflation.</small></p>")
SL = lambda nm: "farming-in-" + nm.lower().replace(" ", "-")
h.append(f"<h2>In the survey states</h2><p>ARMS publishes state figures for the 15 states that grow most of the country's farm products. Average per farm, {L}.</p>"
         "<div class=\"of-st-scroll\"><table class=\"of-st-t\"><thead><tr><th>State</th><th>Farms</th><th>Average net cash income</th><th>Median</th><th>Average assets</th><th>Average debt</th></tr></thead><tbody>"
         + "".join(f'<tr><td><a href="{SL(st)}.html">{esc(st)}</a></td><td>{v.get("kount", 0):,.0f}</td><td>{money(v.get("incfi"))}</td><td>{money(v.get("incfi_med"))}</td><td>{money(v.get("atot"))}</td><td>{money(v.get("dtot"))}</td></tr>'
                   for st, v in sorted(ARMS["states"].items(), key=lambda x: -(x[1].get("incfi") or 0))) + "</tbody></table></div>")
h.append('<p class="of-st-more"><a class="btn" href="farm-stats.html">Farm statistics</a> <a href="crops.html">Crops</a></p>' + SRC + "</div>")
open("data/cms/finances.html", "w", encoding="utf-8").write("".join(h))
sf = {}
for st, v in ARMS["states"].items():
    if not v.get("kount"): continue
    sf[SL(st)] = (f"<h2>Farm finances</h2><p>From USDA's Agricultural Resource Management Survey, {L}: the average {esc(st)} farm took in {money(v.get('igcfi'))} in cash, spent {money(v.get('etot'))} "
                  f"and kept {money(v.get('incfi'))} (the median farm: {money(v.get('incfi_med'))}). It held {money(v.get('atot'))} in assets against {money(v.get('dtot'))} of debt. "
                  f'See <a href="farm-finances.html">Farm finances</a> for the country, by size and by kind of farm.</p>')
json.dump(sf, open("data/cms/state_finance.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("finances page", round(len("".join(h)) / 1024), "KB;", len(sf), "state sections")
