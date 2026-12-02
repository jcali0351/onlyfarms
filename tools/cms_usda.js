/* Only Farms, round three: the USDA pages (data from tools/crops.py, tools/ers_arms.py and tools/usda_pages.py; no key here).
   1. the Crops collection (60 crops: NASS statistics, FoodData Central nutrition, Wikipedia story, Commons photo), photos uploaded;
   2. pages Crops (crops.html) and Farm finances (farm-finances.html); a Farm finances section on the 15 ARMS states' pages
      (a third block, replaced on a re-run);
   3. "Crops" in the header menu after Breeds, and a footer column "From the USDA". Nothing else is touched.
   Run in a signed-in CMS tab:
     window.OFU = { site: 72, raw: "https://raw.githubusercontent.com/jcali0351/onlyfarms/<commit>/", deploy: true };
     eval(await (await fetch(OFU.raw + "tools/cms_usda.js")).text())
   Progress: window.OFU_LOG, window.OFU_DONE. Safe to run again. */
(async () => {
  const O = Object.assign({ site: 72, deploy: false }, window.OFU || {});
  const LOG = (window.OFU_LOG = []); window.OFU_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[usda]", m); };
  const sid = O.site, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function api(method, url, body, form) {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(url, { method, headers: form ? { "X-Tenshi": "1" } : { "X-Tenshi": "1", "Content-Type": "application/json" }, body: form || (body ? JSON.stringify(body) : undefined) });
      const t = await r.text();
      if (r.ok) { try { return t ? JSON.parse(t) : {}; } catch (e) { return t; } }
      if (r.status === 429 || r.status >= 500) { await sleep(3000 * (i + 1)); continue; }
      throw new Error(method + " " + url + " " + r.status + " " + t.slice(0, 160));
    }
    throw new Error(method + " " + url + " failed");
  }
  const raw = async (p) => { const r = await fetch(O.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r; };
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const pool = async (items, n, fn) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k]); } catch (e) { say("error: " + e.message); } } })); };

  // 1. the Crops collection
  const crops = await (await raw("data/cms/crops.json")).json();
  const groups = [...new Set(crops.map((c) => c.data.group))];
  const type = { name: "Crops", singular: "Crop", slug: "crops", detail_pages: true, fields: [
    { name: "picture", label: "Photograph", type: "media" }, { name: "group", label: "Kind", type: "select", options: groups, filter: true, show: true },
    { name: "acres", label: "Acres", type: "text", show: true }, { name: "production", label: "U.S. production", type: "text", show: false },
    { name: "price", label: "Price received", type: "text", show: false }, { name: "top_state", label: "Leading state", type: "text", show: false },
    { name: "summary", label: "Overview", type: "textarea", show: false }, { name: "usda", label: "The U.S. crop", type: "rich", show: false },
    { name: "nutrition", label: "Nutrition", type: "rich", show: false }, { name: "story", label: "The story", type: "rich", show: false },
    { name: "photo_credit", label: "Photograph", type: "rich", show: false }, { name: "sources", label: "Sources", type: "rich", show: false }] };
  const ctHtml = await (await fetch("/sites/" + sid + "/content")).text();
  const m = ctHtml.match(new RegExp("/sites/" + sid + "/content/(\\d+)\"><b>Crops</b>"));
  const tid = m ? (await api("PUT", "/api/content-types/" + m[1], type), +m[1]) : (await api("POST", "/api/sites/" + sid + "/content-types", type)).id;
  const media = {};
  for (const x of ((await api("GET", "/api/sites/" + sid + "/media")).items || [])) if (x.title) media[x.title] = x.id;
  await pool(crops.filter((c) => c.photo && !media["crop-" + c.slug]), 3, async (c) => {
    const fd = new FormData(); fd.append("files", new File([await (await raw(c.photo.file)).blob()], c.photo.file.split("/").pop(), { type: "image/webp" }));
    const res = await api("POST", "/api/sites/" + sid + "/media", null, fd); const id = res.items && res.items[0] && res.items[0].id; if (!id) return;
    media["crop-" + c.slug] = id;
    await api("PATCH", "/api/media/" + id, { title: "crop-" + c.slug, alt: c.title, caption: (c.photo.author + ", " + c.photo.license + ", via Wikimedia Commons — " + c.photo.page).slice(0, 480), category: "Wikimedia Commons", tags: "crops" });
  });
  const E = JSON.parse((await doc("/sites/" + sid + "/content/" + tid)).querySelector("#en-data").textContent).entries || [];
  const had = {}; E.forEach((e) => (had[e.slug] = e.id));
  await pool(crops, 3, async (c) => {
    const body = { title: c.title, slug: c.slug, data: Object.assign({ picture: c.photo ? String(media["crop-" + c.slug] || "") : "" }, c.data), status: "published" };
    if (had[c.slug]) await api("PUT", "/api/entries/" + had[c.slug], body); else await api("POST", "/api/content-types/" + tid + "/entries", body);
  });
  say("crops: " + crops.length + " (collection " + tid + ")");

  // 2. pages
  const P = {};
  (await (await fetch("/sites/" + sid + "/pages")).text()).replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, slug) => { P[slug || "index"] = +id; return ""; });
  async function page(slug, title, blocks, opts) {
    let id = P[slug]; if (!id) { id = (await api("POST", "/api/sites/" + sid + "/pages", { title, slug })).id; P[slug] = id; }
    await api("PATCH", "/api/pages/" + id, Object.assign({ title, blocks, in_menu: false }, opts || {})); return id;
  }
  const n = (g) => crops.filter((c) => c.data.group === g).length;
  await page("crops", "Crops", [
    nb("text", { heading: "Crops", body: "<p>" + crops.length + " crops that American farms grow, from corn and soybeans to almonds and asparagus: " + groups.map((g) => n(g) + " " + g.toLowerCase()).join(", ") +
      ". Each has the U.S. crop year by year (acres, production, yield and the price farmers received) and the leading states, from USDA's National Agricultural Statistics Service; nutrition per 100 grams from USDA FoodData Central for the ones we eat; and its story and a photograph.</p>" +
      "<p><small>USDA figures are public domain; stories come from English Wikipedia (CC BY-SA 4.0) and photographs from Wikimedia Commons under the licence shown with each one.</small></p>" }),
    nb("collection", { type_id: tid, layout: "cards", columns: "3", sort: "manual", limit: 0, filters: true, search: true, heading: "Every crop" }),
  ], { seo_title: "Crops: " + crops.length + " American crops, their acres, prices, states and nutrition | Only Farms",
       seo_description: "Acres, production, yield, prices and leading states for " + crops.length + " U.S. crops from USDA NASS, with nutrition from USDA FoodData Central and the story of each crop." });
  await page("farm-finances", "Farm finances", [
    nb("text", { heading: "Farm finances", body: "" }), nb("html", { html: await (await raw("data/cms/finances.html")).text() }),
  ], { seo_title: "Farm finances: what American farms earn, spend and owe | Only Farms",
       seo_description: "Income, expenses, debt and net worth of American farms and farm households since 1996, by size, kind of farm and state, from USDA's Agricultural Resource Management Survey." });
  const sf = await (await raw("data/cms/state_finance.json")).json();
  await pool(Object.keys(sf), 3, async (slug) => {
    if (!P[slug]) return;
    const b = JSON.parse((await doc("/sites/" + sid + "/builder/" + P[slug])).querySelector("#builder-data").textContent);
    const blocks = ((b.page && b.page.blocks) || b.blocks || []).filter((x, i) => i < 2 || /of-clim/.test((x.data && x.data.html) || ""));   // keeps NOAA's climate block (tools/cms_noaa.js)
    blocks.push(nb("html", { html: '<div class="of-st">' + sf[slug] + "</div>" }));
    await api("PATCH", "/api/pages/" + P[slug], { blocks });
  });
  say("pages: crops, farm-finances; finance sections on " + Object.keys(sf).length + " state pages");

  // 3. menu and footer
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const links = (ch.header && ch.header.links) || [];
  if (ch.header && ch.header.menu === "custom" && !links.some((l) => l.link === "crops")) {
    const i = links.findIndex((l) => l.link === "breeds"); links.splice(i >= 0 ? i + 1 : links.length, 0, { label: "Crops", link: "crops" }); ch.header.links = links.slice(0, 12);
  }
  const cols = (ch.footer && ch.footer.columns) || [];
  if (!cols.some((c) => /usda/i.test(c.heading || "")) && cols.length < 4)
    cols.push({ heading: "From the USDA", links: [{ label: "Farm statistics", link: "farm-stats" }, { label: "Farm finances", link: "farm-finances" }, { label: "Crops", link: "crops" }, { label: "Growing zones", link: "growing-zones" }] });
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  say("menu and footer");
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Crops and farm finances from USDA NASS, FoodData Central and ERS ARMS" }); say("deployed: " + (d.build && d.build.status)); }
  window.OFU_DONE = true;
})().catch((e) => { (window.OFU_LOG = window.OFU_LOG || []).push("STOPPED: " + e.message); window.OFU_DONE = true; });
