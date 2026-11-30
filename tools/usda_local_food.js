/* USDA Local Food Directories → data/sources/usda-local-food.json
   The directory's bulk download (https://www.usdalocalfoodportal.com/fe/datasharing/) only answers a browser, so run
   this in the browser console ON THAT PAGE. It downloads all five directories, keeps the public, non-personal fields
   and saves usda-local-food.json; move it to data/sources/ and run tools/split_local_food.py.

   What is kept: name, town, state, coordinates, description, production methods, payment, food-assistance programs,
   products, season, share size, facilities, last update. Street address and ZIP only for farmers markets and food hubs
   (public venues); farms (on-farm markets, CSAs, agritourism) show town and state and a point rounded to 2 decimals
   (about 1 km). Email addresses and phone numbers are removed from any free text. */
(async () => {
  const SN = { alabama: "AL", alaska: "AK", arizona: "AZ", arkansas: "AR", california: "CA", colorado: "CO", connecticut: "CT", delaware: "DE", "district of columbia": "DC",
    florida: "FL", georgia: "GA", hawaii: "HI", idaho: "ID", illinois: "IL", indiana: "IN", iowa: "IA", kansas: "KS", kentucky: "KY", louisiana: "LA", maine: "ME", maryland: "MD",
    massachusetts: "MA", michigan: "MI", minnesota: "MN", mississippi: "MS", missouri: "MO", montana: "MT", nebraska: "NE", nevada: "NV", "new hampshire": "NH", "new jersey": "NJ",
    "new mexico": "NM", "new york": "NY", "north carolina": "NC", "north dakota": "ND", ohio: "OH", oklahoma: "OK", oregon: "OR", pennsylvania: "PA", "rhode island": "RI",
    "south carolina": "SC", "south dakota": "SD", tennessee: "TN", texas: "TX", utah: "UT", vermont: "VT", virginia: "VA", washington: "WA", "west virginia": "WV", wisconsin: "WI",
    wyoming: "WY", "puerto rico": "PR", guam: "GU", "virgin islands": "VI", "u.s. virgin islands": "VI", "american samoa": "AS", "northern mariana islands": "MP" };
  const AB = new Set(Object.values(SN));
  const DIRS = ["farmersmarket", "onfarmmarket", "csa", "foodhub", "agritourism"];
  const PUBLIC = { farmersmarket: 1, foodhub: 1 };

  function parse1(addr) {
    addr = String(addr || "").replace(/\s+/g, " ").replace(/,\s*,/g, ",").replace(/,\s*$/, "").trim();
    const parts = addr.split(/\s*,\s*/); if (parts.length < 2) return null;
    let last = parts.pop(), zip = "";
    const zm = last.match(/\s*(\d{3,5})(?:-\d{4})?$/); if (zm) { zip = zm[1].padStart(5, "0"); last = last.slice(0, zm.index).trim(); }
    if (!last && parts.length) last = parts.pop();
    const st = last.replace(/\./g, "").trim();
    let ab = st.length === 2 && AB.has(st.toUpperCase()) ? st.toUpperCase() : SN[st.toLowerCase()];
    if (!ab) { const m = st.match(/^(.*\S)\s+([A-Za-z]{2})$/); if (m && AB.has(m[2].toUpperCase())) { ab = m[2].toUpperCase(); parts.push(m[1]); } }
    if (!ab || !parts.length) return null;
    const city = parts.pop(); return { street: parts.join(", "), city, st: ab, zip };
  }
  function parse2(a) {
    a = String(a || "").replace(/,?\s*(USA|U\.S\.A\.|United States( of America)?)\s*$/i, "").trim();
    const p = parse1(a); if (p) return p;
    const m = a.match(/^(.*?)[,\s]+([A-Za-z .]+?)\s+(\d{5})$/);
    if (m) {
      const words = m[1].trim().split(/\s+/);
      for (let k = 1; k <= 3 && k < words.length; k++) { const st = words.slice(-k).join(" ").toLowerCase(); if (SN[st]) return { street: "", city: words.slice(0, -k).join(" "), st: SN[st], zip: m[3] }; }
      const st = m[2].toLowerCase(); if (SN[st]) return { street: "", city: m[1].split(",").pop().trim(), st: SN[st], zip: m[3] };
    }
    return null;
  }
  function parse(a) {
    a = String(a || "").replace(/Massachussetts/gi, "Massachusetts").replace(/,\s*USA\s+(\d{5})/i, " $1").replace(/\b(\d{5})(\d{4})\b/, "$1");
    const p = parse2(a); if (p) return p;
    a = a.replace(/\s+/g, " ");
    const re = /(?:^|[\s,])([A-Z]{2}),?\s+(\d{5})\b/g; let m;
    while ((m = re.exec(a))) {
      if (!AB.has(m[1])) continue;
      const before = a.slice(0, m.index).replace(/[,\s]+$/, ""); const seg = before.split(",").pop().trim();
      let city = /\d/.test(seg) ? "" : seg;
      if (!city) { const w = before.match(/(?:Rd\.?|Road|St\.?|Street|Ave\.?|Avenue|Dr\.?|Drive|Blvd\.?|Hwy\.?|Highway|Ln\.?|Lane|Way|Pkwy|Ct\.?)\s+([A-Z][A-Za-z .'-]{2,30})$/); if (w) city = w[1].trim(); }
      return { street: "", city, st: m[1], zip: m[2] };
    }
    const m2 = a.match(/,\s*([^,]+?),\s*([A-Z]{2}),?\s*(U\.?S\.?)?$/); if (m2 && AB.has(m2[2])) return { street: "", city: m2[1], st: m2[2], zip: "" };
    return null;
  }
  const clean = (s, n) => { if (s == null) return ""; s = String(s).replace(/\s+/g, " ").replace(/;\s*$/, "").replace(/;\s*/g, "; ").trim(); return n && s.length > n ? s.slice(0, n - 1).replace(/\s\S*$/, "") + "…" : s; };
  const strip = (s, n) => clean(String(s || "").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "").replace(/(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g, ""), n);
  const day = (s) => { if (!s) return ""; if (/^\d{4}-\d\d-\d\d/.test(s)) return s.slice(0, 10); const d = new Date(s); return isNaN(d) ? "" : d.toISOString().slice(0, 10); };

  const states = {}, counts = {}; let total = 0, bad = 0;
  for (const d of DIRS) {
    const rows = await (await fetch("/api/download_by_directory?directory=" + d)).json();
    for (const r of rows) {
      total++; const p = parse(r.location_address); const name = clean(r.listing_name, 120); if (!p || !name) { bad++; continue; }
      const x = parseFloat(r.location_x), y = parseFloat(r.location_y);
      const ok = (isFinite(x) && isFinite(y) && y > 10 && y < 72 && x < -60 && x > -180) || (isFinite(x) && isFinite(y) && ["PR", "GU", "VI", "AS", "MP"].includes(p.st) && !(x === 0 && y === 0));
      const prec = PUBLIC[d] ? 4 : 2, o = { i: r.listing_id, d, n: name, c: clean(p.city, 60), s: p.st };
      if (PUBLIC[d]) { if (p.street) o.a = clean(p.street, 120); if (p.zip) o.z = p.zip; }
      if (ok) { o.y = +y.toFixed(prec); o.x = +x.toFixed(prec); }
      const desc = strip(r.listing_desc, 320); if (desc) o.t = desc;
      if (PUBLIC[d]) { const ld = strip(r.location_desc, 220); if (ld) o.w = ld; const site = clean(r.location_site); if (site) o.v = site + (r.location_site_otherdesc ? " (" + clean(r.location_site_otherdesc, 80) + ")" : ""); }
      const m = clean(r.specialproductionmethods); if (m) o.m = m;
      const pay = clean(r.acceptedpayment); if (pay) o.p = pay;
      const f = clean(r.FNAP); if (f) o.f = f;
      const pr = clean(r.products, 300); if (pr) o.r = pr;
      if (r.season_month) o.se = clean(r.season_month, 120);
      if (d === "csa" && r.share_size) o.sh = clean(r.share_size, 120);
      if (d === "onfarmmarket" && r.facilities) o.fa = clean(r.facilities, 160);
      if (d === "foodhub" && r.establish_year) o.ey = clean(r.establish_year, 10);
      const u = day(r.update_time); if (u) o.u = u;
      (states[p.st] = states[p.st] || []).push(o);
      counts[p.st] = counts[p.st] || {}; counts[p.st][d] = (counts[p.st][d] || 0) + 1;
    }
  }
  for (const s in states) states[s].sort((a, b) => a.n.localeCompare(b.n));
  const out = { states, counts, total, bad, fetched: new Date().toISOString().slice(0, 10) };
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: "application/json" }));
  a.download = "usda-local-food.json"; a.textContent = "Save usda-local-food.json"; document.body.prepend(a); a.click();
  console.log("USDA local food:", total, "listings,", bad, "without a usable address");
})();
