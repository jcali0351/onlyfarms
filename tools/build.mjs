#!/usr/bin/env node
// Only Farms site builder. Node 20+, no packages.
//   node tools/build.mjs          build every page, record, export, index and sitemap
//   node tools/build.mjs --check  validate the records only (used by the GitHub Action)
//
// Sources:  pages/**/*.html (hand-written page bodies with a JSON header comment)
//           data/categories.json, data/listings/*.json, data/organizations/*.json, data/photos.json
// Output:   *.html at the site root, land/ equipment/ livestock/ services/ organizations/ pages,
//           one .json beside each record page, data/latest.json, data/export-YYYY-MM-DD.json,
//           data/index.json (slim search index), sitemap.xml, robots.txt
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const SITE = "https://jcali0351.github.io/onlyfarms/";
const NAME = "Only Farms";
const TAGLINE = "The Open Database for American Agriculture";
const CHECK = process.argv.includes("--check");

const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const rjson = (p) => JSON.parse(rd(p));
const wr = (p, s) => { const f = path.join(ROOT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const listDir = (d) => fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith(".json")).sort() : [];

const CATS = rjson("data/categories.json");
const PHOTOS = Object.fromEntries(rjson("data/photos.json").map((p) => [p.id, p]));
const LISTINGS = listDir("data/listings").map((f) => ({ ...rjson("data/listings/" + f), _file: f }));
const ORGS = listDir("data/organizations").map((f) => ({ ...rjson("data/organizations/" + f), _file: f }));
const STATES = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming" };

// ---------- validation: published, non-PII records only ----------
const PII_KEYS = /^(email|e_mail|phone|tel|telephone|mobile|cell|address|street|street_address|location|lat_exact|lng_exact|gps|contact|contact_name|owner_name|ssn)$/i;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PHONE_RE = /(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/;
function validate() {
  const errors = [];
  const ids = new Set();
  const walk = (obj, where, f) => {
    for (const [k, v] of Object.entries(obj)) {
      if (PII_KEYS.test(k)) errors.push(`${f}: field "${where}${k}" is not allowed in a public record (contact and exact location stay private)`);
      if (typeof v === "string" && (EMAIL_RE.test(v) || PHONE_RE.test(v))) errors.push(`${f}: "${where}${k}" looks like it holds an email address or phone number`);
      if (v && typeof v === "object" && !Array.isArray(v)) walk(v, where + k + ".", f);
    }
  };
  for (const r of LISTINGS) {
    const f = "data/listings/" + r._file;
    walk(Object.fromEntries(Object.entries(r).filter(([k]) => k !== "_file")), "", f);
    for (const k of ["id", "slug", "category", "type", "title", "summary", "county", "state", "location_public", "location_precision", "license", "published_at"])
      if (r[k] === undefined || r[k] === "") errors.push(`${f}: missing "${k}"`);
    if (ids.has(r.id)) errors.push(`${f}: duplicate id ${r.id}`);
    ids.add(r.id);
    const cat = CATS[r.category];
    if (!cat) { errors.push(`${f}: unknown category "${r.category}"`); continue; }
    if (!cat.types.includes(r.type)) errors.push(`${f}: type "${r.type}" is not one of ${cat.title}'s types`);
    for (const a of cat.attributes) if (a.required && (r.attributes?.[a.key] === undefined || r.attributes[a.key] === "")) errors.push(`${f}: missing required attribute "${a.key}"`);
    const known = new Set(cat.attributes.map((a) => a.key));
    for (const k of Object.keys(r.attributes || {})) if (!known.has(k)) errors.push(`${f}: attribute "${k}" is not defined for ${cat.title}`);
    if (!STATES[r.state]) errors.push(`${f}: state "${r.state}" should be a two-letter postal code`);
    if (!["county", "approximate", "exact_consented"].includes(r.location_precision)) errors.push(`${f}: bad location_precision`);
    if (r.category === "livestock" && r.location_precision !== "county") errors.push(`${f}: livestock records publish county-level location only`);
    const lp = r.location_public || {};
    if (typeof lp.lat !== "number" || typeof lp.lng !== "number") errors.push(`${f}: location_public needs numeric lat and lng`);
    else if (r.location_precision !== "exact_consented" && [lp.lat, lp.lng].some((v) => Math.abs(v * 100 - Math.round(v * 100)) > 1e-6))
      errors.push(`${f}: location_public must be coarsened to 2 decimal places (about 1 km) unless the contributor consented to an exact point`);
    for (const p of r.photos || []) if (!PHOTOS[p]) errors.push(`${f}: photo "${p}" is not in data/photos.json`);
    if (r.org && !ORGS.find((o) => o.id === r.org)) errors.push(`${f}: organization "${r.org}" not found`);
    if (!/^[a-z0-9-]+$/.test(r.slug || "")) errors.push(`${f}: slug must be lowercase letters, digits and dashes`);
  }
  for (const o of ORGS) walk(Object.fromEntries(Object.entries(o).filter(([k]) => k !== "_file")), "", "data/organizations/" + o._file);
  return errors;
}

const errors = validate();
if (errors.length) { console.error("Record check failed:\n  " + errors.join("\n  ")); process.exit(1); }
console.log(`Records OK: ${LISTINGS.length} listings, ${ORGS.length} organizations`);
if (CHECK) process.exit(0);

// ---------- helpers ----------
const hash = (p) => { try { return crypto.createHash("sha1").update(fs.readFileSync(path.join(ROOT, p))).digest("hex").slice(0, 8); } catch { return "0"; } };
const asset = (pre, p) => `${pre}${p}?v=${hash(p)}`;
const recUrl = (r) => `${r.category}/${r.slug}.html`;
const orgUrl = (o) => `organizations/${o.slug}.html`;
const place = (r) => `${r.county}, ${STATES[r.state] || r.state}`;
const fmt = (v, a) => (typeof v === "number" ? (a?.key === "year" ? String(v) : v.toLocaleString("en-US")) : esc(v)) + (a?.unit && typeof v === "number" ? " " + a.unit : "");
const fdate = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

function shortLicense(l) { return l.replace(/\s*\(.*\)\s*$/, "").replace("CC0 1.0 Universal", "CC0"); }
function credit(id, pre) {
  const p = PHOTOS[id];
  if (!p) return "";
  return `Photo: <a href="${esc(p.url)}" rel="noopener">${esc(p.photographer || "Unknown")}</a>, ${esc(shortLicense(p.license))}, via ${esc(p.source)}`;
}
function img(id, pre, { cls = "", alt = "", sizes = "100vw", eager = false } = {}) {
  const p = PHOTOS[id];
  if (!p) return "";
  const a = alt || p.tags.slice(0, 3).join(", ");
  return `<img class="${cls}" src="${pre}img/photos/${id}.webp" srcset="${pre}img/photos/${id}-sm.webp 640w, ${pre}img/photos/${id}.webp 1600w" sizes="${sizes}" width="${p.width}" height="${p.height}" alt="${esc(a)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
}
const icon = (n, cls = "ico") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

function card(r, pre) {
  const cat = CATS[r.category];
  const photo = r.photos?.[0];
  const keyAttrs = cat.attributes.filter((a) => r.attributes?.[a.key] !== undefined && String(r.attributes[a.key]).length <= 32).slice(0, 3);
  return `<article class="rcard">
  <a class="rcard-link" href="${pre}${recUrl(r)}">
    <div class="rcard-pic${photo ? "" : " noimg"}">${photo ? img(photo, pre, { sizes: "(max-width: 700px) 100vw, 360px" }) : icon(cat.icon, "ico big")}
      <span class="tag">${esc(cat.title)} · ${esc(r.type)}</span>${r.example ? '<span class="tag ex">Example</span>' : ""}</div>
    <div class="rcard-body">
      <h3>${esc(r.title)}</h3>
      <p class="meta">${icon("pin")} ${esc(place(r))}</p>
      <ul class="facts">${keyAttrs.map((a) => `<li><b>${esc(a.label)}</b> ${fmt(r.attributes[a.key], a)}</li>`).join("")}</ul>
    </div>
  </a>
</article>`;
}

// ---------- layout ----------
const NAV = [
  ["browse", "browse.html", "Browse + map"],
  ["land", "land/", "Land"],
  ["equipment", "equipment/", "Equipment"],
  ["livestock", "livestock/", "Livestock"],
  ["services", "services/", "Services"],
  ["data", "data.html", "Open data"],
  ["about", "about.html", "About"],
];
const SPRITE = rd("img/icons.svg").replace(/<\?xml[^>]*>/, "").replace("<svg ", '<svg style="display:none" ');

function layout({ title, description, body, pre = "", nav = "", url = "", ogImage = "", bodyClass = "", head = "", scripts = [] }) {
  const full = title ? `${title} — ${NAME}` : `${NAME} — ${TAGLINE}`;
  const canon = SITE + url.replace(/index\.html$/, "");
  const og = SITE + (ogImage || "img/card.jpg");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canon)}">
<meta name="theme-color" content="#1B3A2A">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(title || NAME + " — " + TAGLINE)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canon)}">
<meta property="og:image" content="${esc(og)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(og)}">
<link rel="icon" href="${pre}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${pre}img/apple-touch-icon.png">
<link rel="preload" href="${pre}fonts/roboto-slab/roboto-slab-900-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset(pre, "css/site.css")}">
${head}</head>
<body class="${bodyClass}">
${SPRITE}
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <div class="top-in">
    <a class="brand" href="${pre}index.html" aria-label="${NAME} home">
      <img src="${pre}img/mark.svg" width="40" height="40" alt="">
      <span class="wm">Only Farms</span>
    </a>
    <button class="menu-btn" aria-expanded="false" aria-controls="nav">${icon("menu")}<span>Menu</span></button>
    <nav id="nav" aria-label="Main">
      <ul>${NAV.map(([k, h, t]) => `<li><a href="${pre}${h}"${nav === k ? ' aria-current="page"' : ""}>${t}</a></li>`).join("")}
        <li class="cta"><a class="btn gold" href="${pre}submit.html"${nav === "submit" ? ' aria-current="page"' : ""}>Submit a record</a></li>
      </ul>
    </nav>
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="foot">
  <div class="foot-in">
    <div class="foot-brand">
      <a class="brand" href="${pre}index.html"><img src="${pre}img/mark.svg" width="44" height="44" alt=""><span class="wm">Only Farms</span></a>
      <p>${TAGLINE}. A free public project from Tenshi Systems: a database and a directory, not a broker, not an auction house, and not a party to any sale.</p>
    </div>
    <div class="foot-cols">
      <div><h2>Database</h2><ul>
        <li><a href="${pre}browse.html">Browse + map</a></li><li><a href="${pre}land/">Land</a></li><li><a href="${pre}equipment/">Equipment</a></li>
        <li><a href="${pre}livestock/">Livestock</a></li><li><a href="${pre}services/">Services</a></li><li><a href="${pre}organizations/">Organizations</a></li></ul></div>
      <div><h2>Project</h2><ul>
        <li><a href="${pre}about.html">About</a></li><li><a href="${pre}journal.html">Journal</a></li><li><a href="${pre}data.html">Open data</a></li>
        <li><a href="${pre}sources.html">Data sources</a></li><li><a href="${pre}credits.html">Photo credits</a></li></ul></div>
      <div><h2>Take part</h2><ul>
        <li><a href="${pre}submit.html">Submit a record</a></li><li><a href="${pre}guidelines.html">Contributor guidelines</a></li>
        <li><a href="${pre}privacy.html">Privacy</a></li><li><a href="${pre}terms.html">Terms</a></li><li><a href="${pre}contact.html">Contact</a></li></ul></div>
    </div>
  </div>
  <div class="foot-small">
    <p>© ${new Date().getFullYear()} Tenshi Systems. Database contents (where we can license them) under the <a href="https://opendatacommons.org/licenses/odbl/1-0/" rel="noopener">Open Database License</a>. Text and original photos under <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC BY 4.0</a> unless a record says otherwise. Photography credited on the <a href="${pre}credits.html">Photo credits</a> page.</p>
  </div>
</footer>
<script src="${asset(pre, "js/site.js")}" defer></script>
${scripts.map((s) => `<script src="${asset(pre, s)}" defer></script>`).join("\n")}
</body>
</html>
`;
}

// ---------- tokens in hand-written pages ----------
const published = LISTINGS.filter((r) => r.status !== "withdrawn").sort((a, b) => (b.published_at || "").localeCompare(a.published_at || "") || a.id.localeCompare(b.id));
function tokens(html, pre) {
  return html
    .replace(/\{\{pre\}\}/g, pre)
    .replace(/\{\{icon:([a-z-]+)\}\}/g, (_, n) => icon(n))
    .replace(/\{\{photo:([a-z0-9-]+)(?::([^}]*))?\}\}/g, (_, id, cls) => img(id, pre, { cls: cls || "", sizes: "100vw" }))
    .replace(/\{\{credit:([a-z0-9-]+)\}\}/g, (_, id) => credit(id, pre))
    .replace(/\{\{count(?::([a-z]+))?\}\}/g, (_, c) => String(c ? published.filter((r) => r.category === c).length : published.length))
    .replace(/\{\{records:([a-z]+):(\d+)\}\}/g, (_, c, n) => {
      let list = c === "all" ? pickSpread(published) : published.filter((r) => r.category === c);
      return `<div class="rgrid">${list.slice(0, +n).map((r) => card(r, pre)).join("\n")}</div>`;
    })
    .replace(/\{\{states\}\}/g, () => Object.entries(STATES).map(([k, v]) => `<option value="${k}">${v}</option>`).join(""))
    .replace(/\{\{credits-table\}\}/g, () => creditsTable(pre))
    .replace(/\{\{updated\}\}/g, fdate(TODAY));
}
function pickSpread(list) { // one of each category in turn
  const by = Object.keys(CATS).map((c) => list.filter((r) => r.category === c));
  const out = [];
  for (let i = 0; out.length < list.length; i++) for (const b of by) if (b[i]) out.push(b[i]);
  return out;
}
function creditsTable(pre) {
  const used = Object.values(PHOTOS).sort((a, b) => a.category.localeCompare(b.category) || a.id.localeCompare(b.id));
  return `<div class="credits">${used.map((p) => `<figure>
  <img src="${pre}img/photos/${p.id}-sm.webp" width="320" height="${Math.round(320 * p.height / p.width)}" alt="${esc(p.tags.slice(0, 3).join(", "))}" loading="lazy" decoding="async">
  <figcaption><b>${esc(p.id.replace(/-/g, " "))}</b>${esc(p.photographer || "Unknown")} · <a href="${esc(p.url)}" rel="noopener">${esc(shortLicense(p.license))}, ${esc(p.source)}</a></figcaption>
</figure>`).join("\n")}</div>`;
}

const TODAY = new Date().toISOString().slice(0, 10);
const built = []; // [url, priority]

// ---------- hand-written pages ----------
function walkPages(dir) {
  const out = [];
  for (const f of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = dir + "/" + f.name;
    if (f.isDirectory()) out.push(...walkPages(rel));
    else if (f.name.endsWith(".html")) out.push(rel);
  }
  return out;
}
for (const src of walkPages("pages")) {
  const raw = rd(src);
  const m = raw.match(/^<!--\s*(\{[\s\S]*?\})\s*-->\s*/);
  const meta = m ? JSON.parse(m[1]) : {};
  const url = src.replace(/^pages\//, "");
  const pre = meta.pre ?? "../".repeat(url.split("/").length - 1); // 404.html uses the absolute "/onlyfarms/"
  const body = tokens(raw.slice(m ? m[0].length : 0), pre);
  wr(url, layout({ ...meta, body, pre, url, scripts: meta.scripts || [], head: (meta.head || "").replace(/\{\{pre\}\}/g, pre) }));
  if (!meta.noindex) built.push([url, url === "index.html" ? "1.0" : "0.7"]);
}

// ---------- record pages ----------
function recordPage(r) {
  const pre = "../";
  const cat = CATS[r.category];
  const org = r.org && ORGS.find((o) => o.id === r.org);
  const photos = r.photos || [];
  const rows = cat.attributes.filter((a) => r.attributes?.[a.key] !== undefined && r.attributes[a.key] !== "")
    .map((a) => `<tr><th scope="row">${esc(a.label)}</th><td>${fmt(r.attributes[a.key], a)}</td></tr>`).join("");
  const precision = { county: "County level. The point on the map is the middle of the county, not the property.", approximate: "Approximate. The point is rounded to about a kilometre.", exact_consented: "Exact point, published with the contributor's consent." }[r.location_precision];
  const gallery = photos.length
    ? `<figure class="rec-hero">${img(photos[0], pre, { eager: true, sizes: "(max-width: 900px) 100vw, 760px" })}<figcaption>${credit(photos[0], pre)}. Illustrative photo.</figcaption></figure>
       ${photos.length > 1 ? `<div class="rec-thumbs">${photos.slice(1).map((p) => `<figure>${img(p, pre, { sizes: "240px" })}<figcaption>${credit(p, pre)}</figcaption></figure>`).join("")}</div>` : ""}`
    : `<div class="rec-hero noimg">${icon(cat.icon, "ico huge")}<p>No photos with this record.</p></div>`;
  const body = `
<div class="wrap rec">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${pre}index.html">Home</a> › <a href="${pre}${r.category}/">${esc(cat.title)}</a> › <span>${esc(r.type)}</span></nav>
  ${r.example ? `<div class="notice ex" role="note">${icon("flag")}<div><b>Example record.</b> This record shows how ${/^[aeiou]/i.test(cat.singular) ? "an" : "a"} ${esc(cat.singular.toLowerCase())} looks on Only Farms. It is illustrative: it is not a real offering, and the details are not a statement about any real property, animal, machine or business.</div></div>` : ""}
  <header class="rec-head">
    <p class="kicker">${icon(cat.icon)} ${esc(cat.title)} · ${esc(r.type)}</p>
    <h1>${esc(r.title)}</h1>
    <p class="meta">${icon("pin")} ${esc(place(r))} <span class="sep">·</span> Updated ${fdate(r.updated_at || r.published_at)} <span class="sep">·</span> Record ${esc(r.id)}</p>
  </header>
  <div class="rec-grid">
    <div class="rec-main">
      ${gallery}
      <section class="panel">
        <h2>Summary</h2>
        <p class="lead">${esc(r.summary)}</p>
        ${(r.description || "").split(/\n\n+/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("")}
      </section>
      <section class="panel">
        <h2>Details</h2>
        <table class="facts-table"><tbody>${rows}${r.price_text ? `<tr><th scope="row">Price (as stated)</th><td>${esc(r.price_text)}</td></tr>` : ""}</tbody></table>
        <p class="small">${r.category === "livestock" ? "Health and registration notes are the contributor's statement. Only Farms does not inspect animals and gives no veterinary warranty." : r.category === "land" ? "Land records are public descriptions, not a title search, a survey or a brokerage. Check soils on the USDA Web Soil Survey and the county's own records." : r.category === "equipment" ? "Hours and condition are the contributor's statement. Only Farms has not inspected the machine." : "Rates, areas and experience are the contributor's statement."}</p>
      </section>
      ${r.category === "land" ? `<section class="panel"><h2>Official context</h2><ul class="links">
        <li><a href="https://websoilsurvey.nrcs.usda.gov/app/" rel="noopener">USDA NRCS Web Soil Survey</a> — soil map units and farmland class for ${esc(r.county)}.</li>
        <li><a href="https://www.nass.usda.gov/Quick_Stats/" rel="noopener">USDA NASS Quick Stats</a> — county agricultural statistics (FIPS ${esc(r.fips || "")}).</li>
        <li><a href="https://www.nass.usda.gov/Research_and_Science/Cropland/SARS1a.php" rel="noopener">USDA NASS Cropland Data Layer</a> — crop-cover maps by year.</li></ul></section>` : ""}
    </div>
    <aside class="rec-side">
      <section class="panel">
        <h2>Location</h2>
        <p><b>${esc(place(r))}</b>${r.fips ? `<br><span class="small">County FIPS ${esc(r.fips)}</span>` : ""}</p>
        <p class="small">${precision}</p>
        <a class="btn ghost" href="${pre}browse.html?id=${encodeURIComponent(r.id)}">${icon("map")} See it on the map</a>
      </section>
      <section class="panel ask" id="ask">
        <h2>Ask about this record</h2>
        ${r.example
          ? `<p class="small">This is an example record, so there is nobody to ask. When real records are published, this form sends your question to the Only Farms moderators, who pass it to the contributor. Your email is never shown on the site.</p>`
          : `<form class="of-form" data-form="inquiry" data-record="${esc(r.id)}" novalidate>
          <label>Your name<input name="name" required autocomplete="name"></label>
          <label>Your email<input name="email" type="email" required autocomplete="email"></label>
          <label>Question<textarea name="message" rows="4" required></textarea></label>
          <input type="text" name="_honey" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
          <button class="btn" type="submit">Send question</button>
          <p class="form-status" role="status"></p>
          <p class="small">Goes to the Only Farms moderators, who pass it to the contributor. Your email is never shown on the site.</p>
        </form>`}
      </section>
      <section class="panel">
        <h2>Record</h2>
        <dl class="kv">
          <dt>Status</dt><dd>${r.example ? "Example" : "Published"}</dd>
          <dt>Contributor</dt><dd>${esc(r.contributor || "Contributor")}</dd>
          ${org ? `<dt>Organization</dt><dd><a href="${pre}${orgUrl(org)}">${esc(org.name)}</a></dd>` : ""}
          <dt>Source</dt><dd>${r.source === "official_import" ? "Official import" : "Contributor-provided"}</dd>
          <dt>License</dt><dd>${esc(r.license)}</dd>
          <dt>Published</dt><dd>${fdate(r.published_at)}</dd>
        </dl>
        <p><a href="${r.slug}.json" class="btn ghost">${icon("download")} This record as JSON</a></p>
        <p class="small"><a href="${pre}contact.html?topic=flag&amp;record=${encodeURIComponent(r.id)}">${icon("flag")} Flag this record</a> (scam, stolen equipment, privacy, wrong details)</p>
      </section>
    </aside>
  </div>
</div>`;
  return layout({ title: r.title, description: `${r.summary} ${place(r)}.`.slice(0, 300), body, pre, nav: r.category, url: recUrl(r), ogImage: "" });
}

function publicRecord(r) {
  const { _file, ...rest } = r;
  return { ...rest, url: SITE + recUrl(r), photos: (r.photos || []).map((p) => ({ id: p, url: SITE + "img/photos/" + p + ".webp", credit: PHOTOS[p].photographer, license: PHOTOS[p].license, source_url: PHOTOS[p].url })) };
}

for (const r of published) {
  wr(recUrl(r), recordPage(r));
  wr(`${r.category}/${r.slug}.json`, JSON.stringify(publicRecord(r), null, 2) + "\n");
  built.push([recUrl(r), "0.6"]);
}

// ---------- category index pages ----------
const CAT_PHOTO = { land: "tractor-and-farm-in-farlev-sweden", equipment: "fendt-716-vario", livestock: "", services: "baling-hay-with-accumulator" };
for (const [key, cat] of Object.entries(CATS)) {
  const pre = "../";
  const list = published.filter((r) => r.category === key);
  const ph = CAT_PHOTO[key];
  const body = `
<section class="band-hero${ph ? "" : " plain"}">
  ${ph ? img(ph, pre, { cls: "bg", eager: true }) : ""}
  <div class="wrap">
    <p class="kicker">${icon(cat.icon)} Category</p>
    <h1>${esc(cat.title)}</h1>
    <p class="lead">${esc(cat.blurb)}</p>
  </div>
  ${ph ? `<p class="credit">${credit(ph, pre)}</p>` : ""}
</section>
<div class="wrap">
  <section class="sect">
    <h2>Record types</h2>
    <ul class="chips">${cat.types.map((t) => `<li><a href="${pre}browse.html?c=${key}&amp;type=${encodeURIComponent(t)}">${esc(t)} <span>${list.filter((r) => r.type === t).length}</span></a></li>`).join("")}</ul>
  </section>
  <section class="sect">
    <div class="sect-head"><h2>${esc(cat.title)} records</h2><a class="btn ghost" href="${pre}browse.html?c=${key}">${icon("map")} Browse ${esc(cat.title.toLowerCase())} on the map</a></div>
    ${list.length ? `<div class="rgrid">${list.map((r) => card(r, pre)).join("\n")}</div>` : `<p>No ${esc(cat.title.toLowerCase())} records are published yet.</p>`}
    ${list.some((r) => r.example) ? `<p class="small">Records marked Example are illustrations of the format, not real offerings.</p>` : ""}
  </section>
  <section class="sect callout">
    <div><h2>Add ${/^[aeiou]/i.test(cat.singular) ? "an" : "a"} ${esc(cat.singular.toLowerCase())}</h2><p>Know ${key === "land" ? "a tract" : key === "equipment" ? "a machine" : key === "livestock" ? "a herd or flock" : "a service"} that should be in the record? Submit it. We review every record before it goes public.</p></div>
    <a class="btn gold" href="${pre}submit.html?c=${key}">${icon("upload")} Submit a record</a>
  </section>
</div>`;
  wr(`${key}/index.html`, layout({ title: cat.title, description: cat.blurb, body, pre, nav: key, url: `${key}/index.html` }));
  built.push([`${key}/`, "0.8"]);
}

// ---------- organizations ----------
{
  const pre = "../";
  for (const o of ORGS) {
    const recs = published.filter((r) => r.org === o.id);
    const body = `
<div class="wrap rec">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${pre}index.html">Home</a> › <a href="${pre}organizations/">Organizations</a> › <span>${esc(o.name)}</span></nav>
  ${o.example ? `<div class="notice ex" role="note">${icon("flag")}<div><b>Example organization.</b> This profile shows how a dealer, co-op or sale barn appears on Only Farms. It is not a real business.</div></div>` : ""}
  <header class="rec-head"><p class="kicker">${icon("users")} ${esc(o.kind)}</p><h1>${esc(o.name)}</h1><p class="meta">${icon("pin")} ${esc(o.county)}, ${esc(STATES[o.state] || o.state)}</p></header>
  <section class="panel"><h2>About</h2><p class="lead">${esc(o.bio)}</p></section>
  <section class="sect"><h2>Public records from ${esc(o.name)}</h2>${recs.length ? `<div class="rgrid">${recs.map((r) => card(r, pre)).join("")}</div>` : "<p>None yet.</p>"}</section>
</div>`;
    wr(orgUrl(o), layout({ title: o.name, description: o.bio, body, pre, url: orgUrl(o) }));
    built.push([orgUrl(o), "0.5"]);
  }
  const body = `
<section class="band-hero plain"><div class="wrap"><p class="kicker">${icon("users")} Directory</p><h1>Organizations</h1>
  <p class="lead">Dealers, co-ops, sale barns and extension offices that publish public records on Only Farms. An organization profile groups its records and gives it one shared inbox for questions.</p></div></section>
<div class="wrap"><section class="sect">
  <div class="org-list">${ORGS.map((o) => `<a class="org" href="${pre}${orgUrl(o)}"><span class="org-ico">${icon("users")}</span><span><b>${esc(o.name)}</b>${o.example ? ' <span class="tag ex">Example</span>' : ""}<br><span class="small">${esc(o.kind)} · ${esc(o.county)}, ${esc(STATES[o.state] || o.state)}</span></span></a>`).join("")}</div>
  <div class="callout sect"><div><h2>Publish as an organization</h2><p>Dealers and groups can send their inventory as public records. Write to us and we will set up a profile.</p></div><a class="btn gold" href="${pre}contact.html?topic=organization">Get in touch</a></div>
</section></div>`;
  wr("organizations/index.html", layout({ title: "Organizations", description: "Dealers, co-ops, sale barns and extension offices that publish public records on Only Farms.", body, pre, url: "organizations/index.html" }));
  built.push(["organizations/", "0.6"]);
}

// ---------- exports, index, sitemap ----------
{
  const records = published.map(publicRecord);
  const exp = { name: NAME, description: TAGLINE, license: "ODbL-1.0 (database); CC BY 4.0 (original text and photos unless a record says otherwise); photos keep their own licenses", schema: SITE + "data/schema.json", generated: TODAY, record_count: records.length, records };
  const s = JSON.stringify(exp, null, 2) + "\n";
  wr("data/latest.json", s);
  // a dated snapshot only when the content changed since the last one
  const snaps = fs.readdirSync(path.join(ROOT, "data")).filter((f) => /^export-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
  const last = snaps.length ? JSON.parse(rd("data/" + snaps.at(-1))) : null;
  const same = last && JSON.stringify(last.records) === JSON.stringify(records);
  if (!same) wr(`data/export-${TODAY}.json`, s);
  const all = fs.readdirSync(path.join(ROOT, "data")).filter((f) => /^export-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().reverse();
  wr("data/exports.json", JSON.stringify(all.map((f) => { const b = fs.readFileSync(path.join(ROOT, "data", f)); const j = JSON.parse(b); return { file: f, date: j.generated, records: j.record_count, bytes: b.length, sha256: crypto.createHash("sha256").update(b).digest("hex") }; }), null, 2) + "\n");

  const idx = published.map((r) => {
    const cat = CATS[r.category];
    const a = {};
    for (const at of cat.attributes) if (r.attributes?.[at.key] !== undefined) a[at.key] = r.attributes[at.key];
    return { id: r.id, c: r.category, type: r.type, title: r.title, summary: r.summary, county: r.county, state: r.state, lat: r.location_public.lat, lng: r.location_public.lng, prec: r.location_precision, photo: r.photos?.[0] || "", url: recUrl(r), ex: !!r.example, a };
  });
  wr("data/index.json", JSON.stringify(idx) + "\n");

  const urls = built.map(([u, p]) => `  <url><loc>${SITE}${u.replace(/index\.html$/, "")}</loc><lastmod>${TODAY}</lastmod><priority>${p}</priority></url>`);
  wr("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`);
  wr("robots.txt", `User-agent: *\nAllow: /\nDisallow: /tools/\nDisallow: /pages/\n\nSitemap: ${SITE}sitemap.xml\n`);
}
console.log(`Built ${built.length} pages.`);
