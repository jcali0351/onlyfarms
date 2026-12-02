/* Only Farms, round four: the Soil lookup (USDA NRCS Soil Data Access) and the research databases on Data sources,
   without rebuilding the site.
   1. Template: Atlas + the current cms/farm.css and cms/farm.js (refused if the live template holds anything else than oldRaw's copy).
   2. Pages: Soil lookup (soils.html, out of the menu) and the Data sources text (data/cms/text.json, written by tools/cms_site.py).
   3. Footer: "Soil lookup" in the "From the USDA" column (or Database, if there is room). Then publishes if deploy is set.
   Run in a signed-in CMS tab:
     window.OFS = { site: 72, raw: "https://raw.githubusercontent.com/jcali0351/onlyfarms/<commit>/", oldRaw: "<raw of the commit the template was built from>", deploy: true };
     eval(await (await fetch(OFS.raw + "tools/cms_soils.js")).text())
   Progress: window.OFS_LOG, window.OFS_DONE. Safe to run again. */
(async () => {
  const O = Object.assign({ site: 72, tpl: "only-farms", deploy: false }, window.OFS || {});
  const LOG = (window.OFS_LOG = []); window.OFS_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[soils]", m); };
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
  const put = (path, text) => api("PUT", "/api/templates/" + O.tpl + "/file", { path, text });

  // 1. template
  const tplFile = async (f) => (await doc("/templates/" + O.tpl + "?file=" + f)).querySelector("textarea").value;
  const atlas = { css: await (await fetch("/t/atlas/style.css")).text(), js: await (await fetch("/t/atlas/site.js")).text() };
  const want = { css: atlas.css + "\n" + await (await raw("cms/farm.css")).text(), js: atlas.js + "\n" + await (await raw("cms/farm.js")).text() };
  const live = { css: await tplFile("style.css"), js: await tplFile("site.js") };
  if (live.css !== want.css || live.js !== want.js) {
    if (O.oldRaw) {
      const same = live.css === atlas.css + "\n" + await (await raw("cms/farm.css", O.oldRaw)).text() && live.js === atlas.js + "\n" + await (await raw("cms/farm.js", O.oldRaw)).text();
      if (!same) throw new Error("the template has changes that are not in the repository; not overwriting it");
    }
    await put("style.css", want.css);
    await put("site.js", want.js);
  }
  say("template: styles and script");

  // 2. pages
  const T = (await (await raw("data/cms/text.json")).json()).text;
  const list = await (await fetch("/sites/" + sid + "/pages")).text();
  const P = {};
  list.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, slug) => { P[slug || "index"] = +id; return ""; });
  async function page(slug, title, blocks, opts) {
    let id = P[slug];
    if (!id) { const r = await api("POST", "/api/sites/" + sid + "/pages", { title, slug }); id = r.id; P[slug] = id; }
    await api("PATCH", "/api/pages/" + id, Object.assign({ title, blocks }, opts || {}));
    return id;
  }
  const prosePage = (k) => [nb("text", { heading: T[k][0], body: T[k][1] ? "<p>" + T[k][1] + "</p>" : "" }), nb("html", { html: '<div class="of-prose">' + T[k][2] + "</div>" })];
  if (!P.sources) throw new Error("no Data sources page found");
  await page("sources", "Data sources", prosePage("sources"), { in_menu: false });
  await page("soils", "Soil lookup", [
    nb("text", { heading: "Soil lookup", body: "<p>What's in the ground at a farm, a field or an address: the USDA soil map units within about a kilometre, how much of that is prime farmland, each soil's land capability class and its drainage. Type a place or use your location.</p>" }),
    nb("html", { html: '<div class="of-soil"><p>The soil lookup needs JavaScript. Use the USDA <a href="https://websoilsurvey.nrcs.usda.gov/app/">Web Soil Survey</a>.</p></div>' }),
    nb("text", { heading: "", body: "<p><small>Sources: the <a href=\"https://www.nrcs.usda.gov/resources/data-and-reports/soil-survey-geographic-database-ssurgo\">Soil Survey Geographic Database</a> of the USDA Natural Resources Conservation Service and the National Cooperative Soil Survey, through <a href=\"https://sdmdataaccess.nrcs.usda.gov/\">Soil Data Access</a> (public domain); place search by <a href=\"https://nominatim.org/\">Nominatim</a>, © OpenStreetMap contributors. Your location is sent only to those services, and only when you ask.</small></p>" }),
  ], { in_menu: false, seo_description: "The USDA soil map units, prime farmland share, capability class and drainage around any U.S. farm, field or address, from the NRCS soil survey." });
  say("pages: sources " + P.sources + ", soils " + P.soils);

  // 3. footer
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const cols = (ch.footer && ch.footer.columns) || [];
  const has = cols.some((c) => (c.links || []).some((l) => l.link === "soils"));
  const col = cols.find((c) => /usda/i.test(c.heading || "")) || cols.find((c) => /database/i.test(c.heading || "") && (c.links || []).length < 10);
  if (!has && col) {
    const i = col.links.findIndex((l) => l.link === "growing-zones");
    col.links.splice(i >= 0 ? i + 1 : col.links.length, 0, { label: "Soil lookup", link: "soils" });
    await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  }
  say("footer: " + (has ? "already linked" : col ? "linked under " + col.heading : "no column with room"));
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Soil lookup (USDA Soil Data Access) and research databases on Data sources" }); say("deployed: " + (d.build && d.build.status)); }
  window.OFS_DONE = true;
})().catch((e) => { (window.OFS_LOG = window.OFS_LOG || []).push("STOPPED: " + e.message); window.OFS_DONE = true; });
