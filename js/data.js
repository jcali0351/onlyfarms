/* Open data page: list the dated snapshots from data/exports.json */
(function () {
  "use strict";
  var t = document.querySelector("#d-snaps tbody");
  if (!t) return;
  fetch("data/exports.json").then(function (r) { return r.json(); }).then(function (list) {
    t.innerHTML = list.map(function (s) {
      return '<tr><td><a href="data/' + s.file + '">' + s.file + "</a><br><span class=\"small\">" + Math.round(s.bytes / 1024) + ' KB</span></td><td>' + s.records + '</td><td><code style="word-break:break-all;font-size:.8rem">' + s.sha256 + "</code></td></tr>";
    }).join("") || '<tr><td colspan="3">No snapshots yet.</td></tr>';
  }).catch(function () { t.innerHTML = '<tr><td colspan="3">Could not load the list.</td></tr>'; });
})();
