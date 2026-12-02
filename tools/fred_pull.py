"""The farm economy from FRED (Federal Reserve Bank of St. Louis): land values, farm income, bank lending to farms, the prices farmers get for crops and
livestock (BLS producer price indexes; FRED's IMF world prices carry the IMF's copyright), what farms pay for diesel and fertilizer, and what the same food costs at the store.
The key is read from the environment, never from a file:   FRED_KEY=... python tools/fred_pull.py
Series whose FRED notes carry a third party's copyright are left out (FRED's terms), and reported.
-> data/fred/economy.json  {"updated", "series": {id: {"t" title, "u" units, "f" frequency, "src", "obs": [[YYYY-MM-DD, value], ...]}}}"""
import json, os, sys, time, urllib.parse, urllib.request
KEY = os.environ.get("FRED_KEY") or sys.exit("set FRED_KEY (a FRED API key) in the environment")
SERIES = {   # id: (start, monthly average of a weekly series?)
    "BOGZ1FL135010005A": ("1950-01-01", False),   # farm business land at market value
    "B1448C1A027NBEA": ("1967-01-01", False),     # net farm income, USDA
    "ALFAPGACB": ("1985-01-01", False),           # loans to finance agricultural production, commercial banks
    "DRFAPGACBS": ("1987-01-01", False),          # delinquency rate on those loans
    "WPU012": ("1970-01-01", False), "WPU0121": ("1970-01-01", False), "WPU0122": ("1970-01-01", False), "WPU0183": ("1970-01-01", False),
    "WPU015": ("1970-01-01", False), "WPU0131": ("1970-01-01", False), "WPU0132": ("1970-01-01", False), "WPU0141": ("1970-01-01", False),
    "WPU0161": ("1970-01-01", False), "WPU0171": ("1971-01-01", False), "WPU0111": ("1970-01-01", False), "WPU0113": ("1970-01-01", False),   # prices farmers get (BLS PPI)
    "WPU0653": ("1970-01-01", False), "WPU111": ("1970-01-01", False),   # other farm chemicals, farm machinery
    "WPU01": ("1970-01-01", False),               # PPI farm products
    "WPU0652": ("1970-01-01", False),             # PPI fertilizer materials
    "GASDESW": ("1994-01-01", True),              # diesel, weekly -> monthly average
    "APU0000708111": ("1980-01-01", False), "APU0000709112": ("1995-01-01", False), "APU0000703112": ("1984-01-01", False),
    "APU0000715211": ("1980-01-01", False),       # store prices: eggs, milk, ground beef, sugar
}
def get(path, **q):
    url = "https://api.stlouisfed.org/fred/" + path + "?" + urllib.parse.urlencode(dict(q, api_key=KEY, file_type="json"))
    for i in range(5):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "OnlyFarmsBuilder/1.0"}), timeout=60))
        except Exception as e: print("retry", str(e)[:80].replace(KEY, "…"), flush=True); time.sleep(3 * (i + 1))
    raise SystemExit("gave up on " + path)
out = {"updated": time.strftime("%Y-%m-%d"), "series": {}}
for sid, (start, weekly) in SERIES.items():
    m = get("series", series_id=sid)["seriess"][0]
    notes = m.get("notes") or ""
    if "copyright" in notes.lower() and "public domain" not in notes.lower():
        print("SKIP (copyright in FRED's notes):", sid, "|", notes[:160].replace("\n", " ")); continue
    rel = get("series/release", series_id=sid)["releases"][0]
    q = dict(series_id=sid, observation_start=start)
    if weekly: q.update(frequency="m", aggregation_method="avg")
    obs = [[o["date"], round(float(o["value"]), 4)] for o in get("series/observations", **q)["observations"] if o["value"] not in (".", "")]
    out["series"][sid] = {"t": m["title"], "u": m["units"], "f": "Monthly" if weekly else m["frequency"], "src": rel["name"], "obs": obs}
    print(sid, len(obs), obs[-1] if obs else None, "|", rel["name"], flush=True)
    time.sleep(0.3)
os.makedirs("data/fred", exist_ok=True)
json.dump(out, open("data/fred/economy.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(out["series"]), "series,", round(os.path.getsize("data/fred/economy.json") / 1024), "KB")
