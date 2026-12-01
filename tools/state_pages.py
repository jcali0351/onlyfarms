"""Pages for "Farming in <state>" (one per state) and the "Farm statistics" hub, written from data/stats/*.json (USDA NASS:
2022 Census of Agriculture, 2017 for change, annual surveys since 2015). Every number is NASS's own; withheld values say so.
-> data/cms/states.json [{slug, title, seo_description, html}] and data/cms/stats_hub.html   python tools/state_pages.py"""
import json, os
NAMES = {"AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas", "CA": "California", "CO": "Colorado", "CT": "Connecticut", "DE": "Delaware", "FL": "Florida",
         "GA": "Georgia", "HI": "Hawaii", "ID": "Idaho", "IL": "Illinois", "IN": "Indiana", "IA": "Iowa", "KS": "Kansas", "KY": "Kentucky", "LA": "Louisiana", "ME": "Maine",
         "MD": "Maryland", "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota", "MS": "Mississippi", "MO": "Missouri", "MT": "Montana", "NE": "Nebraska", "NV": "Nevada",
         "NH": "New Hampshire", "NJ": "New Jersey", "NM": "New Mexico", "NY": "New York", "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio", "OK": "Oklahoma",
         "OR": "Oregon", "PA": "Pennsylvania", "RI": "Rhode Island", "SC": "South Carolina", "SD": "South Dakota", "TN": "Tennessee", "TX": "Texas", "UT": "Utah", "VT": "Vermont",
         "VA": "Virginia", "WA": "Washington", "WV": "West Virginia", "WI": "Wisconsin", "WY": "Wyoming"}
esc = lambda s: str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
def n(v): return "withheld" if v == "D" else "—" if v is None else f"{v:,.0f}"
def money(v):
    if v == "D": return "withheld"
    if v is None: return "—"
    for div, w in ((1e9, "billion"), (1e6, "million")):
        if abs(v) >= div: return f"${v / div:,.1f} {w}"
    return f"${v:,.0f}"
def big(v, unit=""):
    if v in (None, "D"): return n(v)
    for div, w in ((1e9, "billion"), (1e6, "million")):
        if v >= div: return f"{v / div:,.1f} {w}{unit}"
    return f"{v:,.0f}{unit}"
def change(now, was):
    if not isinstance(now, float) or not isinstance(was, float) or not was: return ""
    p = (now - was) / was * 100
    return f' <span class="of-st-ch {"up" if p >= 0 else "down"}">{"+" if p >= 0 else "−"}{abs(p):.0f}% since 2017</span>'
def row(k, v): return f"<tr><th scope=\"row\">{k}</th><td>{v}</td></tr>"
SRC = ('<p class="of-st-src"><small>Source: USDA National Agricultural Statistics Service, <a href="https://www.nass.usda.gov/AgCensus/">2022 Census of Agriculture</a> '
       '(2017 Census for change) and <a href="https://quickstats.nass.usda.gov/">Quick Stats</a> annual surveys; public domain. “Withheld” means NASS does not publish '
       'the figure, to avoid disclosing individual farms. Sales are the market value of products sold, before expenses.</small></p>')

US = json.load(open("data/stats/US.json", encoding="utf-8"))
pages = []
hub_rows = []
for st, name in NAMES.items():
    if not os.path.exists(f"data/stats/{st}.json"): continue
    p = json.load(open(f"data/stats/{st}.json", encoding="utf-8")); w = p.get("was", {})
    share = p["sales"] / US["sales"] * 100 if isinstance(p.get("sales"), float) else None
    top = p.get("top_sales", [])
    lead = (f"<p>{name} had <strong>{n(p['farms'])} farms</strong> on <strong>{big(p['acres'])} acres</strong> in 2022, an average of {n(p.get('avg_size'))} acres a farm "
            f"(the median farm: {n(p.get('median_size'))} acres). Together they sold <strong>{money(p.get('sales'))}</strong> of crops and livestock"
            + (f", {share:.1f}% of the national total" if share else "") + "."
            + (f" The biggest earners were {', '.join(t[0].lower() for t in top[:3][:-1])} and {top[2][0].lower()}." if len(top) >= 3 else "") + "</p>")
    h = [f'<div class="of-st">{lead}',
         '<div class="of-st-cards">' + "".join(f'<div class="of-st-card"><b>{v}</b><span>{k}</span></div>' for k, v in (
             ("Farms", n(p["farms"]) + change(p["farms"], w.get("farms"))), ("Land in farms", big(p["acres"], " acres") + change(p["acres"], w.get("acres"))),
             ("Sales of farm products", money(p.get("sales")) + change(p.get("sales"), w.get("sales"))), ("Net cash farm income", money(p.get("net_income")) + change(p.get("net_income"), w.get("net_income"))),
             ("Producers", n(p.get("producers")) + change(p.get("producers"), w.get("producers"))), ("Tractors on farms", n(p.get("tractors"))))) + "</div>"]
    if top:
        mx = top[0][1]
        h.append("<h2>What " + name + " sells</h2><p>Market value of products sold in 2022, by the Census's commodity groups.</p><ol class=\"of-st-bars\">" + "".join(
            f'<li><span class="of-st-l">{esc(t)}</span><span class="of-st-b"><i style="width:{max(2, v / mx * 100):.1f}%"></i></span><span class="of-st-v">{money(v)}</span></li>' for t, v in top) + "</ol>")
    if p.get("top_acres"):
        h.append("<h2>Largest crops by acres harvested</h2><table class=\"of-st-t\"><thead><tr><th>Crop</th><th>Acres harvested, 2022</th></tr></thead><tbody>"
                 + "".join(f"<tr><td>{esc(c)}</td><td>{n(a)}</td></tr>" for c, a in p["top_acres"]) + "</tbody></table>")
    stock = [(k, p.get(f)) for k, f in (("Cattle and calves", "cattle"), ("Beef cows", "beef_cows"), ("Milk cows", "milk_cows"), ("Hogs and pigs", "hogs"), ("Sheep and lambs", "sheep"),
             ("Goats", "goats"), ("Laying hens", "layers"), ("Broilers", "broilers"), ("Turkeys", "turkeys"), ("Horses and ponies", "horses")) if p.get(f) not in (None, 0.0)]
    if stock:
        h.append("<h2>Livestock on farms</h2><p>Head on hand at the end of 2022.</p><table class=\"of-st-t\"><tbody>" + "".join(row(k, n(v)) for k, v in stock) + "</tbody></table>")
    people = [(k, v) for k, v in (("Producers (everyone making decisions for a farm)", n(p.get("producers"))), ("Women producers", n(p.get("female"))),
              ("Producers under 35", n(p.get("young"))), ("Cropland, acres", n(p.get("cropland"))), ("Irrigated land, acres", n(p.get("irrigated"))),
              ("Net cash farm income per farm", money(p.get("net_income_per"))), ("Federal program payments", money(p.get("govt"))),
              ("Value of machinery and equipment", money(p.get("machinery_value"))), ("Tractors", n(p.get("tractors"))), ("Tractors under 5 years old", n(p.get("tractors_new"))),
              ("Tractors of 100 PTO horsepower or more", n(p.get("big_tractors"))), ("Trucks and pickups", n(p.get("trucks")))) if v not in ("—",)]
    h.append("<h2>People, land and machinery</h2><table class=\"of-st-t\"><tbody>" + "".join(row(k, v) for k, v in people) + "</tbody></table>")
    prod = {k: v for k, v in p.get("production", {}).items() if len(v["years"]) >= 3}
    if prod:
        years = sorted({y for v in prod.values() for y in v["years"]})[-8:]
        h.append("<h2>Production year by year</h2><p>From NASS's annual surveys.</p><div class=\"of-st-scroll\"><table class=\"of-st-t of-st-wide\"><thead><tr><th>Product</th>"
                 + "".join(f"<th>{y}</th>" for y in years) + "</tr></thead><tbody>" + "".join(
                     f"<tr><th scope=\"row\">{esc(k)} <small>({v['unit']})</small></th>" + "".join(f"<td>{big(v['years'].get(y)) if v['years'].get(y) else '—'}</td>" for y in years) + "</tr>"
                     for k, v in sorted(prod.items())) + "</tbody></table></div>")
    cs = [c for c in p.get("counties", []) if isinstance(c[2].get("sales"), float)]
    if cs:
        cs.sort(key=lambda c: -c[2]["sales"])
        h.append(f"<h2>Leading counties</h2><p>The {min(15, len(cs))} counties with the largest farm sales, of {len(p.get('counties', []))}. "
                 f'Every county is in the <a href="farm-stats.html?state={st}">county explorer</a>.</p><table class="of-st-t"><thead><tr><th>County</th><th>Farms</th><th>Acres</th><th>Sales</th><th>Top product</th></tr></thead><tbody>'
                 + "".join(f"<tr><td>{esc(c[1])}</td><td>{n(c[2].get('farms'))}</td><td>{n(c[2].get('acres'))}</td><td>{money(c[2]['sales'])}</td><td>{esc(c[2]['top_sales'][0][0]) if c[2].get('top_sales') else '—'}</td></tr>" for c in cs[:15])
                 + "</tbody></table>")
    h.append('<p class="of-st-more"><a class="btn" href="farm-stats.html">All states</a> <a href="weather.html">Farm weather</a> · <a href="local-food.html">Local food in ' + name + "</a></p>" + SRC + "</div>")
    slug = "farming-in-" + name.lower().replace(" ", "-")
    pages.append({"slug": slug, "title": "Farming in " + name, "st": st, "html": "".join(h),
                  "seo_description": f"{name} agriculture in numbers: {n(p['farms'])} farms, {big(p['acres'])} acres and {money(p.get('sales'))} in sales (2022 Census of Agriculture), top products, crops, livestock and counties."})
    hub_rows.append((name, slug, p))
os.makedirs("data/cms", exist_ok=True)
json.dump(pages, open("data/cms/states.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
hub = ('<div class="of-st"><div class="of-st-cards">' + "".join(f'<div class="of-st-card"><b>{v}</b><span>{k}</span></div>' for k, v in (
    ("Farms in the United States", n(US["farms"]) + change(US["farms"], US["was"].get("farms"))), ("Land in farms", big(US["acres"], " acres")),
    ("Sales of farm products", money(US["sales"]) + change(US["sales"], US["was"].get("sales"))), ("Net cash farm income", money(US.get("net_income"))),
    ("Producers", n(US.get("producers"))), ("Tractors on farms", n(US.get("tractors"))))) + "</div>"
    + '<h2>Every state</h2><div class="of-st-scroll"><table class="of-st-t of-st-sort"><thead><tr><th>State</th><th>Farms</th><th>Acres in farms</th><th>Average size</th><th>Sales</th><th>Top product</th></tr></thead><tbody>'
    + "".join(f'<tr><td><a href="{s}.html">{esc(nm)}</a></td><td>{n(p["farms"])}</td><td>{n(p["acres"])}</td><td>{n(p.get("avg_size"))}</td><td>{money(p.get("sales"))}</td><td>{esc(p["top_sales"][0][0]) if p.get("top_sales") else "—"}</td></tr>' for nm, s, p in hub_rows)
    + "</tbody></table></div>" + SRC + "</div>")
open("data/cms/stats_hub.html", "w", encoding="utf-8").write(hub)
print(len(pages), "state pages;", round(sum(len(p["html"]) for p in pages) / len(pages) / 1024, 1), "KB each on average")
