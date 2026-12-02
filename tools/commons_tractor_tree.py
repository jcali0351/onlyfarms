"""Step 1 of the tractor models (then tools/commons_tractor_models.py, tools/tractor_models.py). Walk Commons Category:Tractors by brand -> brand -> model categories (2 levels), with file counts."""
import json,urllib.parse,urllib.request,time,sys
UA={"User-Agent":"OnlyFarmsBuilder/1.0 (https://onlyfarms.tenshisystems.com)"}
API="https://commons.wikimedia.org/w/api.php?"
def get(q):
    for i in range(6):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(API+urllib.parse.urlencode({**q,"format":"json"}),headers=UA),timeout=60))
        except Exception as e: time.sleep(5*(i+1))
def subcats(cat):
    out,cont=[],{}
    while True:
        r=get({"action":"query","generator":"categorymembers","gcmtitle":cat,"gcmtype":"subcat","gcmlimit":500,"prop":"categoryinfo",**cont})
        if not r: return out
        out+=[(p["title"],p.get("categoryinfo",{})) for p in r.get("query",{}).get("pages",{}).values()]
        if "continue" not in r: return out
        cont=r["continue"]
brands=subcats("Category:Tractors by brand")
res={}
for n,(b,bi) in enumerate(brands):
    res[b]={"info":bi,"subs":subcats(b)}
    if n%50==0: print(n,len(brands),flush=True)
json.dump(res,open("data/tractors/commons_tree.json","w",encoding="utf-8"),ensure_ascii=False)
subs=[s for v in res.values() for s in v["subs"]]
print("brands",len(res),"subcats",len(subs),"with>=3 files",sum(1 for s,i in subs if i.get("files",0)>=3))
