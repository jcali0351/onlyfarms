"""The Farm economy page (farm-economy.html) from data/fred/economy.json (tools/fred_pull.py) and data/eia/fuel.json
(tools/eia_pull.py). Every number is written into the page; cms/farm.js (section 9) draws the charts from the same files,
served from the template as economy/fred.json and economy/fuel.json.
-> data/cms/economy.html"""
import html, json
F = json.load(open("data/fred/economy.json", encoding="utf-8"))["series"]
E = json.load(open("data/eia/fuel.json", encoding="utf-8"))
esc = lambda s: html.escape(str(s), quote=True)
MON = ["Jan.", "Feb.", "March", "April", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."]
def when(d, f):
    y, m, dd = d[:4], int(d[5:7]), int(d[8:10])
    return y if f.startswith("Annual") else f"{MON[m - 1]} {dd}, {y}" if f == "Weekly" else (f"Q{(m - 1) // 3 + 1} {y}" if f.startswith("Quarter") else f"{MON[m - 1]} {y}")
def ago(obs, years=1):
    """the observation about `years` before the last one"""
    d = obs[-1][0]; target = str(int(d[:4]) - years) + d[4:]
    best = min(obs, key=lambda o: abs((int(o[0][:4]) * 372 + int(o[0][5:7]) * 31 + int(o[0][8:10])) - (int(target[:4]) * 372 + int(target[5:7]) * 31 + int(target[8:10]))))
    return best
def pct(a, b, kind=""):
    if kind == "pct": return f'<span class="of-st-ch {"up" if a >= b else "down"}">{"+" if a >= b else "−"}{abs(a - b):.2f} points</span>'
    return "" if not b else f'<span class="of-st-ch {"up" if a >= b else "down"}">{"+" if a >= b else "−"}{abs(a / b - 1) * 100:.0f}%</span>'
def fmt(v, kind):
    return {"usd": f"${v:,.2f}", "idx": f"{v:,.1f}", "pct": f"{v:.2f}%", "bn": f"${v:,.1f} billion", "mtr": f"${v / 1e6:,.2f} trillion", "mbn": f"${v / 1e3:,.1f} billion"}[kind]
def series(key):
    src, *rest = key.split(":")
    if src == "fred": s = F[rest[0]]; return s["obs"], s["f"]
    return E[rest[0]][rest[1]], "Weekly"
def card(label, key, kind, note=""):
    obs, f = series(key); v, d = obs[-1][1], obs[-1][0]; a = ago(obs)
    return f'<div class="of-st-card"><b>{fmt(v, kind)}</b><span>{esc(label)}, {when(d, f)}{(" " + pct(v, a[1], kind) + " in a year") if a[0] != d else ""}{esc(note)}</span></div>'
def chart(keys, names, kind, start):
    # the CMS drops data- attributes, so the chart's spec rides as text: series||labels||format||first year
    return f'<div class="of-econ"><span class="of-econ-spec">{esc("|".join(keys))}||{esc("|".join(names))}||{kind}||{start}</span></div>'
def table(rows, kind, head="Latest"):
    out = [f'<div class="of-st-scroll"><table class="of-st-t"><thead><tr><th></th><th>{head}</th><th>A year earlier</th><th>Five years earlier</th></tr></thead><tbody>']
    for name, key in rows:
        obs, f = series(key); v, d = obs[-1][1], obs[-1][0]; a, b = ago(obs), ago(obs, 5)
        out.append(f'<tr><th scope="row">{esc(name)}</th><td>{fmt(v, kind)} <small>({when(d, f)})</small> {pct(v, a[1])}</td><td>{fmt(a[1], kind)}</td><td>{fmt(b[1], kind)}</td></tr>')
    return "".join(out) + "</tbody></table></div>"
PROP_R, PROP_W = "U.S. Propane Residential Price (Dollars per Gallon)", "U.S. Propane Wholesale/Resale Price (Dollars per Gallon)"
GET = [("All farm products", "fred:WPU01"), ("Grains", "fred:WPU012"), ("Wheat", "fred:WPU0121"), ("Corn and other grains", "fred:WPU0122"), ("Oilseeds (soybeans)", "fred:WPU0183"),
       ("Raw cotton", "fred:WPU015"), ("Slaughter cattle", "fred:WPU0131"), ("Slaughter hogs", "fred:WPU0132"), ("Slaughter chickens", "fred:WPU0141"),
       ("Raw milk", "fred:WPU0161"), ("Chicken eggs", "fred:WPU0171"), ("Fresh fruits and melons", "fred:WPU0111"), ("Fresh and dry vegetables", "fred:WPU0113")]
PAY = [("Fertilizer materials", "fred:WPU0652"), ("Other farm chemicals", "fred:WPU0653"), ("Farm machinery and equipment", "fred:WPU111")]
DIESEL = ["United States", "Midwest", "Gulf Coast", "East Coast", "Rocky Mountain", "West Coast"]
STORE = [("Eggs, grade A large, a dozen", "fred:APU0000708111"), ("Whole milk, a gallon", "fred:APU0000709112"), ("Ground beef, a pound", "fred:APU0000703112"), ("White sugar, a pound", "fred:APU0000715211")]
h = ['<div class="of-st of-eco">',
     '<p>What farming earns and what it costs, from the federal statistics that track it: the prices farmers are paid, the price of diesel, propane, fertilizer and machinery, '
     "the value of the land, the year's farm income and the bank loans that carry farms from planting to harvest. Charts go back decades; hover or tap one for a value.</p>",
     '<div class="of-st-cards">', card("Diesel, U.S. average a gallon", "eia:diesel:United States", "usd"), card("Propane, wholesale a gallon", "eia:propane:" + PROP_W, "usd"),
     card("Net farm income", "fred:B1448C1A027NBEA", "bn"), card("Farmland, market value", "fred:BOGZ1FL135010005A", "mtr"),
     card("Bank loans for farm production", "fred:ALFAPGACB", "mbn"), card("Of those loans, past due", "fred:DRFAPGACBS", "pct"), "</div>",
     "<h2>What farmers are paid</h2><p>The Bureau of Labor Statistics' producer price indexes: the price at the farm gate, as an index where 1982 = 100 "
     "(an index of 200 means twice the 1982 price). Wheat, corn, cattle and the rest each move on their own; the first chart sets the four big ones side by side.</p>",
     chart(["fred:WPU0121", "fred:WPU0122", "fred:WPU0183", "fred:WPU0131"], ["Wheat", "Corn and other grains", "Oilseeds", "Slaughter cattle"], "idx", "2000"),
     chart(["fred:WPU0132", "fred:WPU0141", "fred:WPU0161", "fred:WPU0171"], ["Slaughter hogs", "Slaughter chickens", "Raw milk", "Chicken eggs"], "idx", "2000"),
     table(GET, "idx", "Index, latest"),
     "<h2>What farms pay</h2><p>Diesel runs the tractors and combines; propane dries the grain and heats the barns and houses. Weekly prices from the U.S. Energy Information Administration, by region of the country "
     "(the Midwest is the Corn Belt and the Plains; the Rocky Mountain region holds much of the ranch country).</p>",
     chart(["eia:diesel:" + a for a in DIESEL], DIESEL, "usd", "2016"),
     '<div class="of-st-cards">' + "".join(card("Diesel, " + a, "eia:diesel:" + a, "usd") for a in DIESEL[1:]) + "</div>",
     chart(["eia:propane:" + PROP_W, "eia:propane:" + PROP_R], ["Propane, wholesale", "Propane, delivered to homes"], "usd", "2016"),
     "<p><small>The propane survey runs in the heating season, October to March, so each summer is a gap.</small></p>",
     "<p>Fertilizer, chemicals and machinery as producer price indexes (1982 = 100): what the factories charge, before the dealer.</p>",
     chart([k for _, k in PAY], [n for n, _ in PAY], "idx", "2000"), table(PAY, "idx", "Index, latest"),
     "<h2>Land, income and credit</h2><p>Land is most of what a farm is worth. The Federal Reserve's Financial Accounts put the market value of the land held by farm businesses at "
     + fmt(F["BOGZ1FL135010005A"]["obs"][-1][1], "mtr") + " in " + F["BOGZ1FL135010005A"]["obs"][-1][0][:4] + ". USDA's net farm income is what the whole farm sector made after its costs.</p>",
     chart(["fred:BOGZ1FL135010005A"], ["Farmland, market value"], "mtr", "1950"), chart(["fred:B1448C1A027NBEA"], ["Net farm income"], "bn", "1967"),
     "<p>Commercial banks lend farms the money for seed, feed and fuel; the share of those loans 30 days or more past due shows when times are hard (9% in early 1987, as the farm crisis of the 1980s ended; the series starts there).</p>",
     chart(["fred:ALFAPGACB"], ["Bank loans for farm production"], "mbn", "1985"), chart(["fred:DRFAPGACBS"], ["Past due"], "pct", "1987"),
     "<h2>From the farm to the store</h2><p>What the same food costs at the store, the city average from the Bureau of Labor Statistics. Set the eggs beside the farm-gate egg index above to see how much of a price swing reaches the shelf.</p>",
     chart([k for _, k in STORE], ["Eggs, a dozen", "Milk, a gallon", "Ground beef, a pound", "Sugar, a pound"], "usd", "2000"), table(STORE, "usd"),
     '<p class="of-st-more"><a class="btn" href="farm-finances.html">Farm finances</a> <a href="crops.html">Crops</a> · <a href="farm-stats.html">Farm statistics</a></p>',
     '<p class="of-st-src"><small>Sources, all public domain: U.S. Bureau of Labor Statistics (producer price indexes and average prices), USDA Economic Research Service (net farm income), '
     "Federal Reserve Board (Financial Accounts of the United States, Z.1; charge-off and delinquency rates), all retrieved from <a href=\"https://fred.stlouisfed.org/\">FRED</a>, "
     "Federal Reserve Bank of St. Louis; and the <a href=\"https://www.eia.gov/petroleum/gasdiesel/\">U.S. Energy Information Administration</a> (diesel and propane). "
     f"Dollars as reported at the time, not adjusted for inflation. Updated {esc(json.load(open('data/fred/economy.json', encoding='utf-8'))['updated'])}.</small></p></div>"]
open("data/cms/economy.html", "w", encoding="utf-8").write("".join(h))
print("economy page", round(len("".join(h)) / 1024, 1), "KB")
