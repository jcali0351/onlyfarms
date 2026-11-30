/* ===================== ONLY FARMS (styles: the ONLY FARMS block at the end of style.css) =====================
   1. The homepage hero becomes a slideshow of the gallery block right after it (pictures tagged "hero-slide").
   2. Record pages get a class for their kind (land, equipment, livestock, services, organizations, tractor),
      so the facts box is labelled "Land record", "Photo record" and so on.
   Everything works without JavaScript. Reduced motion: no slideshow motion. */
   Everything works without JavaScript too: the gallery, plain photos, link lists. Reduced motion: no slideshow motion. */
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
        cap.textContent = s.cap ? "Photo: " + s.cap.replace(/\s+—\s+https?:\/\/\S+$/, "") : "";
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
})();
