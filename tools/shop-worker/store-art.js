/* Only Farms shop artwork, built by tools/build_store.py from tools/store/art.src.js: edit that file, not this one. */
/* The farm shop's artwork: every design is drawn here from a record on the site (a tractor or machine: its kind, maker,
   country and year; a livestock breed: its species and origin), as plain SVG lines in the Hershey stroke font, so the
   same code makes the previews in the browser (cms/shop-art.js) and the print files Printful prints
   (tools/shop-worker/store-art.js). Built by tools/build_store.py. Ported from the Open Hangar shop: same pen, lettering,
   sizes and three styles. The Only Farms logo designs are pictures (LOGOS, previews only; the Worker serves the PNGs).

   ART.design({ b: { key, name, form, year, flags, maker, country, kind, group },
                kind: "shirt" | "mug" | "magnet" | "poster" | "wide" | "cover", style: "blueprint" | "line" | "badge",
                bg: "#hex" (shirt colour), dark })
     -> { svg, w, h }   (print size: shirt 12×16 in, mug wrap 9×3.5 in, magnet 6×6 in, poster 24×32 in, wide/cover 10.8×8.4 in)
   ART.FORMS; ART.STYLES; ART.label(form); ART.fromRow(catalogue row); ART.logoFile(kind, dark) */
function makeArt(FONT, LOGOS) {
  var CAP = 662, PI = Math.PI;
  var SIZE = { shirt: [1800, 2400, "12in", "16in"], mug: [2700, 1050, "9in", "3.5in"], magnet: [1800, 1800, "6in", "6in"], poster: [3600, 4800, "24in", "32in"], wide: [3240, 2520, "10.8in", "8.4in"], cover: [3240, 2520, "10.8in", "8.4in"] };
  var LABEL = { tractor: "Tractor", crawler: "Crawler tractor", steam: "Steam engine", combine: "Combine harvester", implement: "Implement", duster: "Agricultural aircraft",
    cow: "Cattle", buffalo: "Water buffalo", horse: "Horse", donkey: "Donkey", sheep: "Sheep", goat: "Goat", pig: "Pig", chicken: "Chicken", turkey: "Turkey", duck: "Duck", goose: "Goose", rabbit: "Rabbit", logo: "Only Farms" };
  var ANIMALS = { cow: 1, buffalo: 1, horse: 1, donkey: 1, sheep: 1, goat: 1, pig: 1, chicken: 1, turkey: 1, duck: 1, goose: 1, rabbit: 1 };
  var C = { ink: "#2A2420", cream: "#F4EBD4", amber: "#D9A441", rust: "#C45C26", navy: "#2F5D3A", navyGrid: "#3E6F49", paleBlue: "#E6EFD8", green: "#24402C" };


  function r1(v) { return Math.round(v * 10) / 10; }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0); }
  function clean(s, n) { return String(s == null ? "" : s).replace(/[^\x20-\x7e°]/g, "").replace(/\s+/g, " ").trim().slice(0, n || 80); }
  function lum(hex) { var m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return 1; var v = parseInt(m[1], 16); return (0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255; }

  // ------------------------------------------------------------------ the pen: strokes grouped by width, colour and fill
  // (filled shapes are never merged: each one has to paint over what was drawn before it)
  function Pen() { this.els = []; }
  Pen.prototype.path = function (d, w, c, fill, evenodd) { if (d) this.els.push([d, r1(w), c || "none", fill || "none", !!evenodd]); return this; };
  Pen.prototype.line = function (x1, y1, x2, y2, w, c) { return this.path("M" + r1(x1) + " " + r1(y1) + "L" + r1(x2) + " " + r1(y2), w, c); };
  Pen.prototype.poly = function (pts, w, c, close, fill) {
    if (pts.length < 2) return this;
    var d = "M" + pts.map(function (p) { return r1(p[0]) + " " + r1(p[1]); }).join("L") + (close ? "Z" : "");
    return this.path(d, w, c, fill);
  };
  function circ(cx, cy, r) { return "M" + r1(cx - r) + " " + r1(cy) + "a" + r1(r) + " " + r1(r) + " 0 1 0 " + r1(2 * r) + " 0a" + r1(r) + " " + r1(r) + " 0 1 0 " + r1(-2 * r) + " 0Z"; }
  Pen.prototype.circle = function (cx, cy, r, w, c, fill) { return this.path(circ(cx, cy, r), w, c, fill); };
  Pen.prototype.ring = function (cx, cy, r1_, r2, fill) { return this.path(circ(cx, cy, r1_) + circ(cx, cy, r2), 0, "none", fill, true); };
  Pen.prototype.rect = function (x, y, w, h, sw, c, fill, rx) {
    if (!rx) return this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], sw, c, true, fill);
    var d = "M" + r1(x + rx) + " " + r1(y) + "H" + r1(x + w - rx) + "A" + rx + " " + rx + " 0 0 1 " + r1(x + w) + " " + r1(y + rx) + "V" + r1(y + h - rx) + "A" + rx + " " + rx + " 0 0 1 " + r1(x + w - rx) + " " + r1(y + h) +
      "H" + r1(x + rx) + "A" + rx + " " + rx + " 0 0 1 " + r1(x) + " " + r1(y + h - rx) + "V" + r1(y + rx) + "A" + rx + " " + rx + " 0 0 1 " + r1(x + rx) + " " + r1(y) + "Z";
    return this.path(d, sw, c, fill);
  };
  Pen.prototype.star = function (cx, cy, r, fill) {
    var p = []; for (var i = 0; i < 10; i++) { var a = -PI / 2 + i * PI / 5, rr = i % 2 ? r * 0.42 : r; p.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); }
    return this.poly(p, 0, "none", true, fill);
  };
  Pen.prototype.svg = function (W, H, wIn, hIn, bg) {
    var groups = [], last = null;
    this.els.forEach(function (e) {
      var k = e[1] + "|" + e[2] + "|" + e[3] + "|" + e[4];
      if (last && last.k === k && e[3] === "none") last.d += e[0]; else { last = { k: k, d: e[0], e: e }; groups.push(last); }
    });
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + wIn + '" height="' + hIn + '" viewBox="0 0 ' + W + " " + H + '">' + (bg ? '<rect width="' + W + '" height="' + H + '" fill="' + bg + '"/>' : "") +
      '<g stroke-linecap="round" stroke-linejoin="round">' + groups.map(function (g) {
        var e = g.e; return '<path d="' + g.d + '" fill="' + e[3] + '"' + (e[4] ? ' fill-rule="evenodd"' : "") + (e[2] !== "none" && e[1] > 0 ? ' stroke="' + e[2] + '" stroke-width="' + e[1] + '"' : ' stroke="none"') + "/>";
      }).join("") + "</g></svg>";
  };

  // ------------------------------------------------------------------ lettering (Hershey stroke font, cap height = size)
  var GL = {};
  Object.keys(FONT).forEach(function (f) {
    GL[f] = {};
    Object.keys(FONT[f]).forEach(function (ch) {
      var g = FONT[f][ch];
      var strokes = g[1] ? g[1].split(";").map(function (s) { var n = s.split(" ").map(Number), p = []; for (var i = 0; i + 1 < n.length; i += 2) p.push([n[i], n[i + 1]]); return p; }) : [];
      GL[f][ch] = { adv: g[0], strokes: strokes };
    });
  });
  function glyph(font, ch) { return GL[font][ch] || GL[font]["?"] || { adv: 400, strokes: [] }; }
  function measure(str, size, o) {
    var s = size / CAP, font = o.font || "sans", t = (o.track || 0) * size, w = 0;
    for (var i = 0; i < str.length; i++) w += (str[i] === "°" ? 330 : glyph(font, str[i]).adv) * s + (i ? t : 0);
    return w;
  }
  // draws str with its baseline at y; anchor start|middle|end; o.max shrinks it to fit; returns the width used
  Pen.prototype.text = function (str, x, y, size, o) {
    o = o || {}; str = clean(str, 120); if (!str) return 0;
    var font = o.font || "sans", w = measure(str, size, o);
    if (o.max && w > o.max) { size *= o.max / w; w = o.max; }
    var s = size / CAP, t = (o.track || 0) * size, cx = o.anchor === "middle" ? x - w / 2 : o.anchor === "end" ? x - w : x, d = "", sw = o.w || Math.max(1, size * 0.085);
    for (var i = 0; i < str.length; i++) {
      if (str[i] === "°") { d += circ(cx + 120 * s, y - 600 * s, 70 * s); cx += 330 * s + t; continue; }
      var g = glyph(font, str[i]);
      g.strokes.forEach(function (p) { d += "M" + p.map(function (q) { return r1(cx + q[0] * s) + " " + r1(y - q[1] * s); }).join("L"); });
      cx += g.adv * s + t;
    }
    this.path(d, sw, o.c || C.ink);
    return w;
  };
  // text around a circle: on top reading clockwise, or (bottom) along the bottom with the letters upright
  Pen.prototype.arcText = function (str, cx, cy, r, size, o) {
    o = o || {}; str = clean(str, 80); if (!str) return;
    var font = o.font || "sans", s = size / CAP, t = (o.track || 0) * size, w = measure(str, size, o), maxA = o.maxAngle || PI * 0.9;
    if (w / r > maxA) { var k = maxA * r / w; size *= k; s = size / CAP; t *= k; w *= k; }
    var bottom = !!o.bottom, rb = bottom ? r + size : r, span = w / rb, a0 = bottom ? PI / 2 + span / 2 : -PI / 2 - span / 2, cur = 0, d = "", sw = o.w || Math.max(1, size * 0.085);
    for (var i = 0; i < str.length; i++) {
      var g = str[i] === "°" ? { adv: 330, strokes: [] } : glyph(font, str[i]), adv = g.adv * s, ac = bottom ? a0 - (cur + adv / 2) / rb : a0 + (cur + adv / 2) / rb;
      var th = bottom ? ac - PI / 2 : ac + PI / 2, ct = Math.cos(th), st = Math.sin(th), gx = cx + rb * Math.cos(ac), gy = cy + rb * Math.sin(ac);
      g.strokes.forEach(function (p) { d += "M" + p.map(function (q) { var lx = q[0] * s - adv / 2, ly = -q[1] * s; return r1(gx + lx * ct - ly * st) + " " + r1(gy + lx * st + ly * ct); }).join("L"); });
      cur += adv + t;
    }
    this.path(d, sw, o.c || C.ink);
  };

  // ------------------------------------------------------------------ the aircraft, in side elevation and front view
  // Each form is laid out in metres (x from the nose, y up from the ground), then fitted into a box. Shapes are filled with
  // the paper's colour (M.f) and drawn back to front, so nearer parts hide what is behind them.
  function Model(pen, ox, gy, s, w, c, f) { this.pen = pen; this.ox = ox; this.gy = gy; this.s = s; this.w = w; this.c = c; this.f = f || "none"; }
  Model.prototype.X = function (x) { return this.ox + x * this.s; };
  Model.prototype.Y = function (y) { return this.gy - y * this.s; };
  Model.prototype.P = function (x, y) { return r1(this.X(x)) + " " + r1(this.Y(y)); };
  Model.prototype.path = function (d, k, fill) { this.pen.path(d, this.w * (k || 1), this.c, fill); return this; };
  Model.prototype.fp = function (d, k) { return this.path(d, k, this.f); };
  Model.prototype.line = function (x1, y1, x2, y2, k) { this.pen.line(this.X(x1), this.Y(y1), this.X(x2), this.Y(y2), this.w * (k || 1), this.c); return this; };
  Model.prototype.poly = function (pts, k, close, fill) { var m = this; return this.path("M" + pts.map(function (p) { return m.P(p[0], p[1]); }).join("L") + (close ? "Z" : ""), k, fill ? this.f : null); };
  Model.prototype.rect = function (x, y, w, h, k, rx, fill) { this.pen.rect(this.X(x), this.Y(y + h), w * this.s, h * this.s, this.w * (k || 1), this.c, fill ? this.f : null, rx ? r1(rx * this.s) : 0); return this; };
  Model.prototype.circle = function (x, y, r, k, fill) { this.pen.circle(this.X(x), this.Y(y), r * this.s, this.w * (k || 1), this.c, fill ? this.f : null); return this; };
  Model.prototype.ell = function (x, y, rx, ry, k, fill) {
    var a = r1(rx * this.s) + " " + r1(ry * this.s) + " 0 1 0 ";
    return this.path("M" + this.P(x - rx, y) + "A" + a + this.P(x + rx, y) + "A" + a + this.P(x - rx, y) + "Z", k, fill ? this.f : null);
  };
  // the fuselage: a rounded or pointed nose, a straight middle and a tail cone whose underside sweeps up
  Model.prototype.fus = function (o) {
    var P = this.P.bind(this), x0 = o.x0 || 0, xe = x0 + o.L, yb = o.yb, d = o.d, n = o.nose, t = o.tail, top = yb + d;
    var tip = yb + d * (o.tip == null ? 0.4 : o.tip), eT = yb + d * (o.endTop == null ? 0.93 : o.endTop), eB = yb + d * (o.endBot == null ? 0.62 : o.endBot), s;
    if (o.pointed) s = "M" + P(x0, tip) + "C" + P(x0 + n * 0.3, tip + (top - tip) * 0.45) + " " + P(x0 + n * 0.62, top) + " " + P(x0 + n, top);
    else s = "M" + P(x0, tip) + "C" + P(x0, tip + (top - tip) * 0.78) + " " + P(x0 + n * 0.32, top) + " " + P(x0 + n, top);
    s += "L" + P(xe - t, top) + "Q" + P(xe - t * 0.3, top) + " " + P(xe, eT) + "L" + P(xe, eB) + "Q" + P(xe - t * 0.55, yb) + " " + P(xe - t, yb) + "L" + P(x0 + n, yb);
    s += o.pointed ? "C" + P(x0 + n * 0.62, yb) + " " + P(x0 + n * 0.3, tip - (tip - yb) * 0.45) + " " + P(x0, tip) : "C" + P(x0 + n * 0.32, yb) + " " + P(x0, tip - (tip - yb) * 0.78) + " " + P(x0, tip);
    return this.fp(s + "Z", o.k || 1.2);
  };
  // an airfoil seen from the side (a wing root, a tailplane): leading edge at x
  Model.prototype.foil = function (x, y, c, t, k) {
    var P = this.P.bind(this);
    return this.fp("M" + P(x, y) + "C" + P(x, y + t * 0.9) + " " + P(x + c * 0.2, y + t) + " " + P(x + c * 0.38, y + t) + "Q" + P(x + c * 0.85, y + t * 0.85) + " " + P(x + c, y + t * 0.12) +
      "L" + P(x + c, y) + "Q" + P(x + c * 0.5, y - t * 0.3) + " " + P(x, y) + "Z", k || 1);
  };
  // a wing (or tailplane) from the side: the panel running out to the tip (sweep sw back, dihedral dh up), then the root
  Model.prototype.wing = function (x, y, c, t, sw, dh, tc, k) {
    if (Math.abs(sw) > 0.05 || Math.abs(dh) > 0.05) this.poly([[x, y + t * 0.5], [x + sw, y + dh + t * 0.3], [x + sw + tc, y + dh + t * 0.15], [x + c, y + t * 0.1]], (k || 1) * 0.9, true, true);
    return this.foil(x, y, c, t, k);
  };
  // a fin: swept quadrilateral, or (round) an elliptical one with a rudder line
  Model.prototype.fin = function (x, y, c, h, sw, tc, round, d1) {
    var P = this.P.bind(this);
    if (round) this.fp("M" + P(x, y) + "C" + P(x + c * 0.2, y + h * 0.85) + " " + P(x + c * 0.5, y + h) + " " + P(x + c * 0.74, y + h) + "Q" + P(x + c, y + h) + " " + P(x + c, y + h * 0.55) + "L" + P(x + c, y) + "Z", 1.1);
    else this.poly([[x, y], [x + sw, y + h], [x + sw + tc, y + h], [x + c, y]], 1.1, true, true);
    if (d1) { var rx = round ? x + c * 0.72 : x + c * 0.72; this.line(rx, y + h * 0.12, round ? rx : x + sw + tc * 0.62, y + h * (round ? 0.94 : 0.97), 0.45); }
    return this;
  };
  // a jet engine nacelle: intake lip at x, centre height cy, length len, diameter D
  Model.prototype.jet = function (x, cy, len, D, d1) {
    var P = this.P.bind(this), r = D / 2;
    this.fp("M" + P(x + r * 0.12, cy + r) + "L" + P(x + len * 0.78, cy + r * 0.88) + "Q" + P(x + len, cy + r * 0.78) + " " + P(x + len, cy + r * 0.38) + "L" + P(x + len, cy - r * 0.38) +
      "Q" + P(x + len, cy - r * 0.78) + " " + P(x + len * 0.78, cy - r * 0.88) + "L" + P(x + r * 0.12, cy - r) + "Z", 1);
    this.ell(x + r * 0.12, cy, r * 0.17, r, 0.9, true);
    this.poly([[x + len, cy + r * 0.38], [x + len + r * 0.5, cy + r * 0.12], [x + len + r * 0.5, cy - r * 0.12], [x + len, cy - r * 0.38]], 0.7, true, true);
    if (d1) this.line(x + len * 0.42, cy + r * 0.88, x + len * 0.42, cy - r * 0.88, 0.4);
    return this;
  };
  // a propeller seen edge on at x: spinner, two blades and (detail) the disc it sweeps
  Model.prototype.prop = function (x, cy, R, d1) {
    var P = this.P.bind(this), sp = Math.max(0.18, R * 0.16);
    if (d1) this.ell(x, cy, R * 0.08, R, 0.3);
    this.ell(x - R * 0.01, cy + R * 0.53, R * 0.05, R * 0.47, 0.8, true); this.ell(x - R * 0.01, cy - R * 0.53, R * 0.05, R * 0.47, 0.8, true);
    this.fp("M" + P(x + sp * 0.4, cy + sp) + "Q" + P(x - sp * 1.6, cy + sp * 0.9) + " " + P(x - sp * 1.7, cy) + "Q" + P(x - sp * 1.6, cy - sp * 0.9) + " " + P(x + sp * 0.4, cy - sp) + "Z", 0.9);
    return this;
  };
  // a piston or turboprop engine nacelle with its propeller: front at x
  Model.prototype.pod = function (x, cy, len, D, R, d1) {
    var P = this.P.bind(this), r = D / 2;
    this.fp("M" + P(x, cy + r * 0.7) + "Q" + P(x, cy + r) + " " + P(x + r * 0.6, cy + r) + "L" + P(x + len * 0.62, cy + r) + "Q" + P(x + len, cy + r * 0.75) + " " + P(x + len, cy + r * 0.12) +
      "L" + P(x + len, cy - r * 0.12) + "Q" + P(x + len, cy - r * 0.75) + " " + P(x + len * 0.62, cy - r) + "L" + P(x + r * 0.6, cy - r) + "Q" + P(x, cy - r) + " " + P(x, cy - r * 0.7) + "Z", 1);
    if (d1) this.line(x + r * 0.75, cy + r * 0.98, x + r * 0.75, cy - r * 0.98, 0.45);
    if (R) this.prop(x - 0.05, cy, R, d1);
    return this;
  };
  // landing gear: a leg from the airframe at top down to a wheel of radius r (two wheels side by side if pair)
  Model.prototype.gear = function (x, top, r, pair) {
    this.line(x, top, x, r, 1.3);
    var xs = pair ? [x - r * 1.05, x + r * 1.05] : [x];
    if (pair) this.line(xs[0], r, xs[1], r, 1.1);
    var m = this; xs.forEach(function (wx) { m.circle(wx, r, r, 1.1, true); m.circle(wx, r, r * 0.42, 0.6); });
    return this;
  };
  // a row of cabin windows (round dots on big prints, a single band on small ones)
  Model.prototype.windows = function (x0, x1, y, r, step, d1) {
    if (x1 <= x0) return this;
    if (!d1) return this.line(x0, y, x1, y, 0.6);
    var d = "", s = this.s; for (var x = x0; x <= x1 + 0.01; x += step) d += circ(this.X(x), this.Y(y), r * s);
    this.pen.path(d, this.w * 0.5, this.c);
    return this;
  };
  Model.prototype.door = function (x, y, w, h) { return this.rect(x, y, w, h, 0.55, w * 0.25); };


  // ---- farm wheels: a rubber tractor tyre with lugs, and an old steel wheel with spokes and cleats
  Model.prototype.tyre = function (x, r, d1, cy) {
    cy = cy == null ? r : cy;
    var m = this, d = "", n = Math.max(12, Math.round(r * 28)), i;
    this.circle(x, cy, r, 1.1, true);
    for (i = 0; i < n; i++) { var a = 2 * PI * i / n; d += "M" + m.P(x + r * 0.8 * Math.cos(a), cy + r * 0.8 * Math.sin(a)) + "L" + m.P(x + r * 0.98 * Math.cos(a + 0.14), cy + r * 0.98 * Math.sin(a + 0.14)); }
    this.path(d, 0.55);
    this.circle(x, cy, r * 0.62, 0.9, true); this.circle(x, cy, r * 0.24, 0.8);
    if (d1) { var b = ""; for (i = 0; i < 8; i++) { var aa = 2 * PI * i / 8; b += "M" + m.P(x + r * 0.42 * Math.cos(aa) - r * 0.03, cy + r * 0.42 * Math.sin(aa)) + "L" + m.P(x + r * 0.42 * Math.cos(aa) + r * 0.03, cy + r * 0.42 * Math.sin(aa)); } this.path(b, 1.4); }
    return this;
  };
  Model.prototype.steel = function (x, r, cleats, cy) {
    cy = cy == null ? r : cy;
    var m = this, d = "", n = Math.max(8, Math.round(r * 14)), i;
    this.circle(x, cy, r, 1.2, true); this.circle(x, cy, r * 0.9, 0.6);
    for (i = 0; i < n; i++) { var a = 2 * PI * i / n + 0.2; d += "M" + m.P(x + r * 0.16 * Math.cos(a), cy + r * 0.16 * Math.sin(a)) + "L" + m.P(x + r * 0.9 * Math.cos(a), cy + r * 0.9 * Math.sin(a)); }
    this.path(d, 0.5); this.circle(x, cy, r * 0.16, 0.8, true);
    if (cleats) { var c = "", k = Math.round(r * 24); for (i = 0; i < k; i++) { var b = 2 * PI * i / k; c += "M" + m.P(x + r * Math.cos(b), cy + r * Math.sin(b)) + "L" + m.P(x + r * 1.07 * Math.cos(b + 0.05), cy + r * 1.07 * Math.sin(b + 0.05)); } this.path(c, 1); }
    return this;
  };
  // a mudguard over a wheel: an arc of radius rr round (x, cy) from angle a0 to a1 (0 = forward, PI/2 = up)
  Model.prototype.fender = function (x, cy, rr, a0, a1, k) {
    var m = this, d = "", n = 16;
    for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; d += (i ? "L" : "M") + m.P(x - rr * Math.cos(a), cy + rr * Math.sin(a)); }
    return this.path(d, k || 1.6);
  };
  Model.prototype.box = function (x0, y0, x1, y1, k) { return this.rect(x0, y0, x1 - x0, y1 - y0, k || 1, 0, true); };
  Model.prototype.grille = function (x0, y0, x1, y1, n, vertical) {
    var d = "", i; for (i = 1; i < n; i++) { if (vertical) { var x = x0 + (x1 - x0) * i / n; d += "M" + this.P(x, y0) + "L" + this.P(x, y1); } else { var y = y0 + (y1 - y0) * i / n; d += "M" + this.P(x0, y) + "L" + this.P(x1, y); } }
    return this.path(d, 0.45);
  };
  Model.prototype.wheelSteer = function (x, y) { this.line(x - 0.24, y - 0.04, x + 0.24, y + 0.04, 1.4); return this; };
  Model.prototype.seat = function (x, y) { this.path("M" + this.P(x - 0.25, y) + "L" + this.P(x + 0.12, y) + "Q" + this.P(x + 0.24, y) + " " + this.P(x + 0.26, y + 0.32), 1.6); this.line(x - 0.05, y, x - 0.05, y - 0.25, 1); return this; };

  function flagsOf(b) { var f = String(b.flags || ""); return { f: f, has: function (ch) { return f.indexOf(ch) >= 0; } }; }

  var FORM = {
    // ---- tractors: u utility, r row-crop (tricycle), c modern with a cab, a four-wheel-drive articulated, v early (steel wheels; p with a canopy), b hot-bulb (Lanz Bulldog)
    tractor: function (b) {
      var F = flagsOf(b);
      if (F.has("a")) return {
        L: 6.1, H: 3.85, draw: function (M, o) {
          var d1 = o.detail > 1;
          M.tyre(4.72, 1.0, false); M.tyre(1.52, 1.0, false);
          M.box(3.3, 0.85, 6.0, 1.9); M.grille(3.5, 1.0, 5.8, 1.75, 6, true); M.box(5.75, 0.55, 6.1, 1.0);
          M.path("M" + M.P(0.05, 1.05) + "L" + M.P(0.05, 1.85) + "Q" + M.P(0.1, 2.08) + " " + M.P(0.4, 2.1) + "L" + M.P(2.85, 2.15) + "L" + M.P(2.9, 1.05) + "Z", 1.1, M.f);
          M.box(-0.05, 1.0, 0.2, 2.0); M.grille(-0.05, 1.05, 0.2, 1.95, 7, false); if (d1) M.grille(0.5, 1.3, 2.6, 1.95, 9, true);
          M.circle(3.15, 1.25, 0.22, 1, true);
          M.box(2.7, 1.95, 4.05, 2.05); M.rect(2.6, 3.5, 1.55, 0.14, 1, 0, true);
          M.poly([[2.75, 2.05], [2.85, 3.5], [3.95, 3.5], [4.0, 2.05]], 1.1, true, true); M.line(3.4, 2.1, 3.42, 3.45, 0.6); if (d1) M.line(2.88, 2.4, 3.92, 2.4, 0.4);
          M.rect(2.55, 2.1, 0.09, 1.7, 1, 0, true);
          M.tyre(1.4, 1.0, d1); M.tyre(4.6, 1.0, d1);
          M.fender(1.4, 1.0, 1.12, 0.15, PI - 0.4); M.fender(4.6, 1.0, 1.12, 0.4, PI - 0.15);
          return {};
        }, front: { T: 2.6, R: 1.0, w: 0.75, r: 1.0, fw: 0.75, hood: 2.1, cab: [1.95, 3.6], stack: 3.8 } };
      if (F.has("v")) { var can = F.has("p"); return {
        L: 3.4, H: can ? 2.75 : 2.15, draw: function (M, o) {
          var d1 = o.detail > 1;
          if (can) { M.line(0.3, 1.6, 0.3, 2.62, 1.1); M.line(3.0, 1.3, 3.0, 2.62, 1.1); M.path("M" + M.P(-0.05, 2.6) + "Q" + M.P(1.6, 2.82) + " " + M.P(3.3, 2.6) + "L" + M.P(3.3, 2.7) + "Q" + M.P(1.6, 2.92) + " " + M.P(-0.05, 2.7) + "Z", 1, M.f); M.box(0.12, 1.85, 0.42, 2.6); }
          M.line(0.25, 0.85, 3.05, 0.85, 1.3); M.line(0.25, 0.7, 3.05, 0.7, 0.8);
          M.box(0.05, 0.7, 0.45, 1.9); M.grille(0.08, 0.75, 0.42, 1.85, 8, false);
          M.box(0.6, 0.85, 1.85, 1.45); [0.75, 1.1, 1.45].forEach(function (x) { M.box(x, 1.45, x + 0.25, 1.62, 0.8); });
          M.rect(0.6, 1.62, 1.25, 0.3, 1, 0.12, true);
          M.circle(2.05, 1.15, 0.3, 1, true); M.circle(2.05, 1.15, 0.06, 0.8);
          M.line(2.65, 1.6, 0.5, 1.1, 0.7); M.wheelSteer(2.65, 1.75); M.line(2.65, 1.75, 2.62, 1.55, 0.9);
          M.seat(3.05, 1.3); M.line(3.0, 1.05, 3.0, 0.85, 0.9);
          M.steel(0.6, 0.45, false); M.steel(2.55, 0.8, true);
          M.fender(2.55, 0.8, 0.9, 0.2, PI - 0.6, 1.3);
          return {};
        }, front: { T: 1.7, R: 0.8, w: 0.3, r: 0.45, fw: 0.15, hood: 1.9, steel: true, canopy: can ? 2.65 : 0, stack: can ? 2.6 : 0 } }; }
      if (F.has("c")) return {
        L: 4.15, H: 3.2, draw: function (M, o) {
          var d1 = o.detail > 1;
          M.box(0.42, 0.5, 2.6, 0.98);
          M.box(0.0, 0.55, 0.36, 0.98); M.grille(0.0, 0.55, 0.36, 0.98, 5, false);
          M.path("M" + M.P(0.3, 0.95) + "L" + M.P(0.3, 1.32) + "Q" + M.P(0.32, 1.5) + " " + M.P(0.56, 1.52) + "L" + M.P(2.35, 1.72) + "L" + M.P(2.4, 0.95) + "Z", 1.1, M.f);
          M.poly([[0.31, 1.0], [0.31, 1.3], [0.55, 1.42], [0.55, 1.0]], 0.7, true); if (d1) M.grille(0.8, 1.05, 2.2, 1.55, 8, true);
          M.rect(2.35, 1.3, 1.2, 0.12, 1, 0, true);
          M.poly([[2.38, 1.42], [2.5, 2.9], [3.55, 2.9], [3.55, 1.42]], 1.1, true, true); M.rect(2.38, 2.88, 1.3, 0.14, 1, 0.05, true);
          M.line(3.05, 1.45, 3.08, 2.88, 0.7); if (d1) { M.line(2.47, 2.55, 3.52, 2.55, 0.4); M.rect(2.6, 1.5, 0.35, 0.9, 0.4, 0.05); }
          M.rect(2.28, 1.72, 0.08, 1.45, 1, 0, true); M.line(2.42, 2.55, 2.12, 2.48, 0.8); M.rect(2.02, 2.33, 0.1, 0.2, 0.7, 0, true);
          M.line(2.45, 1.3, 2.4, 0.75, 0.7); M.line(2.4, 1.1, 2.55, 1.1, 0.5); M.line(2.4, 0.9, 2.55, 0.9, 0.5);
          M.tyre(0.98, 0.66, d1); M.fender(0.98, 0.66, 0.78, 0.35, PI - 0.55, 1.4);
          M.tyre(3.05, 0.97, d1); M.fender(3.05, 0.97, 1.09, 0.1, PI - 0.25, 1.6);
          M.line(3.9, 0.65, 4.15, 0.55, 1.2); M.line(3.9, 0.95, 4.12, 0.95, 1);
          return {};
        }, front: { T: 1.95, R: 0.97, w: 0.55, r: 0.66, fw: 0.4, ft: 1.7, hood: 1.6, cab: [1.42, 2.95], stack: 3.15 } };
      var row = F.has("r"), bull = F.has("b"), R = row ? 0.86 : 0.7, rx = row ? 2.5 : 2.35, ht = row ? 1.58 : 1.4;
      return {
        L: row ? 3.45 : 3.25, H: row ? 2.3 : 2.05, draw: function (M, o) {
          var d1 = o.detail > 1;
          M.box(0.35, 0.45, 1.85, 1.02);
          M.poly([[1.8, 0.45], [2.75, 0.55], [2.85, 1.02], [1.8, 1.05]], 1, true, true);
          if (bull) { M.path("M" + M.P(0.1, 0.7) + "C" + M.P(-0.02, 1.25) + " " + M.P(0.22, ht) + " " + M.P(0.55, ht) + "L" + M.P(1.8, ht) + "L" + M.P(1.85, 0.7) + "Z", 1.1, M.f); M.circle(0.36, 1.02, 0.24, 1, true); M.circle(0.36, 1.02, 0.1, 0.7); }
          else {
            M.path("M" + M.P(0.06, 0.95) + "L" + M.P(0.06, ht - 0.14) + (row ? "C" + M.P(0.06, ht + 0.02) + " " + M.P(0.2, ht) + " " + M.P(0.4, ht) : "Q" + M.P(0.08, ht) + " " + M.P(0.25, ht)) + "L" + M.P(1.8, ht + 0.02) + "L" + M.P(1.86, 0.95) + "Z", 1.1, M.f);
            M.poly([[0.06, 1.0], [0.06, ht - 0.16], [0.18, ht - 0.06], [0.18, 1.0]], 0.7, true); M.grille(0.06, 1.0, 0.18, ht - 0.12, 5, false);
            if (d1) M.grille(0.45, 1.05, 0.85, ht - 0.08, 4, true);
          }
          M.poly([[1.8, 0.98], [1.8, ht + 0.02], [1.98, ht + 0.12], [2.08, 1.02]], 1, true, true);
          if (row) { M.line(0.25, ht + 0.03, 2.0, ht + 0.17, 0.8); M.box(0.12, 0.3, 0.42, 1.0); M.rect(0.98, ht, 0.16, 0.38, 0.9, 0, true); }
          M.rect(0.72, ht, 0.08, row ? 0.62 : 0.55, 1, 0, true); M.rect(0.68, ht + (row ? 0.62 : 0.55), 0.16, 0.05, 0.8, 0, true);
          M.line(1.95, ht + 0.08, 2.08, ht + 0.26, 1); M.wheelSteer(2.1, ht + 0.28);
          M.seat(rx + (row ? 0.45 : 0.35), row ? 1.5 : 1.22); M.line(rx + 0.25, row ? 1.25 : 1.0, rx + 0.4, row ? 1.5 : 1.22, 0.9);
          if (row) M.tyre(0.27, 0.33, d1); else { M.box(0.45, 0.4, 0.62, 0.6, 0.9); M.tyre(0.55, 0.36, d1); }
          M.tyre(rx, R, d1); M.fender(rx, R, R + 0.12, row ? 0.75 : 0.1, PI - (row ? 0.2 : 0.35), 1.5);
          M.line(rx + R * 0.7, 0.55, rx + R + 0.2, 0.42, 1.2); if (!row) M.line(rx + 0.4, 1.02, rx + R + 0.15, 0.85, 1);
          return {};
        }, front: { T: 1.55, R: R, w: 0.36, r: row ? 0.33 : 0.36, fw: row ? 0.14 : 0.18, ft: row ? 0.28 : 1.25, hood: ht, stack: ht + 0.6, seatY: row ? 1.55 : 1.3, steer: ht + 0.28 } };
    },

    // ---- crawler: tracks with idler, sprocket and rollers; a dozer blade on the Caterpillar D series (flag d)
    crawler: function (b) {
      var blade = flagsOf(b).has("d");
      return { L: 3.3, x0: blade ? -0.7 : 0, H: blade ? 2.5 : 2.1, draw: function (M, o) {
        var d1 = o.detail > 1, i;
        M.box(0.3, 0.75, 1.8, 1.45); M.box(0.12, 0.75, 0.35, 1.5); M.grille(0.12, 0.8, 0.35, 1.45, 6, false); if (d1) M.grille(0.5, 0.85, 1.7, 1.35, 7, true);
        M.box(1.8, 0.75, 2.75, 1.35); M.seat(2.3, 1.38); M.line(1.95, 1.35, 1.85, 1.75, 1); M.line(2.05, 1.35, 1.98, 1.72, 1);
        M.rect(0.72, 1.45, 0.08, 0.6, 1, 0, true);
        if (blade) { M.line(1.85, 1.35, 1.9, 2.4, 1.1); M.line(2.8, 1.35, 2.8, 2.4, 1.1); M.rect(1.75, 2.4, 1.15, 0.1, 1, 0, true); }
        M.rect(0.35, 0, 2.45, 0.74, 1.2, 0.37, true);
        M.circle(0.72, 0.37, 0.3, 1, true); M.circle(0.72, 0.37, 0.08, 0.7);
        M.circle(2.42, 0.4, 0.33, 1, true); var t = ""; for (i = 0; i < 12; i++) { var a = 2 * PI * i / 12; t += "M" + M.P(2.42 + 0.26 * Math.cos(a), 0.4 + 0.26 * Math.sin(a)) + "L" + M.P(2.42 + 0.33 * Math.cos(a), 0.4 + 0.33 * Math.sin(a)); } M.path(t, 0.8);
        for (i = 0; i < 4; i++) M.circle(1.15 + i * 0.27, 0.17, 0.11, 0.7, true);
        if (d1) { var g = ""; for (var x = 0.55; x < 2.65; x += 0.14) g += "M" + M.P(x, 0) + "L" + M.P(x, 0.06); M.path(g, 0.6); }
        if (blade) {
          M.line(-0.25, 0.35, 1.2, 0.38, 1.4); M.line(0.15, 1.25, -0.3, 0.82, 1.1);
          M.path("M" + M.P(-0.62, 0.02) + "L" + M.P(-0.62, 1.12) + "Q" + M.P(-0.3, 1.02) + " " + M.P(-0.24, 0.6) + "L" + M.P(-0.3, 0.02) + "Z", 1.2, M.f);
          if (d1) M.grille(-0.6, 0.05, -0.32, 1.05, 4, false);
        }
        return {};
      }, front: { crawler: true, T: 1.6, hood: 1.5, blade: blade, stack: 2.05 } };
    },

    // ---- steam traction engine: boiler, chimney, flywheel, canopy, big spoked wheels
    steam: function () {
      return { L: 3.9, H: 3.35, draw: function (M, o) {
        var d1 = o.detail > 1;
        M.line(0.75, 3.05, 0.75, 2.2, 1); M.line(3.65, 3.05, 3.65, 1.6, 1); M.rect(0.55, 3.02, 3.3, 0.09, 1, 0, true);
        M.circle(2.3, 2.45, 0.58, 1.1); var sp = ""; for (var i = 0; i < 6; i++) { var a = PI * i / 3; sp += "M" + M.P(2.3, 2.45) + "L" + M.P(2.3 + 0.55 * Math.cos(a), 2.45 + 0.55 * Math.sin(a)); } M.path(sp, 0.5);
        M.box(2.75, 0.85, 3.65, 2.15); M.box(3.0, 0.55, 3.75, 1.3);
        M.rect(0.35, 1.05, 2.45, 1.0, 1.2, 0.2, true); if (d1) M.grille(0.7, 1.05, 2.6, 2.05, 4, true);
        M.box(0.22, 0.98, 0.62, 2.12); M.circle(0.42, 1.55, 0.16, 0.8);
        M.box(0.4, 2.12, 0.6, 3.1); M.box(0.33, 3.1, 0.67, 3.22);
        M.box(1.05, 2.05, 1.85, 2.35); M.line(1.85, 2.2, 2.3, 2.45, 1);
        M.steel(0.85, 0.56, false); M.steel(2.95, 0.95, true);
        return {};
      }, front: { steam: true } };
    },

    // ---- combine harvester (flag f: a forage harvester with a spout)
    combine: function (b) {
      var forage = flagsOf(b).has("f");
      return { L: 8.8, H: 4.9, draw: function (M, o) {
        var d1 = o.detail > 1;
        M.box(2.3, 0.95, 8.4, 3.45); if (d1) { M.line(4.0, 1.0, 4.0, 3.4, 0.5); M.line(6.3, 1.0, 6.3, 3.4, 0.5); M.grille(6.5, 2.5, 8.2, 3.3, 6, false); }
        M.poly([[8.4, 1.4], [8.8, 1.15], [8.8, 2.3], [8.4, 2.6]], 1, true, true);
        if (forage) { M.path("M" + M.P(5.6, 3.45) + "L" + M.P(5.6, 4.2) + "Q" + M.P(5.4, 4.85) + " " + M.P(4.4, 4.85) + "L" + M.P(3.6, 4.55) + "L" + M.P(3.7, 4.35) + "L" + M.P(4.4, 4.55) + "Q" + M.P(5.2, 4.6) + " " + M.P(5.3, 4.1) + "L" + M.P(5.3, 3.45) + "Z", 1, M.f); }
        else { M.poly([[3.75, 3.45], [4.05, 4.15], [6.75, 4.15], [7.0, 3.45]], 1.1, true, true); M.path("M" + M.P(7.6, 3.0) + "L" + M.P(7.75, 4.35) + "L" + M.P(3.7, 4.5), 2.4); }
        M.poly([[2.25, 2.7], [2.35, 4.05], [3.75, 4.05], [3.7, 2.7]], 1.1, true, true); M.rect(2.2, 4.03, 1.65, 0.12, 1, 0, true); M.line(3.05, 2.72, 3.08, 4.02, 0.6);
        M.line(2.45, 0.6, 2.55, 2.7, 0.7); M.grille(2.45, 0.7, 2.55, 2.6, 5, false);
        M.poly([[1.15, 0.45], [1.15, 1.35], [2.4, 2.5], [2.6, 1.5]], 1.1, true, true);
        M.box(0.0, 0.25, 1.4, 1.1); if (d1) M.grille(0.05, 0.3, 1.35, 1.05, 3, false);
        M.circle(0.65, 1.45, 0.58, 1, true); var bt = ""; for (var i = 0; i < 6; i++) { var a = PI * i / 3; bt += "M" + M.P(0.65, 1.45) + "L" + M.P(0.65 + 0.55 * Math.cos(a), 1.45 + 0.55 * Math.sin(a)); } M.path(bt, 0.5); M.circle(0.65, 1.45, 0.08, 0.7, true);
        M.tyre(3.35, 0.86, d1); M.tyre(7.45, 0.52, d1);
        return {};
      }, front: { combine: true } };
    },

    // ---- implements, drawn on their own with the hitch to the left
    implement: function (b) {
      var k = flagsOf(b).f || "wagon";
      var draws = {
        baler: [4.3, 2.0, function (M, d1) { M.line(0, 0.6, 1.2, 0.75, 1.4); M.box(1.1, 0.55, 3.7, 1.65); M.poly([[0.75, 0.15], [1.4, 0.15], [1.4, 0.65], [0.85, 0.55]], 1, true, true); if (d1) { var t = ""; for (var x = 0.85; x < 1.4; x += 0.1) t += "M" + M.P(x, 0.15) + "L" + M.P(x - 0.05, 0.05); M.path(t, 0.6); } M.circle(1.5, 1.35, 0.4, 1, true); M.circle(1.5, 1.35, 0.08, 0.7); M.poly([[3.7, 0.9], [4.3, 0.55], [4.3, 0.7], [3.7, 1.1]], 1, true, true); M.box(3.75, 0.95, 4.25, 1.25); M.tyre(2.4, 0.4, d1); if (d1) M.grille(1.95, 0.6, 3.65, 1.6, 6, true); }],
        wagon: [4.6, 2.2, function (M, d1) { M.line(0, 0.75, 0.9, 0.9, 1.4); M.poly([[0.7, 2.1], [4.5, 2.1], [3.7, 0.95], [1.5, 0.95]], 1.2, true, true); M.line(0.7, 1.95, 4.5, 1.95, 0.6); M.box(2.2, 0.75, 3.0, 0.95); M.line(1.1, 0.8, 4.2, 0.8, 1.2); M.tyre(1.4, 0.42, d1); M.tyre(3.8, 0.42, d1); }],
        plough: [4.4, 1.6, function (M, d1) { M.line(0, 0.75, 1.0, 0.9, 1.4); M.line(1.0, 0.95, 4.1, 0.55, 1.6); [1.6, 2.5, 3.4].forEach(function (x) { M.line(x, 0.88 - (x - 1.0) * 0.13, x + 0.05, 0.3, 1.2); M.path("M" + M.P(x - 0.3, 0.02) + "L" + M.P(x + 0.45, 0.02) + "Q" + M.P(x + 0.1, 0.25) + " " + M.P(x + 0.15, 0.6) + "Q" + M.P(x - 0.15, 0.3) + " " + M.P(x - 0.3, 0.02) + "Z", 1, M.f); }); M.tyre(1.25, 0.35, d1); M.steel(4.15, 0.32, false); M.line(4.1, 0.55, 4.15, 0.35, 1); }],
        harrow: [4.4, 1.4, function (M, d1) { M.line(0, 0.75, 1.0, 0.92, 1.4); M.box(0.9, 0.85, 4.2, 1.0); for (var x = 1.2; x < 4.1; x += 0.36) { M.line(x, 0.85, x, 0.55, 0.9); M.ell(x, 0.32, 0.06, 0.3, 0.9, true); } M.tyre(2.55, 0.42, d1); }],
        drill: [4.1, 1.9, function (M, d1) { M.line(0, 0.7, 0.95, 0.85, 1.4); M.box(0.9, 0.8, 3.9, 0.95); M.poly([[1.1, 0.95], [1.3, 1.85], [3.6, 1.85], [3.75, 0.95]], 1.1, true, true); M.line(1.15, 1.75, 3.7, 1.75, 0.6); for (var x = 1.3; x < 3.8; x += 0.32) { M.line(x, 0.8, x + 0.1, 0.15, 0.7); M.circle(x + 0.1, 0.12, 0.12, 0.7, true); } M.tyre(2.4, 0.48, d1); }],
        sprayer: [4.4, 2.6, function (M, d1) { M.line(0, 0.75, 0.9, 0.9, 1.4); M.box(0.8, 0.85, 3.6, 1.0); M.rect(1.0, 1.0, 2.4, 1.15, 1.2, 0.55, true); M.box(2.0, 2.15, 2.4, 2.3); M.line(3.75, 0.7, 3.75, 2.55, 1.2); M.line(3.95, 0.7, 3.95, 2.55, 1.2); var n = ""; for (var y = 0.8; y < 2.5; y += 0.25) n += "M" + M.P(3.75, y) + "L" + M.P(3.95, y + 0.12); M.path(n, 0.6); M.line(3.6, 0.95, 3.75, 1.2, 0.9); M.tyre(2.2, 0.6, d1); }],
        spreader: [4.6, 1.9, function (M, d1) { M.line(0, 0.75, 0.9, 0.9, 1.4); M.poly([[0.8, 1.85], [3.9, 1.85], [3.9, 0.85], [0.95, 0.85]], 1.2, true, true); M.line(0.82, 1.7, 3.9, 1.7, 0.6); [1.1, 1.65].forEach(function (y) { M.circle(4.15, y, 0.25, 1, true); var s = ""; for (var i = 0; i < 8; i++) { var a = PI * i / 4; s += "M" + M.P(4.15 + 0.25 * Math.cos(a), y + 0.25 * Math.sin(a)) + "L" + M.P(4.15 + 0.38 * Math.cos(a), y + 0.38 * Math.sin(a)); } M.path(s, 0.7); }); M.tyre(2.7, 0.55, d1); }]
      }, D = draws[k] || draws.wagon;
      return { L: D[0], H: D[1], draw: function (M, o) { D[2](M, o.detail > 1); return {}; }, front: null };
    },

    // ---- agricultural aircraft: big hopper ahead of a high cockpit, spray boom, tail wheel (flag b: a biplane, An-2 or Ag-Cat)
    duster: function (b) {
      var bi = flagsOf(b).has("b"), L = bi ? 12.4 : 10, d = bi ? 2.1 : 1.45, R = bi ? 1.8 : 1.35, yb = Math.max(1.1, R + 0.3 - d * 0.5), top = yb + d, x0 = 0.45, cy = yb + d * 0.5;
      var wx = L * 0.22, wc = L * (bi ? 0.19 : 0.18), wt = d * 0.16, wy = yb + d * 0.1, uy = top + 0.7;
      return { L: L, H: Math.max(cy + R, top + (bi ? 1.0 : 0.75)), draw: function (M, o) {
        var d1 = o.detail > 1, P = M.P.bind(M);
        M.fin(L * 0.83, yb + d * 0.55, L * 0.16, d * 1.05, d * 0.5, L * 0.07, false, d1);
        M.fus({ L: L - x0, x0: x0, yb: yb, d: d, nose: L * 0.2, tail: L * 0.48, tip: 0.5, endTop: 0.78, endBot: 0.6 });
        if (!bi) { M.fp("M" + P(L * 0.24, top - 0.02) + "L" + P(L * 0.27, top + 0.22) + "L" + P(L * 0.4, top + 0.22) + "L" + P(L * 0.42, top - 0.02) + "Z", 1);
          M.fp("M" + P(L * 0.42, top - 0.03) + "Q" + P(L * 0.44, top + 0.72) + " " + P(L * 0.5, top + 0.72) + "L" + P(L * 0.56, top + 0.66) + "Q" + P(L * 0.62, top + 0.4) + " " + P(L * 0.64, top - 0.03) + "Z", 1);
          M.line(L * 0.42, top + 0.3, L * 0.47, top + 0.9, 0.7); }
        else { M.poly([[x0 + L * 0.12, yb + d * 0.62], [x0 + L * 0.18, top - 0.05], [x0 + L * 0.26, top - 0.05], [x0 + L * 0.26, yb + d * 0.62]], 0.8, true); M.windows(L * 0.36, L * 0.52, yb + d * 0.62, 0.14, 0.42, d1); }
        M.wing(L * 0.84, yb + d * 0.58, L * 0.1, d * 0.1, 0, d * 0.08, L * 0.07, 0.9);
        M.gear(L * 0.94, yb + d * 0.6, 0.18, false);
        M.wing(wx, wy, wc, wt, L * 0.01, d * 0.2, wc * 0.6, 1.1);
        M.line(wx + wc * 0.55, wy - 0.18, wx + wc * 1.05, wy - 0.18, 1.2); if (d1) { var nz = ""; for (var x = wx + wc * 0.6; x < wx + wc * 1.05; x += wc * 0.12) nz += "M" + P(x, wy - 0.18) + "L" + P(x, wy - 0.3); M.path(nz, 0.6); }
        M.gear(wx + wc * 0.1, wy, bi ? 0.5 : 0.4, false);
        if (bi) { M.line(wx + wc * 0.2, wy + wt, wx + wc * 0.12, uy, 1); M.line(wx + wc * 0.8, wy + wt, wx + wc * 0.72, uy, 1); M.wing(wx - wc * 0.1, uy, wc, wt, 0, 0.1, wc, 1.1); }
        M.prop(x0 + 0.02, cy, R, d1);
        return {};
      }, front: { duster: true, span: bi ? 18 : 15.5, d: d, cy: cy, R: R, wy: wy, uy: bi ? uy : 0, yb: yb, top: top } };
    }
  };

  // ---- the animals: outlines drawn in their own units (x right, y down, the ground at y = h), back to front
  // parts: [path, mode] with mode f (filled with the paper, outlined), s (a line), k (a thick line), i (filled with the ink), w (a fine line, big prints only)
  function dot(x, y, r) { return "M" + (x - r) + " " + y + " C" + (x - r) + " " + (y - r * 1.3) + " " + (x + r) + " " + (y - r * 1.3) + " " + (x + r) + " " + y + " C" + (x + r) + " " + (y + r * 1.3) + " " + (x - r) + " " + (y + r * 1.3) + " " + (x - r) + " " + y + " Z"; }
  function cloud(cx, cy, rx, ry, n) {
    var d = "", i, p = []; for (i = 0; i < n; i++) { var a = 2 * PI * i / n; p.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
    for (i = 0; i < n; i++) { var q = p[(i + 1) % n], m = 2 * PI * (i + 0.5) / n; d += (i ? "" : "M" + r1(p[0][0]) + " " + r1(p[0][1])) + " Q" + r1(cx + rx * 1.16 * Math.cos(m)) + " " + r1(cy + ry * 1.2 * Math.sin(m)) + " " + r1(q[0]) + " " + r1(q[1]); }
    return d + " Z";
  }
  function hooves(xs, y, w) { return xs.map(function (x) { return ["M" + x + " " + (y - 3) + " L" + (x + w) + " " + (y - 3) + " L" + (x + w) + " " + y + " L" + x + " " + y + " Z", "i"]; }); }
  function animalShape(form, F) {
    if (form === "cow" || form === "buffalo") {
      var p = [["M66 84 L76 84 L75 118 L76 126 L67 126 L67 118 Z", "f"], ["M134 82 C144 86 148 96 144 106 L142 118 L143 126 L134 126 L134 118 L132 104 Z", "f"],
        [form === "buffalo" ? "M171 44 C176 60 176 84 174 100" : "M171 44 C178 60 178 88 175 106", "s"], ["M171 104 C170 112 174 118 178 120 C180 114 180 108 176 103 Z", "i"],
        ["M52 40 C80 30 130 32 158 36 C172 38 176 52 172 70 C170 82 164 90 150 92 L70 92 C55 92 46 86 44 72 C42 58 44 46 52 40 Z", "f"]];
      if (F.has("u")) p.push(["M90 40 C100 35 113 40 110 52 C104 60 92 56 90 48 Z", "i"], ["M128 58 C140 52 153 60 148 72 C140 79 129 72 130 64 Z", "i"], ["M118 90 C120 101 136 101 138 90 Z", "f"], ["M122 99 L122 104 M129 100 L129 105 M135 99 L135 104", "s"]);
      p.push(["M142 80 C154 84 158 96 152 106 L150 118 L152 126 L141 126 L141 118 L140 106 C136 98 134 90 136 84 Z", "f"], ["M54 82 L66 82 L65 118 L66 126 L56 126 L56 118 L54 100 Z", "f"]);
      p = p.concat(hooves([56, 67, 134, 141], 126, 10));
      if (form === "buffalo") p.push(["M30 42 C22 34 32 24 50 24 C62 24 68 32 63 36 C57 31 46 31 39 35 C35 37 33 41 32 44 Z", "f"]);
      else if (F.has("h")) p.push(["M27 41 C20 30 30 16 50 14 C42 21 35 30 31 41 Z", "f"]);
      else if (!F.has("p")) p.push(["M27 41 C26 34 30 29 35 28", "k"]);
      p.push(["M58 44 C48 37 34 37 25 42 C18 47 12 58 8 68 C5 74 8 81 16 81 C22 81 26 77 32 73 C37 71 41 76 45 84 C49 88 54 86 56 80 Z", "f"],
        ["M30 45 C36 37 44 38 42 46 C38 49 33 48 30 45 Z", "f"], [dot(20, 53, 1.8), "i"], [dot(10, 74, 1.4), "i"], ["M8 70 C12 72 14 76 13 80", "w"]);
      return { w: 182, h: 126, parts: p, x0: 4, y0: 12 };
    }
    if (form === "horse" || form === "donkey") {
      var don = form === "donkey", h = [["M74 90 L84 90 L83 120 L84 140 L86 146 L77 146 L77 140 L76 120 Z", "f"], ["M134 86 C144 90 148 102 143 114 L143 140 L145 146 L136 146 L136 140 L135 118 C133 108 130 98 130 92 Z", "f"]];
      h.push(don ? ["M162 60 C170 76 172 100 170 118", "s"] : ["M162 58 C178 66 182 98 176 126 C170 118 168 98 164 80 Z", "f"]);
      if (don) h.push(["M168 116 C166 124 170 130 174 128 C175 122 173 117 170 115 Z", "i"]);
      h.push(["M62 56 C86 48 124 50 146 52 C162 54 168 66 164 80 C160 92 148 96 136 94 L80 94 C66 94 58 86 58 74 C58 64 58 58 62 56 Z", "f"],
        ["M142 84 C154 88 158 100 152 114 L152 140 L154 146 L145 146 L145 140 L144 118 C142 108 138 96 138 92 Z", "f"], ["M66 88 L78 88 L76 120 L77 140 L79 146 L70 146 L70 140 L68 120 Z", "f"]);
      h = h.concat(hooves([70, 77, 136, 145], 146, 9));
      if (F.has("d")) h.push(["M69 136 L66 145 M72 137 L71 145 M144 136 L141 145 M147 137 L146 145", "w"]);
      h.push(["M66 60 C60 46 54 32 46 24 C42 19 36 16 31 18 L" + (don ? "35 0" : "29 11") + " L26 18 C20 23 12 35 8 43 C5 48 8 53 14 53 C20 53 26 47 32 43 C40 48 50 62 58 76 Z", "f"],
        [don ? "M36 18 C44 20 52 30 60 46" : "M33 17 C44 18 54 30 64 52", "k"], ["M40 20 L44 27 M46 24 L50 31 M52 30 L55 37 M57 38 L60 45", "w"], [dot(24, 28, 1.8), "i"], [dot(11, 47, 1.3), "i"]);
      return { w: 180, h: 146, parts: h, x0: 4, y0: 0 };
    }
    if (form === "sheep") {
      var face = F.has("k") ? "i" : "f";
      return { w: 172, h: 120, x0: 12, y0: 18, parts: [["M66 80 L72 80 L72 118 L66 118 Z", "f"], ["M136 80 L142 80 L142 118 L136 118 Z", "f"], ["M156 48 C166 52 166 62 160 66", "s"],
        [cloud(100, 55, 60, 30, 16), "f"], ["M58 80 L64 80 L64 118 L58 118 Z", "f"], ["M128 80 L134 80 L134 118 L128 118 Z", "f"]].concat(hooves([58, 66, 128, 136], 118, 6)).concat([
        ["M48 44 C40 38 26 40 20 50 C15 58 17 67 24 69 C32 71 40 64 46 58 Z", face], ["M38 46 L52 40 L48 50 Z", face], [cloud(46, 44, 9, 7, 7), "f"], face === "f" ? [dot(30, 53, 1.7), "i"] : ["M28 53 L32 53", "s"]]) };
    }
    if (form === "goat") return { w: 170, h: 126, x0: 20, y0: 6, parts: [["M70 82 L77 82 L76 120 L77 126 L70 126 Z", "f"], ["M132 80 C140 84 142 94 139 104 L138 120 L139 126 L132 126 L132 118 L130 102 Z", "f"],
      ["M150 46 L160 34 L156 48 Z", "f"], ["M58 46 C85 40 125 42 150 44 C162 46 164 60 160 72 C156 82 146 84 136 84 L76 84 C64 84 56 78 56 66 C56 56 54 50 58 46 Z", "f"],
      ["M138 78 C148 82 150 94 146 104 L145 120 L146 126 L138 126 L138 118 L136 102 Z", "f"], ["M60 80 L68 80 L67 120 L68 126 L61 126 L61 118 Z", "f"]].concat(hooves([61, 70, 132, 138], 126, 7)).concat([
      ["M40 25 C42 12 54 8 62 16", "k"], ["M62 50 C58 40 50 30 42 25 C35 22 28 28 23 38 C21 44 23 49 29 49 C35 49 41 46 47 48 C53 53 57 60 60 66 Z", "f"],
      ["M27 48 L28 62 L34 50 Z", "f"], ["M44 31 L58 36 L46 37 Z", "f"], [dot(31, 35, 1.7), "i"], [dot(24, 43, 1.2), "i"]]) };
    if (form === "pig") return { w: 176, h: 108, x0: 8, y0: 20, parts: [["M70 82 L80 82 L80 106 L70 106 Z", "f"], ["M142 82 L152 82 L152 106 L142 106 Z", "f"],
      ["M164 46 C174 40 180 50 173 53 C167 55 170 44 179 44", "s"], ["M48 40 C80 20 140 22 160 40 C174 54 172 76 158 86 C140 96 80 96 60 88 C44 80 38 56 48 40 Z", "f"],
      ["M60 84 L71 84 L71 108 L60 108 Z", "f"], ["M132 84 L143 84 L143 108 L132 108 Z", "f"]].concat(hooves([60, 70, 132, 142], 108, 10)).concat([
      ["M50 44 C40 42 26 49 17 56 L13 56 L13 71 L19 71 C29 73 41 77 53 80 Z", "f"], ["M11 56 C8 56 8 71 11 71 C14 71 14 56 11 56 Z", "f"], ["M44 42 L54 26 L62 44 Z", "f"],
      [dot(34, 53, 1.7), "i"], ["M70 90 C100 96 130 95 150 88", "w"]]) };
    if (form === "chicken" || form === "turkey") {
      var tk = form === "turkey", c = [["M78 116 L76 142 M76 142 L66 146 M76 142 L80 148 M76 142 L86 146 M94 118 L96 142 M96 142 L86 146 M96 142 L100 148 M96 142 L106 146", "s"]];
      c.push(tk ? ["M112 82 C96 40 124 6 160 14 C164 48 152 80 128 98 Z", "f"] : ["M120 74 C124 46 140 28 156 30 C152 46 148 64 136 84 Z", "f"]);
      c.push(tk ? ["M120 80 C118 54 132 30 152 22 M126 86 C130 64 142 46 158 38 M118 70 C110 50 118 28 136 16", "w"] : ["M126 70 C132 54 142 42 152 36 M130 76 C138 62 146 52 154 46", "w"]);
      c.push(["M54 52 C36 66 38 100 60 114 C80 126 110 122 124 104 C134 92 136 78 132 66 C120 74 100 76 84 70 C76 62 68 52 54 52 Z", "f"],
        ["M70 80 C84 70 110 76 116 92 C100 102 80 98 70 80 Z", "f"], ["M80 84 C92 82 102 86 108 92 M78 90 C90 90 100 94 106 98", "w"],
        ["M44 48 C40 58 46 66 56 68 L68 58 C62 52 58 46 54 44 Z", "f"], ["M36 40 C36 30 44 26 52 28 C60 30 62 40 58 46 C54 52 42 52 36 46 Z", "f"]);
      if (tk) c.push(["M38 34 Q30 44 33 54", "k"], ["M38 46 Q32 62 42 62 Q46 54 42 46 Z", "f"]);
      else c.push(["M40 30 Q42 18 46 26 Q50 14 54 26 Q58 18 60 32 Z", "f"], ["M38 46 Q34 58 42 56 Q44 50 42 46 Z", "f"]);
      c.push(["M37 36 L26 40 L37 44 Z", "f"], [dot(46, 36, 1.7), "i"]);
      return { w: 150, h: 148, x0: 22, y0: tk ? 6 : 14, parts: c };
    }
    if (form === "duck" || form === "goose") {
      var g = form === "goose", oy = g ? 20 : 0, sh = function (d) { return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, function (m, a, b2) { return a + " " + (+b2 + oy); }); };
      var q = [[sh("M82 96 L80 114 M96 96 L98 114"), "s"], [sh("M80 112 L70 120 L90 120 Z"), "f"], [sh("M98 112 L88 120 L108 120 Z"), "f"],
        [sh("M42 64 C52 52 108 50 138 58 L154 50 L150 66 C146 84 120 96 82 96 C58 96 42 84 42 64 Z"), "f"], [sh("M70 66 C90 58 120 60 138 66 C120 78 92 80 70 66 Z"), "f"]];
      if (g) q.push(["M36 22 C36 46 42 70 52 86 L64 80 C54 66 48 44 48 22 Z", "f"], ["M30 14 C30 4 38 0 46 2 C54 4 56 14 52 20 C48 26 36 26 30 20 Z", "f"], ["M31 12 C20 12 12 16 14 20 C22 22 28 20 32 19 Z", "f"], [dot(42, 10, 1.6), "i"]);
      else q.push(["M38 40 C38 52 42 60 50 66 L62 60 C54 54 50 46 50 38 Z", "f"], ["M30 32 C30 22 38 18 46 20 C54 22 56 32 52 38 C48 44 36 44 30 38 Z", "f"], ["M31 30 C22 30 14 33 16 37 C22 40 28 38 32 37 Z", "f"], [dot(42, 28, 1.6), "i"]);
      return { w: 146, h: 120 + oy, x0: 10, y0: g ? 0 : 16, parts: q };
    }
    if (form === "rabbit") return { w: 130, h: 110, x0: 8, y0: 4, parts: [["M44 46 C44 18 56 6 60 12 C62 22 54 40 50 48 Z", "f"],
      ["M40 72 C40 48 70 38 100 46 C124 52 132 78 124 98 C118 108 100 110 80 110 L50 110 C40 104 38 90 40 72 Z", "f"], ["M96 96 C110 92 122 100 120 110 L84 110 C84 102 88 98 96 96 Z", "f"],
      ["M126 80 C136 76 140 88 132 92 C126 94 122 86 126 80 Z", "f"], ["M46 92 L44 110 L56 110 L56 92 Z", "f"],
      ["M24 60 C22 46 34 40 46 44 C56 48 58 62 52 70 C46 76 30 76 24 68 Z", "f"], ["M38 46 C32 20 40 8 46 14 C50 24 46 40 44 48 Z", "f"],
      [dot(36, 56, 1.7), "i"], [dot(24, 62, 1.3), "i"], ["M24 64 L12 62 M24 66 L12 68", "w"]] };
    return null;
  }
  function drawAnimal(pen, b, box, o) {
    var S = animalShape(b.form, flagsOf(b)), s = Math.min(box.w / (S.w * 1.08), box.h / (S.h * 1.06)), gy = box.y + (box.h + S.h * s) / 2, ox = box.x + (box.w - S.w * s) / 2 - (S.x0 || 0) * s, oy = gy - (S.h + (S.y0 || 0)) * s;
    var tf = function (d) { return d.replace(/(-?[\d.]+)[ ,]+(-?[\d.]+)/g, function (m, a, c) { return r1(ox + (+a) * s) + " " + r1(oy + (+c + (S.y0 || 0)) * s); }); };
    pen.line(box.x, gy, box.x + box.w, gy, o.w * 1.2, o.c);
    if (o.detail > 1) { var gr = "", step = box.w / 9; for (var x = box.x + step * 0.5; x < box.x + box.w; x += step) gr += "M" + r1(x) + " " + r1(gy) + "l" + r1(-0.012 * box.w) + " " + r1(-0.025 * box.w) + "M" + r1(x + 0.008 * box.w) + " " + r1(gy) + "l" + r1(0.006 * box.w) + " " + r1(-0.03 * box.w); pen.path(gr, o.w * 0.6, o.c); }
    S.parts.forEach(function (p) {
      var d = tf(p[0]), m = p[1];
      if (m === "f") pen.path(d, o.w, o.c, o.fill || "none"); else if (m === "i") pen.path(d, 0, "none", o.c); else if (m === "k") pen.path(d, o.w * 2.2, o.c); else if (m === "s") pen.path(d, o.w, o.c); else if (o.detail > 1) pen.path(d, o.w * 0.5, o.c);
    });
    return { from: ox + (S.x0 || 0) * s, to: ox + (S.x0 || 0) * s + S.w * s, top: gy - S.h * s, bottom: gy + 4, s: s };
  }

  function layout(b) { var f = FORM[b.form] || FORM.tractor; return f(b); }
  // the ground: a field edge across the whole box, with furrows on big prints
  function field(pen, x0, x1, gy, s, w, c, detail) {
    pen.line(x0, gy, x1, gy, w * 1.3, c);
    if (detail > 1) { var d = "", step = 0.55 * s; for (var x = x0 + step * 0.4; x < x1 - step * 0.3; x += step) d += "M" + r1(x) + " " + r1(gy + 0.12 * s) + "l" + r1(0.22 * s) + " " + r1(0.14 * s); pen.path(d, w * 0.6, c); }
  }
  // draws the subject (a machine or an animal) fitted into box; returns where it went
  function drawSubject(pen, b, box, o) {
    if (CUR) return drawTrace(pen, CUR, box, o);
    if (ANIMALS[b.form]) return drawAnimal(pen, b, box, o);
    var G = layout(b), x0 = G.x0 || 0, W = G.L - x0, below = 0.05 * W + 0.15, s = Math.min(box.w / (W * 1.08), box.h / (G.H + below));
    var gy = box.y + (box.h - (G.H + below) * s) / 2 + G.H * s, ox = box.x + (box.w - W * s) / 2 - x0 * s;
    field(pen, box.x, box.x + box.w, gy, s, o.w, o.c, o.detail);
    G.draw(new Model(pen, ox, gy, s, o.w, o.c, o.fill), o);
    return { from: ox + x0 * s, to: ox + G.L * s, top: gy - G.H * s, bottom: gy + below * s, s: s };
  }

  // ---- the front view (head-on), for the blueprint style; false when there is none (animals, implements)
  function frontView(pen, b, box, o) {
    if (CUR) return false;
    if (ANIMALS[b.form] || b.form === "implement") return false;
    var G = layout(b), F = G.front, sides = [-1, 1];
    if (!F) return false;
    var span = F.duster ? F.span : F.combine ? 7.4 : F.steam ? 2.6 : F.crawler ? (F.blade ? 3.0 : 2.2) : F.T + F.w + 0.3, Ht = G.H;
    var s = Math.min(box.w / (span * 1.08), box.h / (Ht * 1.08)), gy = box.y + (box.h + Ht * s) / 2, M = new Model(pen, box.x + box.w / 2, gy, s, o.w, o.c, o.fill);
    pen.line(box.x, gy, box.x + box.w, gy, o.w * 1.1, o.c);
    var tyreF = function (x, r, w) { M.rect(x - w / 2, 0, w, 2 * r, 1.1, Math.min(w, r) * 0.3, true); if (o.detail > 1) M.grille(x - w / 2, 0.1, x + w / 2, 2 * r - 0.1, Math.max(4, Math.round(r * 9)), false); };
    if (F.duster) {
      M.line(0, F.top, 0, F.top + 1.1, 1.2);
      M.poly([[-F.span / 2, F.wy + 0.5], [F.span / 2, F.wy + 0.5], [F.span / 2, F.wy + 0.3], [-F.span / 2, F.wy + 0.3]], 1, true, true);
      if (F.uy) { M.poly([[-F.span / 2, F.uy + 0.1], [F.span / 2, F.uy + 0.1], [F.span / 2, F.uy - 0.08], [-F.span / 2, F.uy - 0.08]], 1, true, true); sides.forEach(function (sd) { M.line(sd * F.span * 0.3, F.wy + 0.5, sd * F.span * 0.3, F.uy - 0.08, 0.9); }); }
      M.line(-F.span * 0.4, F.wy + 0.2, F.span * 0.4, F.wy + 0.2, 0.8);
      M.ell(0, F.cy, F.d * 0.45, F.d * 0.5, 1.2, true); M.circle(0, F.cy, F.R, 0.35); M.line(-F.R * 0.95, F.cy + F.R * 0.25, F.R * 0.95, F.cy - F.R * 0.25, 1); M.circle(0, F.cy, 0.22, 0.8, true);
      sides.forEach(function (sd) { M.line(sd * 0.3, F.wy, sd * 1.4, 0.4, 1.1); M.rect(sd * 1.4 - 0.12, 0, 0.24, 0.8, 1, 0.08, true); });
      return true;
    }
    if (F.combine) {
      sides.forEach(function (sd) { tyreF(sd * 1.45, 0.86, 0.65); });
      M.box(-1.5, 0.95, 1.5, 3.45); M.poly([[-1.6, 3.45], [-1.4, 4.15], [1.4, 4.15], [1.6, 3.45]], 1, true, true);
      M.box(-0.95, 2.7, 0.95, 4.05); M.rect(-1.05, 4.03, 2.1, 0.12, 1, 0, true); M.box(-0.8, 2.85, 0.8, 3.9, 0.6);
      M.box(-0.5, 0.45, 0.5, 2.4); M.rect(-3.7, 0.25, 7.4, 0.85, 1.1, 0.1, true); if (o.detail > 1) M.grille(-3.65, 0.3, 3.65, 1.05, 3, false);
      M.rect(-3.6, 1.15, 7.2, 0.6, 1, 0.3, true); sides.forEach(function (sd) { M.line(sd * 3.5, 1.1, sd * 3.6, 1.45, 1); });
      return true;
    }
    if (F.steam) {
      sides.forEach(function (sd) { tyreF(sd * 1.05, 0.95, 0.45); tyreF(sd * 0.7, 0.56, 0.22); });
      M.line(-1.3, 3.06, 1.3, 3.06, 1.6); sides.forEach(function (sd) { M.line(sd * 1.1, 3.05, sd * 1.1, 1.9, 1); });
      M.circle(0, 1.55, 0.52, 1.2, true); M.circle(0, 1.55, 0.36, 0.7); M.box(-0.1, 2.05, 0.1, 3.1); M.box(-0.17, 3.1, 0.17, 3.22);
      return true;
    }
    if (F.crawler) {
      sides.forEach(function (sd) { M.rect(sd * 0.8 - 0.23, 0, 0.46, 0.74, 1.1, 0.1, true); if (o.detail > 1) M.grille(sd * 0.8 - 0.23, 0.05, sd * 0.8 + 0.23, 0.7, 5, false); });
      M.box(-0.42, 0.74, 0.42, F.hood); M.grille(-0.36, 0.8, 0.36, F.hood - 0.06, 6, true); M.rect(0.18, F.hood, 0.08, 0.6, 1, 0, true);
      if (F.blade) { sides.forEach(function (sd) { M.line(sd * 0.9, 2.4, sd * 0.9, 1.35, 1); }); M.rect(-1.0, 2.4, 2.0, 0.1, 1, 0, true); M.rect(-1.5, 0.02, 3.0, 1.1, 1.2, 0.05, true); if (o.detail > 1) M.grille(-1.45, 0.05, 1.45, 1.05, 4, false); }
      return true;
    }
    // wheel tractors: rear tyres either side, the hood and grille between, the front tyres in front of it
    sides.forEach(function (sd) { tyreF(sd * F.T / 2, F.R, F.w); });
    sides.forEach(function (sd) { M.rect(sd * F.T / 2 - F.w / 2 - 0.05, 2 * F.R + 0.02, F.w + 0.1, 0.08, 1, 0, true); });
    if (F.cab) { M.rect(-0.95, F.cab[1], 1.9, 0.14, 1, 0, true); M.poly([[-0.85, F.cab[0]], [-0.82, F.cab[1]], [0.82, F.cab[1]], [0.85, F.cab[0]]], 1.1, true, true); M.box(-0.7, F.cab[0] + 0.25, 0.7, F.cab[1] - 0.15, 0.6); }
    else { if (F.seatY) M.box(-0.25, F.seatY, 0.25, F.seatY + 0.35, 0.9); if (F.steer) M.line(-0.25, F.steer, 0.25, F.steer, 1.4); }
    if (F.canopy) { M.line(-1.1, F.canopy, 1.1, F.canopy, 1.6); sides.forEach(function (sd) { M.line(sd * 0.95, F.canopy, sd * 0.95, 1.5, 1); }); }
    if (F.stack) M.rect(0.2, F.hood, 0.08, F.stack - F.hood, 1, 0, true);
    M.box(-0.36, 0.45, 0.36, F.hood); M.grille(-0.3, 0.52, 0.3, F.hood - 0.06, 7, false);
    var ft = F.ft || F.T * 0.8; sides.forEach(function (sd) { tyreF(sd * ft / 2, F.r, F.fw); });
    if (F.steel) sides.forEach(function (sd) { M.line(sd * ft / 2, F.r, 0, F.r, 1); });
    return true;
  }

  // ------------------------------------------------------------------ words about the subject
  function isAnimal(b) { return !!ANIMALS[b.form]; }
  function kind(b) { return b.kind || LABEL[b.form] || "Farm"; }
  function placeText(b) {
    if (isAnimal(b)) return (b.country ? "FROM " + b.country : (b.maker || "")).toUpperCase();
    return [b.maker, b.country].filter(Boolean).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(", ").toUpperCase();
  }
  function builtBy(b) { return isAnimal(b) ? "" : b.maker && placeText(b).indexOf(b.maker.toUpperCase()) < 0 ? "BUILT BY " + b.maker.toUpperCase() : ""; }
  function drawingNo(b) { return "OF-" + (hash(b.key || b.name) % 1679616).toString(36).toUpperCase().padStart(4, "0"); }
  function hero(b) { return b.year ? String(b.year) : isAnimal(b) ? (LABEL[b.form] || "").toUpperCase() : (b.maker || "").toUpperCase(); }
  function dimLabel(b) { return isAnimal(b) ? "SIDE VIEW, NOT TO SCALE" : "SIDE ELEVATION, NOT TO SCALE"; }
  function cells(b) {
    if (isAnimal(b)) return [["SPECIES", (LABEL[b.form] || b.maker || "-").toUpperCase()], ["ORIGIN", (b.country || "-").toUpperCase()], ["SHEET", drawingNo(b)]];
    return [["TYPE", kind(b).toUpperCase()], ["INTRODUCED", b.year ? String(b.year) : "-"], ["MAKER", (b.maker || "-").toUpperCase()]];
  }
  function wrap(str, max) {
    var words = String(str).split(" "), lines = [""];
    words.forEach(function (wd) { var l = lines[lines.length - 1]; if (l && (l + " " + wd).length > max) lines.push(wd); else lines[lines.length - 1] = l ? l + " " + wd : wd; });
    return lines.slice(0, 3);
  }
  function dimension(pen, x0, x1, y, size, c, w, label) {
    if (CUR) return;
    pen.line(x0, y, x1, y, w * 0.6, c);
    pen.line(x0, y - size * 0.6, x0, y + size * 0.6, w * 0.6, c); pen.line(x1, y - size * 0.6, x1, y + size * 0.6, w * 0.6, c);
    pen.line(x0 - size * 0.3, y + size * 0.3, x0 + size * 0.3, y - size * 0.3, w * 0.8, c); pen.line(x1 - size * 0.3, y + size * 0.3, x1 + size * 0.3, y - size * 0.3, w * 0.8, c);
    if (label) pen.text(label, (x0 + x1) / 2, y - size * 0.55, size, { anchor: "middle", track: 0.15, c: c, max: (x1 - x0) * 0.8 });
  }
  function corners(pen, x, y, w, h, k, c, sw) {
    [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(function (q) { pen.poly([[q[0] + q[2] * k, q[1]], [q[0], q[1]], [q[0], q[1] + q[3] * k]], sw, c); });
  }
  function specColumn(pen, b, x, y0, step, size, L, A, maxW) {
    cells(b).filter(function (c) { return c[1] && c[1] !== "-"; }).forEach(function (cell, i) {
      pen.text(cell[0], x, y0 + i * step, size * 0.36, { track: 0.3, c: L });
      pen.text(cell[1], x, y0 + i * step + size * 1.4, size, { track: 0.06, c: A, max: maxW, w: size * 0.095 });
    });
  }
  // the stamp that takes the front view's place where there is none (animals and implements)
  function stamp(pen, b, box, c, w) {
    var cx = box.x + box.w / 2, cy = box.y + box.h / 2, R = Math.min(box.w, box.h) * 0.44;
    pen.circle(cx, cy, R, w * 1.2, c); pen.circle(cx, cy, R * 0.8, w * 0.6, c);
    pen.arcText((isAnimal(b) ? (b.maker || LABEL[b.form]) : kind(b)).toUpperCase(), cx, cy, R * 0.86, R * 0.11, { track: 0.15, c: c, maxAngle: PI * 0.75, w: w * 0.9 });
    pen.arcText("ONLY FARMS", cx, cy, R * 0.84, R * 0.1, { bottom: true, track: 0.3, c: c, maxAngle: PI * 0.5, w: w * 0.9 });
    pen.star(cx - R * 0.35, cy, R * 0.09, c); pen.star(cx, cy, R * 0.13, c); pen.star(cx + R * 0.35, cy, R * 0.09, c);
  }

  // ------------------------------------------------------------------ the badge (an emblem used by the badge style)
  function badge(pen, cx, cy, R, b, o) {
    var ink = o.ink, knock = o.knock, accent = o.accent, inner = R * 0.78;
    if (o.disc) pen.circle(cx, cy, R, 0, "none", o.disc);
    pen.ring(cx, cy, R, inner, ink);
    pen.circle(cx, cy, R * 0.955, R * 0.008, knock); pen.circle(cx, cy, inner * 1.035, R * 0.006, knock);
    pen.arcText(clean(b.name).toUpperCase(), cx, cy, R * 0.835, R * 0.092, { track: 0.12, c: knock, maxAngle: PI * 0.8, w: R * 0.0095 });
    pen.arcText(isAnimal(b) && b.country ? b.country.toUpperCase() : "ONLY FARMS", cx, cy, R * 0.846, R * 0.07, { bottom: true, track: 0.22, c: knock, maxAngle: PI * 0.55, w: R * 0.01 });
    pen.star(cx - R * 0.89, cy + R * 0.01, R * 0.05, knock); pen.star(cx + R * 0.89, cy + R * 0.01, R * 0.05, knock);
    var hn = b.year ? String(b.year) : "";   // the year on top, the maker and country below: each said once
    if (hn) { pen.text(hn, cx, cy - inner * 0.42, inner * 0.15, { anchor: "middle", track: 0.08, c: accent, max: inner * 1.0, w: R * 0.013 });
      pen.line(cx - inner * 0.3, cy - inner * 0.32, cx + inner * 0.3, cy - inner * 0.32, R * 0.006, accent); }
    drawSubject(pen, b, { x: cx - inner * 0.8, y: cy - inner * 0.25, w: inner * 1.6, h: inner * 0.82 }, { c: ink, w: R * 0.0075, detail: 1, fill: o.disc || knock });
    var pt = placeText(b); if (pt.length > 28) pt = [b.country, b.maker].map(function (v) { return (v || "").toUpperCase(); }).filter(function (v) { return v && v.length <= 28; })[0] || "";   // long names would shrink too small to read
    if (pt) { pen.text(pt, cx, cy + inner * 0.7, R * 0.05, { anchor: "middle", track: 0.18, c: ink, max: inner * 1.0, w: R * 0.0045 });
      pen.line(cx - inner * 0.35, cy + inner * 0.79, cx + inner * 0.35, cy + inner * 0.79, R * 0.006, accent); }
  }


  // ------------------------------------------------------------------ photo line art (tools/store/photo_trace.py)
  // Each design is traced from a real photograph of the very thing it shows. TRACES[key] = { w, h, sil, ink, by, lic }:
  // SVG paths in a w x h box; sil is filled with the paper colour, ink with the ink colour. CUR is the trace of the
  // design being drawn (set by design()); while it is set every drawing of the subject is the traced photo.
  var TRACES = {}, CUR = null;
  function drawTrace(pen, tr, box, o) {
    var s = Math.min(box.w / tr.w, box.h / tr.h), w = tr.w * s, h = tr.h * s, ox = box.x + (box.w - w) / 2, oy = box.y + (box.h - h) / 2;
    var tf = function (d) { return d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, function (m, a, c) { return r1(ox + a * s) + " " + r1(oy + c * s); }); };
    pen.path(tf(tr.sil), 0, "none", o.fill || "none", true);
    pen.path(tf(tr.ink), 0, "none", o.c, true);
    return { from: ox, to: ox + w, top: oy, bottom: oy + h, rail: oy + h, ground: oy + h, water: oy + h, s: s };
  }
  // the photo's credit, printed small along the bottom of every design drawn from it
  function credit(pen, kind_, W, H, darkBg) {
    if (!CUR) return;
    var t = "LINE ART FROM A PHOTO BY " + clean(CUR.by, 60).toUpperCase() + "  /  " + clean(CUR.lic, 30).toUpperCase() + "  /  WIKIMEDIA COMMONS";
    var y = { poster: H - 135, shirt: H - 30, mug: H - 22, magnet: H - 28, wide: H - 40, cover: H - 40 }[kind_] || H - 30, size = { poster: 34, shirt: 22, mug: 18, magnet: 20 }[kind_] || 26;
    pen.text(t, kind_ === "mug" ? W * 0.78 : W / 2, y, size, { anchor: "middle", track: 0.12, c: darkBg ? "#D8D2C4" : "#5E574C", max: kind_ === "mug" ? W * 0.4 : W * 0.86 });
  }
  // a round stamp in place of a view the photo can't give (the blueprint's front or end view)
  function photoStamp(pen, top, box, c, w) {
    var cx = box.x + box.w / 2, cy = box.y + box.h / 2, R = Math.min(box.w, box.h) * 0.44;
    pen.circle(cx, cy, R, w * 1.2, c); pen.circle(cx, cy, R * 0.8, w * 0.6, c);
    pen.arcText(String(top).toUpperCase(), cx, cy, R * 0.86, R * 0.11, { track: 0.15, c: c, maxAngle: PI * 0.75, w: w * 0.9 });
    pen.arcText("DRAWN FROM A PHOTO", cx, cy, R * 0.84, R * 0.09, { bottom: true, track: 0.2, c: c, maxAngle: PI * 0.6, w: w * 0.9 });
    pen.text("ONLY FARMS", cx, cy + R * 0.1, R * 0.26, { anchor: "middle", track: 0.1, c: c, max: R * 1.4, w: w * 1.4 });
  }

  // ------------------------------------------------------------------ the designs
  function logoFile(kind_, dark) { return kind_ === "mug" ? "mug-" + (dark ? "light" : "dark") : kind_ === "shirt" ? "shirt-" + (dark ? "light" : "dark") : "square-dark"; }
  function design(spec) {
    CUR = TRACES[(spec.b || {}).key] || null;
    var b = spec.b || {}, kind_ = SIZE[spec.kind] ? spec.kind : "shirt", style = spec.style === "line" || spec.style === "badge" ? spec.style : "blueprint";
    b = { key: b.key || "", name: clean(b.name, 60) || "The farm", form: FORM[b.form] || ANIMALS[b.form] || b.form === "logo" ? b.form : "tractor", year: (b.year | 0) > 1700 && (b.year | 0) < 2100 ? b.year | 0 : 0,
      flags: /^[a-z0-9]{0,12}$/.test(b.flags || "") ? b.flags || "" : "", maker: clean(b.maker, 48), country: clean(b.country, 40), kind: clean(b.kind, 40) };
    var S = SIZE[kind_], W = S[0], H = S[1], pen = new Pen(), bg = null;
    var dark = kind_ === "shirt" ? lum(spec.bg) < 0.5 : !!spec.dark;
    if (b.form === "logo") {
      var lk = kind_ === "magnet" ? "square" : kind_, src = (LOGOS || {})[logoFile(lk, dark)] || "";
      return { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="' + S[2] + '" height="' + S[3] + '" viewBox="0 0 ' + W + " " + H + '">' + (src ? '<image href="' + src + '" width="' + W + '" height="' + H + '"/>' : "") + "</svg>", w: W, h: H };
    }
    var shirtBg = /^#[0-9a-f]{6}$/i.test(spec.bg || "") ? spec.bg : (dark ? "#0c0c0c" : "#ffffff"), surface = kind_ === "shirt" ? shirtBg : dark ? "#141414" : "#FFFFFF";
    var ink = dark ? C.cream : C.ink, accent = dark ? C.amber : C.rust, name = b.name.toUpperCase(), label = kind(b).toUpperCase(), animal = isAnimal(b);
    var sheet = animal ? "BREED STUDY" : "GENERAL ARRANGEMENT", fvLabel = animal ? "THE BREED" : b.form === "implement" ? "THE IMPLEMENT" : "FRONT VIEW";
    var specs = [b.year ? "INTRODUCED " + b.year : "", label].filter(Boolean).join("  /  ");
    var T = function (box, c, w, detail, fill) { return drawSubject(pen, b, box, { c: c, w: w, detail: detail, fill: fill }); };
    var FV = function (box, c, w, fill) { if (!frontView(pen, b, box, { c: c, w: w, fill: fill })) stamp(pen, b, box, c, w); };

    if (kind_ === "wide" || kind_ === "cover") {
      var cover = kind_ === "cover", yr = spec.year || 2027;
      if (style === "blueprint") {
        bg = C.navy;
        var wg = ""; for (var wx = 90; wx < W; wx += 90) wg += "M" + wx + " 90V" + (H - 90); for (var wy = 90; wy < H; wy += 90) wg += "M90 " + wy + "H" + (W - 90);
        pen.path(wg, 2, C.navyGrid); pen.rect(80, 80, W - 160, H - 160, 9, C.paleBlue); pen.rect(115, 115, W - 230, H - 230, 3, C.paleBlue);
        if (cover) {
          pen.text(String(yr), W / 2, 640, 400, { anchor: "middle", track: 0.08, c: "#FFFFFF", w: 32 });
          pen.text("A FARM YEAR", W / 2, 820, 100, { anchor: "middle", track: 0.3, c: C.paleBlue, max: 2700 });
          T({ x: 300, y: 960, w: 2640, h: 1000 }, C.paleBlue, 8, 2, C.navy);
          pen.text(name, W / 2, 2200, 90, { anchor: "middle", track: 0.15, c: "#FFFFFF", max: 2600, w: 9 });
          pen.text("ONLY FARMS  /  TWELVE MONTHS ON THE FARM", W / 2, 2330, 46, { anchor: "middle", track: 0.25, c: C.paleBlue, max: 2600 });
        } else {
          pen.text(sheet, 220, 290, 56, { track: 0.3, c: C.paleBlue });
          pen.text(drawingNo(b), W - 220, 290, 56, { anchor: "end", track: 0.2, c: C.paleBlue });
          FV({ x: 240, y: 380, w: 760, h: 800 }, C.paleBlue, 7, C.navy);
          pen.text(CUR ? "" : fvLabel, 620, 1250, 42, { anchor: "middle", track: 0.3, c: C.paleBlue });
          cells(b).filter(function (c) { return c[1] && c[1] !== "-"; }).forEach(function (cell, i) { var cx = 1140 + i * 640; pen.text(cell[0], cx, 640, 46, { track: 0.3, c: C.paleBlue }); pen.text(cell[1], cx, 820, 100, { track: 0.06, c: "#FFFFFF", max: 590, w: 11 }); });
          pen.line(1140, 960, 3000, 960, 4, C.paleBlue);
          var gw = T({ x: 240, y: 1320, w: 2760, h: 560 }, C.paleBlue, 8, 3, C.navy);
          corners(pen, 200, 1290, 2840, gw.bottom - 1290 + 40, 70, C.paleBlue, 4);
          dimension(pen, gw.from, gw.to, gw.bottom + 110, 50, C.paleBlue, 7, dimLabel(b));
          pen.text(name, W / 2, 2170, 150, { anchor: "middle", track: 0.1, c: "#FFFFFF", max: 2800, w: 15 });
          pen.text(placeText(b), W / 2, 2290, 56, { anchor: "middle", track: 0.25, c: C.paleBlue, max: 2700 });
          pen.text(specs, W / 2, 2385, 44, { anchor: "middle", track: 0.2, c: C.paleBlue, max: 2700 });
        }
      } else if (style === "line") {
        bg = C.cream;
        if (cover) {
          pen.text(String(yr), W / 2, 540, 360, { anchor: "middle", track: 0.12, c: C.ink, font: "serif", w: 20 });
          pen.line(W / 2 - 200, 625, W / 2 + 200, 625, 8, C.rust);
          pen.text("A FARM YEAR", W / 2, 790, 90, { anchor: "middle", track: 0.35, c: C.ink, font: "serif", max: 2700 });
          T({ x: 300, y: 930, w: 2640, h: 1050 }, C.ink, 6, 2, C.cream);
          pen.text(name, W / 2, 2230, 80, { anchor: "middle", track: 0.2, c: C.ink, font: "serif", max: 2600 });
          pen.text("ONLY FARMS", W / 2, 2370, 40, { anchor: "middle", track: 0.5, c: "#9A9282" });
        } else {
          T({ x: 220, y: 520, w: 2800, h: 1220 }, C.ink, 6, 2, C.cream);
          pen.text(name, W / 2, 2000, 140, { anchor: "middle", track: 0.18, c: C.ink, font: "serif", max: 2800, w: 10 });
          pen.line(W / 2 - 180, 2090, W / 2 + 180, 2090, 7, C.rust);
          pen.text(placeText(b), W / 2, 2220, 62, { anchor: "middle", track: 0.3, c: C.ink, font: "serif", max: 2700 });
          pen.text(specs, W / 2, 2340, 46, { anchor: "middle", track: 0.25, c: "#5E574C", max: 2700 });
        }
      } else {
        bg = C.green;
        badge(pen, 900, H / 2, 860, b, { ink: C.cream, knock: C.green, accent: C.amber });
        if (cover) {
          pen.text(String(yr), 2420, 1150, 400, { anchor: "middle", track: 0.06, c: C.cream, w: 32, max: 1300 });
          pen.text("A FARM", 2420, 1400, 110, { anchor: "middle", track: 0.3, c: C.amber, max: 1300 });
          pen.text("YEAR", 2420, 1560, 110, { anchor: "middle", track: 0.3, c: C.amber, max: 1300 });
          pen.text("ONLY FARMS", 2420, 1800, 46, { anchor: "middle", track: 0.5, c: C.cream });
        } else {
          var wl = wrap(name, 14), wy0 = 1160 - (wl.length - 1) * 95;
          wl.forEach(function (ln, i) { pen.text(ln, 2420, wy0 + i * 190, 150, { anchor: "middle", track: 0.08, c: C.cream, max: 1300, w: 15 }); });
          pen.text(label, 2420, wy0 + wl.length * 190 + 20, 60, { anchor: "middle", track: 0.3, c: C.amber, max: 1300 });
          pen.text(builtBy(b), 2420, wy0 + wl.length * 190 + 140, 42, { anchor: "middle", track: 0.22, c: C.cream, max: 1300 });
          pen.star(2420 - 260, wy0 + wl.length * 190 + 260, 26, C.amber); pen.star(2420, wy0 + wl.length * 190 + 260, 26, C.amber); pen.star(2420 + 260, wy0 + wl.length * 190 + 260, 26, C.amber);
        }
      }
      credit(pen, kind_, W, H, bg ? lum(bg) < 0.5 : dark); return { svg: pen.svg(W, H, S[2], S[3], bg), w: W, h: H };
    }

    if (style === "blueprint") {
      var paper = !dark && kind_ !== "shirt";
      var L = paper ? C.paleBlue : ink, A = paper ? "#FFFFFF" : accent, PF = paper ? C.navy : surface;
      if (kind_ === "poster") {
        bg = C.navy;
        var g = ""; for (var gx = 120; gx < W; gx += 120) g += "M" + gx + " 120V" + (H - 120); for (var gy = 120; gy < H; gy += 120) g += "M120 " + gy + "H" + (W - 120);
        pen.path(g, 2, C.navyGrid);
        pen.rect(110, 110, W - 220, H - 220, 10, L); pen.rect(150, 150, W - 300, H - 300, 3, L);
        pen.text(sheet, 300, 470, 64, { track: 0.3, c: L });
        pen.text(drawingNo(b), W - 300, 470, 64, { anchor: "end", track: 0.2, c: L });
        FV({ x: 280, y: 620, w: 1150, h: 1200 }, L, 10, C.navy);
        pen.text(CUR ? "" : fvLabel, 855, 1950, 50, { anchor: "middle", track: 0.3, c: L });
        specColumn(pen, b, 1580, 760, 420, 150, L, A, 1700);
        var gb = T({ x: 300, y: 2100, w: 3000, h: 680 }, L, 10, 3, C.navy);
        corners(pen, 260, 2060, 3080, gb.bottom - 2060 + 50, 90, L, 5);
        dimension(pen, gb.from, gb.to, gb.bottom + 180, 70, L, 9, dimLabel(b));
        pen.text(name, W / 2, 3350, 230, { anchor: "middle", track: 0.12, c: A, max: 3000, w: 22 });
        pen.text(placeText(b), W / 2, 3540, 86, { anchor: "middle", track: 0.25, c: L, max: 2800 });
        pen.line(300, 3700, 3300, 3700, 5, L);
        pen.text(builtBy(b), W / 2, 3880, 70, { anchor: "middle", track: 0.25, c: L, max: 2900 });
        pen.text(specs, W / 2, 4030, 60, { anchor: "middle", track: 0.2, c: L, max: 2900 });
        pen.line(300, 4180, 3300, 4180, 5, L);
        pen.text("ONLY FARMS  /  ONLYFARMS.TENSHISYSTEMS.COM", 300, 4430, 50, { track: 0.15, c: L, max: 1700 });
        pen.text("DRAWN FROM PUBLIC DATA  /  SHEET 1 OF 1", W - 300, 4430, 44, { anchor: "end", track: 0.2, c: L, max: 1300 });
      } else if (kind_ === "shirt") {
        pen.text(sheet, 100, 440, 42, { track: 0.3, c: L, max: 1000 });
        pen.text(drawingNo(b), 1700, 440, 46, { anchor: "end", track: 0.25, c: L });
        FV({ x: 90, y: 500, w: 640, h: 640 }, L, 6, PF);
        specColumn(pen, b, 800, 585, 190, 72, L, A, 860);
        var gs = T({ x: 110, y: 1170, w: 1580, h: 520 }, L, 6, 2, PF);
        corners(pen, 80, 1140, 1640, gs.bottom - 1140 + 30, 55, L, 4);
        dimension(pen, gs.from, gs.to, gs.bottom + 110, 42, L, 6, dimLabel(b));
        pen.text(name, 900, 1900, 150, { anchor: "middle", track: 0.1, c: A, max: 1640, w: 15 });
        pen.text(placeText(b), 900, 2020, 56, { anchor: "middle", track: 0.25, c: L, max: 1600 });
        pen.text(specs, 900, 2130, 46, { anchor: "middle", track: 0.2, c: L, max: 1600 });
        pen.text(builtBy(b), 900, 2230, 40, { anchor: "middle", track: 0.2, c: L, max: 1600 });
      } else if (kind_ === "mug") {
        if (paper) { bg = C.navy; var mg = ""; for (var mx = 75; mx < W; mx += 75) mg += "M" + mx + " 0V" + H; for (var my = 75; my < H; my += 75) mg += "M0 " + my + "H" + W; pen.path(mg, 1.5, C.navyGrid); }
        pen.text(sheet, 120, 200, 36, { track: 0.3, c: L });
        var gm = T({ x: 120, y: 250, w: 1300, h: 500 }, L, 5, 2, PF);
        corners(pen, 90, 230, 1360, gm.bottom - 230 + 30, 45, L, 3);
        dimension(pen, gm.from, gm.to, gm.bottom + 100, 36, L, 5, dimLabel(b));
        var lines = wrap(name, 16), ly = 420 - (lines.length - 1) * 75;
        lines.forEach(function (ln, i) { pen.text(ln, 2100, ly + i * 150, 110, { anchor: "middle", track: 0.08, c: A, max: 920, w: 11 }); });
        pen.text(placeText(b), 2100, ly + lines.length * 150 + 10, 46, { anchor: "middle", track: 0.25, c: L, max: 900 });
        pen.text(specs, 2100, ly + lines.length * 150 + 100, 40, { anchor: "middle", track: 0.18, c: L, max: 900 });
        pen.text(drawingNo(b) + "  /  ONLY FARMS", 2100, 990, 32, { anchor: "middle", track: 0.25, c: L, max: 900 });
      } else {
        pen.rect(30, 30, W - 60, H - 60, 0, "none", C.navy, 150);
        var mg2 = ""; for (var m2 = 120; m2 < W - 60; m2 += 100) mg2 += "M" + m2 + " 80V" + (H - 80) + "M80 " + m2 + "H" + (W - 80); pen.path(mg2, 2, C.navyGrid);
        pen.rect(80, 80, W - 160, H - 160, 6, C.paleBlue, "none", 110);
        pen.text(sheet, 200, 280, 40, { track: 0.3, c: C.paleBlue });
        var hn = hero(b); if (hn) pen.text(hn, 900, 500, 120, { anchor: "middle", track: 0.08, c: "#FFFFFF", max: 1300, w: 12 });
        T({ x: 170, y: 580, w: 1460, h: 620 }, C.paleBlue, 8, 2, C.navy);
        pen.text(name, 900, 1370, 125, { anchor: "middle", track: 0.08, c: "#FFFFFF", max: 1440, w: 13 });
        pen.text(placeText(b), 900, 1490, 52, { anchor: "middle", track: 0.25, c: C.paleBlue, max: 1400 });
        pen.text(specs, 900, 1590, 42, { anchor: "middle", track: 0.2, c: C.paleBlue, max: 1400 });
      }
    } else if (style === "line") {
      if (kind_ === "poster") {
        bg = C.cream;
        T({ x: 300, y: 1200, w: 3000, h: 1450 }, C.ink, 7, 2, C.cream);
        pen.text(name, W / 2, 3250, 200, { anchor: "middle", track: 0.18, c: C.ink, font: "serif", max: 3000, w: 14 });
        pen.line(W / 2 - 220, 3380, W / 2 + 220, 3380, 8, C.rust);
        pen.text(placeText(b), W / 2, 3560, 80, { anchor: "middle", track: 0.3, c: C.ink, font: "serif", max: 2800 });
        pen.text(specs, W / 2, 3720, 56, { anchor: "middle", track: 0.25, c: "#5E574C", max: 2800 });
        if (builtBy(b)) pen.text(builtBy(b), W / 2, 3880, 50, { anchor: "middle", track: 0.3, c: "#5E574C", max: 2800 });
        pen.text("ONLY FARMS", W / 2, 4500, 40, { anchor: "middle", track: 0.5, c: "#9A9282" });
      } else if (kind_ === "shirt") {
        T({ x: 120, y: 820, w: 1560, h: 720 }, ink, 6, 2, shirtBg);
        pen.text(name, 900, 1760, 120, { anchor: "middle", track: 0.18, c: ink, font: "serif", max: 1600, w: 9 });
        pen.line(800, 1840, 1000, 1840, 6, accent);
        pen.text(placeText(b), 900, 1960, 52, { anchor: "middle", track: 0.3, c: ink, font: "serif", max: 1600 });
        pen.text(specs, 900, 2070, 42, { anchor: "middle", track: 0.25, c: ink, max: 1600 });
      } else if (kind_ === "mug") {
        T({ x: 110, y: 200, w: 1330, h: 680 }, ink, 5, 2, surface);
        var ml = wrap(name, 18), my2 = 470 - (ml.length - 1) * 65;
        ml.forEach(function (ln, i) { pen.text(ln, 2100, my2 + i * 130, 95, { anchor: "middle", track: 0.16, c: ink, font: "serif", max: 900, w: 7 }); });
        pen.line(2000, my2 + ml.length * 130 - 50, 2200, my2 + ml.length * 130 - 50, 5, accent);
        pen.text(placeText(b), 2100, my2 + ml.length * 130 + 50, 44, { anchor: "middle", track: 0.28, c: ink, font: "serif", max: 900 });
        pen.text(specs, 2100, my2 + ml.length * 130 + 140, 34, { anchor: "middle", track: 0.25, c: ink, max: 900 });
      } else {
        pen.circle(900, 900, 860, 0, "none", "#FFFFFF");
        pen.circle(900, 900, 820, 6, C.ink);
        T({ x: 230, y: 470, w: 1340, h: 680 }, C.ink, 7, 2, "#FFFFFF");
        pen.text(name, 900, 1300, 100, { anchor: "middle", track: 0.15, c: C.ink, font: "serif", max: 1150, w: 8 });
        pen.line(820, 1360, 980, 1360, 6, C.rust);
        pen.text(placeText(b), 900, 1450, 46, { anchor: "middle", track: 0.25, c: C.ink, font: "serif", max: 1050 });
        if (b.year) pen.text("SINCE " + b.year, 900, 1540, 42, { anchor: "middle", track: 0.3, c: "#5E574C", max: 1000 });
      }
    } else {
      if (kind_ === "poster") {
        bg = C.green;
        badge(pen, W / 2, 2100, 1350, b, { ink: C.cream, knock: C.green, accent: C.amber });
        pen.text(builtBy(b), W / 2, 3820, 66, { anchor: "middle", track: 0.25, c: C.cream, max: 3000 });
        pen.text(label, W / 2, 3990, 70, { anchor: "middle", track: 0.35, c: C.amber, max: 3000 });
        pen.text("ONLY FARMS", W / 2, 4520, 44, { anchor: "middle", track: 0.5, c: C.cream });
      } else if (kind_ === "shirt") {
        badge(pen, 900, 1000, 820, b, { ink: ink, knock: shirtBg, accent: accent });
        pen.text(builtBy(b), 900, 2000, 44, { anchor: "middle", track: 0.25, c: ink, max: 1600 });
        pen.text(label, 900, 2110, 52, { anchor: "middle", track: 0.3, c: accent, max: 1600 });
      } else if (kind_ === "mug") {
        badge(pen, 700, 525, 470, b, { ink: ink, knock: dark ? "#141414" : "#FFFFFF", accent: accent });
        var bl = wrap(name, 16), by = 430 - (bl.length - 1) * 70;
        bl.forEach(function (ln, i) { pen.text(ln, 1950, by + i * 140, 100, { anchor: "middle", track: 0.1, c: ink, max: 950, w: 10 }); });
        pen.text(label, 1950, by + bl.length * 140 + 10, 46, { anchor: "middle", track: 0.3, c: accent, max: 950 });
        pen.text(builtBy(b), 1950, by + bl.length * 140 + 100, 34, { anchor: "middle", track: 0.22, c: ink, max: 950 });
        pen.star(1950 - 330, 860, 22, accent); pen.star(1950, 860, 22, accent); pen.star(1950 + 330, 860, 22, accent);
      } else {
        badge(pen, 900, 900, 870, b, { ink: C.green, knock: C.cream, accent: C.rust, disc: C.cream });
      }
    }
    credit(pen, kind_, W, H, bg ? lum(bg) < 0.5 : dark); return { svg: pen.svg(W, H, S[2], S[3], bg), w: W, h: H };
  }

  // a catalogue row [key, name, form, year, flags, maker or species, country or origin, page, kind, group] as a design's subject
  function fromRow(c) { return { key: c[0], name: c[1], form: c[2], year: c[3], flags: c[4], maker: c[5], country: c[6], page: c[7], kind: c[8], group: c[9] }; }

  return { traces: TRACES, design: design, FORMS: Object.keys(FORM).concat(Object.keys(ANIMALS)), STYLES: ["blueprint", "line", "badge"], label: function (f) { return LABEL[f] || "Farm"; }, kind: kind, SIZE: SIZE, lum: lum, clean: clean, fromRow: fromRow, logoFile: logoFile };
}

export const ART = makeArt({"sans":{" ":[378,""],"!":[315,"315 662 315 220;315 63 284 32 315 0 346 32 315 63"],"\"":[504,"220 662 220 441;472 662 472 441"],"#":[662,"441 788 220 -220;630 788 410 -220;220 378 662 378;189 189 630 189"],"$":[630,"346 788 346 -126;472 788 472 -126;630 567 567 630 472 662 346 662 252 630 189 567 189 504 220 441 252 410 315 378 504 315 567 284 598 252 630 189 630 94 567 32 472 0 346 0 252 32 189 94"],"%":[756,"756 662 189 0;346 662 410 598 410 536 378 472 315 441 252 441 189 504 189 567 220 630 284 662 346 662 410 630 504 598 598 598 693 630 756 662;630 220 567 189 536 126 536 63 598 0 662 0 724 32 756 94 756 158 693 220 630 220"],"&":[819,"819 378 819 410 788 441 756 441 724 410 693 346 630 189 567 94 504 32 441 0 315 0 252 32 220 63 189 126 189 189 220 252 252 284 472 410 504 441 536 504 536 567 504 630 441 662 378 630 346 567 346 504 378 410 441 315 598 94 662 32 724 0 788 0 819 32 819 63"],"'":[315,"252 598 220 630 252 662 284 630 284 567 252 504 220 472"],"(":[441,"441 788 378 724 315 630 252 504 220 346 220 220 252 63 315 -63 378 -158 441 -220"],")":[441,"189 788 252 724 315 630 378 504 410 346 410 220 378 63 315 -63 252 -158 189 -220"],"*":[504,"346 472 346 94;189 378 504 189;504 378 189 189"],"+":[819,"504 567 504 0;220 284 788 284"],",":[252,"252 126 220 94 189 126 220 158 252 126 252 63 189 0"],"-":[819,"220 284 788 284"],".":[252,"220 158 189 126 220 94 252 126 220 158"],"/":[693,"724 788 158 -220"],"0":[630,"378 662 284 630 220 536 189 378 189 284 220 126 284 32 378 0 441 0 536 32 598 126 630 284 630 378 598 536 536 630 441 662 378 662"],"1":[630,"284 536 346 567 441 662 441 0"],"2":[630,"220 504 220 536 252 598 284 630 346 662 472 662 536 630 567 598 598 536 598 472 567 410 504 315 189 0 630 0"],"3":[630,"252 662 598 662 410 410 504 410 567 378 598 346 630 252 630 189 598 94 536 32 441 0 346 0 252 32 220 63 189 126"],"4":[630,"504 662 189 220 662 220;504 662 504 0"],"5":[630,"567 662 252 662 220 378 252 410 346 441 441 441 536 410 598 346 630 252 630 189 598 94 536 32 441 0 346 0 252 32 220 63 189 126"],"6":[630,"598 567 567 630 472 662 410 662 315 630 252 536 220 378 220 220 252 94 315 32 410 0 441 0 536 32 598 94 630 189 630 220 598 315 536 378 441 410 410 410 315 378 252 315 220 220"],"7":[630,"630 662 315 0;189 662 630 662"],"8":[630,"346 662 252 630 220 567 220 504 252 441 315 410 441 378 536 346 598 284 630 220 630 126 598 63 567 32 472 0 346 0 252 32 220 63 189 126 189 220 220 284 284 346 378 378 504 410 567 441 598 504 598 567 567 630 472 662 346 662"],"9":[630,"598 441 567 346 504 284 410 252 378 252 284 284 220 346 189 441 189 472 220 567 284 630 378 662 410 662 504 630 567 567 598 441 598 284 567 126 504 32 410 0 346 0 252 32 220 94"],":":[252,"220 378 189 346 220 315 252 346 220 378;220 158 189 126 220 94 252 126 220 158"],";":[252,"220 378 189 346 220 315 252 346 220 378;252 126 220 94 189 126 220 158 252 126 252 63 189 0"],"<":[756,"724 567 220 284 724 0"],"=":[819,"220 378 788 378;220 189 788 189"],">":[756,"220 567 724 284 220 0"],"?":[567,"189 504 189 536 220 598 252 630 315 662 441 662 504 630 536 598 567 536 567 472 536 410 504 378 378 315 378 220;378 63 346 32 378 0 410 32 378 63"],"@":[850,"662 410 630 472 567 504 472 504 410 472 378 441 346 346 346 252 378 189 441 158 536 158 598 189 630 252;472 504 410 441 378 346 378 252 410 189 441 158;662 504 630 252 630 189 693 158 756 158 819 220 850 315 850 378 819 472 788 536 724 598 662 630 567 662 472 662 378 630 315 598 252 536 220 472 189 378 189 284 220 189 252 126 315 63 378 32 472 0 567 0 662 32 724 63 756 94;693 504 662 252 662 189 693 158"],"A":[567,"378 662 126 0;378 662 630 0;220 220 536 220"],"B":[662,"220 662 220 0;220 662 504 662 598 630 630 598 662 536 662 472 630 410 598 378 504 346;220 346 504 346 598 315 630 284 662 220 662 126 630 63 598 32 504 0 220 0"],"C":[662,"662 504 630 567 567 630 504 662 378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158"],"D":[662,"220 662 220 0;220 662 441 662 536 630 598 567 630 504 662 410 662 252 630 158 598 94 536 32 441 0 220 0"],"E":[598,"220 662 220 0;220 662 630 662;220 346 472 346;220 0 630 0"],"F":[567,"220 662 220 0;220 662 630 662;220 346 472 346"],"G":[662,"662 504 630 567 567 630 504 662 378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 662 252;504 252 662 252"],"H":[693,"220 662 220 0;662 662 662 0;220 346 662 346"],"I":[252,"220 662 220 0"],"J":[504,"472 662 472 158 441 63 410 32 346 0 284 0 220 32 189 63 158 158 158 220"],"K":[662,"220 662 220 0;662 662 220 220;378 378 662 0"],"L":[536,"220 662 220 0;220 0 598 0"],"M":[756,"220 662 220 0;220 662 472 0;724 662 472 0;724 662 724 0"],"N":[693,"220 662 220 0;220 662 662 0;662 662 662 0"],"O":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662"],"P":[662,"220 662 220 0;220 662 504 662 598 630 630 598 662 536 662 441 630 378 598 346 504 315 220 315"],"Q":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;472 126 662 -63"],"R":[662,"220 662 220 0;220 662 504 662 598 630 630 598 662 536 662 472 630 410 598 378 504 346 220 346;441 346 662 0"],"S":[630,"630 567 567 630 472 662 346 662 252 630 189 567 189 504 220 441 252 410 315 378 504 315 567 284 598 252 630 189 630 94 567 32 472 0 346 0 252 32 189 94"],"T":[504,"346 662 346 0;126 662 567 662"],"U":[693,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662"],"V":[567,"126 662 378 0;630 662 378 0"],"W":[756,"158 662 315 0;472 662 315 0;472 662 630 0;788 662 630 0"],"X":[630,"189 662 630 0;630 662 189 0"],"Y":[567,"126 662 378 346 378 0;630 662 378 346"],"Z":[630,"630 662 189 0;189 662 630 662;189 0 630 0"],"[":[441,"220 788 220 -220;252 788 252 -220;220 788 441 788;220 -220 441 -220"],"\\":[441,"94 662 536 -94"],"]":[441,"378 788 378 -220;410 788 410 -220;189 788 410 788;189 -220 410 -220"],"^":[504,"346 724 94 284;346 724 598 284"],"_":[567,"94 -220 662 -220"],"`":[252,"252 504 189 441 189 378 220 346 252 378 220 410 189 378"],"a":[598,"567 441 567 0;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94"],"b":[598,"220 662 220 0;220 346 284 410 346 441 441 441 504 410 567 346 598 252 598 189 567 94 504 32 441 0 346 0 284 32 220 94"],"c":[567,"567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94"],"d":[598,"567 662 567 0;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94"],"e":[567,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94"],"f":[378,"410 662 346 662 284 630 252 536 252 0;158 441 378 441"],"g":[598,"567 441 567 -63 536 -158 504 -189 441 -220 346 -220 284 -189;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94"],"h":[598,"220 662 220 0;220 315 315 410 378 441 472 441 536 410 567 315 567 0"],"i":[252,"189 662 220 630 252 662 220 693 189 662;220 441 220 0"],"j":[315,"252 662 284 630 315 662 284 693 252 662;284 441 284 -94 252 -189 189 -220 126 -220"],"k":[536,"220 662 220 0;536 441 220 126;346 252 567 0"],"l":[252,"220 662 220 0"],"m":[945,"220 441 220 0;220 315 315 410 378 441 472 441 536 410 567 315 567 0;567 315 662 410 724 441 819 441 882 410 914 315 914 0"],"n":[598,"220 441 220 0;220 315 315 410 378 441 472 441 536 410 567 315 567 0"],"o":[598,"346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94 598 189 598 252 567 346 504 410 441 441 346 441"],"p":[598,"220 441 220 -220;220 346 284 410 346 441 441 441 504 410 567 346 598 252 598 189 567 94 504 32 441 0 346 0 284 32 220 94"],"q":[598,"567 441 567 -220;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94"],"r":[410,"220 441 220 0;220 252 252 346 315 410 378 441 472 441"],"s":[536,"536 346 504 410 410 441 315 441 220 410 189 346 220 284 284 252 441 220 504 189 536 126 536 94 504 32 410 0 315 0 220 32 189 94"],"t":[378,"252 662 252 126 284 32 346 0 410 0;158 441 378 441"],"u":[598,"220 441 220 126 252 32 315 0 410 0 472 32 567 126;567 441 567 0"],"v":[504,"158 441 346 0;536 441 346 0"],"w":[693,"189 441 315 0;441 441 315 0;441 441 567 0;693 441 567 0"],"x":[536,"189 441 536 0;536 441 189 0"],"y":[504,"158 441 346 0;536 441 346 0 284 -126 220 -189 158 -220 126 -220"],"z":[536,"536 441 189 0;189 441 536 441;189 0 536 0"],"{":[441,"378 788 315 756 284 724 252 662 252 598 284 536 315 504 346 441 346 378 284 315;315 756 284 693 284 630 315 567 346 536 378 472 378 410 346 346 220 284 346 220 378 158 378 94 346 32 315 0 284 -63 284 -126 315 -189;284 252 346 189 346 126 315 63 284 32 252 -32 252 -94 284 -158 315 -189 378 -220"],"|":[252,"220 788 220 -220"],"}":[441,"252 788 315 756 346 724 378 662 378 598 346 536 315 504 284 441 284 378 346 315;315 756 346 693 346 630 315 567 284 536 252 472 252 410 284 346 410 284 284 220 252 158 252 94 284 32 315 0 346 -63 346 -126 315 -189;346 252 284 189 284 126 315 63 346 32 378 -32 378 -94 346 -158 315 -189 252 -220"],"~":[756,"189 189 189 252 220 346 284 378 346 378 410 346 536 252 598 220 662 220 724 252 756 315;189 252 220 315 284 346 346 346 410 315 536 220 598 189 662 189 724 220 756 315 756 378"],"\u00a0":[378,""],"\u00a1":[315,"252 0 252 441;252 598 284 630 252 662 220 630 252 598"],"\u00a2":[176,"567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;375 551 375 -154"],"\u00a5":[567,"126 662 378 346 378 0;630 662 378 346;236 158 520 158;236 252 520 252"],"\u00a6":[76,"236 236 236 -66;236 709 236 406"],"\u00a8":[567,"284 693 253 662 284 630 316 662 284 693;535 693 503 662 535 630 566 662 535 693"],"\u00a9":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;551 410 536 441 504 472 472 488 410 488 378 472 346 441 331 410 315 362 315 284 331 236 346 205 378 173 410 158 472 158 504 173 536 205 551 236"],"\u00aa":[299,"410 850 410 630;410 803 378 835 346 850 299 850 268 835 236 803 220 756 220 724 236 677 268 646 299 630 346 630 378 646 410 677"],"\u00ab":[454,"290 454 88 227 290 0;416 454 214 227 416 0"],"\u00ae":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;331 488 331 158;331 488 472 488 520 472 536 457 551 425 551 394 536 362 520 346 472 331 331 331;441 331 551 158"],"\u00b0":[249,"236 765 217 756 198 737 189 718 180 690 180 643 189 614 198 595 217 576 236 567 274 567 293 576 312 595 321 614 331 643 331 690 321 718 312 737 293 756 274 765 236 765"],"\u00b1":[655,"630 38 1084 38;857 643 857 189;630 416 1084 416"],"\u00b2":[315,"236 882 236 898 252 929 268 945 299 961 362 961 394 945 410 929 425 898 425 866 410 835 378 788 220 630 441 630"],"\u00b3":[315,"252 961 425 961 331 835 378 835 410 819 425 803 441 756 441 724 425 677 394 646 346 630 299 630 252 646 236 662 220 693"],"\u00b4":[378,"421 807 295 637"],"\u00b7":[363,"340 416 302 378 340 340 378 378 340 416"],"\u00b9":[315,"268 898 299 914 346 961 346 630"],"\u00ba":[249,"236 765 217 756 198 737 189 718 180 690 180 643 189 614 198 595 217 576 236 567 274 567 293 576 312 595 321 614 331 643 331 690 321 718 312 737 293 756 274 765 236 765"],"\u00bb":[454,"88 454 290 227 88 0;214 454 416 227 214 0"],"\u00bc":[680,"170 699 208 718 265 775 265 378;756 788 189 -220;775 397 586 132 869 132;775 397 775 0"],"\u00bd":[680,"170 699 208 718 265 775 265 378;756 788 189 -220;605 302 605 321 624 359 643 378 680 397 756 397 794 378 813 359 832 321 832 284 813 246 775 189 586 0 850 0"],"\u00be":[680,"151 775 359 775 246 624 302 624 340 605 359 586 378 529 378 491 359 435 321 397 265 378 208 378 151 397 132 416 113 454;756 788 189 -220;775 397 586 132 869 132;775 397 775 0"],"\u00bf":[567,"567 158 567 126 536 63 504 32 441 0 315 0 252 32 220 63 189 126 189 189 220 252 252 284 378 346 378 441;378 598 410 630 378 662 346 630 378 598"],"\u00c0":[567,"378 662 126 0;378 662 630 0;220 220 536 220;315 1024 406 901"],"\u00c1":[567,"378 662 126 0;378 662 630 0;220 220 536 220;515 989 389 819"],"\u00c2":[567,"378 662 126 0;378 662 630 0;220 220 536 220;274 810 381 910 488 810"],"\u00c3":[567,"378 662 126 0;378 662 630 0;220 220 536 220;227 775 227 813 246 869 284 888 321 888 359 869 435 813 472 794 510 794 548 813 567 850;227 813 246 850 284 869 321 869 359 850 435 794 472 775 510 775 548 794 567 850 567 888"],"\u00c4":[567,"378 662 126 0;378 662 630 0;220 220 536 220;291 914 260 882 291 850 323 882 291 914;528 914 496 882 528 850 559 882 528 914"],"\u00c5":[567,"378 662 126 0;378 662 630 0;220 220 536 220;359 1049 340 1040 321 1021 312 1002 302 973 302 926 312 898 321 879 340 860 359 850 397 850 416 860 435 879 444 898 454 926 454 973 444 1002 435 1021 416 1040 397 1049 359 1049"],"\u00c8":[598,"220 662 220 0;220 662 630 662;220 346 472 346;220 0 630 0;331 1024 422 901"],"\u00c9":[598,"220 662 220 0;220 662 630 662;220 346 472 346;220 0 630 0;517 1003 391 833"],"\u00ca":[598,"220 662 220 0;220 662 630 662;220 346 472 346;220 0 630 0;290 810 397 910 504 810"],"\u00cb":[598,"220 662 220 0;220 662 630 662;220 346 472 346;220 0 630 0;268 914 237 882 268 850 300 882 268 914;519 914 488 882 519 850 551 882 519 914"],"\u00cc":[252,"220 662 220 0;158 1024 249 901"],"\u00cd":[252,"220 662 220 0;366 1026 240 856"],"\u00ce":[252,"220 662 220 0;117 810 224 910 331 810"],"\u00cf":[252,"220 662 220 0;126 914 95 882 126 850 158 882 126 914;378 914 346 882 378 850 409 882 378 914"],"\u00d0":[662,"110 252 394 252;220 662 220 0;220 662 441 662 536 630 598 567 630 504 662 410 662 252 630 158 598 94 536 32 441 0 220 0"],"\u00d1":[693,"220 662 220 0;220 662 662 0;662 662 662 0;252 775 252 813 271 869 309 888 346 888 384 869 460 813 498 794 535 794 573 813 592 850;252 813 271 850 309 869 346 869 384 850 460 794 498 775 535 775 573 794 592 850 592 888"],"\u00d2":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;378 1024 469 901"],"\u00d3":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;580 996 454 826"],"\u00d4":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;337 810 444 910 551 810"],"\u00d5":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;252 775 252 813 271 869 309 888 346 888 384 869 460 813 498 794 535 794 573 813 592 850;252 813 271 850 309 869 346 869 384 850 460 794 498 775 535 775 573 794 592 850 592 888"],"\u00d6":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;316 914 285 882 316 850 348 882 316 914;566 914 534 882 566 850 597 882 566 914"],"\u00d7":[536,"189 441 536 0;536 441 189 0"],"\u00d8":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;680 765 170 -142"],"\u00d9":[693,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662;378 1024 469 901"],"\u00da":[693,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662;578 999 452 829"],"\u00db":[693,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662;337 810 444 910 551 810"],"\u00dc":[693,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662;310 914 279 882 310 850 342 882 310 914;572 914 540 882 572 850 603 882 572 914"],"\u00dd":[567,"126 662 378 346 378 0;630 662 378 346;503 1020 377 850"],"\u00e0":[598,"567 441 567 0;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;331 740 422 617"],"\u00e1":[598,"567 441 567 0;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;545 799 419 628"],"\u00e2":[598,"567 441 567 0;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;290 621 397 721 504 621"],"\u00e3":[598,"567 441 567 0;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;233 586 233 624 252 680 290 699 328 699 365 680 441 624 479 605 517 605 554 624 573 662;233 624 252 662 290 680 328 680 365 662 441 605 479 586 517 586 554 605 573 662 573 699"],"\u00e4":[598,"567 441 567 0;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;301 693 270 662 301 630 333 662 301 693;549 693 518 662 549 630 581 662 549 693"],"\u00e5":[598,"567 441 567 0;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;397 860 378 850 359 832 350 813 340 784 340 737 350 709 359 690 378 671 397 662 435 662 454 671 472 690 482 709 491 737 491 784 482 813 472 832 454 850 435 860 397 860"],"\u00e8":[567,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;315 740 406 617"],"\u00e9":[567,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;516 780 390 610"],"\u00ea":[567,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;274 621 381 721 488 621"],"\u00eb":[567,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;279 693 248 662 279 630 311 662 279 693;540 693 508 662 540 630 571 662 540 693"],"\u00ec":[252,"220 441 220 0;158 740 249 617"],"\u00ed":[252,"220 441 220 0;373 802 247 632"],"\u00ee":[252,"220 441 220 0;117 621 224 721 331 621"],"\u00ef":[252,"220 441 220 0;119 693 87 662 119 630 150 662 119 693;385 693 354 662 385 630 417 662 385 693"],"\u00f1":[598,"220 441 220 0;220 315 315 410 378 441 472 441 536 410 567 315 567 0;233 586 233 624 252 680 290 699 328 699 365 680 441 624 479 605 517 605 554 624 573 662;233 624 252 662 290 680 328 680 365 662 441 605 479 586 517 586 554 605 573 662 573 699"],"\u00f2":[598,"346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94 598 189 598 252 567 346 504 410 441 441 346 441;331 740 422 617"],"\u00f3":[598,"346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94 598 189 598 252 567 346 504 410 441 441 346 441;546 817 420 646"],"\u00f4":[598,"346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94 598 189 598 252 567 346 504 410 441 441 346 441;290 621 397 721 504 621"],"\u00f5":[598,"346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94 598 189 598 252 567 346 504 410 441 441 346 441;233 586 233 624 252 680 290 699 328 699 365 680 441 624 479 605 517 605 554 624 573 662;233 624 252 662 290 680 328 680 365 662 441 605 479 586 517 586 554 605 573 662 573 699"],"\u00f6":[598,"346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94 598 189 598 252 567 346 504 410 441 441 346 441;302 693 271 662 302 630 334 662 302 693;548 693 517 662 548 630 580 662 548 693"],"\u00f7":[614,"378 567 346 536 378 504 410 536 378 567;378 252 346 220 378 189 410 220 378 252;165 378 591 378"],"\u00f8":[598,"346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94 598 189 598 252 567 346 504 410 441 441 346 441;573 573 176 -132"],"\u00f9":[598,"220 441 220 126 252 32 315 0 410 0 472 32 567 126;567 441 567 0;331 740 422 617"],"\u00fa":[598,"220 441 220 126 252 32 315 0 410 0 472 32 567 126;567 441 567 0;537 758 411 588"],"\u00fb":[598,"220 441 220 126 252 32 315 0 410 0 472 32 567 126;567 441 567 0;290 621 397 721 504 621"],"\u00fc":[598,"220 441 220 126 252 32 315 0 410 0 472 32 567 126;567 441 567 0;293 693 262 662 293 630 325 662 293 693;557 693 526 662 557 630 589 662 557 693"],"\u00fd":[504,"158 441 346 0;536 441 346 0 284 -126 220 -189 158 -220 126 -220;493 811 367 641"],"\u00ff":[504,"158 441 346 0;536 441 346 0 284 -126 220 -189 158 -220 126 -220;258 693 226 662 258 630 289 662 258 693;498 693 467 662 498 630 530 662 498 693"],"\u2013":[614,"165 284 591 284"],"\u2014":[819,"220 284 788 284"],"\u201c":[402,"213 652 184 595 184 539 198 510 213 539 198 567 184 539;354 652 326 595 326 539 340 510 354 539 340 567 326 539"],"\u201d":[402,"184 567 170 595 184 624 198 595 198 539 184 482 170 454;326 567 312 595 326 624 340 595 340 539 326 482 312 454"],"\u2039":[302,"290 454 88 227 290 0"],"\u203a":[302,"88 454 290 227 88 0"],"\u20ac":[662,"662 504 630 567 567 630 504 662 378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158;142 236 425 236;142 331 425 331"],"\u0178":[567,"126 662 378 346 378 0;630 662 378 346;278 914 247 882 278 850 310 882 278 914;541 914 509 882 541 850 572 882 541 914"],"\u00df":[662,"360 0 504 0 598 32 630 63 662 126 662 220 630 284 598 315 504 346 669 433 660 631 488 662 441 670 378 685 289 596 200 507 220 430 220 342 220 197 220 -80 220 -80"],"\u00b8":[662,"446 -2 438 -58 476 -48 523 -57 538 -152 450 -136 373 -153"],"\u00e7":[567,"397 1 395 -74 391 -46 438 -55 442 -122 418 -108 366 -109;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94"],"\u00c7":[662,"446 -2 438 -58 476 -48 523 -57 538 -152 450 -136 373 -153;662 504 630 567 567 630 504 662 378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158"],"\u00a3":[536,"150 252 434 252;220 0 598 0;220 0 220 471 220 611 277 662 355 662 433 662 492 605 492 471"]},"serif":{" ":[378,""],"!":[315,"284 662 252 598 284 220 315 598 284 662;284 598 284 410;284 63 252 32 284 0 315 32 284 63"],"\"":[567,"220 662 189 630 189 441;220 630 189 441;220 662 252 630 189 441;504 662 472 630 472 441;504 630 472 441;504 662 536 630 472 441"],"#":[662,"410 788 189 -220;598 788 378 -220;189 378 630 378;158 189 598 189"],"$":[630,"315 788 315 -126;441 788 441 -126;567 567 536 536 567 504 598 536 598 567 536 630 441 662 315 662 220 630 158 567 158 504 189 441 220 410 284 378 472 315 536 284 598 220;158 504 220 441 284 410 472 346 536 315 567 284 598 220 598 94 536 32 441 0 315 0 220 32 158 94 158 126 189 158 220 126 189 94"],"%":[756,"724 662 158 0;315 662 378 598 378 536 346 472 284 441 220 441 158 504 158 567 189 630 252 662 315 662 378 630 472 598 567 598 662 630 724 662;598 220 536 189 504 126 504 63 567 0 630 0 693 32 724 94 724 158 662 220 598 220"],"&":[788,"724 410 693 378 724 346 756 378 756 410 724 441 693 441 662 410 630 346 567 189 504 94 441 32 378 0 284 0 189 32 158 94 158 189 189 252 378 378 441 441 472 504 472 567 441 630 378 662 315 630 284 567 284 504 315 410 378 315 536 94 598 32 693 0 724 0 756 32 756 63;284 0 220 32 189 94 189 189 220 252 284 315;284 504 315 441 567 94 630 32 693 0"],"'":[252,"189 662 158 441;220 662 158 441"],"(":[441,"410 788 346 724 284 630 220 504 189 346 189 220 220 63 284 -63 346 -158 410 -220;346 724 284 598 252 504 220 346 220 220 252 63 284 -32 346 -158"],")":[441,"158 788 220 724 284 630 346 504 378 346 378 220 346 63 284 -63 220 -158 158 -220;220 724 284 598 315 504 346 346 346 220 315 63 284 -32 220 -158"],"*":[504,"315 472 315 94;158 378 472 189;472 378 158 189"],"+":[819,"472 567 472 0;189 284 756 284"],",":[252,"220 126 189 94 158 126 189 158 220 126 220 63 158 0"],"-":[819,"189 284 756 284"],".":[252,"189 158 158 126 189 94 220 126 189 158"],"/":[693,"693 788 126 -220"],"0":[630,"346 662 252 630 189 536 158 378 158 284 189 126 252 32 346 0 410 0 504 32 567 126 598 284 598 378 567 536 504 630 410 662 346 662;346 662 284 630 252 598 220 536 189 378 189 284 220 126 252 63 284 32 346 0;410 0 472 32 504 63 536 126 567 284 567 378 536 536 504 598 472 630 410 662"],"1":[630,"252 536 315 567 410 662 410 0;378 630 378 0;252 0 536 0"],"2":[630,"189 536 220 504 189 472 158 504 158 536 189 598 220 630 315 662 441 662 536 630 567 598 598 536 598 472 567 410 472 346 315 284 252 252 189 189 158 94 158 0;441 662 504 630 536 598 567 536 567 472 536 410 441 346 315 284;158 63 189 94 252 94 410 32 504 32 567 63 598 94;252 94 410 0 536 0 567 32 598 94 598 158"],"3":[630,"189 536 220 504 189 472 158 504 158 536 189 598 220 630 315 662 441 662 536 630 567 567 567 472 536 410 441 378 346 378;441 662 504 630 536 567 536 472 504 410 441 378;441 378 504 346 567 284 598 220 598 126 567 63 536 32 441 0 315 0 220 32 189 63 158 126 158 158 189 189 220 158 189 126;536 315 567 220 567 126 536 63 504 32 441 0"],"4":[630,"441 598 441 0;472 662 472 0;472 662 126 189 630 189;346 0 567 0"],"5":[630,"220 662 158 346;158 346 220 410 315 441 410 441 504 410 567 346 598 252 598 189 567 94 504 32 410 0 315 0 220 32 189 63 158 126 158 158 189 189 220 158 189 126;410 441 472 410 536 346 567 252 567 189 536 94 472 32 410 0;220 662 536 662;220 630 378 630 536 662"],"6":[630,"536 567 504 536 536 504 567 536 567 567 536 630 472 662 378 662 284 630 220 567 189 504 158 378 158 189 189 94 252 32 346 0 410 0 504 32 567 94 598 189 598 220 567 315 504 378 410 410 378 410 284 378 220 315 189 220;378 662 315 630 252 567 220 504 189 378 189 189 220 94 284 32 346 0;410 0 472 32 536 94 567 189 567 220 536 315 472 378 410 410"],"7":[630,"158 662 158 472;158 536 189 598 252 662 315 662 472 567 536 567 567 598 598 662;189 598 252 630 315 630 472 567;598 662 598 567 567 472 441 315 410 252 378 158 378 0;567 472 410 315 378 252 346 158 346 0"],"8":[630,"315 662 220 630 189 567 189 472 220 410 315 378 441 378 536 410 567 472 567 567 536 630 441 662 315 662;315 662 252 630 220 567 220 472 252 410 315 378;441 378 504 410 536 472 536 567 504 630 441 662;315 378 220 346 189 315 158 252 158 126 189 63 220 32 315 0 441 0 536 32 567 63 598 126 598 252 567 315 536 346 441 378;315 378 252 346 220 315 189 252 189 126 220 63 252 32 315 0;441 0 504 32 536 63 567 126 567 252 536 315 504 346 441 378"],"9":[630,"567 441 536 346 472 284 378 252 346 252 252 284 189 346 158 441 158 472 189 567 252 630 346 662 410 662 504 630 567 567 598 472 598 284 567 158 536 94 472 32 378 0 284 0 220 32 189 94 189 126 220 158 252 126 220 94;346 252 284 284 220 346 189 441 189 472 220 567 284 630 346 662;410 662 472 630 536 567 567 472 567 284 536 158 504 94 441 32 378 0"],":":[252,"189 378 158 346 189 315 220 346 189 378;189 158 158 126 189 94 220 126 189 158"],";":[252,"189 378 158 346 189 315 220 346 189 378;220 126 189 94 158 126 189 158 220 126 220 63 158 0"],"<":[756,"693 567 189 284 693 0"],"=":[819,"189 378 756 378;189 189 756 189"],">":[756,"189 567 693 284 189 0"],"?":[567,"189 536 220 504 189 472 158 504 158 536 189 598 220 630 284 662 378 662 472 630 504 598 536 536 536 472 504 410 472 378 346 315 346 220;378 662 441 630 472 598 504 536 504 472 472 410 410 346;346 63 315 32 346 0 378 32 346 63"],"@":[850,"630 410 598 472 536 504 441 504 378 472 346 441 315 346 315 252 346 189 410 158 504 158 567 189 598 252;441 504 378 441 346 346 346 252 378 189 410 158;630 504 598 252 598 189 662 158 724 158 788 220 819 315 819 378 788 472 756 536 693 598 630 630 536 662 441 662 346 630 284 598 220 536 189 472 158 378 158 284 189 189 220 126 284 63 346 32 441 0 536 0 630 32 693 63 724 94;662 504 630 252 630 189 662 158"],"A":[630,"378 662 158 0;378 662 598 0;378 567 567 0;220 189 504 189;94 0 284 0;472 0 662 0"],"B":[693,"220 662 220 0;252 662 252 0;126 662 504 662 598 630 630 598 662 536 662 472 630 410 598 378 504 346;504 662 567 630 598 598 630 536 630 472 598 410 567 378 504 346;252 346 504 346 598 315 630 284 662 220 662 126 630 63 598 32 504 0 126 0;504 346 567 315 598 284 630 220 630 126 598 63 567 32 504 0"],"C":[662,"598 567 630 472 630 662 598 567 536 630 441 662 378 662 284 630 220 567 189 504 158 410 158 252 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158;378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0"],"D":[693,"220 662 220 0;252 662 252 0;126 662 441 662 536 630 598 567 630 504 662 410 662 252 630 158 598 94 536 32 441 0 126 0;441 662 504 630 567 567 598 504 630 410 630 252 598 158 567 94 504 32 441 0"],"E":[662,"220 662 220 0;252 662 252 0;441 472 441 220;126 662 630 662 630 472 598 662;252 346 441 346;126 0 630 0 630 189 598 0"],"F":[630,"220 662 220 0;252 662 252 0;441 472 441 220;126 662 630 662 630 472 598 662;252 346 441 346;126 0 346 0"],"G":[724,"598 567 630 472 630 662 598 567 536 630 441 662 378 662 284 630 220 567 189 504 158 410 158 252 189 158 220 94 284 32 378 0 441 0 536 32 598 94;378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0;598 252 598 0;630 252 630 0;504 252 724 252"],"H":[756,"220 662 220 0;252 662 252 0;630 662 630 0;662 662 662 0;126 662 346 662;536 662 756 662;252 346 630 346;126 0 346 0;536 0 756 0"],"I":[346,"220 662 220 0;252 662 252 0;126 662 346 662;126 0 346 0"],"J":[472,"378 662 378 126 346 32 284 0 220 0 158 32 126 94 126 158 158 189 189 158 158 126;346 662 346 126 315 32 284 0;252 662 472 662"],"K":[693,"220 662 220 0;252 662 252 0;662 662 252 252;410 378 662 0;378 378 630 0;126 662 346 662;536 662 724 662;126 0 346 0;536 0 724 0"],"L":[567,"220 662 220 0;252 662 252 0;126 662 346 662;126 0 598 0 598 189 567 0"],"M":[788,"220 662 220 0;252 662 441 94;220 662 441 0;662 662 441 0;662 662 662 0;693 662 693 0;126 662 252 662;662 662 788 662;126 0 315 0;567 0 788 0"],"N":[724,"220 662 220 0;252 662 630 63;252 598 630 0;630 662 630 0;126 662 252 662;536 662 724 662;126 0 315 0"],"O":[693,"378 662 284 630 220 567 189 504 158 378 158 284 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158 662 284 662 378 630 504 598 567 536 630 441 662 378 662;378 662 315 630 252 567 220 504 189 378 189 284 220 158 252 94 315 32 378 0;441 0 504 32 567 94 598 158 630 284 630 378 598 504 567 567 504 630 441 662"],"P":[693,"220 662 220 0;252 662 252 0;126 662 504 662 598 630 630 598 662 536 662 441 630 378 598 346 504 315 252 315;504 662 567 630 598 598 630 536 630 441 598 378 567 346 504 315;126 0 346 0"],"Q":[693,"378 662 284 630 220 567 189 504 158 378 158 284 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158 662 284 662 378 630 504 598 567 536 630 441 662 378 662;378 662 315 630 252 567 220 504 189 378 189 284 220 158 252 94 315 32 378 0;441 0 504 32 567 94 598 158 630 284 630 378 598 504 567 567 504 630 441 662;284 63 284 94 315 158 378 189 410 189 472 158 504 94 536 -126 567 -158 630 -158 662 -94 662 -63;504 94 536 -32 567 -94 598 -126 630 -126 662 -94"],"R":[693,"220 662 220 0;252 662 252 0;126 662 504 662 598 630 630 598 662 536 662 472 630 410 598 378 504 346 252 346;504 662 567 630 598 598 630 536 630 472 598 410 567 378 504 346;126 0 346 0;410 346 472 315 504 284 598 63 630 32 662 32 693 63;472 315 504 252 567 32 598 0 662 0 693 63 693 94"],"S":[630,"567 567 598 662 598 472 567 567 504 630 410 662 315 662 220 630 158 567 158 504 189 441 220 410 284 378 472 315 536 284 598 220;158 504 220 441 284 410 472 346 536 315 567 284 598 220 598 94 536 32 441 0 346 0 252 32 189 94 158 189 158 0 189 94"],"T":[598,"346 662 346 0;378 662 378 0;158 662 126 472 126 662 598 662 598 472 567 662;252 0 472 0"],"U":[756,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662;252 662 252 189 284 94 346 32 410 0;126 662 346 662;567 662 756 662"],"V":[630,"158 662 378 0;189 662 378 94;598 662 378 0;94 662 284 662;472 662 662 662"],"W":[756,"189 662 315 0;220 662 315 158;441 662 315 0;441 662 567 0;472 662 567 158;693 662 567 0;94 662 315 662;598 662 788 662"],"X":[630,"158 662 567 0;189 662 598 0;598 662 158 0;94 662 284 662;472 662 662 662;94 0 284 0;472 0 662 0"],"Y":[662,"158 662 378 315 378 0;189 662 410 315 410 0;630 662 410 315;94 662 284 662;504 662 693 662;284 0 504 0"],"Z":[630,"567 662 158 0;598 662 189 0;189 662 158 472 158 662 598 662;158 0 598 0 598 189 567 0"],"[":[441,"189 788 189 -220;220 788 220 -220;189 788 410 788;189 -220 410 -220"],"\\":[441,"63 662 504 -94"],"]":[441,"346 788 346 -220;378 788 378 -220;158 788 378 788;158 -220 378 -220"],"^":[693,"158 220 410 378 662 220;158 220 410 346 662 220"],"_":[630,"63 -220 693 -220"],"`":[378,"189 662 346 472;189 662 158 630 346 472"],"a":[630,"220 378 220 346 189 346 189 378 220 410 284 441 410 441 472 410 504 378 536 315 536 94 567 32 598 0;504 378 504 94 536 32 598 0 630 0;504 315 472 284 284 252 189 220 158 158 158 94 189 32 284 0 378 0 441 32 504 94;284 252 220 220 189 158 189 94 220 32 284 0"],"b":[662,"220 662 220 0;252 662 252 0;252 346 315 410 378 441 441 441 536 410 598 346 630 252 630 189 598 94 536 32 441 0 378 0 315 32 252 94;441 441 504 410 567 346 598 252 598 189 567 94 504 32 441 0;126 662 252 662"],"c":[598,"536 346 504 315 536 284 567 315 567 346 504 410 441 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0"],"d":[662,"536 662 536 0;567 662 567 0;536 346 472 410 410 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 472 32 536 94;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;441 662 567 662;536 0 662 0"],"e":[598,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94;536 252 536 346 504 410;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0"],"f":[410,"378 630 346 598 378 567 410 598 410 630 378 662 315 662 252 630 220 567 220 0;315 662 284 630 252 567 252 0;126 441 378 441;126 0 346 0"],"g":[598,"315 441 252 410 220 378 189 315 189 252 220 189 252 158 315 126 378 126 441 158 472 189 504 252 504 315 472 378 441 410 378 441 315 441;252 410 220 346 220 220 252 158;441 158 472 220 472 346 441 410;472 378 504 410 567 441 567 410 504 410;220 189 189 158 158 94 158 63 189 0 284 -32 441 -32 536 -63 567 -94;158 63 189 32 284 0 441 0 536 -32 567 -94 567 -126 536 -189 441 -220 252 -220 158 -189 126 -126 126 -94 158 -32 252 0"],"h":[693,"220 662 220 0;252 662 252 0;252 346 315 410 410 441 472 441 567 410 598 346 598 0;472 441 536 410 567 346 567 0;126 662 252 662;126 0 346 0;472 0 693 0"],"i":[346,"220 662 189 630 220 598 252 630 220 662;220 441 220 0;252 441 252 0;126 441 252 441;126 0 346 0"],"j":[346,"252 662 220 630 252 598 284 630 252 662;284 441 284 -126 252 -189 189 -220 126 -220 94 -189 94 -158 126 -126 158 -158 126 -189;252 441 252 -126 220 -189 189 -220;158 441 284 441"],"k":[662,"220 662 220 0;252 662 252 0;567 441 252 126;410 252 598 0;378 252 567 0;126 662 252 662;472 441 662 441;126 0 346 0;472 0 662 0"],"l":[346,"220 662 220 0;252 662 252 0;126 662 252 662;126 0 346 0"],"m":[1040,"220 441 220 0;252 441 252 0;252 346 315 410 410 441 472 441 567 410 598 346 598 0;472 441 536 410 567 346 567 0;598 346 662 410 756 441 819 441 914 410 945 346 945 0;819 441 882 410 914 346 914 0;126 441 252 441;126 0 346 0;472 0 693 0;819 0 1040 0"],"n":[693,"220 441 220 0;252 441 252 0;252 346 315 410 410 441 472 441 567 410 598 346 598 0;472 441 536 410 567 346 567 0;126 441 252 441;126 0 346 0;472 0 693 0"],"o":[630,"346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94 598 189 598 252 567 346 504 410 410 441 346 441;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;410 0 472 32 536 94 567 189 567 252 536 346 472 410 410 441"],"p":[662,"220 441 220 -220;252 441 252 -220;252 346 315 410 378 441 441 441 536 410 598 346 630 252 630 189 598 94 536 32 441 0 378 0 315 32 252 94;441 441 504 410 567 346 598 252 598 189 567 94 504 32 441 0;126 441 252 441;126 -220 346 -220"],"q":[630,"536 441 536 -220;567 441 567 -220;536 346 472 410 410 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 472 32 536 94;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;441 -220 662 -220"],"r":[536,"220 441 220 0;252 441 252 0;252 252 284 346 346 410 410 441 504 441 536 410 536 378 504 346 472 378 504 410;126 441 252 441;126 0 346 0"],"s":[536,"472 378 504 441 504 315 472 378 441 410 378 441 252 441 189 410 158 378 158 315 189 284 252 252 410 189 472 158 504 126;158 346 189 315 252 284 410 220 472 189 504 158 504 63 472 32 410 0 284 0 220 32 189 63 158 126 158 0 189 63"],"t":[472,"220 662 220 126 252 32 315 0 378 0 441 32 472 94;252 662 252 126 284 32 315 0;126 441 378 441"],"u":[693,"220 441 220 94 252 32 346 0 410 0 504 32 567 94;252 441 252 94 284 32 346 0;567 441 567 0;598 441 598 0;126 441 252 441;472 441 598 441;567 0 693 0"],"v":[567,"158 441 346 0;189 441 346 63;536 441 346 0;94 441 284 441;410 441 598 441"],"w":[756,"189 441 315 0;220 441 315 94;441 441 315 0;441 441 567 0;472 441 567 94;693 441 567 0;94 441 315 441;598 441 788 441"],"x":[630,"189 441 536 0;220 441 567 0;567 441 189 0;126 441 315 441;441 441 630 441;126 0 315 0;441 0 630 0"],"y":[598,"189 441 378 0;220 441 378 63;567 441 378 0 315 -126 252 -189 189 -220 158 -220 126 -189 158 -158 189 -189;126 441 315 441;441 441 630 441"],"z":[567,"504 441 158 0;536 441 189 0;189 441 158 315 158 441 536 441;158 0 536 0 536 126 504 0"],"{":[441,"346 788 284 756 252 724 220 662 220 598 252 536 284 504 315 441 315 378 252 315;284 756 252 693 252 630 284 567 315 536 346 472 346 410 315 346 189 284 315 220 346 158 346 94 315 32 284 0 252 -63 252 -126 284 -189;252 252 315 189 315 126 284 63 252 32 220 -32 220 -94 252 -158 284 -189 346 -220"],"|":[252,"189 788 189 -220"],"}":[441,"220 788 284 756 315 724 346 662 346 598 315 536 284 504 252 441 252 378 315 315;284 756 315 693 315 630 284 567 252 536 220 472 220 410 252 346 378 284 252 220 220 158 220 94 252 32 284 0 315 -63 315 -126 284 -189;315 252 252 189 252 126 284 63 315 32 346 -32 346 -94 315 -158 284 -189 220 -220"],"~":[756,"158 189 158 252 189 346 252 378 315 378 378 346 504 252 567 220 630 220 693 252 724 315;158 252 189 315 252 346 315 346 378 315 504 220 567 189 630 189 693 220 724 315 724 378"],"\u00a0":[378,""],"\u00a1":[315,"220 0 252 63 220 441 189 63 220 0;220 63 220 252;220 598 252 630 220 662 189 630 220 598"],"\u00a2":[151,"536 346 504 315 536 284 567 315 567 346 504 410 441 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;340 510 340 -94"],"\u00a5":[662,"158 662 378 315 378 0;189 662 410 315 410 0;630 662 410 315;94 662 284 662;504 662 693 662;284 0 504 0;227 170 567 170;227 246 567 246"],"\u00a6":[76,"227 236 227 -66;227 709 227 406"],"\u00a8":[567,"256 724 224 693 256 662 287 693 256 724;500 724 469 693 500 662 532 693 500 724"],"\u00a9":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;410 630 315 598 252 504 220 410 220 252 252 158 315 63 410 32 472 32 567 63 630 158 662 252 662 410 630 504 567 598 472 630 410 630;551 410 536 441 504 472 472 488 410 488 378 472 346 441 331 410 315 362 315 284 331 236 346 205 378 173 410 158 472 158 504 173 536 205 551 236;551 410 536 410 520 441 504 457 472 472 410 472 378 457 346 410 331 362 331 284 346 236 378 189 410 173 472 173 504 189 520 205 536 236 551 236"],"\u00aa":[315,"236 819 236 803 220 803 220 819 236 835 268 850 331 850 362 835 378 819 394 788 394 677 410 646 425 630;378 819 378 677 394 646 425 630 441 630;378 788 362 772 268 756 220 740 205 709 205 677 220 646 268 630 315 630 346 646 378 677;268 756 236 740 220 709 220 677 236 646 268 630"],"\u00ab":[454,"277 454 76 227 277 0;403 454 202 227 403 0"],"\u00ae":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;410 630 315 598 252 504 220 410 220 252 252 158 315 63 410 32 472 32 567 63 630 158 662 252 662 410 630 504 567 598 472 630 410 630;331 488 331 158;346 472 346 158 331 158;331 488 457 488 504 472 520 457 536 425 536 378 520 346 504 331 457 315 346 315;346 472 457 472 504 457 520 425 520 378 504 346 457 331 346 331;425 315 520 158 536 158;441 315 536 158"],"\u00b0":[249,"236 765 208 756 189 737 180 718 170 680 170 652 180 614 189 595 208 576 236 567 255 567 284 576 302 595 312 614 321 652 321 680 312 718 302 737 284 756 255 765 236 765;236 765 217 756 198 737 189 718 180 680 180 652 189 614 198 595 217 576 236 567;255 567 274 576 293 595 302 614 312 652 312 680 302 718 293 737 274 756 255 765"],"\u00b1":[655,"605 38 1058 38;832 643 832 189;605 416 1058 416"],"\u00b2":[315,"220 898 236 882 220 866 205 882 205 898 220 929 236 945 284 961 346 961 394 945 410 929 425 898 425 866 410 835 362 803 284 772 252 756 220 724 205 677 205 630;346 961 378 945 394 929 410 898 410 866 394 835 346 803 284 772;205 662 220 677 252 677 331 646 378 646 410 662 425 677;252 677 331 630 394 630 410 646 425 677 425 709"],"\u00b3":[315,"220 898 236 882 220 866 205 882 205 898 220 929 236 945 284 961 346 961 394 945 410 914 410 866 394 835 346 819 299 819;346 961 378 945 394 914 394 866 378 835 346 819;346 819 378 803 410 772 425 740 425 693 410 662 394 646 346 630 284 630 236 646 220 662 205 693 205 709 220 724 236 709 220 693;394 788 410 740 410 693 394 662 378 646 346 630"],"\u00b4":[378,"410 788 252 598;410 788 441 756 252 598"],"\u00b7":[302,"302 378 265 340 302 302 340 340 302 378"],"\u00b9":[315,"252 898 284 914 331 961 331 630;315 945 315 630;252 630 394 630"],"\u00ba":[249,"236 765 208 756 189 737 180 718 170 680 170 652 180 614 189 595 208 576 236 567 255 567 284 576 302 595 312 614 321 652 321 680 312 718 302 737 284 756 255 765 236 765;236 765 217 756 198 737 189 718 180 680 180 652 189 614 198 595 217 576 236 567;255 567 274 576 293 595 302 614 312 652 312 680 302 718 293 737 274 756 255 765"],"\u00bb":[454,"76 454 277 227 76 0;202 454 403 227 202 0"],"\u00bc":[680,"151 699 189 718 246 775 246 378;227 756 227 378;151 378 321 378;724 788 158 -220;737 340 737 -19;756 378 756 -19;756 378 548 94 850 94;680 -19 813 -19"],"\u00bd":[680,"151 699 189 718 246 775 246 378;227 756 227 378;151 378 321 378;724 788 158 -220;586 302 605 284 586 265 567 284 567 302 586 340 605 359 662 378 737 378 794 359 813 340 832 302 832 265 813 227 756 189 662 151 624 132 586 94 567 38 567 -19;737 378 775 359 794 340 813 302 813 265 794 227 737 189 662 151;567 19 586 38 624 38 718 0 775 0 813 19 832 38;624 38 718 -19 794 -19 813 0 832 38 832 76"],"\u00be":[680,"113 699 132 680 113 662 94 680 94 699 113 737 132 756 189 775 265 775 321 756 340 718 340 662 321 624 265 605 208 605;265 775 302 756 321 718 321 662 302 624 265 605;265 605 302 586 340 548 359 510 359 454 340 416 321 397 265 378 189 378 132 397 113 416 94 454 94 472 113 491 132 472 113 454;321 567 340 510 340 454 321 416 302 397 265 378;724 788 158 -220;737 340 737 -19;756 378 756 -19;756 378 548 94 850 94;680 -19 813 -19"],"\u00bf":[567,"504 126 472 158 504 189 536 158 536 126 504 63 472 32 410 0 315 0 220 32 189 63 158 126 158 189 189 252 220 284 346 346 346 441;315 0 252 32 220 63 189 126 189 189 220 252 284 315;346 598 378 630 346 662 315 630 346 598"],"\u00c0":[630,"378 662 158 0;378 662 598 0;378 567 567 0;220 189 504 189;94 0 284 0;472 0 662 0;252 1040 410 850;252 1040 220 1008 410 850"],"\u00c1":[630,"378 662 158 0;378 662 598 0;378 567 567 0;220 189 504 189;94 0 284 0;472 0 662 0;693 1071 536 882;693 1071 724 1040 536 882"],"\u00c2":[630,"378 662 158 0;378 662 598 0;378 567 567 0;220 189 504 189;94 0 284 0;472 0 662 0;268 788 394 866 520 788;268 788 394 850 520 788"],"\u00c3":[630,"378 662 158 0;378 662 598 0;378 567 567 0;220 189 504 189;94 0 284 0;472 0 662 0;220 813 220 850 239 907 277 926 315 926 353 907 428 850 466 832 504 832 542 850 561 888;220 850 239 888 277 907 315 907 353 888 428 832 466 813 504 813 542 832 561 888 561 926"],"\u00c4":[630,"378 662 158 0;378 662 598 0;378 567 567 0;220 189 504 189;94 0 284 0;472 0 662 0;288 945 256 914 288 882 319 914 288 945;531 945 500 914 531 882 563 914 531 945"],"\u00c5":[630,"378 662 158 0;378 662 598 0;378 567 567 0;220 189 504 189;94 0 284 0;472 0 662 0;350 1049 321 1040 302 1021 293 1002 284 964 284 936 293 898 302 879 321 860 350 850 369 850 397 860 416 879 425 898 435 936 435 964 425 1002 416 1021 397 1040 369 1049 350 1049;350 1049 331 1040 312 1021 302 1002 293 964 293 936 302 898 312 879 331 860 350 850;369 850 387 860 406 879 416 898 425 936 425 964 416 1002 406 1021 387 1040 369 1049"],"\u00c8":[662,"220 662 220 0;252 662 252 0;441 472 441 220;126 662 630 662 630 472 598 662;252 346 441 346;126 0 630 0 630 189 598 0;268 1040 425 850;268 1040 236 1008 425 850"],"\u00c9":[662,"220 662 220 0;252 662 252 0;441 472 441 220;126 662 630 662 630 472 598 662;252 346 441 346;126 0 630 0 630 189 598 0;646 1071 488 882;646 1071 677 1040 488 882"],"\u00ca":[662,"220 662 220 0;252 662 252 0;441 472 441 220;126 662 630 662 630 472 598 662;252 346 441 346;126 0 630 0 630 189 598 0;276 788 402 866 528 788;276 788 402 850 528 788"],"\u00cb":[662,"220 662 220 0;252 662 252 0;441 472 441 220;126 662 630 662 630 472 598 662;252 346 441 346;126 0 630 0 630 189 598 0;298 945 267 914 298 882 330 914 298 945;552 945 521 914 552 882 584 914 552 945"],"\u00cc":[346,"220 662 220 0;252 662 252 0;126 662 346 662;126 0 346 0;110 1040 268 850;110 1040 79 1008 268 850"],"\u00cd":[346,"220 662 220 0;252 662 252 0;126 662 346 662;126 0 346 0;488 1071 331 882;488 1071 520 1040 331 882"],"\u00ce":[346,"220 662 220 0;252 662 252 0;126 662 346 662;126 0 346 0;118 788 244 866 370 788;118 788 244 850 370 788"],"\u00cf":[346,"220 662 220 0;252 662 252 0;126 662 346 662;126 0 346 0;136 945 105 914 136 882 168 914 136 945;399 945 368 914 399 882 431 914 399 945"],"\u00d0":[693,"94 252 378 252;220 662 220 0;252 662 252 0;126 662 441 662 536 630 598 567 630 504 662 410 662 252 630 158 598 94 536 32 441 0 126 0;441 662 504 630 567 567 598 504 630 410 630 252 598 158 567 94 504 32 441 0"],"\u00d1":[724,"220 662 220 0;252 662 630 63;252 598 630 0;630 662 630 0;126 662 252 662;536 662 724 662;126 0 315 0;239 813 239 850 258 907 296 926 334 926 372 907 447 850 485 832 523 832 561 850 580 888;239 850 258 888 296 907 334 907 372 888 447 832 485 813 523 813 561 832 580 888 580 926"],"\u00d2":[693,"378 662 284 630 220 567 189 504 158 378 158 284 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158 662 284 662 378 630 504 598 567 536 630 441 662 378 662;378 662 315 630 252 567 220 504 189 378 189 284 220 158 252 94 315 32 378 0;441 0 504 32 567 94 598 158 630 284 630 378 598 504 567 567 504 630 441 662;284 1040 441 850;284 1040 252 1008 441 850"],"\u00d3":[693,"378 662 284 630 220 567 189 504 158 378 158 284 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158 662 284 662 378 630 504 598 567 536 630 441 662 378 662;378 662 315 630 252 567 220 504 189 378 189 284 220 158 252 94 315 32 378 0;441 0 504 32 567 94 598 158 630 284 630 378 598 504 567 567 504 630 441 662;662 1071 504 882;662 1071 693 1040 504 882"],"\u00d4":[693,"378 662 284 630 220 567 189 504 158 378 158 284 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158 662 284 662 378 630 504 598 567 536 630 441 662 378 662;378 662 315 630 252 567 220 504 189 378 189 284 220 158 252 94 315 32 378 0;441 0 504 32 567 94 598 158 630 284 630 378 598 504 567 567 504 630 441 662;284 788 410 866 536 788;284 788 410 850 536 788"],"\u00d5":[693,"378 662 284 630 220 567 189 504 158 378 158 284 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158 662 284 662 378 630 504 598 567 536 630 441 662 378 662;378 662 315 630 252 567 220 504 189 378 189 284 220 158 252 94 315 32 378 0;441 0 504 32 567 94 598 158 630 284 630 378 598 504 567 567 504 630 441 662;233 813 233 850 252 907 290 926 328 926 365 907 441 850 479 832 517 832 554 850 573 888;233 850 252 888 290 907 328 907 365 888 441 832 479 813 517 813 554 832 573 888 573 926"],"\u00d6":[693,"378 662 284 630 220 567 189 504 158 378 158 284 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158 662 284 662 378 630 504 598 567 536 630 441 662 378 662;378 662 315 630 252 567 220 504 189 378 189 284 220 158 252 94 315 32 378 0;441 0 504 32 567 94 598 158 630 284 630 378 598 504 567 567 504 630 441 662;313 945 282 914 313 882 345 914 313 945;569 945 537 914 569 882 600 914 569 945"],"\u00d7":[567,"189 441 536 0 567 0;189 441 220 441 567 0;567 441 536 441 189 0;567 441 220 0 189 0"],"\u00d8":[693,"378 662 284 630 220 567 189 504 158 378 158 284 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158 662 284 662 378 630 504 598 567 536 630 441 662 378 662;378 662 315 630 252 567 220 504 189 378 189 284 220 158 252 94 315 32 378 0;441 0 504 32 567 94 598 158 630 284 630 378 598 504 567 567 504 630 441 662;652 737 142 -170"],"\u00d9":[756,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662;252 662 252 189 284 94 346 32 410 0;126 662 346 662;567 662 756 662;315 1040 472 850;315 1040 284 1008 472 850"],"\u00da":[756,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662;252 662 252 189 284 94 346 32 410 0;126 662 346 662;567 662 756 662;693 1071 536 882;693 1071 724 1040 536 882"],"\u00db":[756,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662;252 662 252 189 284 94 346 32 410 0;126 662 346 662;567 662 756 662;299 788 425 866 551 788;299 788 425 850 551 788"],"\u00dc":[756,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662;252 662 252 189 284 94 346 32 410 0;126 662 346 662;567 662 756 662;348 945 316 914 348 882 379 914 348 945;597 945 566 914 597 882 629 914 597 945"],"\u00dd":[662,"158 662 378 315 378 0;189 662 410 315 410 0;630 662 410 315;94 662 284 662;504 662 693 662;284 0 504 0;646 1071 488 882;646 1071 677 1040 488 882"],"\u00e0":[630,"220 378 220 346 189 346 189 378 220 410 284 441 410 441 472 410 504 378 536 315 536 94 567 32 598 0;504 378 504 94 536 32 598 0 630 0;504 315 472 284 284 252 189 220 158 158 158 94 189 32 284 0 378 0 441 32 504 94;284 252 220 220 189 158 189 94 220 32 284 0;220 819 378 630;220 819 189 788 378 630"],"\u00e1":[630,"220 378 220 346 189 346 189 378 220 410 284 441 410 441 472 410 504 378 536 315 536 94 567 32 598 0;504 378 504 94 536 32 598 0 630 0;504 315 472 284 284 252 189 220 158 158 158 94 189 32 284 0 378 0 441 32 504 94;284 252 220 220 189 158 189 94 220 32 284 0;536 788 378 598;536 788 567 756 378 598"],"\u00e2":[630,"220 378 220 346 189 346 189 378 220 410 284 441 410 441 472 410 504 378 536 315 536 94 567 32 598 0;504 378 504 94 536 32 598 0 630 0;504 315 472 284 284 252 189 220 158 158 158 94 189 32 284 0 378 0 441 32 504 94;284 252 220 220 189 158 189 94 220 32 284 0;268 536 394 614 520 536;268 536 394 598 520 536"],"\u00e3":[630,"220 378 220 346 189 346 189 378 220 410 284 441 410 441 472 410 504 378 536 315 536 94 567 32 598 0;504 378 504 94 536 32 598 0 630 0;504 315 472 284 284 252 189 220 158 158 158 94 189 32 284 0 378 0 441 32 504 94;284 252 220 220 189 158 189 94 220 32 284 0;202 605 202 643 220 699 258 718 296 718 334 699 410 643 447 624 485 624 523 643 542 680;202 643 220 680 258 699 296 699 334 680 410 624 447 605 485 605 523 624 542 680 542 718"],"\u00e4":[630,"220 378 220 346 189 346 189 378 220 410 284 441 410 441 472 410 504 378 536 315 536 94 567 32 598 0;504 378 504 94 536 32 598 0 630 0;504 315 472 284 284 252 189 220 158 158 158 94 189 32 284 0 378 0 441 32 504 94;284 252 220 220 189 158 189 94 220 32 284 0;279 724 248 693 279 662 311 693 279 724;540 724 508 693 540 662 571 693 540 724"],"\u00e5":[630,"220 378 220 346 189 346 189 378 220 410 284 441 410 441 472 410 504 378 536 315 536 94 567 32 598 0;504 378 504 94 536 32 598 0 630 0;504 315 472 284 284 252 189 220 158 158 158 94 189 32 284 0 378 0 441 32 504 94;284 252 220 220 189 158 189 94 220 32 284 0;331 860 302 850 284 832 274 813 265 775 265 747 274 709 284 690 302 671 331 662 350 662 378 671 397 690 406 709 416 747 416 775 406 813 397 832 378 850 350 860 331 860;331 860 312 850 293 832 284 813 274 775 274 747 284 709 293 690 312 671 331 662;350 662 369 671 387 690 397 709 406 747 406 775 397 813 387 832 369 850 350 860"],"\u00e8":[598,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94;536 252 536 346 504 410;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;205 819 362 630;205 819 173 788 362 630"],"\u00e9":[598,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94;536 252 536 346 504 410;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;520 788 362 598;520 788 551 756 362 598"],"\u00ea":[598,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94;536 252 536 346 504 410;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;260 536 386 614 512 536;260 536 386 598 512 536"],"\u00eb":[598,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94;536 252 536 346 504 410;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;263 724 231 693 263 662 294 693 263 724;525 724 493 693 525 662 556 693 525 724"],"\u00ec":[346,"220 441 220 0;252 441 252 0;126 441 252 441;126 0 346 0;79 819 236 630;79 819 47 788 236 630"],"\u00ed":[346,"220 441 220 0;252 441 252 0;126 441 252 441;126 0 346 0;394 788 236 598;394 788 425 756 236 598"],"\u00ee":[346,"220 441 220 0;252 441 252 0;126 441 252 441;126 0 346 0;118 536 244 614 370 536;118 536 244 598 370 536"],"\u00ef":[346,"220 441 220 0;252 441 252 0;126 441 252 441;126 0 346 0;148 724 116 693 148 662 179 693 148 724;388 724 356 693 388 662 419 693 388 724"],"\u00f1":[693,"220 441 220 0;252 441 252 0;252 346 315 410 410 441 472 441 567 410 598 346 598 0;472 441 536 410 567 346 567 0;126 441 252 441;126 0 346 0;472 0 693 0;214 605 214 643 233 699 271 718 309 718 346 699 422 643 460 624 498 624 535 643 554 680;214 643 233 680 271 699 309 699 346 680 422 624 460 605 498 605 535 624 554 680 554 718"],"\u00f2":[630,"346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94 598 189 598 252 567 346 504 410 410 441 346 441;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;410 0 472 32 536 94 567 189 567 252 536 346 472 410 410 441;220 819 378 630;220 819 189 788 378 630"],"\u00f3":[630,"346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94 598 189 598 252 567 346 504 410 410 441 346 441;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;410 0 472 32 536 94 567 189 567 252 536 346 472 410 410 441;536 788 378 598;536 788 567 756 378 598"],"\u00f4":[630,"346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94 598 189 598 252 567 346 504 410 410 441 346 441;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;410 0 472 32 536 94 567 189 567 252 536 346 472 410 410 441;268 536 394 614 520 536;268 536 394 598 520 536"],"\u00f5":[630,"346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94 598 189 598 252 567 346 504 410 410 441 346 441;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;410 0 472 32 536 94 567 189 567 252 536 346 472 410 410 441;202 605 202 643 220 699 258 718 296 718 334 699 410 643 447 624 485 624 523 643 542 680;202 643 220 680 258 699 296 699 334 680 410 624 447 605 485 605 523 624 542 680 542 718"],"\u00f6":[630,"346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94 598 189 598 252 567 346 504 410 410 441 346 441;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;410 0 472 32 536 94 567 189 567 252 536 346 472 410 410 441;280 724 249 693 280 662 312 693 280 724;539 724 507 693 539 662 570 693 539 724"],"\u00f7":[614,"346 567 315 536 346 504 378 536 346 567;346 252 315 220 346 189 378 220 346 252;142 378 567 378"],"\u00f8":[630,"346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94 598 189 598 252 567 346 504 410 410 441 346 441;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;410 0 472 32 536 94 567 189 567 252 536 346 472 410 410 441;551 551 154 -154"],"\u00f9":[693,"220 441 220 94 252 32 346 0 410 0 504 32 567 94;252 441 252 94 284 32 346 0;567 441 567 0;598 441 598 0;126 441 252 441;472 441 598 441;567 0 693 0;252 819 410 630;252 819 220 788 410 630"],"\u00fa":[693,"220 441 220 94 252 32 346 0 410 0 504 32 567 94;252 441 252 94 284 32 346 0;567 441 567 0;598 441 598 0;126 441 252 441;472 441 598 441;567 0 693 0;567 788 410 598;567 788 598 756 410 598"],"\u00fb":[693,"220 441 220 94 252 32 346 0 410 0 504 32 567 94;252 441 252 94 284 32 346 0;567 441 567 0;598 441 598 0;126 441 252 441;472 441 598 441;567 0 693 0;284 536 410 614 536 536;284 536 410 598 536 536"],"\u00fc":[693,"220 441 220 94 252 32 346 0 410 0 504 32 567 94;252 441 252 94 284 32 346 0;567 441 567 0;598 441 598 0;126 441 252 441;472 441 598 441;567 0 693 0;320 724 289 693 320 662 352 693 320 724;562 724 530 693 562 662 593 693 562 724"],"\u00fd":[598,"189 441 378 0;220 441 378 63;567 441 378 0 315 -126 252 -189 189 -220 158 -220 126 -189 158 -158 189 -189;126 441 315 441;441 441 630 441;520 788 362 598;520 788 551 756 362 598"],"\u00ff":[598,"189 441 378 0;220 441 378 63;567 441 378 0 315 -126 252 -189 189 -220 158 -220 126 -189 158 -158 189 -189;126 441 315 441;441 441 630 441;271 724 240 693 271 662 303 693 271 724;516 724 485 693 516 662 548 693 516 724"],"\u2013":[614,"142 284 567 284"],"\u2014":[819,"189 284 756 284"],"\u201c":[472,"198 709 269 539;198 709 184 680 269 539;340 709 411 539;340 709 326 680 411 539"],"\u201d":[472,"170 652 99 482;170 652 184 624 99 482;312 652 241 482;312 652 326 624 241 482"],"\u2039":[302,"277 454 76 227 277 0"],"\u203a":[302,"76 454 277 227 76 0"],"\u20ac":[662,"598 567 630 472 630 662 598 567 536 630 441 662 378 662 284 630 220 567 189 504 158 410 158 252 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158;378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0;94 227 435 227;94 302 435 302"],"\u0178":[662,"158 662 378 315 378 0;189 662 410 315 410 0;630 662 410 315;94 662 284 662;504 662 693 662;284 0 504 0;301 945 270 914 301 882 333 914 301 945;549 945 518 914 549 882 581 914 549 945"],"\u00b8":[662,"412 2 -5 410 -17 411 -33 411 -33 464 -63 441 -172 304 -110 346 -110 394 -124 404 -97 416 -60 377 -51 378 0"],"\u00e7":[598,"401 -46 454 -76 441 -172 304 -110 346 -110 394 -124 404 -97 416 -60 377 -51 378 -2 -5 386 -25 391 -30 401 -46;536 346 504 315 536 284 567 315 567 346 504 410 441 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0"],"\u00a3":[567,"174 252 458 252;126 0 598 0 598 189 567 0;220 0 220 465 220 620 260 662 398 662 438 500 438 662 403 662;252 0 252 0 252 369 252 465 252 560 273 643 393 656"],"\u00df":[693,"468 662 531 630 562 598 594 536 594 472 562 410 531 378 468 346;250 0 126 0;504 346 567 315 598 284 630 220 630 126 598 63 567 32 504 0;464 346 504 346 598 315 630 284 662 220 662 126 630 63 598 32 504 0 382 0 382 110;468 346 562 378 594 410 626 472 626 536 594 598 562 630 468 662 416 662 378 662 284 630 252 598 220 536 220 447 220 0;378 662 315 630 284 598 252 536 252 457 252 0"],"\u00c7":[662,"412 2 -5 410 -17 411 -33 411 -33 464 -63 441 -172 304 -110 346 -110 394 -124 404 -97 416 -60 377 -51 378 0;598 567 630 472 630 662 598 567 536 630 441 662 378 662 284 630 220 567 189 504 158 410 158 252 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158;378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0"]}}, {});
