/* ===================== ONLY FARMS (styles: the ONLY FARMS block at the end of style.css) =====================
   1. The homepage hero becomes a slideshow of the gallery block right after it (pictures tagged "hero-slide").
   3. The Local food page (.of-lf): the USDA Local Food Directories, one state at a time from localfood/<ST>.json,
      filtered by kind, SNAP and words; the address keeps ?state=&kind=&q= so a search can be shared.
   2. Record pages get a class for their kind (land, equipment, livestock, services, organizations, tractor),
      so the facts box is labelled "Land record", "Photo record" and so on.
   Everything works without JavaScript. Reduced motion: no slideshow motion. */
(function () {
  "use strict";
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function base() { return location.pathname.replace(/[^/]*$/, ""); }
  function link(slug) {   // the CMS preview addresses pages without .html; the live site uses <page>.html
    if (/\/preview\//.test(location.pathname)) return base() + slug;
    var a = document.querySelector('a[href$="' + slug + '.html"]');
    return a ? a.getAttribute("href") : slug + ".html";
  }

  // ---------------------------------------------------------------- 1. hero slideshow
  (function () {
    var hero = document.querySelector(".hero");
    if (!hero) return;
    var gal = null, el = hero.nextElementSibling;
    for (var n = 0; el && n < 3; n++, el = el.nextElementSibling) { if (el.classList && el.classList.contains("tw-gal")) { gal = el; break; } }
    if (!gal) return;
    var slides = $$(".tw-gal-item", gal).map(function (it) {
      var a = it.querySelector("a.tw-gal-link"), img = it.querySelector("img");
      return { src: (a && a.getAttribute("href")) || (img && img.getAttribute("src")), cap: (a && a.getAttribute("data-caption")) || "" };
    }).filter(function (s) { return s.src; });
    if (slides.length < 2) return;
    var DELAY = 7000;
    gal.hidden = true;
    hero.classList.add("of-slideshow");
    var layer = document.createElement("div"); layer.className = "of-slides"; layer.setAttribute("aria-hidden", "true");
    slides.forEach(function (s, i) { var d = document.createElement("div"); d.className = "of-slide" + (i % 2 ? " of-alt" : ""); layer.appendChild(d); s.el = d; });
    hero.insertBefore(layer, hero.firstChild);
    var ui = document.createElement("div"); ui.className = "of-sui";
    ui.innerHTML = '<div class="of-bars">' + slides.map(function (s, i) { return '<button type="button" class="of-bar" aria-label="Show photo ' + (i + 1) + " of " + slides.length + '"><i></i></button>'; }).join("") + "</div>" +
      '<p class="of-cap"></p><div class="of-ctrls"><button type="button" class="of-prev" aria-label="Previous photo">&#8249;</button>' +
      '<button type="button" class="of-pause" aria-label="Pause the slideshow" aria-pressed="false"><span></span></button>' +
      '<button type="button" class="of-next" aria-label="Next photo">&#8250;</button></div>';
    hero.appendChild(ui);
    var bars = $$(".of-bar", ui), cap = ui.querySelector(".of-cap"), pauseBtn = ui.querySelector(".of-pause");
    var cur = -1, timer = null, paused = still, hidden = false, started = 0, left = DELAY;
    function load(s, cb) {
      if (s.ready) return cb();
      var im = new Image();
      im.onload = im.onerror = function () { s.ready = true; s.el.style.backgroundImage = "url('" + s.src.replace(/'/g, "%27") + "')"; cb(); };
      im.src = s.src;
    }
    function show(i) {
      i = (i + slides.length) % slides.length;
      var s = slides[i];
      load(s, function () {
        slides.forEach(function (x, k) { x.el.classList.toggle("on", k === i); x.el.classList.toggle("was", k === cur && k !== i); });
        bars.forEach(function (b, k) { b.classList.toggle("done", k < i); b.classList.toggle("now", k === i); b.setAttribute("aria-current", k === i ? "true" : "false"); });
        cap.textContent = s.cap ? "Photo: " + s.cap.replace(/^Photo:\s*/i, "").replace(/\s+—\s+https?:\/\/\S+$/, "") : "";
        cur = i;
        load(slides[(i + 1) % slides.length], function () {});
        schedule(DELAY, true);
      });
    }
    function schedule(ms, restart) {
      clearTimeout(timer);
      if (restart) { ui.style.setProperty("--of-d", DELAY + "ms"); ui.classList.remove("run"); void ui.offsetWidth; }
      if (paused || hidden) { ui.classList.add("held"); return; }
      ui.classList.remove("held"); ui.classList.add("run");
      started = Date.now(); left = ms;
      timer = setTimeout(function () { show(cur + 1); }, ms);
    }
    function setPaused(p) {
      paused = p; pauseBtn.setAttribute("aria-pressed", String(p));
      pauseBtn.setAttribute("aria-label", p ? "Play the slideshow" : "Pause the slideshow"); pauseBtn.classList.toggle("play", p);
      if (p) { clearTimeout(timer); left = Math.max(400, left - (Date.now() - started)); ui.classList.add("held"); } else schedule(left, false);
    }
    ui.querySelector(".of-next").addEventListener("click", function () { show(cur + 1); });
    ui.querySelector(".of-prev").addEventListener("click", function () { show(cur - 1); });
    pauseBtn.addEventListener("click", function () { setPaused(!paused); });
    bars.forEach(function (b, k) { b.addEventListener("click", function () { show(k); }); });
    document.addEventListener("visibilitychange", function () {
      hidden = document.hidden;
      if (hidden) { clearTimeout(timer); left = Math.max(400, left - (Date.now() - started)); ui.classList.add("held"); } else if (!paused) schedule(left, false);
    });
    var x0 = null;
    hero.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener("touchend", function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); x0 = null; });
    if (still) setPaused(true);
    show(0);
  })();

  // ---------------------------------------------------------------- record pages: which kind of record this is
  (function () {
    var e = document.querySelector(".tw-entry"); if (!e) return;
    var m = location.pathname.match(/\/(land|equipment|livestock|services|organizations|tractor)-[^/]*$/);
    if (m) e.classList.add("of-rec-" + m[1]);
  })();

  // ---------------------------------------------------------------- 3. the Local food directory
  (function () {
    var box = document.querySelector(".of-lf"); if (!box) return;
    var sj = Array.prototype.slice.call(document.scripts).filter(function (s) { return /site\.js(\?|$)/.test(s.src); })[0];
    var BASE = (sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : "") + "localfood/";
    var KINDS = { farmersmarket: "Farmers market", onfarmmarket: "On-farm market", csa: "CSA", foodhub: "Food hub", agritourism: "Agritourism" };
    var PLURAL = { farmersmarket: "Farmers markets", onfarmmarket: "On-farm markets", csa: "CSAs", foodhub: "Food hubs", agritourism: "Agritourism" };
    var NAMES = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia",
      FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
      MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey",
      NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina",
      SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
      PR: "Puerto Rico", GU: "Guam", VI: "U.S. Virgin Islands", AS: "American Samoa", MP: "Northern Mariana Islands" };
    var STEP = 40, idx = null, rows = [], cache = {}, shown = STEP;
    var q0 = new URLSearchParams(location.search);
    var st = { state: (q0.get("state") || "").toUpperCase(), kind: q0.get("kind") || "", q: q0.get("q") || "", snap: q0.get("snap") === "1" };
    box.innerHTML = '<div class="of-lf-bar"><label><span>State</span><select class="of-lf-state"><option value="">Choose a state</option></select></label>' +
      '<label class="of-lf-q"><span>Search</span><input type="search" placeholder="Name, town, product or method" autocomplete="off"></label>' +
      '<label class="of-lf-snap"><input type="checkbox"> Takes SNAP</label></div><div class="of-lf-kinds" role="group" aria-label="Kind of listing"></div>' +
      '<p class="of-lf-count" aria-live="polite"></p><div class="of-lf-list"></div><p class="of-lf-more-wrap"><button type="button" class="btn of-lf-more">Show more</button></p>';
    var sel = box.querySelector(".of-lf-state"), inp = box.querySelector("input[type=search]"), snap = box.querySelector(".of-lf-snap input"),
      kinds = box.querySelector(".of-lf-kinds"), count = box.querySelector(".of-lf-count"), list = box.querySelector(".of-lf-list"), more = box.querySelector(".of-lf-more");
    inp.value = st.q; snap.checked = st.snap;
    function keep() {
      var p = new URLSearchParams(); if (st.state) p.set("state", st.state); if (st.kind) p.set("kind", st.kind); if (st.q) p.set("q", st.q); if (st.snap) p.set("snap", "1");
      history.replaceState(null, "", location.pathname + (p.toString() ? "?" + p : "") + location.hash);
    }
    function isPublic(r) { return r.d === "farmersmarket" || r.d === "foodhub"; }
    function osm(r) { return "https://www.openstreetmap.org/?mlat=" + r.y + "&mlon=" + r.x + "#map=" + (isPublic(r) ? 16 : 12) + "/" + r.y + "/" + r.x; }
    function row(label, v) { return v ? "<div><dt>" + esc(label) + "</dt><dd>" + esc(v) + "</dd></div>" : ""; }
    function card(r) {
      var where = (r.a ? r.a + ", " : "") + (r.c ? r.c + ", " : "") + r.s + (r.z ? " " + r.z : "");
      var tags = [];
      if (/SNAP/i.test(r.f || "")) tags.push("SNAP");
      if (/WIC/i.test(r.f || "")) tags.push("WIC");
      if (/organic/i.test(r.m || "")) tags.push("Organic");
      return '<article class="of-lf-item"><p class="of-lf-kind">' + esc(KINDS[r.d]) + "</p><h3>" + esc(r.n) + '</h3><p class="of-lf-where">' + esc(where) + "</p>" +
        (r.t ? '<p class="of-lf-desc">' + esc(r.t) + "</p>" : "") +
        (tags.length ? '<p class="of-lf-tags">' + tags.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + "</p>" : "") +
        "<details><summary>Details</summary><dl>" + row("Kind", KINDS[r.d]) + row("Where", where) + row("Getting there", r.w) + row("Site", r.v) + row("Products", r.r) +
        row("Season", r.se) + row("Share size", r.sh) + row("Facilities", r.fa) + row("Production methods", r.m) + row("Payment", r.p) + row("Food assistance", r.f) +
        row("Established", r.ey) + row("Listing last updated", r.u) + "</dl>" +
        (r.y != null ? '<p><a href="' + osm(r) + '" target="_blank" rel="noopener">Open in OpenStreetMap</a>' + (isPublic(r) ? "" : " <small>(point rounded to about 1 km)</small>") + "</p>" : "") +
        '<p class="of-lf-src">USDA Local Food Directories listing ' + esc(r.i) + ". Check dates and hours with the market or farm before you go.</p></details></article>";
    }
    function match(r) {
      if (st.kind && r.d !== st.kind) return false;
      if (st.snap && !/SNAP/i.test(r.f || "")) return false;
      if (!st.q) return true;
      var hay = (r.n + " " + (r.c || "") + " " + (r.t || "") + " " + (r.r || "") + " " + (r.m || "") + " " + (r.a || "") + " " + (r.z || "")).toLowerCase();
      return st.q.toLowerCase().split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
    }
    function byName(a, b) { return (NAMES[a] || a).localeCompare(NAMES[b] || b); }
    function draw(reset) {
      if (reset) shown = STEP;
      if (!st.state) {
        kinds.innerHTML = ""; more.parentNode.hidden = true;
        count.textContent = idx ? idx.total.toLocaleString() + " listings across the country. Choose a state." : "";
        list.innerHTML = idx ? '<ul class="of-lf-states">' + Object.keys(idx.counts).sort(byName).map(function (s) {
          var n = 0; for (var k in idx.counts[s]) n += idx.counts[s][k];
          return '<li><a href="?state=' + s + '" data-st="' + s + '">' + esc(NAMES[s] || s) + "</a> <small>" + n.toLocaleString() + "</small></li>"; }).join("") + "</ul>" : "";
        return;
      }
      var c = (idx && idx.counts[st.state]) || {}, all = 0; for (var k in c) all += c[k];
      kinds.innerHTML = '<button type="button" data-k="" aria-pressed="' + !st.kind + '">All <small>' + all.toLocaleString() + "</small></button>" +
        Object.keys(KINDS).filter(function (k) { return c[k]; }).map(function (k) {
          return '<button type="button" data-k="' + k + '" aria-pressed="' + (st.kind === k) + '">' + PLURAL[k] + " <small>" + c[k].toLocaleString() + "</small></button>"; }).join("");
      var hits = rows.filter(match);
      count.textContent = hits.length.toLocaleString() + (hits.length === 1 ? " listing" : " listings") + " in " + (NAMES[st.state] || st.state) +
        (st.kind ? ", " + PLURAL[st.kind].toLowerCase() : "") + (st.snap ? ", taking SNAP" : "") + (st.q ? ", matching “" + st.q + "”" : "") + ".";
      list.innerHTML = hits.length ? hits.slice(0, shown).map(card).join("") : '<p class="of-lf-none">Nothing matches. Try fewer words, or another kind.</p>';
      more.parentNode.hidden = hits.length <= shown;
    }
    function load(s) {
      st.state = s; keep();
      if (!s) { rows = []; draw(true); return; }
      if (cache[s]) { rows = cache[s]; draw(true); return; }
      count.textContent = "Loading " + (NAMES[s] || s) + "…"; list.innerHTML = "";
      fetch(BASE + s + ".json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (d) { cache[s] = rows = d; draw(true); })
        .catch(function () { count.textContent = "That state’s listings didn’t load. Please try again."; });
    }
    sel.addEventListener("change", function () { st.kind = ""; load(sel.value); });
    var t = null;
    inp.addEventListener("input", function () { clearTimeout(t); t = setTimeout(function () { st.q = inp.value.trim(); keep(); draw(true); }, 200); });
    snap.addEventListener("change", function () { st.snap = snap.checked; keep(); draw(true); });
    kinds.addEventListener("click", function (e) { var b = e.target.closest("button[data-k]"); if (!b) return; st.kind = b.getAttribute("data-k"); keep(); draw(true); });
    list.addEventListener("click", function (e) {
      var a = e.target.closest("a[data-st]"); if (!a) return; e.preventDefault();
      sel.value = a.getAttribute("data-st"); st.kind = ""; load(sel.value); box.scrollIntoView({ block: "start" });
    });
    more.addEventListener("click", function () { shown += STEP; draw(false); });
    fetch(BASE + "index.json").then(function (r) { return r.json(); }).then(function (d) {
      idx = d;
      sel.innerHTML = '<option value="">Choose a state</option>' + Object.keys(d.counts).sort(byName)
        .map(function (s) { return '<option value="' + s + '">' + esc(NAMES[s] || s) + "</option>"; }).join("");
      if (st.state && d.counts[st.state]) { sel.value = st.state; load(st.state); } else { st.state = ""; draw(true); }
    }).catch(function () { count.textContent = "The directory didn’t load. Please refresh the page."; });
  })();
})();
