/* Tot vorm Dessert, the rules: the same table, dice and dinners of the day as the app (its files Dice, Daily, Teach, Toast, Solver).
   Held against the Swift code by tools/site_dinner_check/run.sh. Runs in the page, in the worker (rechner.js) and in the tests. */
"use strict";
/* w: what he leaves when he falls first. s: whom he takes along; numbers = chairs clockwise, x = across, rich/poor = the richest/poorest still sitting, copy = like the one before */
const GU = {
  butler: { w: 2, s: [1] }, maid: { w: 2, s: [-1] }, general: { w: 3, s: ['x'] }, cook: { w: 1, s: [-1, 1] }, dancer: { w: 2, s: [2] }, banker: { w: 8, s: [] },
  twins: { w: 2, s: [1], s2: [-1], hp: 2 }, vicar: { w: 2, s: [-1], raise: 'prev' }, widow: { w: 2, s: [1], grow: 1 }, huntress: { w: 3, s: ['rich'] },
  notary: { w: 1, s: ['x'], plus: 3 }, medium: { w: 3, s: ['copy'] }, gravedigger: { w: 1, s: [1], perDead: 2 }, nanny: { w: 2, s: ['poor'] },
  fireworker: { w: 1, s: [-1, 'x', 1] }, cousin: { w: 1, s: [2], perKin: 4 }, thief: { w: 0, s: [-1], asRich: 1 }, doctor: { w: 1, s: ['x'], raise: 'sides' }
};
const ALL = Object.keys(GU);
const guest = id => ({ id, w: GU[id].w });
function rng(a) { a = (a >>> 0) || 1; return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function mix(a, b) { let h = Math.imul((a | 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul((b | 0) + 77, 0xC2B2AE35); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0; }

/* ---- the day: 1 is 1 January 2026, counted from the date on the reader's calendar ---- */
const DAY1 = Date.UTC(2026, 0, 1) / 864e5;
const dayOf = (y, m, d) => Date.UTC(y, m - 1, d) / 864e5 - DAY1 + 1;
const dayNo = (d = new Date()) => Math.max(1, dayOf(d.getFullYear(), d.getMonth() + 1, d.getDate()));
const dayDate = n => new Date((DAY1 + n - 1) * 864e5);
/* eight of all eighteen guests, nobody more than twice; one glass; armchair (doubles) or draught (counts as two); every second and third day an heirloom */
function dailyHand(day) { const r = rng(mix(day, 4242)), h = []; while (h.length < 8) { const id = ALL[(r() * ALL.length) | 0]; if (h.filter(g => g.id === id).length < 2) h.push(guest(id)); } return h; }
function dailyTh(day) { const r = rng(mix(day, 4243)), i = (r() * 8) | 0, th = r() < .5 ? { arm: i } : { draught: i }, k = day % 3; if (k === 1) th.cloth = 1; if (k === 2) th.portrait = 1; return th; }
/* the four tables before it */
const TEACH = [
  { t: ['banker', 'general', 'cook', 'general', 'dancer', 'maid', 'general', 'cook'], h: [], need: 0 },
  { t: ['butler', null, null, 'maid', 'cook', 'dancer', 'general', 'butler'], h: ['general', 'banker'], need: 103 },
  { t: ['cook', 'dancer', null, null, null, 'maid', 'general', null], h: ['maid', 'cook', 'dancer', 'banker'], need: 75 },
  { t: [null, null, null, null, null, null, null, null], h: ['butler', 'general', 'general', 'cook', 'banker', 'maid', 'dancer', 'general'], need: 47 }
];

/* ---- one glass ---- */
/* table: eight of {id, w} or null. st: who lies, carried on while the glass goes round */
function fresh(t) { return { down: t.map(() => 0), hp: t.map(c => c ? GU[c.id].hp || 1 : 0), n: 0, pay: 0 }; }
function targets(t, st, i, list) {
  const o = [];
  for (const s of list) {
    if (typeof s === 'number') o.push((i + s + 8) % 8);
    else if (s === 'x') o.push((i + 4) % 8);
    else if (s === 'rich' || s === 'poor') { let b = -1; for (let q = 1; q < 8; q++) { const j = (i + q) % 8; if (!t[j] || st.down[j]) continue; if (b < 0 || (s === 'rich' ? t[j].w > t[b].w : t[j].w < t[b].w)) b = j; } if (b >= 0) o.push(b); }
  }
  return o;
}
/* the glass goes to `start`; ev: list for the picture, or null. Changes st (and the widows) and returns the inheritance */
function toast(t, st, start, th, ev) {
  let pay = 0, n = 0, slide = th.cloth ? 1 : 0, last = -1, lastS = null; const used = [0, 0, 0, 0, 0, 0, 0, 0], q = [start], from = [-1];
  for (let k = 0; k < q.length && k < 80; k++) {
    let i = q[k]; const f = from[k];
    if (!t[i] || st.down[i]) {
      if (!slide || f < 0) { if (ev) ev.push({ k: 'miss', i, f }); continue; }
      let j = -1; for (let a = 1; a < 8; a++) { const c = (i + a) % 8; if (t[c] && !st.down[c]) { j = c; break; } }
      if (j < 0) continue;
      slide = 0; if (ev) ev.push({ k: 'slide', i: j, f: i }); i = j;
    }
    const c = t[i], g = GU[c.id]; st.hp[i]--; n += 1 + (g.plus || 0); if (th.draught === i) n++;
    let w = c.w;
    if (g.asRich) for (let j = 0; j < 8; j++) if (t[j] && t[j].w > w) w = t[j].w;
    if (g.perDead) for (let j = 0; j < 8; j++) if (st.down[j]) w += g.perDead;
    if (g.perKin) for (let j = 0; j < 8; j++) if (j !== i && st.down[j] && t[j].id === c.id) w += g.perKin;
    if (th.portrait) { const a = t[(i + 1) % 8], b = t[(i + 7) % 8]; if ((a && a.id === c.id) || (b && b.id === c.id)) w += 3; }
    const m = th.arm === i ? 2 : 1, p = w * n * m, half = st.hp[i] > 0; pay += p;
    if (!half) st.down[i] = 1;
    if (ev) ev.push({ k: 'fall', i, f, n, w, m, p, half });
    if (!half) for (const d of [1, 7]) { const j = (i + d) % 8; if (t[j] && GU[t[j].id].grow && !st.down[j]) { t[j].w += 1; if (ev) ev.push({ k: 'grow', i: j }); } }
    const s = g.s2 && !half ? g.s2 : g.s, eff = s[0] === 'copy' ? lastS || [] : s, go = targets(t, st, i, eff);
    if (g.raise && !used[i]) { used[i] = 1; for (const j of g.raise === 'prev' ? (last >= 0 ? [last] : []) : [(i + 1) % 8, (i + 7) % 8]) if (t[j] && st.down[j] && j !== i) { st.down[j] = 0; st.hp[j] = 1; if (ev) ev.push({ k: 'raise', i: j, f: i }); } }
    last = i; lastS = eff;
    for (const j of go) { q.push(j); from.push(i); }
  }
  st.n = n; st.pay += pay; return pay;
}
const cp = t => t.map(c => c ? { id: c.id, w: c.w } : null);
const grows = t => t.some(c => c && GU[c.id].grow);
/* one chain on a copy: {p, st, L} */
function chain(t, i, th) { const x = cp(t), st = fresh(x), L = [], p = toast(x, st, i, th, L); return { p, st, L, i }; }
/* where the glass brings most on this table */
function bestGlass(t, th) { let b = { pay: 0, i: -1 }; const g = grows(t); for (let i = 0; i < 8; i++) if (t[i]) { const x = g ? cp(t) : t, p = toast(x, fresh(x), i, th, null); if (p > b.pay) b = { pay: p, i }; } return b; }
/* what lies in the table while it is being laid: the best chain, an open end counts as four */
function look(t, th) { let b = null; for (let i = 0; i < 8; i++) if (t[i]) { const c = chain(t, i, th); c.o = new Set(c.L.filter(e => e.k === 'miss' && !t[e.i]).map(e => e.i)).size; if (!b || c.p + c.o * 4 > b.p + b.o * 4) b = c; } return b; }
/* the best of all seatings, every one of them tried: {pay, i, table}; most: how many can lie in the end at this table (on a few days not all eight) */
function exact(hand, th) {
  const p = cp(hand), g = grows(p), from = th.arm !== undefined || th.draught !== undefined ? 0 : 1; let B = { pay: -1 }, most = 0;
  (function go(k) {
    if (k === 8) { for (let i = 0; i < 8; i++) { const x = g ? cp(p) : p, st = fresh(x), v = toast(x, st, i, th, null); if (most < 8) { let d = 0; for (let j = 0; j < 8; j++) d += st.down[j]; if (d > most) most = d; } if (v > B.pay) B = { pay: v, i, table: cp(p) }; } return; }
    const seen = {};
    for (let i = k; i < 8; i++) { if (seen[p[i].id]) continue; seen[p[i].id] = 1; let q = p[k]; p[k] = p[i]; p[i] = q; go(k + 1); q = p[k]; p[k] = p[i]; p[i] = q; }
  })(from);
  B.most = most; return B;
}
/*@ende-regel*/
/* The worker: tries every seating of a dinner (up to 40,320 with eight glasses each) without holding up the picture. */
onmessage = e => { const d = e.data, b = exact(dailyHand(d), dailyTh(d)); b.day = d; postMessage(b); };
