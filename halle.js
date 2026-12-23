/* The hall around the board. heute.js (the board, unchanged) runs after this file; everything here only looks at the board from outside.
   Without this file the page still stands and plays. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var hall = $("halle"), root = $("heute"), field = $("h-feld"), lamps = $("lampen"), after = $("h-danach");
  if (!hall) return;
  /* nothing moves where nobody looks */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (l) { l.forEach(function (x) { x.target.classList.toggle("ruht", !x.isIntersecting); }); });
    io.observe(hall); if ($("apps")) io.observe($("apps"));
  }
  if (!root) return;
  /* This page writes nothing down unless the privacy page says so (data-merkt, set by site.py together with that sentence). Then it does not read
     either what the page of the tile has kept: a board solved here would jump back to the state kept there when the reader returns. */
  if (!root.hasAttribute("data-merkt")) try { Storage.prototype.getItem = Storage.prototype.setItem = function () { throw new Error("this page remembers nothing"); }; } catch (e) { /* no storage at all */ }

  var calm = window.matchMedia("(prefers-reduced-motion: reduce)"), N = 48, touched = false, turn = 0, done = false;
  function begin() { if (touched) return; touched = true; hall.classList.add("spielt"); }
  field.addEventListener("pointerdown", begin, true);
  field.addEventListener("keydown", begin, true);
  field.addEventListener("click", begin, true);   /* a screen reader or a switch clicks without a pointer */

  /* lamps, light, sign and floor follow the board */
  function look() {
    var tiles = field.querySelectorAll("svg > g > g > g .kern").length, on = field.querySelectorAll("svg > g > g > g.an").length;
    if (after.hidden !== $("h-weiter").hidden) after.hidden = !after.hidden;   /* only a real change: every write calls this function again */
    var solved = root.classList.contains("geloest") || !after.hidden, k = solved ? N : touched && tiles ? Math.round(on / tiles * N * 0.9) : 0;
    lamps.setAttribute("stroke-dasharray", new Array(k + 1).join("0 1 ") + "0 " + 2 * N);
    if (solved === done) return;
    done = solved;
    if (solved) {   /* the light starts where the line ends */
      var r = field.querySelector(".ring"), h = hall.getBoundingClientRect();
      if (r) { r = r.getBoundingClientRect(); hall.style.setProperty("--rx", r.left + r.width / 2 - h.left + "px"); hall.style.setProperty("--ry", r.top + r.height / 2 - h.top + "px"); void hall.offsetWidth; }
    }
    hall.classList.toggle("fertig", solved); hall.classList.toggle("geloest", solved);
  }
  document.addEventListener("DOMContentLoaded", function () {
    /* before the first tile the practice board lies there at once */
    var tag = location.protocol === "file:" && /[#&]tag=(\d{8})/.exec(location.hash), d = new Date(), day = tag ? +tag[1] : d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    if (window.MMTage && day < window.MMTage.first) { hall.classList.add("frueh"); if (root.classList.contains("leer")) $("h-leer-ueben").click(); $("h-skip").hidden = true; }
    new MutationObserver(look).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden"] });
    look();
    if (hall.classList.contains("frueh")) $("h-ueben").addEventListener("click", function () { $("h-skip").hidden = true; });
  });

  /* until somebody plays, the board shows what it is: one loose tile after the other lifts and tries a turn */
  function nudge() {
    if (touched || done || calm.matches || document.hidden || hall.classList.contains("ruht")) return;
    var loose = [].filter.call(field.querySelectorAll("svg > g > g > g"), function (g) { return g.querySelector(".kern") && !g.classList.contains("an"); });
    if (!loose.length) return;
    var g = loose[turn++ % loose.length];
    if (g.animate) g.animate([{ transform: "none" }, { transform: "scale(1.05) rotate(24deg)", offset: 0.4 }, { transform: "scale(1.05) rotate(-5deg)", offset: 0.75 }, { transform: "none" }], { duration: 620, easing: "ease-in-out" });
  }
  setTimeout(nudge, 700); setInterval(nudge, 1500);
})();
