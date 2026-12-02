"""Step 2: from data/tractors/commons_tree.json pick the model categories (a brand's subcategories with 2+ files, not
"by"/"in" groupings, engines, logos and the like) and, for each, its model category: Wikidata item (pageprops) and up to 3 freely licensed photos with credits."""
import json,re,urllib.parse,urllib.request,time
from concurrent.futures import ThreadPoolExecutor
UA={"User-Agent":"OnlyFarmsBuilder/1.0 (https://onlyfarms.tenshisystems.com)"}
API="https://commons.wikimedia.org/w/api.php?"
def get(q):
    for i in range(6):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(API+urllib.parse.urlencode({**q,"format":"json"}),headers=UA),timeout=60))
        except Exception: time.sleep(5*(i+1))
    return {}
d=json.load(open("data/tractors/commons_tree.json",encoding="utf-8"))
BAD=re.compile(r' by |^Tractors | in [A-Z]|engines?|museum|logo|advert|toy|scale model|manuals?|parts|interior|dashboards?|brochure|drawings|plates|badges|tractors$|tractor pulling|series$',re.I)
c={}
for b,v in d.items():
    if ' by ' in b: continue
    brand=re.sub(r'^Category:| tractors$','',b)
    for s,i in v['subs']:
        if BAD.search(s) or i.get('files',0)<2: continue
        c[s]={'brand':brand,'files':i.get('files',0)}
NOISE=re.compile(r"colou?red|racing|automobiles|people|events|shows|festival|rally|parade|meeting",re.I)
keep={}
for k,v in c.items():
    n=k[9:]; b=v["brand"].split()[0].lower()
    if NOISE.search(n): continue
    if n.lower().startswith(b) or re.search(r"\d",n): keep[k]=v
print("keep",len(keep),flush=True)
FREE=re.compile(r"^(cc[- ]by|cc[- ]by[- ]sa|cc0|public domain|pd|attribution|gfdl|ogl|fal)",re.I)
strip=lambda s: re.sub(r"<[^>]+>","",s or "").strip()
def one(cat):
    out={"qid":"","photos":[]}
    r=get({"action":"query","titles":cat,"prop":"pageprops","ppprop":"wikibase_item"})
    for p in r.get("query",{}).get("pages",{}).values(): out["qid"]=p.get("pageprops",{}).get("wikibase_item","")
    r=get({"action":"query","generator":"categorymembers","gcmtitle":cat,"gcmtype":"file","gcmlimit":12,"prop":"imageinfo","iiprop":"url|extmetadata|size|mime","iiurlwidth":1200})
    files=sorted(r.get("query",{}).get("pages",{}).values(),key=lambda p:p.get("index",0))
    for p in files:
        ii=(p.get("imageinfo") or [{}])[0]; m=ii.get("extmetadata",{})
        lic=strip(m.get("LicenseShortName",{}).get("value"))
        if ii.get("mime") not in ("image/jpeg","image/png") or not FREE.search(lic) or ii.get("width",0)<640: continue
        out["photos"].append({"file":p["title"],"thumb":ii.get("thumburl") or ii.get("url"),"page":ii.get("descriptionurl"),"license":lic,
            "license_url":strip(m.get("LicenseUrl",{}).get("value")),"author":strip(m.get("Artist",{}).get("value"))[:160] or "Unknown author",
            "desc":strip(m.get("ImageDescription",{}).get("value"))[:400],"date":strip(m.get("DateTimeOriginal",{}).get("value"))[:40]})
        if len(out["photos"])>=3: break
    return cat,out
res={}
with ThreadPoolExecutor(4) as ex:
    for n,(cat,o) in enumerate(ex.map(one,keep)):
        res[cat]={**keep[cat],**o}
        if n%100==0: print(n,flush=True)
json.dump(res,open("data/tractors/commons_models.json","w",encoding="utf-8"),ensure_ascii=False)
print("models",len(res),"with photos",sum(1 for v in res.values() if v["photos"]),"with qid",sum(1 for v in res.values() if v["qid"]))
