/* Only Farms, round two: open agricultural databases in the CMS, without rebuilding the site.
   1. Template: Atlas + the current cms/farm.css and cms/farm.js (refused if the live template holds anything else), and
      stats/<ST>.json for the county explorer (data/stats, USDA NASS).
   2. Three collections: Tractors and machines, Machinery makers, Livestock breeds (data/cms/*.json from tools/farm_records.py:
      Wikipedia text CC BY-SA, Wikidata facts CC0, Commons photos with their own licences), photos uploaded and credited.
   3. Pages: Tractor encyclopedia, Machinery makers, Livestock breeds, Farm statistics (hub + county explorer), Growing zones,
      and Farming in <state> for every state (data/cms/states.json; out of the menu, linked from Farm statistics).
   4. Footer links; then publishes if deploy is set. Existing pages are not touched.
   Run in a signed-in CMS tab:
     window.OFM = { site: 72, raw: "https://raw.githubusercontent.com/jcali0351/onlyfarms/<commit>/", oldRaw: "<raw of the commit the template was built from>", deploy: true };
     eval(await (await fetch(OFM.raw + "tools/cms_more.js")).text())
   Progress: window.OFM_LOG, window.OFM_N, window.OFM_DONE. Safe to run again (entries update by slug, pictures reuse by title). */
(async () => {
  const O = Object.assign({ site: 72, tpl: "only-farms", deploy: false }, window.OFM || {});
  const LOG = (window.OFM_LOG = []); window.OFM_DONE = false; window.OFM_N = 0;
  const say = (m) => { LOG.push(m); console.log("[farms]", m); };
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
  const raw = async (p, base) => { const r = await fetch((base || O.raw) + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r; };
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const pool = async (items, n, fn) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k]); } catch (e) { say("error: " + e.message); } window.OFM_N++; } })); };
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const put = (path, text) => api("PUT", "/api/templates/" + O.tpl + "/file", { path, text });

  // 1. template
  const tplFile = async (f) => (await doc("/templates/" + O.tpl + "?file=" + f)).querySelector("textarea").value;
  const atlas = { css: await (await fetch("/t/atlas/style.css")).text(), js: await (await fetch("/t/atlas/site.js")).text() };
  if (O.oldRaw) {
    const same = (await tplFile("style.css")) === atlas.css + "\n" + await (await raw("cms/farm.css", O.oldRaw)).text() && (await tplFile("site.js")) === atlas.js + "\n" + await (await raw("cms/farm.js", O.oldRaw)).text();
    if (!same) throw new Error("the template has changes that are not in the repository; not overwriting it");
  }
  await put("style.css", atlas.css + "\n" + await (await raw("cms/farm.css")).text());
  await put("site.js", atlas.js + "\n" + await (await raw("cms/farm.js")).text());
  const idx = await (await raw("data/stats/index.json")).json();
  await pool(Object.keys(idx), 4, async (st) => put("stats/" + st + ".json", await (await raw("data/stats/" + st + ".json")).text()));
  say("template: styles, script, " + Object.keys(idx).length + " statistics files");

  // 2. collections
  const lists = {};
  for (const k of ["machines", "makers", "breeds"]) lists[k] = await (await raw("data/cms/" + k + ".json")).json();
  const SPECIES = [...new Set(lists.breeds.map((e) => e.data.species))].sort();
  const common = [{ name: "summary", label: "Overview", type: "textarea", show: false }, { name: "story", label: "The story", type: "rich", show: false },
                  { name: "photo_credit", label: "Photograph", type: "rich", show: false }, { name: "sources", label: "Sources", type: "rich", show: false }];
  const TYPES = {
    machines: { name: "Tractors and machines", singular: "Tractor or machine", slug: "machines", fields: [{ name: "picture", label: "Photograph", type: "media" },
      { name: "kind", label: "Kind", type: "select", options: ["Tractors", "Combines and harvesters", "Machines and implements", "Agricultural aircraft"], filter: true, show: true },
      { name: "maker", label: "Maker", type: "text", show: true }, { name: "country", label: "Country", type: "text", show: false }, { name: "introduced", label: "Introduced", type: "text", show: true }].concat(common) },
    makers: { name: "Machinery makers", singular: "Machinery maker", slug: "makers", fields: [{ name: "picture", label: "Photograph", type: "media" },
      { name: "country", label: "Country", type: "text", show: true }, { name: "founded", label: "Founded", type: "text", show: true }, { name: "ended", label: "Closed or merged", type: "text", show: false },
      { name: "headquarters", label: "Headquarters", type: "text", show: false }, { name: "website", label: "Website", type: "link", show: false }].concat(common) },
    breeds: { name: "Livestock breeds", singular: "Livestock breed", slug: "breeds", fields: [{ name: "picture", label: "Photograph", type: "media" },
      { name: "species", label: "Species", type: "select", options: SPECIES, filter: true, show: true }, { name: "origin", label: "Origin", type: "text", show: true }].concat(common) },
  };
  const ctHtml = await (await fetch("/sites/" + sid + "/content")).text();
  const T = {};
  for (const [k, t] of Object.entries(TYPES)) {
    const m = ctHtml.match(new RegExp("/sites/" + sid + "/content/(\\d+)\"><b>" + t.name + "</b>"));
    const body = Object.assign({ detail_pages: true }, t);
    T[k] = m ? (await api("PUT", "/api/content-types/" + m[1], body), +m[1]) : (await api("POST", "/api/sites/" + sid + "/content-types", body)).id;
  }
  say("collections: " + JSON.stringify(T));
  const media = {};
  for (const m of ((await api("GET", "/api/sites/" + sid + "/media")).items || [])) if (m.title) media[m.title] = m.id;
  const all = [].concat(...Object.entries(lists).map(([k, l]) => l.map((e) => Object.assign({ k }, e))));
  const up = all.filter((e) => e.photo && !media[e.k + "-" + e.slug]);
  say("photos to upload: " + up.length);
  await pool(up, 3, async (e) => {
    const t = e.k + "-" + e.slug, name = e.photo.file.split("/").pop();
    const fd = new FormData(); fd.append("files", new File([await (await raw(e.photo.file)).blob()], name, { type: "image/webp" }));
    const res = await api("POST", "/api/sites/" + sid + "/media", null, fd);
    if (!res.items || !res.items[0]) { say("photo refused " + t); return; }
    media[t] = res.items[0].id;
    await api("PATCH", "/api/media/" + media[t], { title: t, alt: e.title, caption: (e.photo.author + ", " + e.photo.license + ", via Wikimedia Commons — " + e.photo.page).slice(0, 480),
      category: "Wikimedia Commons", tags: e.k === "breeds" ? "breeds" : "machinery" });
  });
  say("photos uploaded");
  for (const [k, list] of Object.entries(lists)) {
    const E = JSON.parse((await doc("/sites/" + sid + "/content/" + T[k])).querySelector("#en-data").textContent).entries || [];
    const had = {}; E.forEach((e) => (had[e.slug] = e.id));
    let n = 0;
    await pool(list, 3, async (e) => {
      const data = Object.assign({ picture: e.photo ? String(media[k + "-" + e.slug] || "") : "" }, e.data);
      const body = { title: e.title, slug: e.slug, data, status: "published" };
      if (had[e.slug]) await api("PUT", "/api/entries/" + had[e.slug], body); else await api("POST", "/api/content-types/" + T[k] + "/entries", body);
      n++;
    });
    say(k + ": " + n);
  }

  // 3. pages
  const P = {};
  (await (await fetch("/sites/" + sid + "/pages")).text()).replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, slug) => { P[slug || "index"] = +id; return ""; });
  async function page(slug, title, blocks, opts) {
    let id = P[slug];
    if (!id) { id = (await api("POST", "/api/sites/" + sid + "/pages", { title, slug })).id; P[slug] = id; }
    await api("PATCH", "/api/pages/" + id, Object.assign({ title, blocks, in_menu: false }, opts || {}));
    return id;
  }
  const coll = (k, extra) => nb("collection", Object.assign({ type_id: T[k], layout: "cards", columns: "3", sort: "manual", limit: 0, filters: true, search: true }, extra || {}));
  const cnt = (k, f, v) => lists[k].filter((e) => e.data[f] === v).length;
  const WIKI = "<p><small>Overviews and stories come from English Wikipedia (CC BY-SA 4.0) and facts from Wikidata (CC0), each credited on its page; photographs come from Wikimedia Commons under the licence shown with each one.</small></p>";
  const newIds = [];
  newIds.push(await page("tractor-encyclopedia", "Tractor encyclopedia", [
    nb("text", { heading: "The tractor encyclopedia", body: "<p>" + lists.machines.length + " tractors and farm machines, each with its story: " + cnt("machines", "kind", "Tractors") + " tractors, from the Ford N series and the Farmall to Fendt, Steiger and the crawlers, " +
      cnt("machines", "kind", "Combines and harvesters") + " combines and harvesters, " + cnt("machines", "kind", "Machines and implements") + " machines and implements (balers, ploughs, cotton gins, seed drills and more) and " +
      cnt("machines", "kind", "Agricultural aircraft") + " crop-dusting and agricultural aircraft. Filter by kind or search by name or maker; the companies behind them are in <a href=\"machinery-makers.html\">Machinery makers</a>, and photographs of tractors at work are in the <a href=\"tractors.html\">gallery</a>.</p>" + WIKI }),
    coll("machines", { heading: "Tractors and machines" }),
  ], { in_menu: true, seo_title: "Tractor encyclopedia: " + lists.machines.length + " tractors, combines and farm machines | Only Farms",
       seo_description: "The stories of " + lists.machines.length + " tractors, combines, implements and agricultural aircraft, from Ford, Farmall, John Deere, Fendt and more, with photographs." }));
  newIds.push(await page("machinery-makers", "Machinery makers", [
    nb("text", { heading: "Machinery makers", body: "<p>" + lists.makers.length + " companies and brands that build tractors and farm machinery, from the founders of the trade to today's global groups: where they are, when they started, and their history. Their machines are in the <a href=\"tractor-encyclopedia.html\">tractor encyclopedia</a>.</p>" + WIKI }),
    coll("makers", { heading: "Makers" }),
  ], { seo_description: lists.makers.length + " tractor and farm machinery manufacturers worldwide, with their country, founding year, headquarters and history." }));
  newIds.push(await page("breeds", "Livestock breeds", [
    nb("text", { heading: "Livestock breeds", body: "<p>" + lists.breeds.length.toLocaleString("en-US") + " breeds of farm animals, each with its story, " + lists.breeds.filter((e) => e.photo).length.toLocaleString("en-US") + " of them with a photograph: " +
      SPECIES.map((s) => cnt("breeds", "species", s) + " " + s.toLowerCase()).join(", ") + ". Filter by species or search by name.</p>" + WIKI }),
    coll("breeds", { heading: "Breeds" }),
  ], { in_menu: true, seo_title: "Livestock breeds: " + lists.breeds.length + " cattle, sheep, goat, pig, horse and poultry breeds | Only Farms",
       seo_description: lists.breeds.length + " breeds of cattle, horses, sheep, goats, pigs, chickens and more, with their origin, history and photographs." }));
  const states = await (await raw("data/cms/states.json")).json();
  const hub = await (await raw("data/cms/stats_hub.html")).text();
  newIds.push(await page("farm-stats", "Farm statistics", [
    nb("text", { heading: "American agriculture in numbers", body: "<p>Every state and every county, from the USDA's 2022 Census of Agriculture, the count of every farm in the country, with the change since 2017 and the annual production surveys up to this year. Open a state for its full profile.</p>" }),
    nb("html", { html: hub }),
    nb("text", { heading: "County explorer", body: "<p>Every county of a state: farms, land, sales, the top product and the herds. Sort by any column.</p>" }),
    nb("html", { html: '<div class="of-stats"><p>The county explorer needs JavaScript; the same figures are in USDA <a href="https://quickstats.nass.usda.gov/">Quick Stats</a>.</p></div>' }),
  ], { in_menu: true, seo_title: "Farm statistics by state and county: 2022 Census of Agriculture | Only Farms",
       seo_description: "Farms, acres, sales, crops, livestock and tractors for every U.S. state and county, from the USDA 2022 Census of Agriculture and NASS surveys." }));
  newIds.push(await page("growing-zones", "Growing zones", [
    nb("text", { heading: "What's my growing zone?", body: "<p>Type a ZIP code for its zone on the USDA Plant Hardiness Zone Map, the standard gardeners and nurseries use to tell which perennials, fruit trees and shrubs survive the winter where you farm.</p>" }),
    nb("html", { html: '<div class="of-zone"><p>The lookup needs JavaScript; use the <a href="https://planthardiness.ars.usda.gov/">USDA Plant Hardiness Zone Map</a>.</p></div>' }),
  ], { seo_description: "Find the USDA plant hardiness zone for any U.S. ZIP code, from the 2023 USDA Plant Hardiness Zone Map." }));
  await pool(states, 3, async (s) => page(s.slug, s.title, [nb("text", { heading: s.title, body: "" }), nb("html", { html: s.html })], { seo_description: s.seo_description }));
  say("pages: " + newIds.length + " + " + states.length + " state pages");
  // menu: the new pages after Tractors
  const ord = Object.values(P).filter((i) => newIds.indexOf(i) < 0);
  const at = ord.indexOf(P["tractors"]);
  const inMenu = [P["tractor-encyclopedia"], P["breeds"], P["farm-stats"]];
  ord.splice(at >= 0 ? at + 1 : ord.length, 0, ...inMenu);
  await api("POST", "/api/sites/" + sid + "/pages/order", { ids: ord.concat(newIds.filter((i) => ord.indexOf(i) < 0)) }).catch((e) => say("order: " + e.message));

  // 4. footer
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const add = (re, links) => { const c = ((ch.footer || {}).columns || []).find((x) => re.test(x.heading || "")); if (!c) return;
    for (const l of links) if (!c.links.some((x) => x.link === l.link)) c.links.push(l); c.links = c.links.slice(0, 10); };
  add(/tractor/i, [{ label: "Tractor encyclopedia", link: "tractor-encyclopedia" }, { label: "Machinery makers", link: "machinery-makers" }]);
  add(/database/i, [{ label: "Farm statistics", link: "farm-stats" }, { label: "Livestock breeds", link: "breeds" }, { label: "Growing zones", link: "growing-zones" }]);
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  say("footer links");
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Only Farms: tractor encyclopedia, makers, breeds, farm statistics, growing zones" }); say("deployed: " + (d.build && d.build.status)); }
  window.OFM_DONE = true;
})().catch((e) => { (window.OFM_LOG = window.OFM_LOG || []).push("STOPPED: " + e.message); window.OFM_DONE = true; });
