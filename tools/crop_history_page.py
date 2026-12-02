"""The Crop history page (crop-history.html): for each crop of the Crops collection, every year USDA NASS has on record
(data/stats/history.json from tools/nass_history.py): yield as a bar chart, and acres, yield, production and price every
ten years in a table. Charts are plain HTML bars with inline sizes (CMS html blocks keep div and style, drop svg and
data- attributes), each bar titled with its year and value.  -> data/cms/crop_history.html   python tools/crop_history_page.py"""
import json, re

H = json.load(open("data/stats/history.json", encoding="utf-8"))
esc = lambda s: str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")
slug = lambda s: re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")

def unit(u):
    if u.startswith("$ / "):              # a price: per bushel, per hundredweight, per ton…
        one = {"BU": "bushel", "CWT": "hundredweight", "LB": "pound", "TONS": "ton", "TON": "ton", "BOX": "box", "BOXES": "box", "BARREL": "barrel", "480 LB BALES": "480-pound bale"}
        rest = u[4:].split(",")[0].strip()
        return "per " + one.get(rest, rest.lower()) + (", on-tree equivalent" if "ON TREE" in u else "")
    u = u.replace(" / ACRE", " an acre").lower()
    return re.sub(r"\b(bu|cwt|lb|tons|480 lb bales|boxes|barrels)\b", lambda m: {"bu": "bushels", "cwt": "hundredweight", "lb": "pounds"}.get(m.group(1), m.group(1)), u)

def fmt(v, kind):
    if kind == "price": return f"${v:,.2f}" if v < 100 else f"${v:,.0f}"
    if kind == "yield": return f"{v:,.1f}" if v < 100 else f"{v:,.0f}"
    if v >= 1e9: return f"{v / 1e9:,.2f} billion"
    if v >= 1e6: return f"{v / 1e6:,.1f} million"
    return f"{v:,.0f}"

def bars(years, kind):
    ys = sorted(years.items()); top = max(v for _, v in ys) or 1
    w = 100 / len(ys)
    cols = "".join(f'<span title="{y}: {fmt(v, kind)}" style="display:inline-block;vertical-align:bottom;width:{w:.3f}%;height:{max(1, round(v / top * 100, 1))}%;background:#6b8e23;opacity:{0.55 + 0.45 * (i + 1) / len(ys):.2f}"></span>'
                   for i, (y, v) in enumerate(ys))
    return (f'<div role="img" aria-label="Bar chart of {kind} each year from {ys[0][0]} to {ys[-1][0]}" style="height:160px;display:flex;align-items:flex-end;gap:0;'
            f'border-bottom:1px solid #8a7a5a;margin:.6em 0 .2em">{cols.replace("display:inline-block;vertical-align:bottom;", "")}</div>'
            f'<p style="display:flex;justify-content:space-between;margin:0 0 1em"><small>{ys[0][0]}</small><small>highest: {fmt(top, kind)}</small><small>{ys[-1][0]}</small></p>')

groups = {}
for name, r in H.items(): groups.setdefault(r["group"], []).append(name)
html = ['<div class="of-st of-hist"><p>How America\'s harvests have changed, crop by crop, over every year the U.S. Department of Agriculture '
        'has on record: some series begin in 1866. Yields climbed with hybrids, fertilizer, irrigation and machinery while the acres planted rose and fell. '
        'Figures are national, from USDA NASS Quick Stats (public domain); hover or tap a bar for its year and value. Prices are what farmers were paid, '
        'in the dollars of each year (not adjusted for inflation).</p>']
html.append("<p>" + " · ".join(f'<b>{esc(g)}:</b> ' + ", ".join(f'<a href="#{slug(n)}">{esc(n)}</a>' for n in sorted(ns) if H[n]["series"]) for g, ns in groups.items()) + "</p>")
shown = 0
for g, ns in groups.items():
    html.append(f"<h2>{esc(g)}</h2>")
    for n in sorted(ns):
        s = H[n]["series"]
        if not s: continue
        main = "yield" if "yield" in s else ("production" if "production" in s else next(iter(s)))
        ys = s[main]["years"]; ys = {int(k): v for k, v in ys.items()}
        first, last = min(ys), max(ys)
        line = [f'<h3 id="{slug(n)}">{esc(n)}</h3><p>']
        if main == "yield" and ys[first]:
            ch = ys[last] / ys[first]
            line.append(f"Yield: {fmt(ys[first], 'yield')} {unit(s['yield']['unit'])} in {first}, {fmt(ys[last], 'yield')} in {last}"
                        + (f" ({ch:,.1f} times as much)" if ch >= 1.15 else "") + ". ")
        if "acres" in s:
            a = {int(k): v for k, v in s["acres"]["years"].items()}; pk = max(a, key=a.get)
            line.append(f"Acres {'harvested' if 'HARVESTED' in s['acres']['desc'] else 'bearing'}: {fmt(a[max(a)], 'acres')} in {max(a)}"
                        + (f", against a peak of {fmt(a[pk], 'acres')} in {pk}" if pk != max(a) else ", the most on record") + ". ")
        if "price" in s:
            p = {int(k): v for k, v in s["price"]["years"].items()}
            line.append(f"Price received: {fmt(p[max(p)], 'price')} {unit(s['price']['unit'])} in {max(p)}.")
        html.append("".join(line) + "</p>")
        html.append(f"<p><small>{esc(main.capitalize())}, {esc(unit(s[main]['unit']))}, every year from {first} to {last}:</small></p>" + bars(ys, main))
        allyears = sorted({int(y) for v in s.values() for y in v["years"]})
        pick = [y for y in allyears if y % 10 == 0] + ([allyears[-1]] if allyears[-1] % 10 else [])
        cols = [k for k in ("acres", "yield", "production", "price") if k in s]
        head = "".join(f"<th>{esc({'acres': 'Acres', 'yield': 'Yield', 'production': 'Production', 'price': 'Price'}[k])}<br><small>{esc(unit(s[k]['unit']))}</small></th>" for k in cols)
        body = "".join("<tr><td>" + str(y) + "</td>" + "".join(f"<td>{fmt(s[k]['years'][str(y)], k) if str(y) in s[k]['years'] else '–'}</td>" for k in cols) + "</tr>" for y in pick)
        html.append(f'<table><thead><tr><th>Year</th>{head}</tr></thead><tbody>{body}</tbody></table>')
        shown += 1
html.append('<p><small>Source: <a href="https://quickstats.nass.usda.gov/">USDA National Agricultural Statistics Service, Quick Stats</a> '
            '(survey data, national, annual; public domain). The crop pages carry the state figures; the <a href="crops.html">Crops</a> collection has each crop\'s story.</small></p></div>')
open("data/cms/crop_history.html", "w", encoding="utf-8").write("".join(html))
print(shown, "crops,", round(len("".join(html)) / 1024), "KB")
