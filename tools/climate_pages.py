"""Climate sections for the "Farming in <state>" pages and the frost-date finder's station list, from data/noaa/normals.json
(tools/noaa_normals.py; NOAA NCEI 1981-2010 U.S. Climate Normals, public domain).
-> data/cms/state_climate.json  {page slug: html block}
   data/noaa/frost.json         [[name, ST, lat, lon, elevation ft, last spring 10/50/90 %, first fall 10/50/90 %, season days], ...]
                                 (dates as day of the year; served from the template as climate/frost.json)"""
import datetime, html, json, re, statistics
N = json.load(open("data/noaa/normals.json", encoding="utf-8"))
PAGES = {p["st"]: p for p in json.load(open("data/cms/states.json", encoding="utf-8"))}
esc = lambda s: html.escape(str(s), quote=True)
MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
def day(d): d = datetime.date(2010, 1, 1) + datetime.timedelta(days=int(d) - 1); return d.strftime("%B ") + str(d.day)
def short(d): d = datetime.date(2010, 1, 1) + datetime.timedelta(days=int(d) - 1); return d.strftime("%b ") + str(d.day)
def town(n):
    w = [x if re.fullmatch(r"[NSEW]{1,3}|[A-Z]{2,}\d*|\d+\w*", x) and (re.fullmatch(r"[NSEW]{1,3}", x) or any(c.isdigit() for c in x)) else
         x.lower() if x in ("AND", "OF", "THE", "AT") else x.capitalize() for x in n.split()]
    t = " ".join(w).replace(" Ap", " Airport").replace(" Intl", " International").replace(" Rgnl", " Regional").replace(" Muni ", " Municipal ")
    return t[0].upper() + t[1:] if t else t
def med(xs): xs = [x for x in xs if x is not None]; return statistics.median(xs) if xs else None
SRC = ('<p class="of-st-src"><small>Source: NOAA National Centers for Environmental Information, <a href="https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals">U.S. Climate Normals</a> '
       "1981–2010, through Climate Data Online. Normals are 30-year averages at each weather station; the statewide figures here are the middle value of the state's stations. "
       "A frost date is the date of a 32 °F night: in half of years the last spring frost comes later than the typical date, and in one year in ten later than the late date.</small></p>")
out, frost = {}, []
for st, S in N.items():
    a = lambda k: [s["a"].get(k) for s in S.values()]
    fr = [(s, k) for k, s in S.items() if s["a"].get("ANN-TMIN-PRBLST-T32FP50") is not None and s["a"].get("ANN-TMIN-PRBFST-T32FP50") is not None]
    for s, k in fr:
        A = s["a"]
        frost.append([town(s["n"]), st, round(s["lat"], 3), round(s["lon"], 3), round((s["el"] or 0) * 3.281)] +
                     [A.get("ANN-TMIN-PRBLST-T32FP" + p) for p in ("10", "50", "90")] + [A.get("ANN-TMIN-PRBFST-T32FP" + p) for p in ("10", "50", "90")] + [A.get("ANN-TMIN-PRBGSL-T32FP50")])
    if st not in PAGES: continue
    name = PAGES[st]["title"].replace("Farming in ", "")
    ls, ff, gsl = med(a("ANN-TMIN-PRBLST-T32FP50")), med(a("ANN-TMIN-PRBFST-T32FP50")), med(a("ANN-TMIN-PRBGSL-T32FP50"))
    pr, sn, ta, gd = med(a("ANN-PRCP-NORMAL")), med(a("ANN-SNOW-NORMAL")), med(a("ANN-TAVG-NORMAL")), med(a("ANN-GRDD-BASE50"))
    if pr is None and ls is None: continue
    cards = [("Typical last spring frost", ls and day(ls)), ("Typical first fall frost", ff and day(ff)), ("Growing season", gsl and f"{gsl:.0f} days"),
             ("Rain and melted snow a year", pr is not None and f"{pr:.1f} in"), ("Snow a year", sn is not None and f"{sn:.0f} in"),
             ("Average temperature", ta is not None and f"{ta:.0f} °F"), ("Growing degree days (base 50 °F)", gd is not None and f"{gd:,.0f}")]
    h = [f'<div class="of-st of-clim"><h2>Climate and growing season</h2><p>The long-term normals at <strong>{len(S)} NOAA weather stations</strong> in {esc(name)}'
         + (f", {len(fr)} of them with frost dates" if fr else "") + ". The figures are the middle value of the state's stations; the land itself ranges well either side.</p>",
         '<div class="of-st-cards">' + "".join(f'<div class="of-st-card"><b>{v}</b><span>{k}</span></div>' for k, v in cards if v) + "</div>"]
    if len(fr) >= 2:
        by = lambda k: sorted(fr, key=lambda x: x[0]["a"][k])
        e, l = by("ANN-TMIN-PRBLST-T32FP50")[0][0], by("ANN-TMIN-PRBLST-T32FP50")[-1][0]
        g = [x for x in fr if x[0]["a"].get("ANN-TMIN-PRBGSL-T32FP50") is not None]
        p = f"<p>The last spring frost comes earliest at {esc(town(e['n']))} (typically {day(e['a']['ANN-TMIN-PRBLST-T32FP50'])}) and latest at {esc(town(l['n']))} ({day(l['a']['ANN-TMIN-PRBLST-T32FP50'])})"
        if len(g) >= 2:
            g.sort(key=lambda x: x[0]["a"]["ANN-TMIN-PRBGSL-T32FP50"])
            p += f"; the frost-free season runs from {g[0][0]['a']['ANN-TMIN-PRBGSL-T32FP50']:.0f} days at {esc(town(g[0][0]['n']))} to {g[-1][0]['a']['ANN-TMIN-PRBGSL-T32FP50']:.0f} at {esc(town(g[-1][0]['n']))}"
        h.append(p + ".</p>")
        pick = sorted(fr, key=lambda x: -x[0]["lat"])
        if len(pick) > 12: pick = [pick[round(i * (len(pick) - 1) / 11)] for i in range(12)]
        h.append("<h2>Frost dates across the state</h2><p>Twelve stations from north to south. The late date is the one gardeners plant by: a frost after it comes only one spring in ten.</p>"
                 '<div class="of-st-scroll"><table class="of-st-t"><thead><tr><th>Station</th><th>Last spring frost</th><th>Late date (1 in 10)</th><th>First fall frost</th><th>Frost-free days</th></tr></thead><tbody>'
                 + "".join(f'<tr><td>{esc(town(s["n"]))}</td><td>{short(s["a"]["ANN-TMIN-PRBLST-T32FP50"])}</td><td>{short(s["a"]["ANN-TMIN-PRBLST-T32FP10"]) if s["a"].get("ANN-TMIN-PRBLST-T32FP10") else "—"}</td>'
                           f'<td>{short(s["a"]["ANN-TMIN-PRBFST-T32FP50"])}</td><td>{s["a"]["ANN-TMIN-PRBGSL-T32FP50"]:.0f}</td></tr>' if s["a"].get("ANN-TMIN-PRBGSL-T32FP50") is not None else
                           f'<tr><td>{esc(town(s["n"]))}</td><td>{short(s["a"]["ANN-TMIN-PRBLST-T32FP50"])}</td><td>—</td><td>{short(s["a"]["ANN-TMIN-PRBFST-T32FP50"])}</td><td>—</td></tr>' for s, k in pick)
                 + "</tbody></table></div>")
    mp = [med([(s["m"].get("MLY-PRCP-NORMAL") or [None] * 12)[i] for s in S.values()]) for i in range(12)]
    mt = [med([(s["m"].get("MLY-TAVG-NORMAL") or [None] * 12)[i] for s in S.values()]) for i in range(12)]
    if all(v is not None for v in mp):
        mx = max(mp) or 1
        h.append("<h2>Rain by month</h2><p>Rain and melted snow in an average month, the middle of the state's stations.</p><ol class=\"of-st-bars\">"
                 + "".join(f'<li><span class="of-st-l">{MON[i]}</span><span class="of-st-b"><i style="width:{max(2, v / mx * 100):.1f}%"></i></span><span class="of-st-v">{v:.2f} in</span></li>' for i, v in enumerate(mp)) + "</ol>")
    if all(v is not None for v in mt):
        lo, hi = min(mt), max(mt)
        h.append("<h2>Temperature by month</h2><p>The average of day and night, the middle of the state's stations.</p><ol class=\"of-st-bars of-clim-t\">"
                 + "".join(f'<li><span class="of-st-l">{MON[i]}</span><span class="of-st-b"><i style="width:{max(4, (v - lo + 4) / (hi - lo + 4) * 100):.1f}%"></i></span><span class="of-st-v">{v:.0f} °F</span></li>' for i, v in enumerate(mt)) + "</ol>")
    h.append('<p class="of-st-more"><a class="btn" href="growing-zones.html">Frost dates near you</a> <a href="weather.html">This week\'s farm weather</a></p>' + SRC + "</div>")
    out[PAGES[st]["slug"]] = "".join(h)
json.dump(out, open("data/cms/state_climate.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
json.dump(frost, open("data/noaa/frost.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(out), "state climate sections,", round(sum(map(len, out.values())) / max(1, len(out)) / 1024, 1), "KB each;", len(frost), "frost stations,", round(len(json.dumps(frost, separators=(",", ":"))) / 1024), "KB")
