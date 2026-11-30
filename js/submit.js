/* Submit a record: fills the type list and the category's fields from data/categories.json,
   and attaches a draft record (public fields only) to the email so a moderator can publish it quickly. */
(function () {
  "use strict";
  var form = document.getElementById("submit-form");
  if (!form) return;
  var typeSel = document.getElementById("s-type"), attrs = document.getElementById("s-attrs"), CATS = null;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  function cat() { var c = form.querySelector('input[name="category"]:checked'); return c ? c.value : ""; }
  function draw() {
    var c = cat(), def = CATS && CATS[c];
    if (!def) return;
    typeSel.innerHTML = '<option value="">Choose a type</option>' + def.types.map(function (t) { return "<option>" + esc(t) + "</option>"; }).join("");
    attrs.innerHTML = def.attributes.map(function (a) {
      var req = a.required ? ' required' : "", star = a.required ? ' <span class="req">*</span>' : "";
      var unit = a.unit ? " (" + a.unit + ")" : "";
      var input = a.type === "enum"
        ? '<select name="attr_' + a.key + '" data-label="' + esc(a.label) + '"' + req + '><option value="">Choose</option>' + a.options.map(function (o) { return "<option>" + esc(o) + "</option>"; }).join("") + "</select>"
        : '<input name="attr_' + a.key + '" data-label="' + esc(a.label) + '"' + req + (a.type === "number" ? ' type="number" min="0" inputmode="decimal"' : ' maxlength="300"') + ">";
      return "<label>" + esc(a.label) + unit + star + input + "</label>";
    }).join("");
    var pre = form.querySelector('select[name="precision"]');
    pre.disabled = c === "livestock";
    if (c === "livestock") pre.value = "county";
  }
  form.addEventListener("change", function (e) { if (e.target.name === "category") draw(); });

  // public draft attached to the email (no name or email in it)
  window.OF = window.OF || {};
  window.OF.recordJson = function () {
    var c = cat(), def = CATS[c] || { attributes: [] }, get = function (n) { var el = form.elements[n]; return el ? el.value.trim() : ""; };
    var a = {};
    def.attributes.forEach(function (d) { var v = get("attr_" + d.key); if (v !== "") a[d.key] = d.type === "number" ? Number(v) : v; });
    return JSON.stringify({
      category: c, type: get("type"), title: get("title"), summary: get("summary"), description: get("description"),
      attributes: a, price_text: get("price_text") || undefined, county: get("county"), state: get("state"),
      location_precision: c === "livestock" ? "county" : get("precision") || "county", contributor: get("display_name") || "Contributor",
      source: "user", status: "pending"
    }, null, 2);
  };

  fetch("data/categories.json").then(function (r) { return r.json(); }).then(function (j) {
    CATS = j;
    var want = new URLSearchParams(location.search).get("c");
    if (want) { var r = form.querySelector('input[name="category"][value="' + want + '"]'); if (r) r.checked = true; }
    draw();
  });
  form.addEventListener("of:sent", function () { typeSel.innerHTML = '<option value="">Choose a category first</option>'; attrs.innerHTML = ""; });
})();
