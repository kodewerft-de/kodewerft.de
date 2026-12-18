(function () {
  var f = document.getElementById("rechner");
  if (!f) return;
  var eur = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
  var num = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });
  function v(id) { var x = parseFloat(f.elements[id].value); return isFinite(x) ? x : NaN; }
  function out(id, t) { document.getElementById(id).textContent = t; }
  function run() {
    var tageWoche = v("tageWoche"), stdTag = v("stdTag"), feiertage = v("feiertage"), urlaub = v("urlaub"), krank = v("krank"),
        produktiv = v("produktiv"), lohn = v("lohn"), gemein = v("gemein"), zuschlag = v("zuschlag");
    var tage = tageWoche * 52 - feiertage - urlaub - krank;
    var std = tage * stdTag * produktiv / 100;
    var kosten = lohn + gemein;
    var ok = [tage, std, kosten, zuschlag].every(isFinite) && tage > 0 && std > 0 && kosten >= 0 && zuschlag >= 0;
    out("o-tage", isFinite(tage) && tage > 0 ? num.format(tage) : "–");
    out("o-std", isFinite(std) && std > 0 ? num.format(std) : "–");
    var offen = ["tageWoche", "stdTag", "feiertage", "urlaub", "krank", "produktiv", "lohn", "gemein", "zuschlag"].filter(function (id) { return !isFinite(v(id)); })
      .map(function (id) { var l = f.querySelector('label[for="' + id + '"]'); return l ? l.firstChild.textContent.trim() : id; });
    out("o-hint", offen.length ? "Noch offen: " + offen.join(", ") + "." : (ok ? "" : "Bitte prüf deine Angaben: Es bleiben keine verrechenbaren Stunden übrig."));
    if (!ok) { ["o-kosten", "o-netto", "o-brutto"].forEach(function (i) { out(i, "–"); }); return; }
    var proStd = kosten / std, netto = proStd * (1 + zuschlag / 100);
    out("o-kosten", eur.format(proStd));
    out("o-netto", eur.format(netto));
    out("o-brutto", f.elements.ust.checked ? eur.format(netto * 1.19) : "keine USt");
  }
  f.addEventListener("input", run);
  f.addEventListener("submit", function (e) { e.preventDefault(); });
  run();
})();
