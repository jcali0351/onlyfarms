/* Only Farms: climate from NOAA and the farm economy from FRED and EIA (data from tools/noaa_normals.py, climate_pages.py,
   fred_pull.py, eia_pull.py and economy_page.py; no keys here). Step 4 adds the Farm economy page (farm-economy.html).
   1. template: Atlas + the current cms/farm.css and cms/farm.js (refused if the live template differs from Atlas + OFN.oldRaw's
      copies), and climate/frost.json (every station's frost dates, for the finder);
   2. a "Climate and growing season" block on each "Farming in" page, right after its statistics (replaced on a re-run);
   3. "Frost dates near you" on Growing zones, under the ZIP lookup. Nothing else is touched.
   Run in a signed-in CMS tab:
     window.OFN = { site: 72, raw: "https://raw.githubusercontent.com/jcali0351/onlyfarms/<new commit>/", oldRaw: ".../<commit the template was built from>/", deploy: true };
     eval(await (await fetch(OFN.raw + "tools/cms_noaa.js")).text())
   Progress: window.OFN_LOG, window.OFN_DONE. Safe to run again. */
(async () => {
  const O = Object.assign({ site: 72, tpl: "only-farms", deploy: false }, window.OFN || {});
  const LOG = (window.OFN_LOG = []); window.OFN_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[noaa]", m); };
  const sid = O.site, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function api(method, url, body) {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(url, { method, headers: { "X-Tenshi": "1", "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const t = await r.text();
      if (r.ok) { try { return t ? JSON.parse(t) : {}; } catch (e) { return t; } }
      if (r.status === 429 || r.status >= 500) { await sleep(3000 * (i + 1)); continue; }
      throw new Error(method + " " + url + " " + r.status + " " + t.slice(0, 160));
    }
    throw new Error(method + " " + url + " failed");
  }
  const raw = async (p, base) => { const r = await fetch((base || O.raw) + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r; };
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const pool = async (items, n, fn) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k]); } catch (e) { say("error: " + e.message); } } })); };
  const put = (path, text) => api("PUT", "/api/templates/" + O.tpl + "/file", { path, text });

  // 1. template
  const tplFile = async (f) => (await doc("/templates/" + O.tpl + "?file=" + f)).querySelector("textarea").value;
  const atlas = { css: await (await fetch("/t/atlas/style.css")).text(), js: await (await fetch("/t/atlas/site.js")).text() };
  if (!O.oldRaw) throw new Error("set OFN.oldRaw to the commit the live template was built from");
  const same = (await tplFile("style.css")) === atlas.css + "\n" + await (await raw("cms/farm.css", O.oldRaw)).text() && (await tplFile("site.js")) === atlas.js + "\n" + await (await raw("cms/farm.js", O.oldRaw)).text();
  if (!same) throw new Error("the template has changes that are not in the repository; not overwriting it");
  await put("style.css", atlas.css + "\n" + await (await raw("cms/farm.css")).text());
  await put("site.js", atlas.js + "\n" + await (await raw("cms/farm.js")).text());
  await put("climate/frost.json", await (await raw("data/noaa/frost.json")).text());
  say("template: styles, script, climate/frost.json");

  // 2. state pages
  const P = {};
  (await (await fetch("/sites/" + sid + "/pages")).text()).replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, slug) => { P[slug || "index"] = +id; return ""; });
  const blocksOf = async (id) => { const b = JSON.parse((await doc("/sites/" + sid + "/builder/" + id)).querySelector("#builder-data").textContent); return (b.page && b.page.blocks) || b.blocks || []; };
  const clim = await (await raw("data/cms/state_climate.json")).json();
  let n = 0;
  await pool(Object.keys(clim), 3, async (slug) => {
    if (!P[slug]) return;
    const blocks = (await blocksOf(P[slug])).filter((b) => !(b.type === "html" && /of-clim/.test((b.data && b.data.html) || "")));
    blocks.splice(Math.min(2, blocks.length), 0, nb("html", { html: clim[slug] }));
    await api("PATCH", "/api/pages/" + P[slug], { blocks }); n++;
  });
  say("climate on " + n + " state pages");

  // 3. growing zones
  if (P["growing-zones"]) {
    const blocks = (await blocksOf(P["growing-zones"])).filter((b) => !(b.type === "html" && /of-frost/.test((b.data && b.data.html) || "")) && !(b.type === "text" && /Frost dates near you/.test((b.data && b.data.heading) || "")));
    const at = blocks.findIndex((b) => b.type === "html" && /of-zone/.test((b.data && b.data.html) || ""));
    blocks.splice(at >= 0 ? at + 1 : blocks.length, 0,
      nb("text", { heading: "Frost dates near you", body: "<p>The typical last frost of spring and first frost of fall at the nearest NOAA weather stations, from the 1981–2010 U.S. Climate Normals: when to set out tender plants, and how long the frost-free season runs. A ZIP code above fills it in, or use your location (it stays in your browser).</p>" }),
      nb("html", { html: '<div class="of-frost"><p>The frost finder needs JavaScript; see <a href="https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals">NOAA\'s U.S. Climate Normals</a>.</p></div>' }));
    await api("PATCH", "/api/pages/" + P["growing-zones"], { blocks, seo_description: "Find the USDA plant hardiness zone and the typical last spring and first fall frost dates for any U.S. ZIP code, from the USDA zone map and NOAA climate normals." });
    say("growing zones: frost dates near you");
  }
  // 4. the farm economy (FRED and EIA): page farm-economy, its chart data in the template, and a footer link
  await put("economy/fred.json", await (await raw("data/fred/economy.json")).text());
  await put("economy/fuel.json", await (await raw("data/eia/fuel.json")).text());
  let eid = P["farm-economy"]; if (!eid) { eid = (await api("POST", "/api/sites/" + sid + "/pages", { title: "Farm economy", slug: "farm-economy" })).id; P["farm-economy"] = eid; }
  await api("PATCH", "/api/pages/" + eid, { title: "Farm economy", in_menu: false, blocks: [nb("text", { heading: "The farm economy", body: "" }), nb("html", { html: await (await raw("data/cms/economy.html")).text() })],
    seo_title: "The farm economy: crop and livestock prices, diesel, fertilizer, land values and farm income | Only Farms",
    seo_description: "Prices farmers are paid, diesel and propane by region, fertilizer and machinery costs, farmland values, net farm income and farm loans, from BLS, USDA, the Federal Reserve and EIA." });
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const col = ((ch.footer && ch.footer.columns) || []).find((c) => (c.links || []).some((l) => l.link === "farm-finances"));
  if (col) {
    if (/^From the USDA$/i.test(col.heading || "")) col.heading = "Federal farm data";
    if (!col.links.some((l) => l.link === "farm-economy")) { const i = col.links.findIndex((l) => l.link === "farm-finances"); col.links.splice(i + 1, 0, { label: "Farm economy", link: "farm-economy" }); col.links = col.links.slice(0, 10); }
    await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  }
  say("farm economy page, charts data, footer");
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Climate and frost dates from NOAA Climate Normals; the farm economy from FRED and EIA" }); say("deployed: " + (d.build && d.build.status)); }
  window.OFN_DONE = true;
})().catch((e) => { (window.OFN_LOG = window.OFN_LOG || []).push("STOPPED: " + e.message); window.OFN_DONE = true; });
