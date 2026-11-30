/* Only Farms: menu button, and the shared form sender used by submit, contact and record inquiries. */
(function () {
  "use strict";
  var btn = document.querySelector(".menu-btn"), nav = document.getElementById("nav");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { nav.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); btn.focus(); } });
  }

  // ---- forms ----
  // Messages go privately to the project inbox through FormSubmit. The address is stored scrambled
  // (reversed base64) so harvesting bots can't read it. After the first message FormSubmit sends the
  // owner a random alias: put it in ALIAS and the address leaves this file entirely.
  var ALIAS = "";
  var SCRAMBLED = "==QbvNmLslWYtdGQxUzMwkGbhNma";
  function inbox() { try { return ALIAS || atob(SCRAMBLED.split("").reverse().join("")); } catch (e) { return ""; } }
  var SUBJECTS = { submit: "Only Farms: new record submitted", contact: "Only Farms: message", inquiry: "Only Farms: question about a record" };

  function collect(form) {
    var out = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.disabled || el.type === "submit" || el.type === "button") return;
      if ((el.type === "checkbox" || el.type === "radio") && !el.checked) return;
      var label = el.getAttribute("data-label") || el.name;
      var v = el.value.trim();
      if (!v) return;
      out[label] = out[label] ? out[label] + ", " + v : v;
    });
    return out;
  }
  window.OF = window.OF || {};
  window.OF.collect = collect;

  Array.prototype.forEach.call(document.querySelectorAll("form.of-form[data-form]"), function (form) {
    var kind = form.getAttribute("data-form"), status = form.querySelector(".form-status");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.querySelector('[name="_honey"]') && form.querySelector('[name="_honey"]').value) return;
      var bad = Array.prototype.filter.call(form.querySelectorAll("[required]"), function (el) { return el.type === "checkbox" ? !el.checked : !el.value.trim(); });
      if (bad.length) { status.className = "form-status err"; status.textContent = "Please fill in the marked fields."; bad[0].focus(); return; }
      var email = form.querySelector('input[type="email"]');
      if (email && email.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { status.className = "form-status err"; status.textContent = "That email address doesn't look right."; email.focus(); return; }
      var data = collect(form);
      if (kind === "submit" && window.OF.recordJson) data["Record as JSON"] = window.OF.recordJson();
      if (form.getAttribute("data-record")) data["Record"] = form.getAttribute("data-record") + " — " + location.href;
      data._subject = SUBJECTS[kind] || "Only Farms";
      data._template = "table";
      data._captcha = "false";
      if (data.email || data["Your email"]) data._replyto = data.email || data["Your email"];
      var b = form.querySelector('button[type="submit"]');
      b.disabled = true; status.className = "form-status"; status.textContent = "Sending…";
      fetch("https://formsubmit.co/ajax/" + inbox(), { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || String(j.success) === "false") throw new Error(j.message || "send failed"); }); })
        .then(function () {
          status.className = "form-status ok";
          status.textContent = kind === "submit" ? "Thank you. Your record is in the review queue. We'll write back if we have questions." : "Thank you. Your message is on its way.";
          form.reset(); form.dispatchEvent(new Event("of:sent"));
        })
        .catch(function () { status.className = "form-status err"; status.textContent = "That didn't send. Please try again in a minute."; })
        .then(function () { b.disabled = false; });
    });
  });
})();
