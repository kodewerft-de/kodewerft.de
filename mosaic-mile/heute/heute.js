/* Mosaic Mile, the rule of the daily tile. The same steps as in the app (SpacerBoard.swift, Game.swift); no page in here. */
var MM = (function () {
  "use strict";
  var ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  var HOLE = 0, END = 3, BRIDGE = 4;
  var ROT = [[0], [5, 10], [3, 6, 12, 9], [1, 2, 4, 8], [15]];

  function turn(m) { return ((m << 1) | (m >> 3)) & 15; }
  function back(m) { return turn(turn(m)); }

  /* one board out of the text of tage.js; without `make` only its length is read */
  function read(s, at, make) {
    function v() { return ABC.indexOf(s.charAt(at++)); }
    var n = v(), lines = v(), i, c, b = null;
    if (make) {
      b = { n: n, lines: lines, shape: [], start: [], fixed: [], src: [], snk: [], spacers: [] };
      for (i = 0; i < n * n; i++) { c = v(); b.shape.push(c >> 2); b.start.push(ROT[c >> 2][c & 3]); b.fixed.push(false); }
      for (i = 0; i < lines; i++) { b.src.push(v()); b.snk.push(v()); }
      for (i = 0; i < (n - 1) * (n - 1); i++) b.spacers.push(-1);
    } else at += n * n + 2 * lines;
    c = v(); while (c-- > 0) { i = v(); if (b) b.fixed[i] = true; }
    c = v(); while (c-- > 0) { i = v(); var k = v(); if (b) b.spacers[i] = k; }
    return { board: b, end: at };
  }

  /* the file of days: board 0 is the lesson */
  function book(data) {
    var places = [], at = 0;
    for (var i = 0; i <= data.days; i++) { places.push(at); at = read(data.s, at, false).end; }
    if (at !== data.s.length) throw new Error("tage.js");
    function get(k) { return play(read(data.s, places[k], true).board); }
    return {
      first: data.first, days: data.days,
      lesson: function () { return get(0); },
      day: function (d) { var i = count(data.first, d); return i >= 0 && i < data.days ? get(i + 1) : null; }
    };
  }

  function utc(d) { return Date.UTC(Math.floor(d / 10000), Math.floor(d / 100) % 100 - 1, d % 100); }
  /* days between two dates written yyyymmdd */
  function count(a, b) { return Math.round((utc(b) - utc(a)) / 864e5); }
  function plus(d, k) { var t = new Date(utc(d) + k * 864e5); return t.getUTCFullYear() * 10000 + (t.getUTCMonth() + 1) * 100 + t.getUTCDate(); }

  function around(s, n) { var i = Math.floor(s / (n - 1)) * n + s % (n - 1); return [i, i + 1, i + n, i + n + 1]; }

  /* the board as it is played: what turns, what can be laid aside, what lies dull around a 0 */
  function play(b) {
    var N = b.n * b.n;
    b.role = []; b.color = []; b.locked = b.fixed.slice(); b.dead = [];
    for (var i = 0; i < N; i++) {
      var a = b.src.indexOf(i), z = b.snk.indexOf(i);
      b.role.push(b.shape[i] === HOLE ? "pit" : a >= 0 ? "source" : z >= 0 ? "sink" : "path");
      b.color.push(a >= 0 ? a : z);
      b.dead.push(false);
    }
    b.spacers.forEach(function (k, s) {
      if (k === 0) around(s, b.n).forEach(function (i) { if (b.role[i] === "path") b.dead[i] = b.locked[i] = true; });
    });
    b.turns = b.role.map(function (r, i) { return r !== "pit" && !b.locked[i] && b.shape[i] !== BRIDGE; });
    b.loose = b.role.map(function (r, i) { return r === "path" && !b.locked[i]; });
    return b;
  }

  function neighbor(n, i, bit) {
    if (bit === 1) return i >= n ? i - n : -1;
    if (bit === 2) return i % n < n - 1 ? i + 1 : -1;
    if (bit === 4) return i < n * (n - 1) ? i + n : -1;
    return i % n > 0 ? i - 1 : -1;
  }

  /* Glaze runs from every filled shape as far as the channels meet. Solved when every line reaches the ring of its shape and every
     spacer has its number. Two channels a tile: 2i up and down (or the only one), 2i+1 from side to side of a bridge. */
  function evaluate(b, masks, aside) {
    var n = b.n, N = n * n, pig = [], far = [], ok = true, home = 0, i, c;
    for (i = 0; i < 2 * N; i++) { pig.push(-1); far.push(0); }
    for (c = 0; c < b.lines; c++) {
      i = b.src[c];
      var out = masks[i], step = 0, there = false;
      pig[2 * i] = c;
      while (step < 2 * N && out) {
        step++;
        var from = back(out), j = neighbor(n, i, out);
        if (j < 0 || !(masks[j] & from) || b.role[j] === "pit" || aside[j] || b.dead[j]) break;
        if (b.role[j] !== "path") {
          if (b.role[j] === "sink" && b.color[j] === c) { pig[2 * j] = c; far[2 * j] = step; there = true; }
          break;
        }
        var bridge = b.shape[j] === BRIDGE, s = bridge && (out & 10) ? 2 * j + 1 : 2 * j;
        if (pig[s] < 0 || step < far[s]) { pig[s] = c; far[s] = step; }   /* two glazes in one channel meet in the middle */
        if (!bridge) out = masks[j] & ~from;
        i = j;
      }
      if (there) home++; else ok = false;
    }
    var e = { lit: [], lit2: [], on: [], dist: [], got: [], home: home, solved: false };
    for (i = 0; i < N; i++) {
      e.lit.push(pig[2 * i]); e.lit2.push(pig[2 * i + 1]);
      e.on.push(pig[2 * i] >= 0 || pig[2 * i + 1] >= 0);
      e.dist.push(pig[2 * i] >= 0 ? far[2 * i] : far[2 * i + 1]);
    }
    b.spacers.forEach(function (k, s) {
      var g = k < 0 ? 0 : around(s, n).filter(function (i) { return e.on[i]; }).length;
      e.got.push(g);
      if (k >= 0 && g !== k) ok = false;
    });
    e.solved = ok;
    return e;
  }

  /* what was kept belongs to this board: every tile only a turn of itself */
  function fits(b, masks) {
    return !!masks && masks.length === b.n * b.n && b.shape.every(function (s, i) { return ROT[s].indexOf(masks[i]) >= 0 && (b.turns[i] || masks[i] === b.start[i]); });
  }

  /* second thoughts: coming back to a tile that had been left. Turning on is free. */
  function thought(t, i) {
    var again = i !== t.last && t.seen.indexOf(i) >= 0;
    return { count: t.count + (again ? 1 : 0), last: i, seen: t.seen.indexOf(i) >= 0 ? t.seen : t.seen.concat(i) };
  }
  function gloss(n) { return n >= 7 ? 4 : 2; }
  function satin(n) { return Math.max(gloss(n) + 2, Math.floor(n * n / 4)); }
  function grade(count, n) { return count <= gloss(n) ? 3 : count <= satin(n) ? 2 : 1; }

  return { ROT: ROT, HOLE: HOLE, END: END, BRIDGE: BRIDGE, turn: turn, back: back, read: read, book: book, count: count, plus: plus, around: around,
           evaluate: evaluate, fits: fits, thought: thought, gloss: gloss, satin: satin, grade: grade };
})();
/* Mosaic Mile, the tile of the day in the browser. Nothing leaves this page: what it remembers lies in this browser's localStorage. */
(function () {
  "use strict";
  var root = document.getElementById("heute");
  if (!root) return;
  var de = document.documentElement.lang === "de", $ = function (id) { return document.getElementById(id); };
  var T = de ? {
    first: "Tipp auf eine Fliese: Sie dreht sich um ein Viertel. Bring die Linie vom gefüllten Kreis zum Ring.",
    number: "Die Zahl sagt, über wie viele der vier Fliesen um sie herum die Linie läuft.",
    left: "Wische auf einer Fliese nach links, und sie dreht sich nach links.",
    again: "Zurück auf einer Fliese, die du verlassen hattest: einmal umentschieden. Weiterdrehen kostet nichts.",
    detour: "Am Ring! Aber die 4 will alle vier Fliesen um sich herum. Nimm den Umweg.",
    whole: "Das ist die ganze Regel. Die Zahlen zeigen den Weg.",
    skip: "Überspringen", go: "Weiter zur Tagesfliese", small: "Erst eine kleine Übung",
    ideas: { bridge: "Eine Brücke führt eine Linie über die andere. Trägt sie Glasur, dann längs und quer.", laid: "Eine Fliese mit vier Schrauben liegt schon richtig: Eine Linie läuft darüber.",
      pit: "Durch eine Baumscheibe läuft keine Linie.", two: "Jede Linie läuft von ihrer gefüllten Form zum Ring derselben Form.", hold: "Läuft über eine Fliese keine Linie? Halte sie gedrückt, um sie beiseitezulegen." },
    nearly: function (l, k) { return (l > 1 ? "Alle Linien sind am Ring, aber " : "Die Linie ist am Ring, aber ") + (k.length > 1 ? "diese Zahlen stimmen noch nicht: " + k.join(", ") + "." : "die " + k[0] + " stimmt noch nicht."); },
    counts: function (c, n) { return "× umentschieden, " + (c <= MM.gloss(n) ? "glänzend bis " + MM.gloss(n) : c <= MM.satin(n) ? "seidenmatt bis " + MM.satin(n) : "ab hier matt"); },
    grade: ["", "Matt", "Seidenmatt", "Glänzend"],
    thoughts: function (c) { return c ? c + "-mal umentschieden" : "Nie umentschieden"; }, thoughtsIn: function (c) { return c ? c + "-mal umentschieden" : "nie umentschieden"; },
    lines: function (l) { return l + (l === 1 ? " Linie" : " Linien"); }, spacers: "Fugenkreuze ", noHint: "ohne Hinweis",
    share: "Ergebnis teilen", copy: "Ergebnis kopieren", copied: "Kopiert. Der Lösungsweg steht nicht darin.", byHand: "Zum Kopieren markiert:",
    tomorrow: "Morgen", days: function (d) { return d > 1 ? d + " Tage in Folge auf diesem Gerät" : "Deine Fliesen auf diesem Gerät"; }, firstDay: "Deine erste Fliese auf diesem Gerät", strip: function (k) { return k + " von 7 Tagen gelöst"; },
    solved: "Gelöst.", newTile: "Die Fliese von heute ist da.", toNew: "Zur Fliese von heute",
    before: function (d) { return "Die erste Fliese liegt am " + d + " bereit. Die Übung kannst du schon spielen."; },
    after: "Für heute liegt hier keine Fliese bereit. In der App gibt es eine.", clock: "Zeigt dein Gerät das richtige Datum?", practise: "Zur Übung", done: "Zurück",
    row: "Reihe ", col: ", Spalte ", dirs: ["oben", "rechts", "unten", "links"], and: " und ", open: ", offen nach ",
    shape: ["Kreis", "Raute", "Dreieck", "Sechseck"], source: function (s) { return "Anfang der Linie, gefüllte Form: " + s; }, sink: function (s) { return "Ende der Linie, Ring: " + s; },
    kinds: ["Baumscheibe", "Gerade", "Bogen", "Endstück", "Brücke"], aside: "Beiseitegelegt.", joined: function (s) { return "Verbunden mit: " + s + "."; }, loose: "Nicht verbunden.", laid: "Liegt fest.",
    corner: ["Fugenkreuz unten rechts", "Fugenkreuz unten links", "Fugenkreuz oben rechts", "Fugenkreuz oben links"], glazed: function (k, g) { return " " + k + ", davon " + g + " glasiert."; }, board: "Spielfeld", undone: "Zurückgenommen."
  } : {
    first: "Tap a tile: it makes a quarter turn. Bring the line from the filled circle to the ring.",
    number: "The number says how many of its four tiles the line runs over.",
    left: "Swipe a tile to the left, and it turns to the left.",
    again: "Back on a tile you had left: that is a second thought. Turning the same tile further is free.",
    detour: "At the ring! But the 4 wants all four tiles around it. Take the long way round.",
    whole: "That is the whole rule. The numbers show the way.",
    skip: "Skip", go: "On to the tile of the day", small: "First, a little practice",
    ideas: { bridge: "A bridge carries one line over the other. When it is glazed, it is crossed both ways.", laid: "A tile with four screws already lies right: a line runs over it.",
      pit: "No line runs through a tree pit.", two: "Every line runs from its filled shape to the ring of the same shape.", hold: "Does no line run over a tile? Hold it to lay it aside." },
    nearly: function (l, k) { return (l > 1 ? "Every line is at its ring, but " : "The line is at the ring, but ") + (k.length > 1 ? "these numbers are not right yet: " + k.join(", ") + "." : "the " + k[0] + " is not right yet."); },
    counts: function (c, n) { return (c === 1 ? "second thought, " : "second thoughts, ") + (c <= MM.gloss(n) ? "gloss up to " + MM.gloss(n) : c <= MM.satin(n) ? "satin up to " + MM.satin(n) : "matte from here"); },
    grade: ["", "Matte", "Satin", "Gloss"],
    thoughts: function (c) { return c ? c + (c === 1 ? " second thought" : " second thoughts") : "No second thoughts"; }, thoughtsIn: function (c) { return c ? c + (c === 1 ? " second thought" : " second thoughts") : "no second thoughts"; },
    lines: function (l) { return l + (l === 1 ? " line" : " lines"); }, spacers: "spacers ", noHint: "no hint",
    share: "Share the result", copy: "Copy the result", copied: "Copied. It does not give the way away.", byHand: "Marked for you to copy:",
    tomorrow: "Tomorrow", days: function (d) { return d > 1 ? d + " days in a row on this device" : "Your tiles on this device"; }, firstDay: "Your first tile on this device", strip: function (k) { return k + " of 7 days solved"; },
    solved: "Solved.", newTile: "Today's tile is here.", toNew: "On to today's tile",
    before: function (d) { return "The first tile will be here on " + d + ". You can play the practice board now."; },
    after: "There is no tile here for today. There is one in the app.", clock: "Does your device show the right date?", practise: "To the practice board", done: "Back",
    row: "Row ", col: ", column ", dirs: ["top", "right", "bottom", "left"], and: " and ", open: ", open to ",
    shape: ["circle", "diamond", "triangle", "hexagon"], source: function (s) { return "Start of the line, filled " + s; }, sink: function (s) { return "End of the line, ring: " + s; },
    kinds: ["Tree pit", "Straight", "Bend", "End piece", "Bridge"], aside: "Laid aside.", joined: function (s) { return "Joined to the " + s + "."; }, loose: "Not joined.", laid: "Fixed in place.",
    corner: ["Spacer bottom right", "Spacer bottom left", "Spacer top right", "Spacer top left"], glazed: function (k, g) { return " " + k + ", " + g + " glazed."; }, board: "Board", undone: "Taken back."
  };
  var loc = de ? "de-DE" : "en-US";
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)"), touch = window.matchMedia("(pointer: coarse)");

  /* ---- what this browser remembers */
  var KEY = "mosaic-mile.heute";
  function load() {
    try { var m = JSON.parse(localStorage.getItem(KEY)); if (m && m.days && typeof m.days === "object") { if (!Array.isArray(m.told)) m.told = []; return m; } } catch (e) { /* nothing kept, or not allowed */ }
    return null;
  }
  var mem = load(), kept = !!mem;
  if (!mem) mem = { days: {}, told: [] };
  /* Other tabs write here too: what they have kept since is taken over before anything is written. now: the board as it lies in this tab. */
  function keep(now) {
    var m = load();
    if (m) {
      for (var d in m.days) mem.days[d] = m.days[d];
      m.told.forEach(heard);
      mem.lesson = mem.lesson || m.lesson; mem.now = m.now;
    }
    /* yesterday's board, played on in an old tab, does not push out the one begun today */
    if (now && !(mem.now && mem.now.day > now.day && mem.now.day <= today())) mem.now = now;
    try { localStorage.setItem(KEY, JSON.stringify(mem)); kept = true; } catch (e) { /* played without memory */ }
  }
  function heard(k) { if (mem.told.indexOf(k) < 0) mem.told.push(k); }

  /* a test address that works only from a file or from this Mac: #tag=20270117&masken=<one hex digit a tile>&uebung=0 */
  var test = {};
  if (location.protocol === "file:" || location.hostname === "127.0.0.1")
    location.hash.slice(1).split("&").forEach(function (p) { var k = p.split("="); if (k[0]) test[k[0]] = k[1] || ""; });

  function today() {
    if (+test.tag) return +test.tag;
    var d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }
  function say(day, opt) { return new Intl.DateTimeFormat(loc, Object.assign({ timeZone: "UTC", calendar: "gregory" }, opt)).format(new Date(Date.UTC(Math.floor(day / 10000), Math.floor(day / 100) % 100 - 1, day % 100))); }

  var book = null;
  try { book = MM.book(window.MMTage); } catch (e) { /* the page says so below */ }

  /* ---- drawing: the app's own measures, a tile is 100 wide */
  var NS = "http://www.w3.org/2000/svg", RIM = 7;
  function el(name, attrs, into) { var e = document.createElementNS(NS, name); for (var k in attrs) e.setAttribute(k, attrs[k]); if (into) into.appendChild(e); return e; }
  function html(name, cls, text, into) { var e = document.createElement(name); if (cls) e.className = cls; if (text != null) e.textContent = text; if (into) into.appendChild(e); return e; }
  var P = { 1: "0 -50", 2: "50 0", 4: "0 50", 8: "-50 0" };
  function arms(m) {
    var a = [1, 2, 4, 8].filter(function (b) { return m & b; });
    if (a.length === 2 && m !== 5 && m !== 10) return "M" + P[a[0]] + "Q0 0 " + P[a[1]];
    return a.length === 2 ? "M" + P[a[0]] + "L" + P[a[1]] : a.map(function (b) { return "M0 0L" + P[b]; }).join("");
  }
  function shapePath(c, r) {
    if (c % 4 === 0) return "M" + -r + " 0A" + r + " " + r + " 0 1 1 " + r + " 0A" + r + " " + r + " 0 1 1 " + -r + " 0Z";
    if (c % 4 === 1) return "M0 " + -r + "L" + r + " 0L0 " + r + "L" + -r + " 0Z";
    if (c % 4 === 2) return "M0 " + -r + "L" + r * 0.95 + " " + r * 0.75 + "L" + -r * 0.95 + " " + r * 0.75 + "Z";
    var s = ""; for (var k = 0; k < 6; k++) { var a = k * Math.PI / 3 + Math.PI / 6; s += (k ? "L" : "M") + (r * Math.cos(a)).toFixed(2) + " " + (r * Math.sin(a)).toFixed(2); } return s + "Z";
  }
  function pt(r, deg) { var a = deg * Math.PI / 180; return (r * Math.cos(a)).toFixed(2) + " " + (-r * Math.sin(a)).toFixed(2); }

  var S = null;   /* the board on the table */
  var release = function () {};   /* a finger that rests on the board takes nothing back any more: the history changes by another hand */
  var field = $("h-feld");

  function build(b) {
    field.textContent = "";
    var W = b.n * 100 + 2 * RIM, svg = el("svg", { viewBox: "0 0 " + W + " " + W, "aria-hidden": "true", focusable: "false" });
    el("rect", { "class": "bett", x: 0, y: 0, width: W, height: W, rx: 9 }, svg);
    var g0 = el("g", { transform: "translate(" + RIM + " " + RIM + ")" }, svg), tiles = [], spacers = {};
    var top = el("g", {}, null);
    for (var i = 0; i < b.n * b.n; i++) {
      var pos = el("g", { transform: "translate(" + (i % b.n * 100 + 50) + " " + (Math.floor(i / b.n) * 100 + 50) + ")" }, g0), t = { pos: pos };
      t.g = el("g", {}, pos);
      t.face = el("rect", { "class": "fl", x: -48, y: -48, width: 96, height: 96, rx: 4 }, t.g);
      if (b.role[i] === "pit") {
        for (var q = 0, leaf = ""; q < 7; q++) { var a = q * 2 * Math.PI / 7; leaf += "M" + (18 * Math.cos(a) - 15).toFixed(2) + " " + (18 * Math.sin(a)).toFixed(2) + "a15 15 0 1 1 30 0a15 15 0 1 1 -30 0Z"; }
        el("path", { "class": "baum", d: leaf }, t.g);
      } else {
        t.bevel = el("path", { "class": "kant", d: "M-44 47.5H47.5V-44" }, t.g);
        t.body = el("g", {}, t.g);
        if (b.shape[i] === MM.BRIDGE) {
          t.uo = el("path", { "class": "rand", d: arms(10) }, t.body); t.ui = el("path", { "class": "kern", d: arms(10) }, t.body);
          t.gap = el("rect", { "class": "fl", x: -15, y: -12, width: 30, height: 24 }, t.body);
        }
        t.o = el("path", { "class": "rand" }, t.body); t.i = el("path", { "class": "kern" }, t.body);
        if (b.role[i] !== "path") t.end = el("path", { "class": b.role[i] === "sink" ? "ring" : "voll", d: shapePath(b.color[i], 22) }, t.body);
        t.wedge = el("path", { "class": "glanz", d: "M-48 -44V-6L-6 -48H-44Z" }, t.g);
        if (b.fixed[i]) [[-34, -34], [34, -34], [-34, 34], [34, 34]].forEach(function (p) { el("circle", { "class": "schraube", cx: p[0], cy: p[1], r: 3 }, t.g); });
        t.flash = el("rect", { "class": "blitz", x: -48, y: -48, width: 96, height: 96, rx: 4 }, t.g);
      }
      tiles.push(t);
    }
    g0.appendChild(top);
    b.spacers.forEach(function (k, s) {
      if (k < 0) return;
      var pos = el("g", { transform: "translate(" + (s % (b.n - 1) + 1) * 100 + " " + (Math.floor(s / (b.n - 1)) + 1) * 100 + ")" }, top), n = { g: el("g", {}, pos), parts: [] };
      n.disc = el("circle", { "class": "scheibe", r: 28 }, n.g);
      [90, 0, 180, 270].forEach(function (a) { n.parts.push(el("path", { "class": "teil", d: "M" + pt(25.2, a + 9) + "A25.2 25.2 0 0 0 " + pt(25.2, a + 81) }, n.g)); });
      n.num = el("text", { "class": "zahl", y: 14.4, "text-anchor": "middle" }, n.g); n.num.textContent = k;
      spacers[s] = n;
    });
    field.appendChild(svg);
    /* one button a tile lies over the picture: for the finger, the keyboard and whoever listens to the board */
    var grid = html("div", "netz", null, field); grid.setAttribute("role", "grid"); grid.setAttribute("aria-label", T.board + " " + b.n + " × " + b.n);
    grid.style.inset = RIM / W * 100 + "%";
    var buttons = [];
    for (var r = 0; r < b.n; r++) {
      var row = html("div", "zeile", null, grid); row.setAttribute("role", "row");
      for (var c = 0; c < b.n; c++) {
        var cell = html("div", "zelle", null, row); cell.setAttribute("role", "gridcell");
        var bt = html("button", null, null, cell); bt.type = "button"; bt.tabIndex = r + c ? -1 : 0; buttons.push(bt);
      }
    }
    listen(grid, buttons);
    return { svg: svg, tiles: tiles, spacers: spacers, buttons: buttons, layer: g0, top: top };
  }

  function paint(i) {
    var b = S.b, t = S.v.tiles[i], e = S.e;
    if (b.role[i] === "pit") return;
    var l = e.lit[i], l2 = e.lit2[i], dull = S.aside[i] || b.dead[i] || (S.dull[i] && !e.on[i]);
    t.g.setAttribute("class", (dull ? "matt" : "") + (e.on[i] ? " an" : ""));
    var d = b.shape[i] === MM.BRIDGE ? arms(5) : arms(S.m[i]);
    t.o.setAttribute("d", d); t.i.setAttribute("d", d);
    t.o.setAttribute("class", l >= 0 ? "rand an" : "rand"); t.i.setAttribute("class", l >= 0 ? "kern p" + l : "kern");
    if (t.uo) { t.uo.setAttribute("class", l2 >= 0 ? "rand an" : "rand"); t.ui.setAttribute("class", l2 >= 0 ? "kern p" + l2 : "kern"); }
    if (t.end) t.end.setAttribute("class", (b.role[i] === "sink" ? "ring" : "voll") + " q" + b.color[i] + (l >= 0 ? " da" : ""));
    S.v.buttons[i].setAttribute("aria-label", label(i));
  }
  function paintSpacers() {
    for (var s in S.v.spacers) {
      var n = S.v.spacers[s], k = S.b.spacers[s], g = S.e.got[s];
      n.g.setAttribute("class", g > k ? "zuviel" : g === k ? "genau" : "");
      MM.around(+s, S.b.n).forEach(function (i, p) { n.parts[p].setAttribute("class", S.e.on[i] ? "teil an" : "teil"); });
    }
  }
  function paintAll() { S.b.role.forEach(function (_, i) { paint(i); }); paintSpacers(); }

  function label(i) {
    var b = S.b, n = b.n, r = Math.floor(i / n), c = i % n, out = T.row + (r + 1) + T.col + (c + 1) + ". ";
    if (b.role[i] === "pit") return out + T.kinds[0] + ".";
    var kind = b.role[i] === "source" ? T.source(T.shape[b.color[i]]) : b.role[i] === "sink" ? T.sink(T.shape[b.color[i]]) : T.kinds[b.shape[i]];
    if (b.shape[i] !== MM.BRIDGE) kind += T.open + T.dirs.filter(function (_, k) { return S.m[i] & (1 << k); }).join(T.and);
    out += kind + ". ";
    var l = S.e.lit[i] >= 0 ? S.e.lit[i] : S.e.lit2[i];
    out += S.aside[i] || b.dead[i] ? T.aside : l >= 0 ? T.joined(T.shape[l]) : T.loose;
    if (b.fixed[i]) out += " " + T.laid;
    [[r, c], [r, c - 1], [r - 1, c], [r - 1, c - 1]].forEach(function (p, k) {
      if (p[0] < 0 || p[1] < 0 || p[0] > n - 2 || p[1] > n - 2) return;
      var s = p[0] * (n - 1) + p[1];
      if (b.spacers[s] >= 0) out += " " + T.corner[k] + ":" + T.glazed(b.spacers[s], S.e.got[s]);
    });
    return out;
  }

  /* ---- movement: short, and none for who asked for none */
  function move(node, frames, opt) { if (!calm.matches && node.animate) return node.animate(frames, opt); }
  function spin(i, dir) {
    var t = S.v.tiles[i];
    if (calm.matches) { if (t.flash.animate) t.flash.animate([{ opacity: 0.25 }, { opacity: 0 }], 100); return; }
    move(t.body, [{ transform: "rotate(" + -90 * dir + "deg)" }, { transform: "rotate(0deg)" }], { duration: 140, easing: "ease-out" });
    move(t.g, [{ transform: "scale(1.04)" }, { transform: "scale(1)" }], { duration: 140, easing: "ease-out" });
  }
  function shake(i) { move(S.v.tiles[i].g, [{ transform: "none" }, { transform: "translate(3px,0)" }, { transform: "translate(-3px,0)" }, { transform: "none" }], 150); }
  function pop(s, wait) { move(S.v.spacers[s].g, [{ transform: "scale(1)" }, { transform: "scale(1.16)", offset: 0.43 }, { transform: "scale(1)" }], { duration: 210, delay: wait || 0 }); }

  /* the board as it lies now; newly joined tiles take their glaze one after the other, from where it was */
  function apply() {
    var was = S.e, b = S.b;
    S.e = MM.evaluate(b, S.m, S.aside);
    paintAll();
    var fresh = S.e.on.map(function (on, i) { return on && !was.on[i] ? i : -1; }).filter(function (i) { return i >= 0; });
    var from = Math.min.apply(null, fresh.map(function (i) { return S.e.dist[i]; }));
    fresh.forEach(function (i) {
      var t = S.v.tiles[i], o = { duration: 120, delay: (S.e.dist[i] - from) * 45, fill: "backwards" };
      [t.i, t.ui].forEach(function (x) { if (x && / p/.test(x.getAttribute("class"))) move(x, [{ opacity: 0 }, { opacity: 1 }], o); });
    });
    if (!S.e.solved) for (var s in S.v.spacers) if (b.spacers[s] > 0 && S.e.got[s] === b.spacers[s] && was.got[s] !== S.e.got[s]) pop(s);
  }

  /* ---- playing */
  function snap() { return { m: S.m.slice(), aside: S.aside.slice(), t: S.t }; }
  function changed(i) { words(); store(); if (S.e.solved) win(i); }
  /* a tip counts as told when it was still there at the next move, not when a hold or a stroke to the left took its turn back */
  function read() { if (S.tip && $("h-satz").textContent === T[S.tip]) heard(S.tip); S.tip = ""; }

  function turnTile(i, left) {
    read(); S.past.push(snap());
    var m = S.m[i], had = S.t.count; S.m[i] = left ? MM.turn(MM.back(m)) : MM.turn(m); S.t = MM.thought(S.t, i);
    /* gone round to the right three times: turning left would have been one move of the hand */
    S.row = left ? [-1, 0] : [i, S.row[0] === i ? S.row[1] + 1 : 1];
    S.tip = S.lesson ? "" : S.t.count > had && mem.told.indexOf("again") < 0 ? "again" : S.row[1] === 3 && S.m[i] % 5 && mem.told.indexOf("left") < 0 ? "left" : "";
    apply(); spin(i, left ? -1 : 1); changed(i);
  }
  function lay(i, on) {
    if (S.won || !S.b.loose[i] || S.aside[i] === on) return;
    read(); S.past.push(snap());
    S.aside[i] = on;
    apply(); move(S.v.tiles[i].g, [{ transform: "scale(" + (on ? 1.06 : 0.94) + ")" }, { transform: "scale(1)" }], 140); changed(i);
  }
  function tap(i) {
    if (S.won || S.b.role[i] === "pit") return;
    if (S.aside[i]) lay(i, false);
    else if (S.mode && S.b.loose[i]) lay(i, true);
    else if (S.b.turns[i]) turnTile(i);
    else shake(i);
  }
  function undo() {
    if (S.won || !S.past.length) return;
    S.row = [-1, 0]; S.tip = "";
    var p = S.past.pop(), old = S.m;
    S.m = p.m; S.aside = p.aside; S.t = p.t;
    apply(); S.m.forEach(function (m, i) { if (m !== old[i]) spin(i, -1); });
    words(); store();
  }
  function restart() {
    if (S.won) return;
    S.past.push(snap()); S.row = [-1, 0]; S.tip = "";
    S.m = S.b.start.slice(); S.aside = S.b.start.map(function () { return false; }); S.t = { count: 0, last: -1, seen: [] };
    apply(); words(); store();
  }

  function listen(grid, buttons) {
    var finger = null, handled = {}, kind = "", down = [];   /* down: the fingers on the board, oldest first */
    release = function () { letGo(); down = []; };
    function at(e) { return buttons.indexOf(e.target); }
    function letGo() { if (finger) clearTimeout(finger.timer); finger = null; }
    /* what this finger has done is recognised and stays, also when the browser takes the finger away */
    function stays(id) { down.forEach(function (d) { if (d.id === id) d.turned = false; }); }
    function mine(e) { return finger && finger.id === e.pointerId; }
    /* A tile turns the moment it is touched, as in the app; whoever keeps the finger on it means to lay it aside and gets the turn back. */
    grid.addEventListener("pointerdown", function (e) {
      var i = at(e); kind = e.pointerType;
      /* the control key with the mouse is the right button of a Mac */
      if (i < 0 || e.button || (e.ctrlKey && kind === "mouse") || !S) return;
      handled[i] = true;
      /* a second finger while the first is still down, as in the app: the first one's turn is made and stays, the new finger is the one
         whose hold or stroke counts. Should it be the start of a pinch, the browser cancels both, and both get their turn back. */
      letGo(); focusTile(i, false);
      if (S.won) return;
      var lays = S.b.loose[i] && !S.aside[i] && !S.mode, right = S.b.turns[i] && !S.aside[i] && !(S.mode && S.b.loose[i]), depth = S.past.length;
      if (e.isPrimary) down = [];
      tap(i);
      down.push({ id: e.pointerId, depth: depth, turned: S.past.length > depth, board: S });
      if (S.won) return;
      finger = { id: e.pointerId, i: i, x: e.clientX, y: e.clientY, depth: depth, turned: S.past.length > depth, right: right, board: S };
      if (lays) finger.timer = setTimeout(function () { var f = finger; letGo(); if (f && f.board === S) { stays(f.id); if (f.turned) undo(); lay(f.i, true); } }, 400);
    });
    grid.addEventListener("pointermove", function (e) {
      if (!mine(e)) return;
      var f = finger, x = e.clientX - f.x, y = e.clientY - f.y, w = buttons[0].offsetWidth;
      /* drawn to the left: the other way round */
      if (f.turned && f.right && f.board === S && !S.won && x < -w * 0.35 && -x > 1.5 * Math.abs(y)) { letGo(); stays(f.id); undo(); turnTile(f.i, true); return; }
      if (Math.hypot(x, y) > w / 2) letGo();
    });
    ["pointerup", "pointerleave"].forEach(function (n) { grid.addEventListener(n, function (e) { if (mine(e)) letGo(); }); });
    grid.addEventListener("pointerup", function (e) { down = down.filter(function (d) { return d.id !== e.pointerId; }); });
    /* the finger wanted to scroll the page, or two of them to enlarge it: the turns are taken back, the last one first */
    grid.addEventListener("pointercancel", function (e) {
      delete handled[at(e)]; if (mine(e)) letGo();
      down.forEach(function (d) { if (d.id === e.pointerId) d.gone = true; });
      for (var d = down[down.length - 1]; d && d.gone; d = down[down.length - 1]) { down.pop(); if (d.turned && d.board === S && S.past.length === d.depth + 1) undo(); }
    });
    grid.addEventListener("contextmenu", function (e) { e.preventDefault(); var i = at(e); if (i >= 0 && kind !== "touch" && kind !== "pen" && S) lay(i, !S.aside[i]); });
    /* keyboard and screen readers */
    grid.addEventListener("click", function (e) { var i = at(e), done = handled[i] && e.detail; delete handled[i]; if (i < 0) return; if (!done) tap(i); if (!S.won) tell(label(i)); });
    grid.addEventListener("keydown", function (e) {
      var i = at(e), n = S.b.n, j = -1, k = e.key;
      if (i < 0 || e.metaKey || e.altKey) return;
      if (k === "ArrowRight") j = i % n < n - 1 ? i + 1 : i; else if (k === "ArrowLeft") j = i % n ? i - 1 : i;
      else if (k === "ArrowUp") j = i >= n ? i - n : i; else if (k === "ArrowDown") j = i < n * (n - 1) ? i + n : i;
      else if (k === "Home") j = i - i % n; else if (k === "End") j = i - i % n + n - 1;
      else if (e.ctrlKey) return;
      else if (k === "x" || k === "X" || k === "Delete") { lay(i, !S.aside[i]); tell(label(i)); }
      else if (k === "l" || k === "L") { if (!S.won && S.b.turns[i] && !S.aside[i]) { turnTile(i, true); tell(label(i)); } }
      else if (k === "u" || k === "U" || k === "Backspace") { release(); undo(); tell(T.undone); }
      else return;
      e.preventDefault();
      if (j >= 0) focusTile(j, true);
    });
    function focusTile(i, go) { buttons.forEach(function (b, k) { b.tabIndex = k === i ? 0 : -1; }); if (go) buttons[i].focus(); }
  }
  function tell(t) { var o = $("h-ansage"); o.textContent = ""; setTimeout(function () { o.textContent = t; }, 60); }

  /* ---- the words around the board */
  function idea(b) {
    var on = { bridge: b.shape.indexOf(MM.BRIDGE) >= 0, laid: b.fixed.indexOf(true) >= 0, pit: b.role.indexOf("pit") >= 0, two: b.lines > 1, hold: true };
    return ["bridge", "laid", "pit", "two", "hold"].filter(function (k) { return on[k]; });
  }
  function words() {
    var b = S.b, e = S.e, line = "";
    if (S.lesson) line = e.solved ? T.whole : e.home ? T.detour : S.past.length ? T.number : T.first;
    else if (!S.won) {
      if (e.home === b.lines) line = T.nearly(b.lines, b.spacers.filter(function (k, s) { return k >= 0 && e.got[s] !== k; }));
      else if (S.tip) line = T[S.tip];
      else { var i = idea(b).filter(function (k) { return mem.told.indexOf(k) < 0; })[0]; line = i ? T.ideas[i] : ""; }
    }
    $("h-satz").textContent = line; $("h-satz").hidden = !line;
    $("h-satz").className = "h-satz" + (!S.lesson && line && e.home === b.lines ? " ruf" : "");
    $("h-zahl").textContent = S.lesson ? "" : S.t.count; $("h-wort").textContent = S.lesson ? T.small : T.counts(S.t.count, b.n);
    $("h-undo").disabled = !S.past.length;
    $("h-neu").disabled = S.m.join() === b.start.join() && S.aside.indexOf(true) < 0;
  }
  function mode(on) { S.mode = on; $("h-lege").setAttribute("aria-pressed", on ? "true" : "false"); }

  function laid() { return S.aside.map(function (a, i) { return a ? i : -1; }).filter(function (i) { return i >= 0; }); }
  function store() {
    if (S.lesson) return;
    var now = { day: S.day, m: S.m, aside: laid(), t: S.t };
    if (S.e.solved && !mem.days[S.day]) mem.days[S.day] = [MM.grade(S.t.count, S.b.n), S.t.count];
    keep(now);
  }

  function show(state) { root.className = "heute " + state; }

  function open(b, day, lesson) {
    clearTimeout(open.timer);
    S = { b: b, day: day, lesson: lesson, m: b.start.slice(), aside: b.start.map(function () { return false; }), t: { count: 0, last: -1, seen: [] }, past: [], row: [-1, 0], tip: "", dull: [], won: false, mode: false };
    var k = !lesson && mem.now && mem.now.day === day ? mem.now : null;
    if (k && MM.fits(b, k.m)) {
      S.m = k.m.slice(); if (k.t && k.t.seen) S.t = k.t;
      (k.aside || []).forEach(function (i) { if (b.loose[i]) S.aside[i] = true; });
    }
    if (!lesson && test.masken) S.m = test.masken.split("").map(function (c) { return parseInt(c, 16); });
    S.e = MM.evaluate(b, S.m, S.aside);
    S.v = build(b); mode(false);
    $("h-heute").hidden = true; $("h-ergebnis").hidden = true; $("h-weiter").hidden = true; $("h-knoepfe").hidden = false;
    $("h-skip").hidden = !lesson; $("h-lege").hidden = lesson; $("h-undo").hidden = lesson; $("h-neu").hidden = lesson;
    show(lesson ? "uebung" : "spiel");
    if (S.e.solved) { S.won = true; S.dull = S.m.map(function () { return true; }); paintAll(); words(); result(false); }
    else { paintAll(); words(); }
  }

  /* The last tile falls into its bed. From there all tiles that carry nothing go dull, ring after ring, until the line lies alone; then the
     light runs along it from the filled shape into the ring. */
  function win(o) {
    S.won = true; mode(false);
    var b = S.b, n = b.n, me = S, v = S.v, far = Math.max.apply(null, S.e.dist.concat(1));
    if (!S.lesson) idea(b).forEach(heard);
    else mem.lesson = true;
    keep(); words();
    function away(i) { return Math.max(Math.abs(Math.floor(i / n) - Math.floor(o / n)), Math.abs(i % n - o % n)); }
    if (calm.matches || !field.animate) { S.dull = S.m.map(function () { return true; }); paintAll(); after(); return; }
    v.layer.insertBefore(v.tiles[o].pos, v.top);
    move(v.tiles[o].g, [{ transform: "scale(1.22)" }, { transform: "scale(1)" }], { duration: 150, easing: "ease-in" });
    v.tiles.forEach(function (t, i) { setTimeout(function () { if (S === me) { S.dull[i] = true; paint(i); } }, 150 + away(i) * 50); });
    v.tiles.forEach(function (t, i) {
      if (!S.e.on[i]) return;
      var wait = 420 + 500 * S.e.dist[i] / far;
      move(t.flash, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: wait });
      if (b.role[i] === "sink") move(t.end, [{ transform: "scale(1)" }, { transform: "scale(1.25)", offset: 0.4 }, { transform: "scale(1)" }], { duration: 260, delay: wait });
    });
    for (var s in v.spacers) pop(s, 200 + away(MM.around(+s, n)[0]) * 50);
    open.timer = setTimeout(function () { if (S === me) after(); }, 1350);
  }
  function after() {
    if (S.lesson) {
      $("h-knoepfe").hidden = true; $("h-weiter").hidden = false; tell(T.solved + " " + T.whole);
      if (field.contains(document.activeElement) && document.activeElement.matches(":focus-visible")) $("h-weiter").focus();
    } else result(true);
  }

  /* ---- the result */
  function row(day) { var k = 0, d = mem.days[day] ? day : MM.plus(day, -1); while (mem.days[d]) { k++; d = MM.plus(d, -1); } return k; }
  function shareText() {
    var b = S.b, r = mem.days[S.day] || [MM.grade(S.t.count, b.n), S.t.count];
    return ["Mosaic Mile, " + say(S.day, { weekday: "long", day: "numeric", month: "long" }),
      b.n + " × " + b.n + ", " + T.lines(b.lines) + ", " + T.spacers + b.spacers.filter(function (k) { return k >= 0; }).join(" "),
      T.grade[r[0]] + ", " + T.thoughtsIn(r[1]) + ", " + T.noHint, root.getAttribute("data-adresse")].join("\n");
  }
  function result(fresh) {
    var b = S.b, r = mem.days[S.day] || [MM.grade(S.t.count, b.n), S.t.count], box = $("h-ergebnis");
    $("h-knoepfe").hidden = true;
    $("h-note").textContent = T.grade[r[0]]; $("h-gedacht").textContent = T.thoughts(r[1]);
    $("h-teilen").textContent = navigator.share && touch.matches ? T.share : T.copy;
    $("h-kopiert").textContent = "";
    /* seven days, today last */
    var strip = $("h-tage"), solved = 0; strip.textContent = "";
    for (var k = 6; k >= 0; k--) { var g = mem.days[MM.plus(S.day, -k)]; if (g) solved++; html("i", (g ? "g" + g[0] : "leer") + (k ? "" : " heut"), null, strip); }
    strip.setAttribute("aria-label", T.strip(solved)); $("h-folge").textContent = Object.keys(mem.days).length > 1 ? T.days(row(S.day)) : T.firstDay;
    /* tomorrow: size, lines and the numbers, without a tile */
    var m = book.day(MM.plus(S.day, 1)); $("h-morgen").hidden = !m;
    if (m) {
      $("h-morgen-text").textContent = T.tomorrow + ": " + m.n + " × " + m.n + ", " + T.lines(m.lines);
      var old = $("h-morgen").querySelector("svg"); if (old) old.remove();
      var s = el("svg", { viewBox: "0 0 " + m.n * 100 + " " + m.n * 100, "aria-hidden": "true" });
      for (var i = 0; i < m.n * m.n; i++) el("rect", { "class": "fl", x: i % m.n * 100 + 4, y: Math.floor(i / m.n) * 100 + 4, width: 92, height: 92, rx: 5 }, s);
      m.spacers.forEach(function (z, q) {
        if (z < 0) return;
        var x = (q % (m.n - 1) + 1) * 100, y = (Math.floor(q / (m.n - 1)) + 1) * 100;
        el("circle", { "class": "scheibe", cx: x, cy: y, r: 40 }, s); el("text", { "class": "zahl gross", x: x, y: y + 20, "text-anchor": "middle" }, s).textContent = z;
      });
      $("h-morgen").insertBefore(s, $("h-morgen").firstChild);
    }
    box.hidden = false;
    if (S.day !== today()) offer();
    var was = field.getBoundingClientRect();
    show("geloest" + (fresh && !calm.matches ? " frisch" : ""));
    /* the finished slab settles into its place */
    if (fresh) { var is = field.getBoundingClientRect(); move(field, [{ transformOrigin: "0 0", transform: "translate(" + (was.left - is.left) + "px," + (was.top - is.top) + "px) scale(" + was.width / is.width + ")" }, { transformOrigin: "0 0", transform: "none" }], { duration: 450, easing: "cubic-bezier(.3,1.2,.5,1)" }); }
    if (fresh) {
      tell(T.solved + " " + T.grade[r[0]] + ". " + T.thoughts(r[1]) + ".");
      if (field.contains(document.activeElement) && document.activeElement.matches(":focus-visible")) box.focus();
      if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" });
    }
  }
  function share() {
    var t = shareText(), out = $("h-kopiert");
    if (navigator.share && touch.matches) { navigator.share({ text: t }).catch(function (e) { if (e.name !== "AbortError") copy(); }); return; }
    copy();
    function copy() {
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { out.textContent = T.copied; }, byHand); else byHand();
    }
    function byHand() {
      out.textContent = T.byHand; var a = html("textarea", null, null, out); a.readOnly = true; a.rows = 5; a.value = t; a.setAttribute("aria-label", T.byHand); a.focus(); a.select();
    }
  }

  /* ---- the day */
  function start() {
    var day = today(), b = book && book.day(day);
    dated(day); $("h-heute").hidden = true;
    if (!b) return none(day);
    if (!mem.lesson && !mem.days[day] && !(mem.now && mem.now.day === day) && test.uebung !== "0" && !test.masken || test.uebung === "1") open(book.lesson(), day, true);
    else open(b, day, false);
  }
  var shown = 0;   /* the day over the board */
  function dated(day) { shown = day; $("h-tag").textContent = say(day, { weekday: "long", day: "numeric", month: "long" }); }
  function begun() { return S.m.join() !== S.b.start.join() || S.aside.indexOf(true) >= 0; }
  /* the board on the table is no longer today's: the way to the new one, and no "tomorrow" that is already there */
  function offer() { $("h-heute").hidden = false; if (S.won) $("h-morgen").hidden = true; }
  /* Is this still today's page? back: the reader has just returned to it. An untouched or solved board makes room then, a half-played one
     is asked about; and nothing changes under the eyes of somebody who is looking at it, there is only the button. */
  function check(back) {
    if (document.hidden) return;
    if (back && kept) mem = load() || { days: {}, told: [] };
    var day = today(), now = mem.now;
    if (day === shown) {   /* played on in another tab meanwhile */
      if (back && S && !S.lesson && now && now.day === day && now.m + "/" + now.aside !== S.m.join() + "/" + laid()) open(S.b, day, false);
    } else if (!S) start();
    else if (S.lesson) dated(day);
    else if (back && (S.won || !begun())) start();
    else offer();
  }
  function none(day) {
    S = null; field.textContent = "";
    var before = book && MM.count(day, book.first) > 0;
    $("h-leer-text").textContent = before ? T.before(say(book.first, { day: "numeric", month: "long", year: "numeric" })) : T.after + " " + T.clock;
    $("h-leer-ueben").hidden = !book;
    show("leer");
  }
  function go() { mem.lesson = true; keep(); test.uebung = "0"; start(); if (S && document.activeElement === document.body) S.v.buttons[0].focus({ preventScroll: true }); }

  $("h-undo").addEventListener("click", function () { release(); undo(); });
  $("h-neu").addEventListener("click", function () { release(); restart(); });
  $("h-lege").addEventListener("click", function () { mode(!S.mode); });
  $("h-skip").addEventListener("click", go);
  $("h-weiter").addEventListener("click", go);
  $("h-teilen").addEventListener("click", share);
  $("h-ueben").addEventListener("click", function () { if (!book) return; open(book.lesson(), today(), true); root.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" }); });
  $("h-leer-ueben").addEventListener("click", function () { open(book.lesson(), today(), true); });
  $("h-heute-ab").addEventListener("click", start);
  document.addEventListener("visibilitychange", function () { check(true); });
  window.addEventListener("focus", function () { check(true); });
  window.addEventListener("pageshow", function (e) { if (e.persisted) check(true); });
  setInterval(function () { check(false); }, 20000);
  root.removeAttribute("data-laedt");
  start();
})();
