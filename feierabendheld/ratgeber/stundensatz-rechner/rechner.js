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
    var unplausibel = [];
    if (tageWoche > 7) unplausibel.push("höchstens 7 Arbeitstage pro Woche");
    if (stdTag > 24) unplausibel.push("höchstens 24 Stunden pro Tag");
    if (produktiv > 100) unplausibel.push("höchstens 100 % verrechenbare Stunden");
    if (lohn > 10000000 || gemein > 10000000) unplausibel.push("Lohn und Gemeinkosten höchstens 10 Millionen Euro im Jahr");
    if (zuschlag > 200) unplausibel.push("Zuschlag höchstens 200 %");
    if ([tageWoche, stdTag, feiertage, urlaub, krank, produktiv, lohn, gemein, zuschlag].some(function (x) { return x < 0; })) unplausibel.push("keine negativen Werte");
    var ok = !unplausibel.length && [tage, std, kosten, zuschlag].every(isFinite) && tage > 0 && std >= 100 && kosten >= 0 && zuschlag >= 0;
    if (unplausibel.length) { ["o-tage", "o-std", "o-kosten", "o-netto", "o-brutto"].forEach(function (i) { out(i, "–"); }); out("o-hint", "Bitte prüf deine Angaben: " + unplausibel.join(", ") + "."); return; }
    out("o-tage", isFinite(tage) && tage > 0 ? num.format(tage) : "–");
    out("o-std", isFinite(std) && std > 0 ? num.format(std) : "–");
    var offen = ["tageWoche", "stdTag", "feiertage", "urlaub", "krank", "produktiv", "lohn", "gemein", "zuschlag"].filter(function (id) { return !isFinite(v(id)); })
      .map(function (id) { var l = f.querySelector('label[for="' + id + '"]'); return l ? l.firstChild.textContent.trim() : id; });
    out("o-hint", offen.length ? "Noch offen: " + offen.join(", ") + "." : (ok ? "" : "Bitte prüf deine Angaben: Es bleiben weniger als 100 verrechenbare Stunden im Jahr übrig."));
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
