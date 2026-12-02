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

  // ---------------------------------------------------------------- 4. farm weather and drought (.of-wx)
  (function () {
    var box = document.querySelector(".of-wx"); if (!box) return;
    var ST = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia",
      HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts",
      MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico",
      NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina",
      SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming" };
    box.innerHTML = '<form class="of-wx-find" role="search"><label><span>Town, county or ZIP</span><input type="search" placeholder="e.g. Ames, Iowa or 54401" autocomplete="off"></label>' +
      '<button class="btn" type="submit">Show the weather</button>' + (navigator.geolocation ? '<button class="btn of-wx-here" type="button">Use my location</button>' : "") + "</form>" +
      '<p class="of-wx-status" aria-live="polite"></p><div class="of-wx-out"></div>';
    var input = box.querySelector("input"), status = box.querySelector(".of-wx-status"), out = box.querySelector(".of-wx-out");
    function j(u) { return fetch(u, { headers: { Accept: "application/geo+json" } }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
    function show(lat, lon, label) {
      lat = (+lat).toFixed(4); lon = (+lon).toFixed(4);
      try { localStorage.setItem("of-wx", JSON.stringify({ lat: lat, lon: lon, label: label })); } catch (e) { /* storage off */ }
      status.textContent = "Asking the National Weather Service…"; out.innerHTML = "";
      j("https://api.weather.gov/points/" + lat + "," + lon).then(function (p) {
        var pr = p.properties, rl = pr.relativeLocation && pr.relativeLocation.properties, state = rl ? rl.state : "";
        var place = label || (rl ? rl.city + ", " + rl.state : lat + ", " + lon);
        return Promise.all([j(pr.forecast), j("https://api.weather.gov/alerts/active?point=" + lat + "," + lon).catch(function () { return { features: [] }; })]).then(function (r) {
          var periods = r[0].properties.periods || [], alerts = (r[1].features || []).map(function (f) { return f.properties; });
          var frost = alerts.filter(function (a) { return /frost|freeze/i.test(a.event); });
          status.textContent = "";
          out.innerHTML = '<h3 class="of-wx-place">' + esc(place) + "</h3>" +
            (alerts.length ? '<div class="of-wx-alerts">' + alerts.map(function (a) {
              return '<details class="of-wx-alert' + (/frost|freeze/i.test(a.event) ? " frost" : "") + '"><summary><b>' + esc(a.event) + "</b> " + esc(a.headline || "") + "</summary><p>" +
                esc((a.description || "").slice(0, 1200)) + "</p>" + (a.instruction ? "<p><b>What to do:</b> " + esc(a.instruction.slice(0, 600)) + "</p>" : "") + "</details>"; }).join("") + "</div>"
              : '<p class="of-wx-ok">No active weather alerts here.</p>') +
            (frost.length ? '<p class="of-wx-frost">Frost or freeze alert: protect tender crops, water lines and young stock.</p>' : "") +
            '<div class="of-wx-days">' + periods.slice(0, 14).map(function (d) {
              return '<div class="of-wx-day' + (d.isDaytime ? "" : " night") + '"><p class="of-wx-name">' + esc(d.name) + "</p>" +
                (d.icon ? '<img src="' + esc(d.icon.replace(/\?size=\w+/, "?size=medium")) + '" alt="" width="64" height="64" loading="lazy">' : "") +
                '<p class="of-wx-t">' + esc(d.temperature) + "°" + esc(d.temperatureUnit) + "</p><p>" + esc(d.shortForecast) + "</p><p class=\"of-wx-wind\">" + esc(d.windSpeed + " " + d.windDirection) +
                (d.probabilityOfPrecipitation && d.probabilityOfPrecipitation.value != null ? " · " + d.probabilityOfPrecipitation.value + "% rain" : "") + "</p></div>"; }).join("") + "</div>" +
            (ST[state] ? '<h3>Drought in ' + esc(ST[state]) + '</h3><figure class="of-wx-drought"><img src="https://droughtmonitor.unl.edu/data/png/current/current_' + state.toLowerCase() +
              '_trd.png" alt="This week’s U.S. Drought Monitor map of ' + esc(ST[state]) + '" loading="lazy"><figcaption>U.S. Drought Monitor, this week. Map courtesy of the National Drought Mitigation Center, ' +
              'University of Nebraska–Lincoln, with USDA and NOAA. <a href="https://droughtmonitor.unl.edu/CurrentMap/StateDroughtMonitor.aspx?' + state.toLowerCase() + '" target="_blank" rel="noopener">County detail</a>.</figcaption></figure>' : "") +
            '<p class="of-wx-src">Forecast and alerts: <a href="https://www.weather.gov/" target="_blank" rel="noopener">National Weather Service</a>, ' +
            '<a href="https://forecast.weather.gov/MapClick.php?lat=' + lat + "&lon=" + lon + '" target="_blank" rel="noopener">full forecast for this point</a>. Always check official warnings before you act.</p>';
        });
      }).catch(function () { status.textContent = "The National Weather Service didn’t answer for that place. It covers the United States only; please try again in a moment."; });
    }
    box.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault(); var q = input.value.trim(); if (!q) return;
      status.textContent = "Finding " + q + "…";
      fetch("https://nominatim.openstreetmap.org/search?format=json&countrycodes=us&limit=1&q=" + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (r) {
        if (!r[0]) { status.textContent = "That place wasn’t found. Try a town and state, or a ZIP code."; return; }
        show(r[0].lat, r[0].lon, r[0].display_name.split(",").slice(0, 3).join(","));
      }).catch(function () { status.textContent = "The place search didn’t answer. Please try again."; });
    });
    var here = box.querySelector(".of-wx-here");
    if (here) here.addEventListener("click", function () {
      status.textContent = "Finding you…";
      navigator.geolocation.getCurrentPosition(function (p) { show(p.coords.latitude, p.coords.longitude, ""); }, function () { status.textContent = "Your location isn’t available. Type a town instead."; });
    });
    var q0 = new URLSearchParams(location.search), saved = null;
    try { saved = JSON.parse(localStorage.getItem("of-wx") || "null"); } catch (e) { /* storage off */ }
    if (q0.get("lat") && q0.get("lon")) show(q0.get("lat"), q0.get("lon"), "");
    else if (saved) show(saved.lat, saved.lon, saved.label);
  })();

  // ---------------------------------------------------------------- 5. county explorer (.of-stats), USDA NASS 2022 Census of Agriculture
  // stats/<ST>.json in the template (tools/nass_profiles.py): every county of a state, sortable, searchable; ?state=IA&q= keeps the view.
  (function () {
    var box = document.querySelector(".of-stats"); if (!box) return;
    var sj = Array.prototype.slice.call(document.scripts).filter(function (s) { return /site\.js(\?|$)/.test(s.src); })[0];
    var BASE = (sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : "") + "stats/";
    var NAMES = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia", HI: "Hawaii",
      ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota",
      MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina",
      ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah",
      VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming" };
    var COLS = [["name", "County"], ["farms", "Farms"], ["acres", "Acres in farms"], ["avg_size", "Average size"], ["sales", "Sales"], ["top", "Top product"], ["cattle", "Cattle"], ["hogs", "Hogs"]];
    var q0 = new URLSearchParams(location.search), st = { state: (q0.get("state") || "IA").toUpperCase(), q: q0.get("q") || "", sort: "sales", dir: -1 };
    if (!NAMES[st.state]) st.state = "IA";
    box.innerHTML = '<div class="of-lf-bar"><label><span>State</span><select class="of-sx-state">' + Object.keys(NAMES).map(function (k) { return '<option value="' + k + '">' + NAMES[k] + "</option>"; }).join("") +
      '</select></label><label class="of-lf-q"><span>Find a county</span><input type="search" placeholder="County name" autocomplete="off"></label></div>' +
      '<p class="of-lf-count of-sx-sum" aria-live="polite"></p><div class="of-st-scroll"><table class="of-st-t of-sx-t"><thead><tr>' +
      COLS.map(function (c) { return '<th><button type="button" data-k="' + c[0] + '">' + c[1] + "</button></th>"; }).join("") + "</tr></thead><tbody></tbody></table></div>" +
      '<p class="of-st-src"><small>USDA NASS, 2022 Census of Agriculture (public domain). “Withheld” means NASS does not publish the figure, to avoid disclosing individual farms.</small></p>';
    var sel = box.querySelector(".of-sx-state"), inp = box.querySelector("input"), sum = box.querySelector(".of-sx-sum"), tb = box.querySelector("tbody"), data = null;
    sel.value = st.state; inp.value = st.q;
    function fmt(v, money) {
      if (v === "D") return "withheld"; if (v == null || v === "") return "—";
      if (money) return v >= 1e9 ? "$" + (v / 1e9).toFixed(1) + " billion" : v >= 1e6 ? "$" + (v / 1e6).toFixed(1) + " million" : "$" + Math.round(v).toLocaleString("en-US");
      return Math.round(v).toLocaleString("en-US");
    }
    function val(c, k) { var p = c[2]; return k === "name" ? c[1] : k === "top" ? (p.top_sales && p.top_sales[0] ? p.top_sales[0][0] : "") : p[k]; }
    function draw() {
      if (!data) return;
      var p = new URLSearchParams(); p.set("state", st.state); if (st.q) p.set("q", st.q); history.replaceState(null, "", location.pathname + "?" + p);
      var w = st.q.toLowerCase(), rows = (data.counties || []).filter(function (c) { return !w || c[1].toLowerCase().indexOf(w) >= 0; });
      rows.sort(function (a, b) { var x = val(a, st.sort), y = val(b, st.sort); x = typeof x === "number" ? x : x === "D" ? -1 : x || ""; y = typeof y === "number" ? y : y === "D" ? -1 : y || "";
        return (typeof x === "string" ? x.localeCompare(y) : x - y) * st.dir; });
      var slug = "farming-in-" + NAMES[st.state].toLowerCase().replace(/ /g, "-");
      sum.innerHTML = esc(NAMES[st.state]) + ": " + fmt(data.farms) + " farms, " + fmt(data.acres) + " acres, " + fmt(data.sales, true) + " in sales, in " + (data.counties || []).length +
        ' counties. <a href="' + esc(link(slug)) + '">Farming in ' + esc(NAMES[st.state]) + " in full</a>";
      tb.innerHTML = rows.map(function (c) { var q = c[2];
        return "<tr><td>" + esc(c[1]) + "</td><td>" + fmt(q.farms) + "</td><td>" + fmt(q.acres) + "</td><td>" + fmt(q.avg_size) + "</td><td>" + fmt(q.sales, true) + "</td><td>" + esc(val(c, "top") || "—") +
          "</td><td>" + fmt(q.cattle) + "</td><td>" + fmt(q.hogs) + "</td></tr>"; }).join("") || '<tr><td colspan="8">No county matches.</td></tr>';
      box.querySelectorAll("th button").forEach(function (b) { b.setAttribute("aria-sort", b.getAttribute("data-k") === st.sort ? (st.dir > 0 ? "ascending" : "descending") : "none"); });
    }
    function load() {
      sum.textContent = "Loading…";
      fetch(BASE + st.state + ".json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { data = d; draw(); })
        .catch(function () { sum.textContent = "That state's figures didn't load. Please try again."; });
    }
    sel.addEventListener("change", function () { st.state = sel.value; data = null; load(); });
    var t; inp.addEventListener("input", function () { clearTimeout(t); t = setTimeout(function () { st.q = inp.value.trim(); draw(); }, 200); });
    box.querySelector("thead").addEventListener("click", function (e) { var b = e.target.closest("button[data-k]"); if (!b) return; var k = b.getAttribute("data-k");
      st.dir = st.sort === k ? -st.dir : (k === "name" || k === "top" ? 1 : -1); st.sort = k; draw(); });
    load();
  })();

  // ---------------------------------------------------------------- 6. growing zone by ZIP code (.of-zone): USDA Plant Hardiness Zone Map 2023 via phzmapi.org
  (function () {
    var box = document.querySelector(".of-zone"); if (!box) return;
    box.innerHTML = '<form class="of-zone-f"><label><span>ZIP code</span><input inputmode="numeric" pattern="[0-9]{5}" maxlength="5" placeholder="50309" required></label>' +
      '<button class="btn" type="submit">Find my zone</button></form><div class="of-zone-out" aria-live="polite"></div>';
    var f = box.querySelector("form"), inp = box.querySelector("input"), out = box.querySelector(".of-zone-out");
    var q0 = new URLSearchParams(location.search);
    function look(zip) {
      out.innerHTML = "<p>Looking up " + esc(zip) + "…</p>";
      fetch("https://phzmapi.org/" + zip + ".json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (z) {
        history.replaceState(null, "", location.pathname + "?zip=" + zip);
        var co = z.coordinates || {};
        if (window.OF_FROST && co.lat) window.OF_FROST(parseFloat(co.lat), parseFloat(co.lon), "ZIP " + zip);
        var t = String(z.temperature_range || "").split(" to "), lo = parseFloat(t[0]), hi = parseFloat(t[1]);
        var c = isNaN(lo) ? "" : " (" + Math.round((lo - 32) * 5 / 9) + " to " + Math.round((hi - 32) * 5 / 9) + " °C)";
        out.innerHTML = '<div class="of-zone-card"><b>Zone ' + esc(z.zone) + "</b><span>ZIP " + esc(zip) + "</span></div>" +
          "<p>The coldest night of an average winter here reaches <strong>" + esc(z.temperature_range) + " °F</strong>" + c + ". Choose perennials, fruit trees and shrubs rated for zone " +
          esc(String(z.zone).replace(/[ab]$/, "")) + " or colder; the a and b halves split each zone into 5 °F steps.</p>" +
          '<p><small>Zone from the 2023 USDA Plant Hardiness Zone Map (USDA ARS and Oregon State University PRISM Climate Group), looked up through <a href="https://phzmapi.org/">phzmapi.org</a>. ' +
          'A zone is about winter cold only, not frost dates, heat or rain: for this week\'s frost and freeze warnings, see <a href="' + esc(link("weather")) + '">Farm weather</a>.</small></p>';
      }).catch(function () { out.innerHTML = "<p>No zone found for that ZIP code. Check it, or use the <a href=\"https://planthardiness.ars.usda.gov/\">USDA map</a> itself.</p>"; });
    }
    f.addEventListener("submit", function (e) { e.preventDefault(); var z = inp.value.trim(); if (/^\d{5}$/.test(z)) look(z); });
    if (/^\d{5}$/.test(q0.get("zip") || "")) { inp.value = q0.get("zip"); look(q0.get("zip")); }
  })();

  // ---------------------------------------------------------------- 7. bar lists (.of-st-bars) whose bars lost their width
  // Record fields in the CMS keep the list but drop inline styles, so each bar is sized here from the number beside it.
  (function () {
    $$(".of-st-bars").forEach(function (ol) {
      var items = $$("li", ol).map(function (li) {
        var bar = li.querySelector(".of-st-b i"), v = li.querySelector(".of-st-v");
        var m = v && v.textContent.replace(/,/g, "").match(/(-?[\d.]+)\s*(billion|million)?/);
        var n = m ? parseFloat(m[1]) * (m[2] === "billion" ? 1e9 : m[2] === "million" ? 1e6 : 1) : 0;
        return { bar: bar, n: Math.abs(n) };
      }).filter(function (x) { return x.bar && !x.bar.style.width; });
      var mx = Math.max.apply(null, items.map(function (x) { return x.n; }).concat([0]));
      if (mx > 0) items.forEach(function (x) { x.bar.style.width = Math.max(2, x.n / mx * 100).toFixed(1) + "%"; });
    });
  })();

  // ---------------------------------------------------------------- 8. frost dates near you (.of-frost): NOAA 1981-2010 Climate Normals
  // climate/frost.json in the template (tools/climate_pages.py): [name, ST, lat, lon, elev ft, last spring 10/50/90 %, first fall 10/50/90 %, season days]
  // per station, day of the year. Found from the ZIP code above (phzmapi.org gives its centre) or the visitor's own location, never sent anywhere.
  (function () {
    var box = document.querySelector(".of-frost"); if (!box) return;
    var sj = document.querySelector('script[src*="site.js"]');
    var URL_ = (sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : "") + "climate/frost.json", data = null;
    box.innerHTML = '<p class="of-frost-go">Enter a ZIP code above, or <button class="btn" type="button">use my location</button></p><div class="of-frost-out" aria-live="polite"></div>';
    var out = box.querySelector(".of-frost-out"), btn = box.querySelector("button");
    var M = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    function day(n) { if (n == null) return "—"; var d = new Date(Date.UTC(2010, 0, n)); return M[d.getUTCMonth()] + " " + d.getUTCDate(); }
    function miles(a, b, c, d) { var r = Math.PI / 180, x = Math.sin((c - a) * r / 2), y = Math.sin((d - b) * r / 2); return 7918 * Math.asin(Math.sqrt(x * x + Math.cos(a * r) * Math.cos(c * r) * y * y)); }
    function load() { return data ? Promise.resolve(data) : fetch(URL_).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { return (data = d); }); }
    function show(lat, lon, where) {
      out.innerHTML = "<p>Finding the nearest weather stations…</p>";
      load().then(function (d) {
        var near = d.map(function (s) { return { s: s, mi: miles(lat, lon, s[2], s[3]) }; }).sort(function (a, b) { return a.mi - b.mi; }).slice(0, 5);
        var s = near[0].s, mi = near[0].mi;
        if (mi > 150) { out.innerHTML = "<p>No NOAA station with frost dates within 150 miles of " + esc(where) + ".</p>"; return; }
        out.innerHTML = '<div class="of-frost-cards">' +
          '<div class="of-zone-card"><b>' + day(s[6]) + "</b><span>Typical last spring frost</span></div>" +
          '<div class="of-zone-card"><b>' + day(s[8]) + "</b><span>First fall frost</span></div>" +
          (s[11] != null ? '<div class="of-zone-card"><b>' + s[11] + " days</b><span>Frost-free season</span></div>" : "") + "</div>" +
          "<p>At <strong>" + esc(s[0]) + ", " + esc(s[1]) + "</strong>, the nearest NOAA station with frost dates (" + Math.round(mi) + " miles from " + esc(where) + ", " + s[4].toLocaleString("en-US") + " ft up). " +
          "In half of years the last 32 °F night of spring comes after " + day(s[6]) + "; " + (s[5] != null ? "only one spring in ten has a frost after <strong>" + day(s[5]) + "</strong>, the safe date to set out tender plants. " : "") +
          "The first fall frost comes by " + day(s[9]) + " in one year in ten and by " + day(s[8]) + " in half of years.</p>" +
          '<div class="of-st-scroll"><table class="of-st-t"><thead><tr><th>Nearby station</th><th>Miles</th><th>Last spring frost</th><th>Late (1 in 10)</th><th>First fall frost</th><th>Season</th></tr></thead><tbody>' +
          near.map(function (n) { var t = n.s; return "<tr><td>" + esc(t[0]) + ", " + esc(t[1]) + "</td><td>" + Math.round(n.mi) + "</td><td>" + day(t[6]) + "</td><td>" + day(t[5]) + "</td><td>" + day(t[8]) + "</td><td>" + (t[11] != null ? t[11] + " days" : "—") + "</td></tr>"; }).join("") +
          "</tbody></table></div>" +
          '<p><small>NOAA National Centers for Environmental Information, U.S. Climate Normals 1981–2010 (Climate Data Online): ' + d.length.toLocaleString("en-US") + " stations. " +
          "Frost here means a night at 32 °F or colder at the station; hollows can freeze later in spring and hilltops earlier in fall.</small></p>";
      }).catch(function () { out.innerHTML = "<p>The frost dates could not be loaded just now. Try again in a moment.</p>"; });
    }
    window.OF_FROST = show;
    btn.addEventListener("click", function () {
      if (!navigator.geolocation) { out.innerHTML = "<p>This browser can't share its location; enter a ZIP code above instead.</p>"; return; }
      out.innerHTML = "<p>Asking your browser for your location…</p>";
      navigator.geolocation.getCurrentPosition(function (p) { show(p.coords.latitude, p.coords.longitude, "you"); },
        function () { out.innerHTML = "<p>No location shared; enter a ZIP code above instead.</p>"; }, { maximumAge: 600000, timeout: 15000 });
    });
  })();

  // ---------------------------------------------------------------- 9. farm economy charts (.of-econ): FRED and EIA series
  // economy/fred.json and economy/fuel.json in the template (tools/fred_pull.py, tools/eia_pull.py). Each chart names its series in
  // a hidden .of-econ-spec: "fred:ID" or "eia:diesel:Area" / "eia:propane:Name" joined by |, then ||labels||format||first year.
  (function () {
    var boxes = [].slice.call(document.querySelectorAll(".of-econ")); if (!boxes.length) return;
    var sj = document.querySelector('script[src*="site.js"]'), BASE = (sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : "") + "economy/";
    var COL = ["#2f6b3a", "#c8952c", "#2f5f8a", "#a8442a", "#6b4f8a", "#3c8c8c"];
    var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    function fmt(v, k) {
      return k === "usd" ? "$" + v.toFixed(2) : k === "pct" ? v.toFixed(2) + "%" : k === "bn" ? "$" + v.toFixed(1) + "B" : k === "mtr" ? "$" + (v / 1e6).toFixed(2) + "T" :
        k === "mbn" ? "$" + (v / 1e3).toFixed(1) + "B" : v.toFixed(1);
    }
    function when(d) { return MON[+d.slice(5, 7) - 1] + " " + (+d.slice(8, 10) > 1 ? +d.slice(8, 10) + ", " : "") + d.slice(0, 4); }
    function t(d) { return Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)); }
    Promise.all([fetch(BASE + "fred.json").then(function (r) { return r.json(); }), fetch(BASE + "fuel.json").then(function (r) { return r.json(); })]).then(function (D) {
      var F = D[0].series, E = D[1];
      boxes.forEach(function (box) {
        var sp = box.querySelector(".of-econ-spec"); if (!sp) return;     // series||labels||format||first year (the CMS drops data- attributes)
        var spec = sp.textContent.split("||"), keys = spec[0].split("|"), names = (spec[1] || "").split("|"), kind = spec[2] || "idx", from = spec[3] || "1900";
        var eia = spec[0].indexOf("eia:") >= 0;
        var S = keys.map(function (k, i) {
          var p = k.split(":"), obs = p[0] === "fred" ? (F[p[1]] || {}).obs : (E[p[1]] || {})[p.slice(2).join(":")];
          return { n: names[i], c: COL[i % COL.length], o: (obs || []).filter(function (o) { return o[0].slice(0, 4) >= from; }) };
        }).filter(function (s) { return s.o.length; });
        if (!S.length) return;
        var W = 720, H = 260, L = 58, R = 14, T = 14, B = 30, all = [].concat.apply([], S.map(function (s) { return s.o; }));
        var x0 = Math.min.apply(null, all.map(function (o) { return t(o[0]); })), x1 = Math.max.apply(null, all.map(function (o) { return t(o[0]); }));
        var v0 = Math.min.apply(null, all.map(function (o) { return o[1]; })), v1 = Math.max.apply(null, all.map(function (o) { return o[1]; }));
        if (v0 > 0 && v0 < (v1 - v0) * 0.6) v0 = 0; var pad = (v1 - v0) * 0.06 || 1; if (v0 !== 0) v0 -= pad; v1 += pad;
        var X = function (d) { return L + (t(d) - x0) / Math.max(1, x1 - x0) * (W - L - R); }, Y = function (v) { return T + (1 - (v - v0) / (v1 - v0)) * (H - T - B); };
        var g = "", y0 = new Date(x0).getUTCFullYear(), y1 = new Date(x1).getUTCFullYear(), span = y1 - y0;
        var step = span > 50 ? 10 : span > 20 ? 5 : span > 8 ? 2 : 1;
        for (var i = 0; i <= 4; i++) { var v = v0 + (v1 - v0) * i / 4, yy = Y(v); g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + yy + '" y2="' + yy + '" class="g"/><text x="' + (L - 6) + '" y="' + (yy + 4) + '" class="ya">' + fmt(v, kind) + "</text>"; }
        for (var y = Math.ceil(y0 / step) * step; y <= y1; y += step) { var xx = X(y + "-01-01"); if (xx >= L) g += '<text x="' + xx + '" y="' + (H - 8) + '" class="xa">' + y + "</text>"; }
        var lines = S.map(function (s) {
          var d = "", prev = null;
          s.o.forEach(function (o) { var jump = eia && prev && t(o[0]) - t(prev[0]) > 1000 * 86400 * 45; d += (d && !jump ? "L" : "M") + X(o[0]).toFixed(1) + " " + Y(o[1]).toFixed(1); prev = o; });
          return '<path d="' + d + '" stroke="' + s.c + '"/>';
        }).join("");
        box.innerHTML = '<div class="of-econ-key">' + S.map(function (s) { var l = s.o[s.o.length - 1]; return '<span><i style="background:' + s.c + '"></i>' + esc(s.n) + " <b>" + fmt(l[1], kind) + "</b></span>"; }).join("") + "</div>" +
          '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(S.map(function (s) { return s.n; }).join(", ")) + ' over time">' + g + '<g class="ln">' + lines + '</g><line class="cur" y1="' + T + '" y2="' + (H - B) + '" x1="-9" x2="-9"/></svg><div class="of-econ-tip" hidden></div>';
        var svg = box.querySelector("svg"), cur = box.querySelector(".cur"), tip = box.querySelector(".of-econ-tip");
        function hide() { tip.hidden = true; cur.setAttribute("x1", -9); cur.setAttribute("x2", -9); }
        function move(e) {
          var r = svg.getBoundingClientRect(), px = ((e.touches ? e.touches[0].clientX : e.clientX) - r.left) / r.width * W;
          if (px < L || px > W - R) { hide(); return; }
          var tt = x0 + (px - L) / (W - L - R) * (x1 - x0), rows = [], label = "";
          S.forEach(function (s) {
            var best = null; s.o.forEach(function (o) { if (!best || Math.abs(t(o[0]) - tt) < Math.abs(t(best[0]) - tt)) best = o; });
            if (best && Math.abs(t(best[0]) - tt) < 1000 * 86400 * 200) { rows.push('<span><i style="background:' + s.c + '"></i>' + esc(s.n) + " <b>" + fmt(best[1], kind) + "</b></span>"); label = label || when(best[0]); }
          });
          if (!rows.length) { hide(); return; }
          cur.setAttribute("x1", px); cur.setAttribute("x2", px);
          tip.innerHTML = "<em>" + label + "</em>" + rows.join(""); tip.hidden = false;
          tip.style.left = Math.min(Math.max(0, px / W * r.width - 80), r.width - 180) + "px";
        }
        svg.addEventListener("mousemove", move); svg.addEventListener("touchstart", move, { passive: true }); svg.addEventListener("touchmove", move, { passive: true });
        svg.addEventListener("mouseleave", hide);
      });
    }).catch(function () { boxes.forEach(function (b) { b.innerHTML = "<p><small>The charts could not be loaded just now; the figures are in the tables.</small></p>"; }); });
  })();

  // ---------------------------------------------------------------- 10. soils (.of-soil): USDA NRCS Soil Data Access (SSURGO), the map units within about 1 km of a point
  // The square is about 1 km across because record points are rounded to about a kilometre; shares are of that square.
  // Land record pages get a link here for their county (?near=), never a lookup at a county centre.
  (function () {
    var SDA = "https://sdmdataaccess.sc.egov.usda.gov/Tabular/post.rest";
    var LCC = { 1: "few limits on crops", 2: "moderate limits on crops", 3: "severe limits on crops", 4: "very severe limits on crops",
      5: "best kept in grass or trees", 6: "best kept in grass or trees", 7: "best kept in grass or trees", 8: "not suited to crops or grazing" };
    function query(lat, lon) {
      var dy = 0.0045, dx = dy / Math.cos(lat * Math.PI / 180), f = function (v) { return v.toFixed(6); };
      var w = f(lon - dx), e = f(lon + dx), s = f(lat - dy), n = f(lat + dy);
      var sql = "~DeclareGeometry(@aoi)~\nSELECT @aoi = geometry::STGeomFromText('polygon((" + w + " " + s + ", " + e + " " + s + ", " + e + " " + n + ", " + w + " " + n + ", " + w + " " + s + "))', 4326);\n" +
        "~DeclareIdGeomTable(@i)~\n~GetClippedMapunits(@aoi,polygon,geo,@i)~\n" +
        "SELECT TOP 8 i.id AS mukey, SUM(i.geom.STArea()) AS a, mu.musym, mu.muname, mu.farmlndcl, " +
        "(SELECT TOP 1 nirrcapcl FROM component c WHERE c.mukey = mu.mukey ORDER BY c.comppct_r DESC) AS lcc, " +
        "(SELECT TOP 1 drainagecl FROM component c WHERE c.mukey = mu.mukey ORDER BY c.comppct_r DESC) AS drain " +
        "FROM @i i JOIN mapunit mu ON mu.mukey = i.id GROUP BY i.id, mu.musym, mu.muname, mu.farmlndcl, mu.mukey ORDER BY a DESC";
      return fetch(SDA, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: sql, format: "JSON+COLUMNNAME" }) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (d) {
          var t = d.Table || [], h = t[0] || [], total = 4 * dx * dy;
          return t.slice(1).map(function (row) { var o = {}; h.forEach(function (k, i) { o[k] = row[i]; }); o.share = Math.min(1, (+o.a || 0) / total); return o; });
        });
    }
    function pct(x) { return x >= 0.995 ? "100%" : x < 0.01 ? "under 1%" : Math.round(x * 100) + "%"; }
    function render(rows, label, lat, lon) {
      if (!rows.length) return "<p>The soil survey has no mapped soils here. Most of the country is mapped; water, some federal land and a few areas are not. Try the <a href=\"https://websoilsurvey.nrcs.usda.gov/app/\" target=\"_blank\" rel=\"noopener\">Web Soil Survey</a>.</p>";
      var prime = 0, ifx = 0;
      rows.forEach(function (r) { var c = r.farmlndcl || ""; if (/^All areas are prime/i.test(c)) prime += r.share; else if (/^Prime farmland if/i.test(c)) ifx += r.share; });
      return '<h3 class="of-soil-place">' + esc(label) + "</h3>" +
        '<p class="of-soil-sum">In the square kilometre around this point, <strong>' + pct(prime) + "</strong> is prime farmland" +
        (ifx >= 0.01 ? " and <strong>" + pct(ifx) + "</strong> is prime farmland once a condition is met, such as drainage or irrigation" : "") + ".</p>" +
        '<ol class="of-soil-list">' + rows.map(function (r) {
          var l = parseInt(r.lcc, 10);
          return "<li><p class=\"of-soil-name\"><b>" + esc(r.muname) + "</b> <span>" + pct(r.share) + "</span></p><dl>" +
            (r.farmlndcl ? "<div><dt>Farmland class</dt><dd>" + esc(r.farmlndcl) + "</dd></div>" : "") +
            (l ? "<div><dt>Capability class</dt><dd>" + l + ", " + esc(LCC[l] || "") + "</dd></div>" : "") +
            (r.drain ? "<div><dt>Drainage</dt><dd>" + esc(r.drain) + "</dd></div>" : "") +
            "<div><dt>Map unit</dt><dd>" + esc(r.musym) + " (key " + esc(r.mukey) + ")</dd></div></dl></li>"; }).join("") + "</ol>" +
        '<p class="of-soil-src"><small>From the USDA NRCS Soil Survey Geographic Database (SSURGO) through <a href="https://sdmdataaccess.nrcs.usda.gov/" target="_blank" rel="noopener">Soil Data Access</a> (public domain). ' +
        "Capability class is for land that isn't irrigated. A map unit is a mix of soils mapped at field scale, so check a tract itself on the " +
        '<a href="https://websoilsurvey.nrcs.usda.gov/app/" target="_blank" rel="noopener">Web Soil Survey</a> or with a soil scientist before you buy, lease or plant. ' +
        '<a href="https://www.openstreetmap.org/?mlat=' + lat.toFixed(4) + "&mlon=" + lon.toFixed(4) + '#map=14/' + lat.toFixed(4) + "/" + lon.toFixed(4) + '" target="_blank" rel="noopener">This point on the map</a>.</small></p>';
    }

    // the lookup tool
    var box = document.querySelector(".of-soil");
    if (box) {
      box.innerHTML = '<form class="of-wx-find" role="search"><label><span>Address, road, town or ZIP</span><input type="search" placeholder="e.g. 2400 Hwy 30, Ames, Iowa" autocomplete="off"></label>' +
        '<button class="btn" type="submit">Show the soils</button>' + (navigator.geolocation ? '<button class="btn of-wx-here" type="button">Use my location</button>' : "") + "</form>" +
        '<p class="of-wx-status" aria-live="polite"></p><div class="of-soil-out"></div>';
      var near = (new URLSearchParams(location.search).get("near") || "").slice(0, 80);
      var input = box.querySelector("input"), status = box.querySelector(".of-wx-status"), out = box.querySelector(".of-soil-out");
      var show = function (lat, lon, label) {
        lat = +lat; lon = +lon;
        if (!(lat > 17 && lat < 72 && lon > -180 && lon < -64)) { status.textContent = "The U.S. soil survey covers the United States and its territories only."; return; }
        history.replaceState(null, "", location.pathname + "?lat=" + lat.toFixed(4) + "&lon=" + lon.toFixed(4));
        status.textContent = "Asking the USDA soil survey…"; out.innerHTML = "";
        query(lat, lon).then(function (rows) { status.textContent = ""; out.innerHTML = render(rows, label || lat.toFixed(4) + ", " + lon.toFixed(4), lat, lon); })
          .catch(function () { status.textContent = "The USDA soil survey didn't answer. It is sometimes busy; please try again in a minute."; });
      };
      box.querySelector("form").addEventListener("submit", function (e) {
        e.preventDefault(); var q = input.value.trim(); if (!q) return;
        if (near && q.toLowerCase().indexOf(near.toLowerCase()) < 0 && !/^\d{5}$/.test(q)) q += ", " + near;
        status.textContent = "Finding " + q + "…";
        fetch("https://nominatim.openstreetmap.org/search?format=json&countrycodes=us&limit=1&q=" + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (r) {
          if (!r[0]) { status.textContent = "That place wasn't found. Try a road and town, or a ZIP code."; return; }
          if (/^(county|state)$/.test(r[0].addresstype || "")) {
            status.textContent = q + " is a whole county or state. Add a road, a town or a ZIP code for the soils at one place."; return; }
          show(r[0].lat, r[0].lon, r[0].display_name.split(",").slice(0, 3).join(","));
        }).catch(function () { status.textContent = "The place search didn't answer. Please try again."; });
      });
      var here = box.querySelector(".of-wx-here");
      if (here) here.addEventListener("click", function () {
        status.textContent = "Finding you…";
        navigator.geolocation.getCurrentPosition(function (p) { show(p.coords.latitude, p.coords.longitude, "Your location"); }, function () { status.textContent = "Your location isn't available. Type a place instead."; });
      });
      var q0 = new URLSearchParams(location.search);
      if (q0.get("lat") && q0.get("lon")) show(q0.get("lat"), q0.get("lon"), "");
      else if (near) { input.placeholder = "A road or a town in " + near; input.focus(); }
    }

    // land record pages: a link to the lookup for the record's county
    var rec = document.querySelector(".of-rec-land");
    if (rec) {
      var where = "";
      $$("dt", rec).forEach(function (dt) { if (dt.textContent.trim() === "Where" && dt.nextElementSibling) where = dt.nextElementSibling.textContent.trim(); });
      var facts = rec.querySelector(".tw-entry-facts");
      if (where && facts) {
        var p = document.createElement("p"); p.className = "of-soil-rec";
        p.innerHTML = 'Soils: <a href="' + esc(link("soils")) + "?near=" + encodeURIComponent(where) + '">look up the USDA soil map units at any place in ' + esc(where) + "</a>.";
        facts.parentNode.insertBefore(p, facts.nextSibling);
      }
    }
  })();
})();
