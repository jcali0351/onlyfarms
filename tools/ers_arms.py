"""Farm finances from the USDA Economic Research Service's Agricultural Resource Management Survey (ARMS) data API
(public domain): the average and median farm's income statement and balance sheet, and farm households' income, for
every year since 1996, and the latest year by farm type, sales class, specialty and state.
The API key is read from the environment, never from a file:   USDA_API_KEY=... python tools/ers_arms.py
-> data/ers/arms.json"""
import json, os, sys, time, urllib.parse, urllib.request
KEY = os.environ.get("USDA_API_KEY") or sys.exit("set USDA_API_KEY (an api.data.gov key) in the environment")
API = "https://api.ers.usda.gov/data/arms/"
def get(path, **q):
    url = API + path + "?" + urllib.parse.urlencode({"api_key": KEY, **q})
    for i in range(5):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "OnlyFarmsBuilder/1.0"}), timeout=90)).get("data") or []
        except Exception as e: print("retry", str(e)[:80].replace(KEY, "…"), flush=True); time.sleep(5 * (i + 1))
    return []
INC = ["kount", "igcfi", "icrop", "iliv", "igovt", "iothfm", "etot", "evfeed", "evfertc", "evseedp", "evlabor", "evfuelo", "evmainr", "efrent", "efint", "eftaxes", "efins", "endepr", "incfi", "infi"]
BAL = ["atot", "anreale", "anequip", "dtot", "netw"]
HH = ["tothhi", "farmhhi", "totofi", "fmhhtot"]
def pick(rows, keep, by=None):
    out = {}
    for r in rows:
        if r["variableId"] not in keep: continue
        k = r.get(by) if by else "all"
        d = out.setdefault(k, {})
        d[r["variableId"]] = r["estimate"]
        if r.get("median") is not None: d[r["variableId"] + "_med"] = r["median"]
        if r.get("unreliable_Est"): d[r["variableId"] + "_unrel"] = 1
    return out
years = sorted(get("year"), reverse=True)
latest = years[0]
data = {"latest": latest, "years": {}, "by": {}, "states": {}, "labels": {}}
for y in years:
    row = {}
    for rep, keep, ft in (("farm business income statement", INC, None), ("farm business balance sheet", BAL, None), ("operator household income", HH, "operator households")):
        q = {"year": y, "state": "all", "report": rep, "category": "all farms"}
        if ft: q["farmtype"] = ft
        rows = get("surveydata", **q)
        for r in rows: data["labels"][r["variableId"]] = r["variableName"]
        row.update(pick(rows, keep).get("all", {}))
        time.sleep(0.4)
    data["years"][y] = row
    print(y, len(row), flush=True)
for cat in ("farm typology", "economic class", "production specialty"):
    rows = get("surveydata", year=latest, state="all", report="farm business income statement", category=cat)
    data["by"][cat] = pick(rows, INC, "categoryValue")
    bal = pick(get("surveydata", year=latest, state="all", report="farm business balance sheet", category=cat), BAL, "categoryValue")
    for k, v in bal.items(): data["by"][cat].setdefault(k, {}).update(v)
    print(cat, len(data["by"][cat]), flush=True)
for s in get("state"):
    if s["code"] == "all": continue
    if s["code"] == "ni": s["code"] = "ne"          # the API lists Nebraska as "ni" but answers only to "ne"
    d = pick(get("surveydata", year=latest, state=s["code"], report="farm business income statement", category="all farms"), INC).get("all", {})
    d.update(pick(get("surveydata", year=latest, state=s["code"], report="farm business balance sheet", category="all farms"), BAL).get("all", {}))
    data["states"][s["name"]] = d
    time.sleep(0.4)
print(len(data["states"]), "states", flush=True)
os.makedirs("data/ers", exist_ok=True)
json.dump(data, open("data/ers/arms.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
