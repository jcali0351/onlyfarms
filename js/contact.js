/* Contact page: preselect the topic and record from links like contact.html?topic=flag&record=of-equip-0001 */
(function () {
  "use strict";
  var p = new URLSearchParams(location.search), t = document.getElementById("c-topic"), r = document.getElementById("c-record");
  if (t && p.get("topic") && t.querySelector('option[value="' + p.get("topic").replace(/[^a-z]/g, "") + '"]')) t.value = p.get("topic");
  if (r && p.get("record")) r.value = p.get("record").slice(0, 40);
})();
