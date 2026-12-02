"""NOAA climate normals for every weather station in the 50 states, from NOAA NCEI's Climate Data Online web services v2
(public domain): frost dates (last spring and first fall 32 °F at 10, 50 and 90 % probability), the growing season,
annual rain, snow, average temperature and growing degree days, and rain and temperature by month.
CDO serves the 1981-2010 U.S. Climate Normals (dated 2010 in the API).
The token is read from the environment, never from a file:   NOAA_TOKEN=... python tools/noaa_normals.py
-> data/noaa/raw/<ST>.json (one per state, resumable; gitignored) and data/noaa/normals.json"""
import json, os, sys, time, urllib.parse, urllib.request
TOKEN = os.environ.get("NOAA_TOKEN") or sys.exit("set NOAA_TOKEN (a NOAA Climate Data Online token) in the environment")
API = "https://www.ncei.noaa.gov/cdo-web/api/v2/"
STATES = {"AL": 1, "AK": 2, "AZ": 4, "AR": 5, "CA": 6, "CO": 8, "CT": 9, "DE": 10, "FL": 12, "GA": 13, "HI": 15, "ID": 16, "IL": 17, "IN": 18,
          "IA": 19, "KS": 20, "KY": 21, "LA": 22, "ME": 23, "MD": 24, "MA": 25, "MI": 26, "MN": 27, "MS": 28, "MO": 29, "MT": 30, "NE": 31,
          "NV": 32, "NH": 33, "NJ": 34, "NM": 35, "NY": 36, "NC": 37, "ND": 38, "OH": 39, "OK": 40, "OR": 41, "PA": 42, "RI": 44, "SC": 45,
          "SD": 46, "TN": 47, "TX": 48, "UT": 49, "VT": 50, "VA": 51, "WA": 53, "WV": 54, "WI": 55, "WY": 56}
ANN = ["ANN-TMIN-PRBLST-T32FP10", "ANN-TMIN-PRBLST-T32FP50", "ANN-TMIN-PRBLST-T32FP90", "ANN-TMIN-PRBFST-T32FP10", "ANN-TMIN-PRBFST-T32FP50",
       "ANN-TMIN-PRBFST-T32FP90", "ANN-TMIN-PRBGSL-T32FP50", "ANN-PRCP-NORMAL", "ANN-SNOW-NORMAL", "ANN-TAVG-NORMAL", "ANN-GRDD-BASE50"]
MLY = ["MLY-PRCP-NORMAL", "MLY-TAVG-NORMAL"]
last = [0.0]
def get(path, q):
    url = API + path + "?" + urllib.parse.urlencode(q, doseq=True)
    for i in range(6):
        time.sleep(max(0, 0.25 - (time.time() - last[0]))); last[0] = time.time()      # 5 requests a second at most
        try: return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={"token": TOKEN, "User-Agent": "OnlyFarmsBuilder/1.0"}), timeout=120))
        except Exception as e: print("retry", str(e)[:80], flush=True); time.sleep(4 * (i + 1))
    raise SystemExit("gave up on " + path)
def every(path, q):
    out, off = [], 1
    while True:
        r = get(path, dict(q, limit=1000, offset=off))
        out += r.get("results") or []
        n = ((r.get("metadata") or {}).get("resultset") or {}).get("count", 0)
        off += 1000
        if off > n: return out
def val(dt, v):
    if v == -7777: return 0                                    # trace
    if v is None or v < 0 and not dt.endswith("TAVG-NORMAL"): return None   # -9999 missing, -6666/-5555/-4444 no data or no occurrence
    if v <= -500: return None
    return v
os.makedirs("data/noaa/raw", exist_ok=True)
for st, fips in STATES.items():
    path = f"data/noaa/raw/{st}.json"
    if os.path.exists(path): continue
    loc = f"FIPS:{fips:02d}"
    stations = {}
    for s in every("stations", {"datasetid": "NORMAL_ANN", "locationid": loc}) + every("stations", {"datasetid": "NORMAL_MLY", "locationid": loc}):
        if not s["name"].endswith(f", {st} US"): continue          # a few stations over the border are filed under the neighbour
        stations.setdefault(s["id"], {"n": s["name"][: -len(f", {st} US")].strip(), "lat": s["latitude"], "lon": s["longitude"], "el": s.get("elevation"), "a": {}, "m": {}})
    for r in every("data", {"datasetid": "NORMAL_ANN", "locationid": loc, "datatypeid": ANN, "startdate": "2010-01-01", "enddate": "2010-01-01", "units": "standard"}):
        s = stations.get(r["station"]); v = val(r["datatype"], r["value"])
        if s is not None and v is not None: s["a"][r["datatype"]] = v
    for r in every("data", {"datasetid": "NORMAL_MLY", "locationid": loc, "datatypeid": MLY, "startdate": "2010-01-01", "enddate": "2010-12-01", "units": "standard"}):
        s = stations.get(r["station"]); v = val(r["datatype"], r["value"])
        if s is not None and v is not None: s["m"].setdefault(r["datatype"], [None] * 12)[int(r["date"][5:7]) - 1] = v
    json.dump(stations, open(path, "w", encoding="utf-8"), ensure_ascii=False)
    print(st, len(stations), "stations,", sum(1 for s in stations.values() if "ANN-TMIN-PRBLST-T32FP50" in s["a"]), "with frost dates", flush=True)
json.dump({st: json.load(open(f"data/noaa/raw/{st}.json", encoding="utf-8")) for st in STATES}, open("data/noaa/normals.json", "w", encoding="utf-8"), ensure_ascii=False)
print("data/noaa/normals.json")
