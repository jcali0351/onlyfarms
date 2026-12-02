/* Only Farms, round five: more tractor models and the long crop history. Adds only; nothing existing is rewritten.
   1. uploads the photographs of the new tractor models (data/cms/machines_more.json from tools/tractor_models.py), credited
      as the other machine photos are, and creates the entries in Tractors and machines that aren't there yet (entries
      already in the collection are left exactly as they are);
   2. on Tractor encyclopedia, brings the counts in the intro text and the page description up to date;
   3. the Crop history page (crop-history.html, from tools/crop_history_page.py: USDA NASS Quick Stats back to 1866), not
      in the menu, linked in the footer column that holds Farm finances (if it has room).
   No template change. Run in a signed-in CMS tab:
     window.OFT = { site: 72, raw: "https://raw.githubusercontent.com/jcali0351/onlyfarms/<commit>/", deploy: true };
     eval(await (await fetch(OFT.raw + "tools/cms_tractors.js")).text())
   Progress: window.OFT_LOG, window.OFT_N, window.OFT_DONE. Safe to run again. */
(async () => {
  const O = Object.assign({ site: 72, deploy: false }, window.OFT || {});
  const LOG = (window.OFT_LOG = []); window.OFT_DONE = false; window.OFT_N = 0;
  const say = (m) => { LOG.push(m); console.log("[tractors]", m); };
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
  const pool = async (items, n, fn) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k]); } catch (e) { say("error: " + e.message); } window.OFT_N++; } })); };

  // 1. tractor models
  const list = await (await raw("data/cms/machines_more.json")).json();
  const ctHtml = await (await fetch("/sites/" + sid + "/content")).text();
  const tid = +(ctHtml.match(new RegExp("/sites/" + sid + "/content/(\\d+)\"><b>Tractors and machines</b>")) || [])[1];
  if (!tid) throw new Error("no Tractors and machines collection");
  const E = JSON.parse((await doc("/sites/" + sid + "/content/" + tid)).querySelector("#en-data").textContent).entries || [];
  const had = new Set(E.map((e) => e.slug));
  const todo = list.filter((e) => !had.has(e.slug)).slice(0, Math.max(0, 1995 - had.size));
  say("collection " + tid + ": " + had.size + " entries, adding " + todo.length);
  const media = {};
  for (const m of ((await api("GET", "/api/sites/" + sid + "/media")).items || [])) if (m.title) media[m.title] = m.id;
  const up = todo.filter((e) => e.photo && !media["machines-" + e.slug]);
  say("photos to upload: " + up.length);
  await pool(up, 3, async (e) => {
    const t = "machines-" + e.slug, name = e.photo.file.split("/").pop();
    const fd = new FormData(); fd.append("files", new File([await (await raw(e.photo.file)).blob()], name, { type: "image/webp" }));
    const res = await api("POST", "/api/sites/" + sid + "/media", null, fd);
    if (!res.items || !res.items[0]) { say("photo refused " + t); return; }
    media[t] = res.items[0].id;
    await api("PATCH", "/api/media/" + media[t], { title: t, alt: e.title, caption: (e.photo.author + ", " + e.photo.license + ", via Wikimedia Commons — " + e.photo.page).slice(0, 480),
      category: "Wikimedia Commons", tags: "machinery" });
  });
  say("photos uploaded");
  let n = 0;
  await pool(todo, 3, async (e) => {
    const data = Object.assign({ picture: String(media["machines-" + e.slug] || "") }, e.data);
    await api("POST", "/api/content-types/" + tid + "/entries", { title: e.title, slug: e.slug, data, status: "published" });
    had.add(e.slug); n++;
  });
  say("tractor models added: " + n);

  // 2. the encyclopedia's counts
  const P = {};
  (await (await fetch("/sites/" + sid + "/pages")).text()).replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, slug) => { P[slug || "index"] = +id; return ""; });
  const builder = async (id) => JSON.parse((await doc("/sites/" + sid + "/builder/" + id)).querySelector("#builder-data").textContent);
  if (P["tractor-encyclopedia"] && n) {
    const b = await builder(P["tractor-encyclopedia"]); const pg = b.page || {};
    const total = had.size;
    const tractors = E.filter((e) => (e.data || {}).kind === "Tractors").length + todo.length;
    const fix = (s) => s.replace(/\b\d[\d,]* (tractors and farm machines|tractors, combines)/g, (m, w) => total.toLocaleString("en-US") + " " + w)
                        .replace(/each with its story: \d[\d,]* tractors/, "each with its story: " + tractors.toLocaleString("en-US") + " tractors")
                        .replace(/The stories of \d[\d,]* tractors/, "The stories of " + total.toLocaleString("en-US") + " tractors");
    const blocks = (pg.blocks || b.blocks || []).map((x) => x.type === "text" ? Object.assign({}, x, { data: Object.assign({}, x.data, { body: fix((x.data || {}).body || "") }) }) : x);
    const patch = { blocks };
    if (pg.seo_title) patch.seo_title = fix(pg.seo_title);
    if (pg.seo_description) patch.seo_description = fix(pg.seo_description);
    await api("PATCH", "/api/pages/" + P["tractor-encyclopedia"], patch);
    say("encyclopedia counts: " + total + " entries, " + tractors + " tractors");
  }

  // 3. crop history
  let hid = P["crop-history"]; if (!hid) { hid = (await api("POST", "/api/sites/" + sid + "/pages", { title: "Crop history", slug: "crop-history" })).id; P["crop-history"] = hid; }
  await api("PATCH", "/api/pages/" + hid, { title: "Crop history", in_menu: false,
    blocks: [nb("text", { heading: "A century and a half of harvests", body: "" }), nb("html", { html: await (await raw("data/cms/crop_history.html")).text() })],
    seo_title: "Crop history: U.S. yields, acres, production and prices since 1866 | Only Farms",
    seo_description: "Every year USDA has on record for 60 American crops: yield per acre, acres harvested, production and the price farmers were paid, some back to 1866." });
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const col = ((ch.footer && ch.footer.columns) || []).find((c) => (c.links || []).some((l) => l.link === "farm-finances"));
  if (col && !col.links.some((l) => l.link === "crop-history") && col.links.length < 10) {
    const i = col.links.findIndex((l) => l.link === "farm-economy"); col.links.splice(i >= 0 ? i + 1 : col.links.length, 0, { label: "Crop history", link: "crop-history" });
    await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  }
  say("crop history page" + (col ? ", footer link" : ""));
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Only Farms: " + n + " more tractor models; crop history since 1866 (USDA NASS)" }); say("deployed: " + (d.build && d.build.status)); }
  window.OFT_DONE = true;
})().catch((e) => { (window.OFT_LOG = window.OFT_LOG || []).push("STOPPED: " + e.message); window.OFT_DONE = true; });
