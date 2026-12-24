/* The picture base of the studio (shapes, light, shadow, particles, strokes), cut to what this page needs. WebGL2, made here, no package. */
addEventListener('error', () => { const d = document.getElementById('dinner'); if (d.classList.contains('leer')) d.classList.add('aus'); });   /* no picture possible: say so at once */
const R3 = (() => {
'use strict';
const PI = Math.PI, TAU = PI * 2;
// sin/cos/atan2 from + - * / only: the same bits on every device (Math.sin may differ between engines)
function sin(a) {
  let x = a / TAU; x -= Math.floor(x + 0.5);
  if (x > 0.25) x = 0.5 - x; else if (x < -0.25) x = -0.5 - x;
  const t = x * TAU, s = t * t;
  return t * (1 + s * (-1 / 6 + s * (1 / 120 + s * (-1 / 5040 + s * (1 / 362880 - s / 39916800)))));
}
const cos = a => sin(a + PI / 2);
function atan2(y, x) {
  const ax = Math.abs(x), ay = Math.abs(y); if (ax + ay === 0) return 0;
  let z = Math.min(ax, ay) / Math.max(ax, ay), off = 0;
  if (z > 0.41421356) { z = (z - 1) / (z + 1); off = PI / 4; }
  const s = z * z;
  let r = off + z * (1 - s * (1 / 3 - s * (1 / 5 - s * (1 / 7 - s * (1 / 9 - s * (1 / 11 - s / 13))))));
  if (ay > ax) r = PI / 2 - r; if (x < 0) r = PI - r; return y < 0 ? -r : r;
}
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

class Rnd { // seeded chance
  constructor(seed = 1) { this.s = seed >>> 0; }
  next() { let t = this.s = (this.s + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); }
  pick(l) { return l[Math.floor(this.next() * l.length)]; }
  chance(p) { return this.next() < p; }
  fork() { return new Rnd(Math.floor(this.next() * 4294967296)); }
}
function hash2(x, y, s) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function noise(x, y, s = 0) { // value noise 0..1
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return mix(mix(hash2(i, j, s), hash2(i + 1, j, s), a), mix(hash2(i, j + 1, s), hash2(i + 1, j + 1, s), a), b);
}
function fbm(x, y, s = 0, n = 4) { let r = 0, a = 0.5; for (let i = 0; i < n; i++) { r += a * noise(x, y, s + i); x *= 2.03; y *= 2.03; a *= 0.5; } return r / (1 - a * 2); }

const quat = { // small helpers for building
  axis(x, y, z, a) { const s = sin(a / 2), l = Math.sqrt(x * x + y * y + z * z) || 1; return [x / l * s, y / l * s, z / l * s, cos(a / 2)]; },
  yaw(a) { return [0, sin(a / 2), 0, cos(a / 2)]; },
  mul(a, b) { return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; },
  rot(q, x, y, z) { const tx = 2 * (q[1] * z - q[2] * y), ty = 2 * (q[2] * x - q[0] * z), tz = 2 * (q[0] * y - q[1] * x); return [x + q[3] * tx + q[1] * tz - q[2] * ty, y + q[3] * ty + q[2] * tx - q[0] * tz, z + q[3] * tz + q[0] * ty - q[1] * tx]; }
};

return { clamp, mix, smooth, Rnd, hash2, noise, quat };
})();
const G3 = (() => {
'use strict';
const { clamp, mix, smooth, quat, Rnd } = R3, PI = Math.PI;
const lin = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const hex = (h, k = 1) => { const n = typeof h === 'number' ? h : parseInt(h.slice(1), 16); return [lin((n >> 16 & 255) / 255) * k, lin((n >> 8 & 255) / 255) * k, lin((n & 255) / 255) * k]; };
const blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// ---------- shapes: triangles with colour, shade, glow, gloss. paint 1 = takes the colour of the instance
class Shape {
  constructor() { this.t = []; } // each entry: {p:[3 points], n:[3 normals], c:[r,g,b], ao:[3], glow, gloss, paint}
  tri(a, b, c, na, nb, nc) {
    let g = norm(cross(sub(b, a), sub(c, a))); if (!isFinite(g[0]) || Math.hypot(...cross(sub(b, a), sub(c, a))) < 1e-10) return this;
    if (na) { const m = [na[0] + nb[0] + nc[0], na[1] + nb[1] + nc[1], na[2] + nb[2] + nc[2]]; if (dot(g, m) < 0) { [b, c] = [c, b];[nb, nc] = [nc, nb]; } } else na = nb = nc = g;
    this.t.push({ p: [a, b, c], n: [na, nb, nc], c: [1, 1, 1], ao: [1, 1, 1], glow: 0, gloss: 0, paint: 1 }); return this;
  }
  quad(a, b, c, d, na, nb, nc, nd) { this.tri(a, b, c, na, nb, nc); return this.tri(a, c, d, na, nc, nd); }
  map(f, g) { for (const t of this.t) { t.p = t.p.map(f); if (g) t.n = t.n.map(g); } return this; }
  move(x, y, z) { return this.map(p => [p[0] + x, p[1] + y, p[2] + z]); }
  size(x, y = x, z = x) { this.map(p => [p[0] * x, p[1] * y, p[2] * z], n => norm([n[0] / x, n[1] / y, n[2] / z])); if (x * y * z < 0) for (const t of this.t) { t.p.reverse(); t.n.reverse(); t.ao.reverse(); } return this; }
  turn(x, y, z, a) { const q = quat.axis(x, y, z, a), f = p => quat.rot(q, p[0], p[1], p[2]); return this.map(f, f); }
  paint(c, o = {}) { const k = c === null || c === undefined ? null : Array.isArray(c) ? c : hex(c); for (const t of this.t) { if (k) { t.c = k; t.paint = 0; } if (o.glow !== undefined) t.glow = o.glow; if (o.gloss !== undefined) t.gloss = o.gloss; } return this; }
  tone(f) { for (const t of this.t) { const m = t.p[0].map((v, i) => (v + t.p[1][i] + t.p[2][i]) / 3), r = f(m, t.n[0], t); if (Array.isArray(r)) { t.c = r; } } return this; } // colour per triangle
  facet() { for (const t of this.t) { const g = norm(cross(sub(t.p[1], t.p[0]), sub(t.p[2], t.p[0]))); t.n = [g, g, g]; } return this; }
  rough(d, seed = 1) { const k = v => Math.round(v * 512), f = p => [0, 1, 2].map(i => p[i] + d * (R3.hash2(k(p[0]) * 7 + k(p[1]), k(p[2]) * 3 + i, seed) * 2 - 1)); return this.map(f).facet(); }
  shade(y0, y1, low = 0.45) { for (const t of this.t) t.ao = t.ao.map((a, i) => a * mix(low, 1, smooth(y0, y1, t.p[i][1]))); return this; } // darker towards the foot
  add(o) { this.t.push(...o.t); return this; }
  copy() { const s = new Shape(); s.t = this.t.map(t => ({ ...t, p: t.p.map(p => p.slice()), n: t.n.map(p => p.slice()), ao: t.ao.slice() })); return s; }
}
const shape = {
  box(w, h, d, bevel = 0.04) { // full sizes; the bevel catches the light
    const s = new Shape(), e = [w / 2, h / 2, d / 2], b = Math.min(bevel, w / 2.1, h / 2.1, d / 2.1), v = (ax, sx, sy, sz) => { const g = [sx, sy, sz]; return [0, 1, 2].map(i => g[i] * (i === ax ? e[i] : e[i] - b)); }, N = (ax, g) => [0, 1, 2].map(i => i === ax ? g[i] : 0);
    for (let a = 0; a < 3; a++) for (const s0 of [-1, 1]) { const u = (a + 1) % 3, w2 = (a + 2) % 3, c = (p, q) => { const g = [0, 0, 0]; g[a] = s0; g[u] = p; g[w2] = q; return g; }, G = [c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)], n = N(a, G[0]); s.quad(...G.map(g => v(a, ...g)), n, n, n, n); }
    if (b > 0) { for (let a = 0; a < 3; a++) for (const p of [-1, 1]) for (const q of [-1, 1]) { const u = (a + 1) % 3, w2 = (a + 2) % 3, c = o => { const g = [0, 0, 0]; g[a] = o; g[u] = p; g[w2] = q; return g; }, A = c(-1), B = c(1); s.quad(v(u, ...A), v(u, ...B), v(w2, ...B), v(w2, ...A), N(u, A), N(u, B), N(w2, B), N(w2, A)); }
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) s.tri(v(0, x, y, z), v(1, x, y, z), v(2, x, y, z), [x, 0, 0], [0, y, 0], [0, 0, z]); }
    return s;
  },
  prism(pts, depth, bevel = 0) { // own outline [[x,y],...] pulled along z
    const s = new Shape(); let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; }); if (area < 0) pts = pts.slice().reverse();
    const n = pts.length, inn = bevel ? pts.map((p, i) => { const a = pts[(i + n - 1) % n], c = pts[(i + 1) % n], u = norm([p[0] - a[0], p[1] - a[1], 0]), v = norm([c[0] - p[0], c[1] - p[1], 0]), m = [-u[1] - v[1], u[0] + v[0]], k = bevel / Math.max(0.3, (1 + u[0] * v[0] + u[1] * v[1])); return [p[0] + m[0] * k, p[1] + m[1] * k]; }) : pts, z = depth / 2, zb = z - bevel;
    const id = pts.map((_, i) => i), tris = []; let guard = 999;
    while (id.length > 2 && guard--) for (let i = 0; i < id.length; i++) { const a = inn[id[(i + id.length - 1) % id.length]], b = inn[id[i]], c = inn[id[(i + 1) % id.length]], cr = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); if (cr(a, b, c) <= 0) continue; if (id.some(k => { const p = inn[k]; return p !== a && p !== b && p !== c && cr(a, b, p) >= 0 && cr(b, c, p) >= 0 && cr(c, a, p) >= 0; })) continue; tris.push([a, b, c]); id.splice(i, 1); break; }
    for (const [a, b, c] of tris) for (const g of [-1, 1]) { const m = [0, 0, g]; s.tri([...a, z * g], [...b, z * g], [...c, z * g], m, m, m); }
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], m = norm([q[1] - p[1], p[0] - q[0], 0]); s.quad([...p, -zb], [...q, -zb], [...q, zb], [...p, zb], m, m, m, m); if (bevel) for (const g of [-1, 1]) { const f = [0, 0, g], a = inn[i], b = inn[(i + 1) % n]; s.quad([...p, zb * g], [...q, zb * g], [...b, z * g], [...a, z * g], m, m, f, f); } }
    return s;
  },
  wedge(w, h, d, bevel = 0.03) { return shape.prism([[-d / 2, -h / 2], [d / 2, -h / 2], [d / 2, h / 2]], w, bevel).turn(0, 1, 0, PI / 2); }, // rises towards -z
  lathe(prof, n = 16, o = {}) { // [[radius,y],...] from bottom to top; smooth: round, soft: also along the profile
    const s = new Shape(), k = prof.length, sn = []; for (let i = 0; i < k - 1; i++) sn.push(norm([prof[i + 1][1] - prof[i][1], prof[i][0] - prof[i + 1][0], 0]));
    const at = (r, a, y) => [r * Math.cos(a), y, r * Math.sin(a)], nn = (m, a) => [m[0] * Math.cos(a), m[1], m[0] * Math.sin(a)];
    for (let i = 0; i < k - 1; i++) { const lo = o.soft && i > 0 ? norm([sn[i][0] + sn[i - 1][0], sn[i][1] + sn[i - 1][1], 0]) : sn[i], hi = o.soft && i < k - 2 ? norm([sn[i][0] + sn[i + 1][0], sn[i][1] + sn[i + 1][1], 0]) : sn[i];
      for (let j = 0; j < n; j++) { const a = j / n * 2 * PI, b = (j + 1) / n * 2 * PI, m = (a + b) / 2, A = o.smooth === false ? m : a, B = o.smooth === false ? m : b, p = prof[i], q = prof[i + 1]; s.quad(at(p[0], a, p[1]), at(p[0], b, p[1]), at(q[0], b, q[1]), at(q[0], a, q[1]), nn(lo, A), nn(lo, B), nn(hi, B), nn(hi, A)); } }
    return s;
  },
  cyl(r0, r1, h, n = 16, o = {}) { const b = Math.min(o.bevel === undefined ? 0.03 : o.bevel, h / 3), y = h / 2; return shape.lathe([[0, -y], [Math.max(0, r0 - b), -y], [r0, -y + b], [r1, y - b], [Math.max(0, r1 - b), y], [0, y]], n, o); },
  capsule(r, hh, n = 14, m = 4) { const p = []; for (let i = 0; i <= m; i++) { const a = -PI / 2 + i / m * PI / 2; p.push([r * Math.cos(a), -hh + r * Math.sin(a)]); } for (let i = 0; i <= m; i++) { const a = i / m * PI / 2; p.push([r * Math.cos(a), hh + r * Math.sin(a)]); } return shape.lathe(p, n, { soft: true }); },
  ball(r, detail = 2, o = {}) { // detail 0..4; smooth:false = facets
    const t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
    let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map(q => q.map(i => v[i]));
    for (let i = 0; i < detail; i++) f = f.flatMap(([a, b, c]) => { const m = (p, q) => norm([p[0] + q[0], p[1] + q[1], p[2] + q[2]]), x = m(a, b), y = m(b, c), z = m(c, a); return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]; });
    const s = new Shape(); for (const q of f) s.tri(...q.map(p => p.map(k => k * r)), ...q); return o.smooth === false ? s.facet() : s;
  },
  ring(R, r, n = 32, m = 8) { const s = new Shape(), P = (i, j) => { const a = i / n * 2 * PI, b = j / m * 2 * PI, nn = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)]; return [[(R + r * Math.cos(b)) * Math.cos(a), r * Math.sin(b), (R + r * Math.cos(b)) * Math.sin(a)], nn]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); s.quad(a[0], b[0], c[0], d[0], a[1], b[1], c[1], d[1]); } return s; },
  tube(pts, r, n = 8) { const s = new Shape(), k = pts.length, R = pts.map((p, i) => { const d = norm(sub(pts[Math.min(k - 1, i + 1)], pts[Math.max(0, i - 1)])), u = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(d, u), q = typeof r === 'function' ? r(i / (k - 1)) : r; return Array.from({ length: n + 1 }, (_, j) => { const a = j / n * 2 * PI, m = [0, 1, 2].map(x => u[x] * Math.cos(a) + v[x] * Math.sin(a)); return [m.map((x, y) => p[y] + x * q), m]; }); }); for (let i = 0; i < k - 1; i++) for (let j = 0; j < n; j++) { const a = R[i][j], b = R[i][j + 1], c = R[i + 1][j + 1], d = R[i + 1][j]; s.quad(a[0], b[0], c[0], d[0], a[1], b[1], c[1], d[1]); } return s; },
};

// ---------- light: three moods to start from. Colours as written on screen, k = strength
const looks = {
  day: { sun: [0.72, 0.6, 0.26], sunCol: ['#ffe9c0', 3.1], top: '#0f5fc0', hor: '#8fd0ea', floor: ['#b0693f', 0.42], sky: 0.62, halo: ['#fff2d0', 0.25], fog: 0.0052, low: 0.008, exp: 0.66, bloom: 0.07, sat: 1.2, tint: '#ffffff', vig: 0.22, stars: 0, cloud: 0.75, disc: 14, rim: 0.35 },
};

// ---------- shaders
const SKY = `
uniform vec3 uSun,uSunCol,uTop,uHor,uFloor,uHalo,uAir;
vec3 skyAt(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uTop,1.-exp(-h*3.2));float s=max(dot(d,uSun),0.);return c+uHalo*(pow(s,5.)*.45+pow(s,40.)*.8);}
`;
const FOG = `uniform float uFog,uLow;uniform vec3 uEye;
vec3 foggy(vec3 c,vec3 p){vec3 v=p-uEye;float d=length(v);vec3 q=v/d;float a=uFog*d;float low=uLow*exp(-max(p.y-uBase,0.)*.22)*min(d,60.)*.25;float f=1.-exp(-a*a-a*.25-low);q.y=max(q.y,0.)*.5;return mix(c,skyAt(normalize(q)),clamp(f,0.,1.));}
`;
const INST = `
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 aX;
layout(location=4) in vec4 iP;layout(location=5) in vec4 iQ;layout(location=6) in vec4 iS;layout(location=7) in vec4 iC;
vec3 rot(vec4 q,vec3 v){vec3 t=2.*cross(q.xyz,v);return v+q.w*t+cross(q.xyz,t);}
`;
const V_MAIN = `#version 300 es
precision highp float;` + INST + `
uniform mat4 uVP;out vec3 vP,vN;out vec4 vC;out vec4 vX;
void main(){vec3 p=iP.xyz+rot(iQ,aP*iS.xyz);vP=p;vN=rot(iQ,aN/iS.xyz);vec3 c=aC.rgb*aC.rgb;vC=vec4(mix(c,c*iC.rgb,aX.w),aX.x);vX=vec4(aX.y*8.+iP.w*aX.w,clamp(aX.z+iS.w,0.,1.),iC.w,0.);gl_Position=uVP*vec4(p,1.);}`;
const F_MAIN = `#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 vP,vN;in vec4 vC,vX;out vec4 o;uniform sampler2DShadow uSh;uniform mat4 uSM;uniform float uTexel,uBase,uRim,uShR;uniform vec4 uL[4];uniform vec3 uLC[4];
` + SKY + FOG + `
float shadow(vec3 p,vec3 n,float nl){p+=n*(uTexel*(1.5+3.*(1.-nl)));vec4 s=uSM*vec4(p,1.);vec3 c=s.xyz*.5+.5;float e=max(abs(s.x),abs(s.y));if(e>=1.||c.z>1.)return 1.;
 float a=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),r=0.;for(int i=0;i<12;i++){float k=sqrt((float(i)+.5)/12.)*uShR;float t=a+float(i)*2.39996;r+=texture(uSh,vec3(c.xy+vec2(cos(t),sin(t))*k,c.z-.0004));}
 return mix(r/12.,1.,smoothstep(.8,1.,e));}
void main(){vec3 n=normalize(vN),v=normalize(uEye-vP),b=vC.rgb;float nl=max(dot(n,uSun),0.),g=vX.y;
 float sh=nl>0.?shadow(vP,n,nl):0.;
 vec3 amb=mix(uFloor,uAir,n.y*.5+.5);
 float ndv=max(dot(n,v),0.);vec3 h=normalize(uSun+v);float nh=max(dot(n,h),0.);float p=exp2(3.+g*7.);
 vec3 f0=mix(vec3(.03),b*.9+.05,step(.75,g));float fr=pow(1.-ndv,5.);
 vec3 c=b*(1.-.75*step(.75,g))*(amb*vC.a+uSunCol*nl*sh);
 c+=f0*uSunCol*sh*nl*pow(nh,p)*(p+8.)*.05*(.25+g);
 vec3 r=reflect(-v,n);vec3 env=mix(uFloor*.6,skyAt(vec3(r.x,max(r.y,0.),r.z)),smoothstep(-.25,.25,r.y));c+=env*(f0+(1.-f0)*fr*.5)*(.15+g*.85)*vC.a;
 c+=mix(uHor,uTop,.3)*pow(1.-ndv,3.)*uRim*.35*vC.a*(.4+.6*max(n.y,0.));
 for(int i=0;i<4;i++){if(uL[i].w<=0.)continue;vec3 d=uL[i].xyz-vP;float q=length(d);float k=max(1.-q/uL[i].w,0.);c+=b*uLC[i]*k*k*(max(dot(n,d/q),0.)*.85+.15)*vC.a;}
 c+=b*vX.x;c=mix(c,vec3(3.),vX.z);
 o=vec4(foggy(c,vP),1.);}`;
const V_SH = `#version 300 es
precision highp float;` + INST + `uniform mat4 uVP;void main(){gl_Position=uVP*vec4(iP.xyz+rot(iQ,aP*iS.xyz),1.);}`;
const F_SH = `#version 300 es
precision mediump float;void main(){}`;
const V_FULL = `#version 300 es
precision highp float;out vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,1.,1.);}`;
const F_SKY = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform mat4 uIV;uniform vec3 uEye;uniform float uStars,uCloud,uTime,uDisc;` + SKY + `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec4 q=uIV*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(q.xyz/q.w-uEye);vec3 c=skyAt(d);float s=dot(d,uSun);
 if(uStars>0.&&d.y>0.){vec3 a=abs(d);vec2 p=d.xz/(1.+d.y)*70.;vec2 i=floor(p);float k=h2(i);vec2 f=fract(p)-.5-(vec2(h2(i+3.),h2(i+7.))-.5)*.7;c+=uStars*step(.86,k)*smoothstep(.09,0.,length(f)*(1.6-k))*(k-.8)*9.*smoothstep(0.,.35,d.y);}
 float disc=smoothstep(.99925,.99955,s);c+=uSunCol/max(max(uSunCol.r,uSunCol.g),uSunCol.b)*disc*uDisc*.6;
 if(uCloud>0.&&d.y>.015){vec2 p=d.xz/(d.y+.12)*vec2(1.1,2.1)+vec2(uTime*.012,3.);float n=ns(p)*.5+ns(p*2.1+4.)*.27+ns(p*4.3+9.)*.15+ns(p*8.7)*.08;float m=smoothstep(.5,.72,n)*smoothstep(.015,.2,d.y);float l=ns(p+uSun.xz*.35)*.5+.5;vec3 cc=mix(uHor*1.05,uHor*.55+uSunCol*.16+uHalo*pow(max(s,0.),8.)*1.5,clamp(l+.25*(.7-n),0.,1.));c=mix(c,cc,m*uCloud*.85);}
 o=vec4(c,1.);}`;
const V_PART = `#version 300 es
precision highp float;layout(location=0) in vec4 iP;layout(location=1) in vec4 iV;layout(location=2) in vec4 iC;layout(location=3) in vec2 iK;
uniform mat4 uVP;uniform vec3 uR,uU,uEye;out vec2 vQ;out vec4 vC;out vec3 vP;flat out float vK;flat out float vS;
void main(){vec2 q=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1);vQ=q;vC=iC;vK=iK.x;vS=iK.y;vec3 p;float l=length(iV.xyz);
 if(l>.001){vec3 d=iV.xyz/l,s=normalize(cross(d,uEye-iP.xyz));p=iP.xyz+s*q.x*iP.w+iV.xyz*(q.y*.5);}
 else{float c=cos(iV.w),s=sin(iV.w);p=iP.xyz+(uR*(q.x*c-q.y*s)+uU*(q.x*s+q.y*c))*iP.w;}
 vP=p;float d=length(p-uEye);vC.a*=iK.x<.5?smoothstep(1.5,6.,d):1.;gl_Position=uVP*vec4(p,1.);}`;
const F_PART = `#version 300 es
precision highp float;in vec2 vQ;in vec4 vC;in vec3 vP;flat in float vK;flat in float vS;out vec4 o;uniform vec3 uR,uU;uniform float uBase;` + SKY + FOG + `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){float r=length(vQ);if(r>1.)discard;if(vK>.5){float k=1.-r;o=vec4(vC.rgb*vC.a*k*k*2.,0.);return;}
 float n=ns(vQ*2.2+vS)*.6+ns(vQ*4.7+vS*2.)*.4;float a=smoothstep(1.,.25,r+(n-.5)*.75)*vC.a;vec3 F=cross(uR,uU);vec3 N=normalize(uR*(vQ.x+(n-.5)*.5)+uU*(vQ.y+(n-.5)*.5)+F*sqrt(max(0.,1.-r*r)));
 float w=dot(N,uSun)*.5+.5;vec3 c=vC.rgb*(mix(uFloor,uAir,N.y*.5+.5)+uSunCol*w*w*.6);o=vec4(foggy(c,vP)*a,a);}`;
const V_TR = `#version 300 es
precision highp float;layout(location=0) in vec3 aP;layout(location=1) in vec4 aC;uniform mat4 uVP;out vec4 vC;void main(){vC=aC;gl_Position=uVP*vec4(aP,1.);}`;
const F_TR = `#version 300 es
precision highp float;in vec4 vC;out vec4 o;void main(){o=vC;}`;
const F_AO = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform highp sampler2D uD;uniform vec4 uPr;uniform vec2 uPx;
float z(vec2 u){return uPr.y/(uPr.x-(textureLod(uD,u,0.).r*2.-1.));}
vec3 at(vec2 u){u=(floor(u/uPx+.02)+.5)*uPx;float d=z(u);return vec3((u*2.-1.)*uPr.zw*d,d);}
void main(){float raw=textureLod(uD,uv,0.).r;vec3 p=at(uv);if(raw>=.99999||p.z>90.){o=vec4(1.,p.z,0.,1.);return;}
 vec3 a=at(uv+vec2(uPx.x,0.))-p,b=p-at(uv-vec2(uPx.x,0.)),c=at(uv+vec2(0.,uPx.y))-p,d=p-at(uv-vec2(0.,uPx.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));if(n.z>0.)n=-n;
 float R=.95,rs=min(R/(uPr.w*p.z)*.5,.16),t=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),s=0.;
 for(int i=0;i<9;i++){float k=(float(i)+.5)/9.;vec2 q=vec2(cos(t),sin(t))*k*rs;q.x*=uPr.w/uPr.z;t+=2.39996;vec3 v=at(uv+q)-p;float l=dot(v,v);s+=max(dot(v,n)-.02*p.z*.12-.01,0.)/(l+.02)*max(0.,1.-l/(R*R*1.6));}
 o=vec4(clamp(1.-s*.24,0.,1.),p.z,0.,1.);}`;
const F_DOWN = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uFirst;
void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 a=texture(uT,uv+uPx*vec2((i&1)*2-1,(i>>1)*2-1)).rgb;if(uFirst>.5){float l=max(a.r,max(a.g,a.b));a=min(a,vec3(24.));a*=smoothstep(.7,2.2,l)/(1.+l*.08);}c+=a;}o=vec4(c*.25,1.);}`;
const F_UP = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;void main(){vec3 c=texture(uT,uv).rgb*4.;for(int i=0;i<4;i++){vec2 s=vec2((i&1)*2-1,(i>>1)*2-1);c+=texture(uT,uv+uPx*s).rgb+2.*texture(uT,uv+uPx*(i<2?vec2(s.x,0.):vec2(0.,s.x))).rgb;}o=vec4(c/16.,1.);}`;
const F_END = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uT,uB,uA;uniform float uAO,uBloom,uExp,uSat,uVig,uSpeed,uTime,uFlash;uniform vec3 uTint;uniform vec2 uAp,uCtr;
void main(){vec2 u=uv;vec3 c;if(uSpeed>.001){vec2 d=(uCtr-u);float k=uSpeed*smoothstep(.12,.75,length(d));c=vec3(0.);float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));for(int i=0;i<8;i++)c+=min(texture(uT,u+d*k*(float(i)+j)/8.).rgb,vec3(12.));c/=8.;}else c=texture(uT,u).rgb;
 if(uAO>0.){vec4 m=texture(uA,u);float a=0.,w=0.;for(int i=0;i<4;i++)for(int k=0;k<4;k++){vec4 s=texture(uA,u+(vec2(i,k)-1.5)*uAp);float q=max(0.,1.-abs(s.g-m.g)/(.03*m.g+.05))+.001;a+=s.r*q;w+=q;}a/=w;c*=mix(1.,a,uAO*smoothstep(80.,30.,m.g));}
 c+=texture(uB,u).rgb*uBloom;c*=uExp*uTint;c=mix(vec3(dot(c,vec3(.25,.65,.1))),c,uSat);c=max(c,0.);
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);vec2 e=uv-.5;c*=1.-uVig*smoothstep(.25,.95,length(e*vec2(1.,.9))*1.3);c+=uFlash*.35;
 c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=(fract(52.9829*fract(dot(gl_FragCoord.xy+uTime*7.,vec2(.06711,.00584))))-.5)*.012;o=vec4(c,1.);}`;

// ---------- matrices (column by column)
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const view = (e, t, up) => { const z = norm(sub(e, t)), x = norm(cross(up, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };
function invert(m) { const n = 4, a = Array.from({ length: 4 }, (_, r) => Array.from({ length: 8 }, (_, c) => c < 4 ? m[c * 4 + r] : c - 4 === r ? 1 : 0)); for (let i = 0; i < n; i++) { let p = i; for (let r = i; r < n; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r;[a[i], a[p]] = [a[p], a[i]]; const d = a[i][i]; for (let c = 0; c < 8; c++) a[i][c] /= d; for (let r = 0; r < n; r++) if (r !== i) { const f = a[r][i]; for (let c = 0; c < 8; c++) a[r][c] -= f * a[i][c]; } } const o = new Float32Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r][c + 4]; return o; }

// ---------- camera: follows on a spring, leans, shakes, kicks
class Camera {
  constructor() { this.x = 0; this.y = 5; this.z = 10; this.vx = this.vy = this.vz = 0; this.tx = this.ty = this.tz = 0; this.fov = 55; this.roll = 0; this.shake = 0; this.punch = 0; this.time = 0; this.far = 400; this.near = 0.3; this.eye = [0, 5, 10]; this.look = [0, 0, 0]; this.rl = 0; }
  jump(x, y, z, tx, ty, tz) { this.x = x; this.y = y; this.z = z; this.tx = tx; this.ty = ty; this.tz = tz; this.vx = this.vy = this.vz = 0; }
  follow(dt, x, y, z, tx, ty, tz, soft = 0.18, aim = 0.08) { // where it wants to be, what it looks at; soft = seconds of delay
    const w = 2 / soft, e = 1 / (1 + w * dt + 0.48 * w * w * dt * dt + 0.235 * (w * dt) ** 3); for (const [p, v, t] of [['x', 'vx', x], ['y', 'vy', y], ['z', 'vz', z]]) { const d = this[p] - t, k = (this[v] + w * d) * dt; this[v] = (this[v] - w * k) * e; this[p] = t + (d + k) * e; }
    const a = 1 - Math.exp(-dt / aim); this.tx += (tx - this.tx) * a; this.ty += (ty - this.ty) * a; this.tz += (tz - this.tz) * a;
  }
  kick(x, y, z) { this.vx += x; this.vy += y; this.vz += z; } // a push the spring takes back
  hit(f) { this.shake = Math.min(1, this.shake + f); this.punch = Math.max(this.punch, f); } // 0..1
  update(dt) {
    this.time += dt; this.shake = Math.max(0, this.shake - dt * 1.9); this.punch *= Math.exp(-dt * 9); const s = this.shake * this.shake, n = k => R3.noise(this.time * 26, k * 9.7, 77) * 2 - 1;
    this.eye = [this.x + n(1) * s * 0.55, this.y + n(2) * s * 0.55, this.z + n(3) * s * 0.3]; this.look = [this.tx + n(4) * s * 0.7, this.ty + n(5) * s * 0.7, this.tz]; this.rl = this.roll + n(6) * s * 0.06; this.f = this.fov - this.punch * 7;
  }
}

function start(canvas, o = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.keep }); if (!gl) throw new Error('WebGL2 is missing');
  const half = gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
  const FMT = half ? gl.RGBA16F : gl.RGBA8, TYP = half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, samples = Math.min(o.samples === undefined ? 4 : o.samples, half ? Math.max(0, ...gl.getInternalformatParameter(gl.RENDERBUFFER, FMT, gl.SAMPLES)) : gl.getParameter(gl.MAX_SAMPLES));
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) + '\n' + s.slice(0, 200)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k.replace('[0]', '')] = gl.getUniformLocation(p, k); } return { p, u }; };
  const pMain = prog(V_MAIN, F_MAIN), pSh = prog(V_SH, F_SH), pSky = prog(V_FULL, F_SKY), pPart = prog(V_PART, F_PART), pTr = prog(V_TR, F_TR), pAO = prog(V_FULL, F_AO), pDown = prog(V_FULL, F_DOWN), pUp = prog(V_FULL, F_UP), pEnd = prog(V_FULL, F_END);
  const empty = gl.createVertexArray();
  const tex = (w, h, i, f, t, l) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, l); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return x; };
  const fbo = (c, d) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (c) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); if (d) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); return f; };
  const SH = o.shadow || 2048, shT = tex(SH, SH, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); const shF = fbo(null, shT); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);

  const G = { gl, cam: new Camera(), batches: [], look: null, lights: [], speed: 0, flash: 0, time: 0, base: 0, ao: o.ao === undefined ? 0.9 : o.ao, shadowSize: 34, shadowAhead: 0.55, scale: 1, maxScale: Math.min(o.maxDpr || 2.5, (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1)), fixedScale: !!o.keep, draws: 0, tris: 0, W: 0, H: 0 };
  G.setLook = (l, change) => { const a = Object.assign({}, typeof l === 'string' ? looks[l] : l, change || {}), c = x => Array.isArray(x) ? hex(x[0], x[1]) : hex(x); G.look = { ...a, sunN: norm(a.sun), sunC: c(a.sunCol), topC: c(a.top), horC: c(a.hor), floorC: c(a.floor), haloC: c(a.halo), tintC: c(a.tint) }; G.look.airC = a.air ? c(a.air) : blend(G.look.horC, G.look.topC, 0.45).map(v => v * a.sky); };
  G.setLook(o.look || 'day');

  let R = null; // targets that depend on the size
  function targets(w, h) {
    if (R) { for (const t of R.all) gl.deleteTexture(t); for (const f of R.fb) gl.deleteFramebuffer(f); for (const b of R.rb) gl.deleteRenderbuffer(b); }
    const col = tex(w, h, FMT, gl.RGBA, TYP, gl.LINEAR), dep = tex(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST), flat = fbo(col, dep), r = { all: [col, dep], fb: [flat], rb: [], col, dep, flat, w, h, bloom: [] };
    if (samples > 1) { r.ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, r.ms); r.fb.push(r.ms); for (const [f, a] of [[FMT, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { const b = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, b); r.rb.push(b); } }
    const aw = Math.max(1, w >> 1), ah = Math.max(1, h >> 1); r.aw = aw; r.ah = ah; r.ao = tex(aw, ah, half ? gl.RG16F : gl.RGBA8, half ? gl.RG : gl.RGBA, TYP, gl.NEAREST); r.aoF = fbo(r.ao); r.all.push(r.ao); r.fb.push(r.aoF);
    let bw = w, bh = h; for (let i = 0; i < 5; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); const t = tex(bw, bh, FMT, gl.RGBA, TYP, gl.LINEAR), f = fbo(t); r.bloom.push({ t, f, w: bw, h: bh }); r.all.push(t); r.fb.push(f); }
    R = r; G.W = w; G.H = h;
  }

  // ---- batches: one shape, many parts. 16 numbers per part
  G.batch = (sh, cap = 64, b0 = {}) => {
    const t = sh.t, n = t.length * 3, buf = new ArrayBuffer(n * 32), F = new Float32Array(buf), U = new Uint8Array(buf); let k = 0, rad = 0;
    for (const q of t) for (let i = 0; i < 3; i++) { const f = k * 8, u = k * 32 + 24, b = v => clamp(Math.round(v * 255), 0, 255); F.set(q.p[i], f); F.set(q.n[i], f + 3); rad = Math.max(rad, Math.hypot(...q.p[i])); U[u] = b(Math.sqrt(q.c[0])); U[u + 1] = b(Math.sqrt(q.c[1])); U[u + 2] = b(Math.sqrt(q.c[2])); U[u + 3] = 255; U[u + 4] = b(q.ao[i]); U[u + 5] = b(q.glow); U[u + 6] = b(q.gloss); U[u + 7] = b(q.paint); k++; }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
    [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.FLOAT, false, 12], [2, 4, gl.UNSIGNED_BYTE, true, 24], [3, 4, gl.UNSIGNED_BYTE, true, 28]].forEach(a => { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], a[2], a[3], 32, a[4]); });
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, cap * 64, gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(4 + i, 1); } gl.bindVertexArray(null);
    const b = { vao, ib, verts: n, cap, d: new Float32Array(cap * 16), n: 0, keep: !!b0.keep, dirty: true, cast: b0.cast !== false, show: true, rad,
      put(x, y, z, qx, qy, qz, qw, sx, sy, sz, c, glow, gloss, flash) { if (b.n >= b.cap) { b.cap *= 2; const e = new Float32Array(b.cap * 16); e.set(b.d); b.d = e; b.grow = true; } const i = b.n++ * 16, d = b.d; d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = glow || 0; d[i + 4] = qx; d[i + 5] = qy; d[i + 6] = qz; d[i + 7] = qw; d[i + 8] = sx; d[i + 9] = sy; d[i + 10] = sz; d[i + 11] = gloss || 0; if (c) { d[i + 12] = c[0]; d[i + 13] = c[1]; d[i + 14] = c[2]; } else d[i + 12] = d[i + 13] = d[i + 14] = 1; d[i + 15] = flash || 0; b.dirty = true; return b; },
      at(x, y, z, s = 1, yaw = 0, c, glow, gloss) { return b.put(x, y, z, 0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2), s, s, s, c, glow, gloss); },
      body(o, a, c, sx = 1, sy = 1, sz = 1, glow, gloss, flash) { // between the last two steps, a = 0..1
        const p = o.asleep ? 1 : a, q = 1 - p, s = o.pqx * o.qx + o.pqy * o.qy + o.pqz * o.qz + o.pqw * o.qw < 0 ? -q : q; let x = o.pqx * s + o.qx * p, y = o.pqy * s + o.qy * p, z = o.pqz * s + o.qz * p, w = o.pqw * s + o.qw * p; const l = 1 / Math.sqrt(x * x + y * y + z * z + w * w); return b.put(o.px * q + o.x * p, o.py * q + o.y * p, o.pz * q + o.z * p, x * l, y * l, z * l, w * l, sx, sy, sz, c, glow, gloss, flash); },
      clear() { b.n = 0; b.dirty = true; } };
    G.batches.push(b); return b;
  };

  // ---- particles: puffs (lit by the sun) and sparks (light), one draw call
  const PN = o.particles || 3000, P = { n: 0, d: new Float32Array(PN * 16), out: new Float32Array(PN * 14) }, pr = new Rnd(5), pv = gl.createVertexArray(), pb = gl.createBuffer();
  gl.bindVertexArray(pv); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, PN * 56, gl.DYNAMIC_DRAW); [[0, 4, 0], [1, 4, 16], [2, 4, 32], [3, 2, 48]].forEach(a => { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 56, a[2]); gl.vertexAttribDivisor(a[0], 1); }); gl.bindVertexArray(null);
  // x y z vx vy vz size grow life age r g b alpha kind seed
  const part = (x, y, z, vx, vy, vz, size, grow, life, c, a, kind) => { const i = (P.n < PN ? P.n++ : pr.int(0, PN - 1)) * 16; P.d.set([x, y, z, vx, vy, vz, size, grow, life, 0, c[0], c[1], c[2], a, kind, pr.next() * 60], i); };
  G.puff = (x, y, z, n, f, c, k = {}) => { for (let i = 0; i < n; i++) { const a = pr.range(0, 6.28), u = pr.range(-0.1, 1), r = Math.sqrt(1 - Math.min(1, u * u)), s = f * pr.range(0.3, 1); part(x + r * Math.cos(a) * (k.wide || 0.3), y + u * 0.3, z + r * Math.sin(a) * (k.wide || 0.3), r * Math.cos(a) * s + (k.vx || 0), u * s * 0.8 + (k.vy || 0), r * Math.sin(a) * s + (k.vz || 0), (k.size || 0.5) * pr.range(0.6, 1.3), k.grow || 1.6, (k.life || 1.2) * pr.range(0.6, 1.3), c, k.alpha || 0.5, 0); } };
  G.spark = (x, y, z, n, f, c, k = {}) => { for (let i = 0; i < n; i++) { const a = pr.range(0, 6.28), u = pr.range(-0.3, 1), r = Math.sqrt(1 - u * u), s = f * pr.range(0.25, 1); part(x, y, z, r * Math.cos(a) * s + (k.vx || 0), u * s + (k.vy || 0), r * Math.sin(a) * s + (k.vz || 0), (k.size || 0.05) * pr.range(0.6, 1.4), 0, (k.life || 0.6) * pr.range(0.4, 1.2), c, k.alpha || 1, 1); } };
  G.mote = (x, y, z, vx, vy, vz, size, life, c, a) => part(x, y, z, vx, vy, vz, size, 0, life, c, a, 2); // floating light: fireflies, embers, dust in the sun
  function particles(dt) {
    let k = 0; const d = P.d, e = P.out; for (let i = 0; i < P.n;) {
      const q = i * 16; d[q + 9] += dt; const t = d[q + 9] / d[q + 8]; if (t >= 1) { P.n--; if (i < P.n) d.copyWithin(q, P.n * 16, P.n * 16 + 16); continue; }
      const kind = d[q + 14], dr = Math.exp(-dt * (kind === 0 ? 2.6 : kind === 1 ? 1.2 : 0.3)); d[q + 3] *= dr; d[q + 4] = d[q + 4] * dr + (kind === 1 ? -9 : kind === 0 ? 0.35 : 0) * dt; d[q + 5] *= dr; d[q] += d[q + 3] * dt; d[q + 1] += d[q + 4] * dt; d[q + 2] += d[q + 5] * dt;
      if (kind === 1 && G.floor && d[q + 4] < 0) { const h = G.floor(d[q], d[q + 2]) + 0.03; if (d[q + 1] < h) { d[q + 1] = h; d[q + 4] *= -0.45; } } if (kind === 0) d[q + 6] += d[q + 7] * dt * (1 - t);
      const f = kind === 0 ? Math.min(1, t * 12) * (1 - t) * (1 - t) : kind === 1 ? 1 - t * t : Math.min(1, t * 5, (1 - t) * 3), j = k * 14, st = kind === 1 ? 0.045 : 0; e[j] = d[q]; e[j + 1] = d[q + 1]; e[j + 2] = d[q + 2]; e[j + 3] = d[q + 6] * (kind === 1 ? 1 - t * 0.6 : 1); e[j + 4] = d[q + 3] * st; e[j + 5] = d[q + 4] * st; e[j + 6] = d[q + 5] * st; e[j + 7] = d[q + 15] + d[q + 9] * 0.4; e[j + 8] = d[q + 10]; e[j + 9] = d[q + 11]; e[j + 10] = d[q + 12]; e[j + 11] = d[q + 13] * f; e[j + 12] = kind; e[j + 13] = d[q + 15]; k++; i++;
    } P.k = k;
  }

  // ---- debris: thousands of chips without rules. They fall, jump once or twice, lie, shrink
  G.debris = (sh, max = 3000) => {
    const b = G.batch(sh, max), D = new Float32Array(max * 20); let n = 0, w = 0; const r = new Rnd(9);
    const g = { b, get n() { return n; }, burst(x, y, z, count, f, c, k = {}) { for (let i = 0; i < count; i++) { const j = (n < max ? n++ : (w = (w + 1) % max)) * 20, a = r.range(0, 6.28), u = r.range(-0.2, 1), q = Math.sqrt(Math.max(0, 1 - u * u)), s = f * r.range(0.2, 1), z0 = (k.size || 0.12) * r.range(0.4, 1.5), ax = norm([r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)]), sh = r.range(0.75, 1.2), W = k.wide || 0.3; D.set([x + r.range(-W, W), y + r.range(-W, W), z + r.range(-W, W), q * Math.cos(a) * s + (k.vx || 0), u * s + (k.vy || 0), q * Math.sin(a) * s + (k.vz || 0), ax[0], ax[1], ax[2], r.range(0, 6), r.range(-14, 14), z0 * r.range(0.6, 1.3), z0 * r.range(0.4, 1), z0, c[0] * sh, c[1] * sh, c[2] * sh, 0, (k.life || 4) * r.range(0.6, 1.3), k.glow || 0], j); } },
      update(dt) { b.clear(); for (let i = 0; i < n;) { const j = i * 20; D[j + 17] += dt; const left = D[j + 18] - D[j + 17]; if (left <= 0) { n--; if (i < n) D.copyWithin(j, n * 20, n * 20 + 20); continue; } if (D[j + 10] !== 0) { D[j + 4] -= 12 * dt; D[j] += D[j + 3] * dt; D[j + 1] += D[j + 4] * dt; D[j + 2] += D[j + 5] * dt; D[j + 9] += D[j + 10] * dt; const h = G.floor ? G.floor(D[j], D[j + 2]) + D[j + 12] * 0.5 : -1e9; if (D[j + 1] < h) { D[j + 1] = h; if (D[j + 4] > -1.2) { D[j + 10] = 0; D[j + 6] = 0; D[j + 7] = 1; D[j + 8] = 0; } D[j + 4] *= -0.38; D[j + 3] *= 0.6; D[j + 5] *= 0.6; D[j + 10] *= 0.6; } } const s = Math.min(1, left * 2.5), a = D[j + 9] / 2, q = Math.sin(a); b.put(D[j], D[j + 1], D[j + 2], D[j + 6] * q, D[j + 7] * q, D[j + 8] * q, Math.cos(a), D[j + 11] * s, D[j + 12] * s, D[j + 13] * s, [D[j + 14], D[j + 15], D[j + 16]], D[j + 19] * s); i++; } } };
    return g;
  };

  // ---- trails
  const trails = [], tv = gl.createVertexArray(), tb = gl.createBuffer(); let TD = new Float32Array(7 * 6 * 512); gl.bindVertexArray(tv); gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferData(gl.ARRAY_BUFFER, TD.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); gl.bindVertexArray(null);
  G.trail = (k) => { const t = { p: [], w: k.width || 0.3, c: k.color, a: k.alpha === undefined ? 1 : k.alpha, life: k.life || 0.6, add: !!k.light, flat: !!k.flat, on: true, put(x, y, z) { const l = t.p[t.p.length - 1]; if (!l || (l[0] - x) ** 2 + (l[1] - y) ** 2 + (l[2] - z) ** 2 > (k.gap || 0.2) ** 2) t.p.push([x, y, z, 0]); }, cut() { t.p.length = 0; } }; trails.push(t); return t; };
  function ribbons(dt) {
    let n = 0; const e = G.cam.eye, need = trails.reduce((s, t) => s + t.p.length, 0) * 42; if (TD.length < need) { TD = new Float32Array(need * 2); TD.big = true; }
    for (const t of trails) { for (const p of t.p) p[3] += dt / t.life; while (t.p.length && t.p[0][3] >= 1) t.p.shift(); const L = t.p.length; if (L < 2) continue; let A = null, B = null, ca = null;
      for (let i = 0; i < L; i++) { const p = t.p[i], d = sub(t.p[Math.min(L - 1, i + 1)], t.p[Math.max(0, i - 1)]), s = norm(cross(d, t.flat ? [0, 1, 0] : sub(e, p))), k = 1 - p[3], w = t.flat ? t.w : t.w * k, a = t.a * k * Math.min(1, i / 2), c = [t.c[0] * a, t.c[1] * a, t.c[2] * a, t.add ? 0 : a], X = [p[0] + s[0] * w, p[1] + s[1] * w, p[2] + s[2] * w], Y = [p[0] - s[0] * w, p[1] - s[1] * w, p[2] - s[2] * w]; if (A) for (const [q, m] of [[A, ca], [B, ca], [X, c], [B, ca], [Y, c], [X, c]]) { TD.set(q, n); TD.set(m, n + 3); n += 7; } A = X; B = Y; ca = c; } }
    return n / 7;
  }

  const U3 = (p, k, v) => p.u[k] && gl.uniform3fv(p.u[k], v), U1 = (p, k, v) => p.u[k] && gl.uniform1f(p.u[k], v), UM = (p, k, m) => p.u[k] && gl.uniformMatrix4fv(p.u[k], false, m), UT = (p, k, i, t) => { if (!p.u[k]) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u[k], i); };
  const light = p => { const l = G.look; U3(p, 'uSun', l.sunN); U3(p, 'uSunCol', l.sunC); U3(p, 'uTop', l.topC); U3(p, 'uHor', l.horC); U3(p, 'uFloor', l.floorC); U3(p, 'uHalo', l.haloC); U3(p, 'uAir', l.airC); U1(p, 'uFog', l.fog); U1(p, 'uLow', l.low); U3(p, 'uEye', G.cam.eye); U1(p, 'uBase', G.base); };
  const full = () => { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); G.draws++; };
  const every = cast => { for (const b of G.batches) { if (!b.n || !b.show || (cast && !b.cast)) continue; gl.bindVertexArray(b.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, b.verts, b.n); G.draws++; G.tris += b.verts / 3 * b.n; } };
  G.begin = () => { for (const b of G.batches) if (!b.keep) b.clear(); };
  G.update = dt => { G.time += dt; G.cam.update(dt); particles(dt); G.tv = ribbons(dt); G.flash *= Math.exp(-dt * 14); };
  G.screen = (x, y, z) => { const m = G.VP; if (!m) return null; const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return w <= 0 ? null : [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * canvas.clientWidth, (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * canvas.clientHeight]; };
  G.render = () => {
    const cw = canvas.clientWidth || 300, ch = canvas.clientHeight || 300, s = G.maxScale * G.scale, w = Math.max(16, Math.round(cw * s)), h = Math.max(16, Math.round(ch * s)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } if (!R || R.w !== w || R.h !== h) targets(w, h);
    G.draws = 0; G.tris = 0; const cam = G.cam, l = G.look, asp = w / h, tanV = Math.tan((cam.f || cam.fov) * PI / 360) * (asp < 1 ? Math.pow(1 / asp, 0.55) : 1), n = cam.near, f = cam.far;
    const pj = new Float32Array([1 / (tanV * asp), 0, 0, 0, 0, 1 / tanV, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]), V = view(cam.eye, cam.look, [Math.sin(cam.rl), Math.cos(cam.rl), 0]), VP = G.VP = mul(pj, V);
    for (const b of G.batches) if (b.dirty) { b.dirty = false; gl.bindBuffer(gl.ARRAY_BUFFER, b.ib); if (b.grow) { gl.bufferData(gl.ARRAY_BUFFER, b.d, gl.DYNAMIC_DRAW); b.grow = false; } else if (b.n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.d, 0, b.n * 16); }
    // shadow: a square around a point ahead of the camera, moved in whole texels
    const S0 = G.shadowSize, fw = norm(sub(cam.look, cam.eye)), fl = Math.hypot(fw[0], fw[2]) || 1, px = cam.eye[0] + fw[0] / fl * S0 * G.shadowAhead, pz = cam.eye[2] + fw[2] / fl * S0 * G.shadowAhead, py = G.floor ? G.floor(px, pz) : cam.look[1]; const LV = view(l.sunN, [0, 0, 0], Math.abs(l.sunN[1]) > 0.99 ? [0, 0, 1] : [0, 1, 0]), tx = 2 * S0 / SH; let lx = LV[0] * px + LV[4] * py + LV[8] * pz, ly = LV[1] * px + LV[5] * py + LV[9] * pz; const lz = LV[2] * px + LV[6] * py + LV[10] * pz; lx = Math.floor(lx / tx) * tx; ly = Math.floor(ly / tx) * tx; const D = S0 * 2.6; const LP = new Float32Array([1 / S0, 0, 0, 0, 0, 1 / S0, 0, 0, 0, 0, -1 / D, 0, -lx / S0, -ly / S0, lz / D, 1]), SM = mul(LP, LV);
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(pSh.p); UM(pSh, 'uVP', SM); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); every(true); gl.disable(gl.POLYGON_OFFSET_FILL);
    // world
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.ms || R.flat); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(pMain.p); light(pMain); UM(pMain, 'uVP', VP); UM(pMain, 'uSM', SM); UT(pMain, 'uSh', 0, shT); U1(pMain, 'uTexel', tx); U1(pMain, 'uShR', (l.softness || 2.6) / SH * 1.4); U1(pMain, 'uRim', l.rim);
    const La = new Float32Array(16), Lc = new Float32Array(12); G.lights.slice().sort((a, b) => ((a.x - cam.look[0]) ** 2 + (a.z - cam.look[2]) ** 2) - ((b.x - cam.look[0]) ** 2 + (b.z - cam.look[2]) ** 2)).slice(0, 4).forEach((q, i) => { La.set([q.x, q.y, q.z, q.r], i * 4); Lc.set(q.c, i * 3); }); gl.uniform4fv(pMain.u.uL, La); gl.uniform3fv(pMain.u.uLC, Lc); every(false);
    gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.useProgram(pSky.p); light(pSky); UM(pSky, 'uIV', invert(VP)); U1(pSky, 'uStars', l.stars); U1(pSky, 'uCloud', l.cloud); U1(pSky, 'uTime', G.time); U1(pSky, 'uDisc', l.disc); full();
    gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (G.tv) { gl.bindVertexArray(tv); gl.bindBuffer(gl.ARRAY_BUFFER, tb); if (TD.big) { gl.bufferData(gl.ARRAY_BUFFER, TD, gl.DYNAMIC_DRAW); TD.big = false; } else gl.bufferSubData(gl.ARRAY_BUFFER, 0, TD, 0, G.tv * 7); gl.useProgram(pTr.p); UM(pTr, 'uVP', VP); gl.drawArrays(gl.TRIANGLES, 0, G.tv); G.draws++; G.tris += G.tv / 3; }
    if (P.k) { gl.bindVertexArray(pv); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, P.out, 0, P.k * 14); gl.useProgram(pPart.p); light(pPart); UM(pPart, 'uVP', VP); U3(pPart, 'uR', [V[0], V[4], V[8]]); U3(pPart, 'uU', [V[1], V[5], V[9]]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, P.k); G.draws++; G.tris += P.k * 2; }
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    if (R.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.flat); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); }
    const pass = (p, fb, W, H) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, W, H); gl.useProgram(p.p); };
    const ao = G.scale < 0.62 ? 0 : G.ao; if (ao > 0) { pass(pAO, R.aoF, R.aw, R.ah); UT(pAO, 'uD', 0, R.dep); gl.uniform4f(pAO.u.uPr, (f + n) / (f - n), 2 * f * n / (f - n), tanV * asp, tanV); gl.uniform2f(pAO.u.uPx, 1 / w, 1 / h); full(); }
    const B = R.bloom; B.forEach((b, i) => { const a = i ? B[i - 1] : { t: R.col, w, h }; pass(pDown, b.f, b.w, b.h); UT(pDown, 'uT', 0, a.t); gl.uniform2f(pDown.u.uPx, 1 / a.w, 1 / a.h); U1(pDown, 'uFirst', i ? 0 : 1); full(); }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = B.length - 1; i > 0; i--) { pass(pUp, B[i - 1].f, B[i - 1].w, B[i - 1].h); UT(pUp, 'uT', 0, B[i].t); gl.uniform2f(pUp.u.uPx, 1 / B[i].w, 1 / B[i].h); full(); } gl.disable(gl.BLEND);
    pass(pEnd, null, w, h); UT(pEnd, 'uT', 0, R.col); UT(pEnd, 'uB', 1, B[0].t); UT(pEnd, 'uA', 2, R.ao); U1(pEnd, 'uAO', ao); gl.uniform2f(pEnd.u.uAp, 1 / R.aw, 1 / R.ah); U1(pEnd, 'uBloom', l.bloom); U1(pEnd, 'uExp', l.exp); U1(pEnd, 'uSat', l.sat); U1(pEnd, 'uVig', l.vig); U1(pEnd, 'uSpeed', G.speed); U1(pEnd, 'uTime', G.time % 10); U1(pEnd, 'uFlash', G.flash); U3(pEnd, 'uTint', l.tintC); gl.uniform2f(pEnd.u.uCtr, 0.5, 0.55); full(); gl.bindVertexArray(null);
  };
  // resolution follows the frame time (aim: 60 pictures a second): down fast, up slowly, and not back to a size that failed
  let ms = 0, since = 0, fail = 9; G.frame = 16.7;
  G.pace = t => { if (t <= 0 || t > 0.25) return; ms = ms ? ms + (t * 1000 - ms) * 0.06 : t * 1000; G.frame = ms; since += t; if (G.fixedScale || since < 0.8) return; if (ms > 19.5 && G.scale > 0.45) { fail = G.scale; G.scale = Math.max(0.45, G.scale * 0.88); since = 0; } else if (ms < 17.6 && G.scale < 1 && since > 5 && G.scale * 1.08 < fail) { G.scale = Math.min(1, G.scale * 1.08); since = 0; } else if (since > 30) { fail = 9; since = 0.8; } };
  return G;
}

const stuff = { stone: { f: 190, m: [1, 1.7, 2.9], d: 0.09, noise: 0.9, cut: 1700, low: 70 }, wood: { f: 260, m: [1, 2.3, 3.9], d: 0.12, noise: 0.45, cut: 2400, low: 95 }, metal: { f: 420, m: [1, 2.76, 5.4, 8.9], d: 0.7, noise: 0.25, cut: 6000, low: 60 }, glass: { f: 1900, m: [1, 1.52, 2.33, 3.1], d: 0.3, noise: 0.5, cut: 9000, low: 0 }, thud: { f: 74, m: [1, 1.5], d: 0.22, noise: 0.5, cut: 500, low: 46 }, soft: { f: 140, m: [1], d: 0.08, noise: 0.6, cut: 800, low: 60 } };
function sound(ctx) { // ctx only for tests; otherwise call unlock() at the first touch
  let c = ctx || null, out, wet, nz, loops = {}, live = 0; const last = {}; const s = { volume: 0.8, on: true };
  const setup = () => {
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.16; out = c.createGain(); out.gain.value = s.volume; out.connect(comp); const third = c.createGain(), top = c.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) cv[i] = Math.tanh((i / 512 - 1) * 3) * 0.98; third.gain.value = 1 / 3; top.curve = cv; comp.connect(third); third.connect(top); top.connect(c.destination); // never above full level
    const n = c.sampleRate, r = new Rnd(3); nz = c.createBuffer(1, n * 2, n); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = r.next() * 2 - 1;
    const ir = c.createBuffer(2, Math.floor(n * 1.6), n); for (let k = 0; k < 2; k++) { const e = ir.getChannelData(k); for (let i = 0; i < e.length; i++) e[i] = (r.next() * 2 - 1) * Math.pow(1 - i / e.length, 3.2); } const v = c.createConvolver(); v.buffer = ir; wet = c.createGain(); wet.gain.value = 0.22; wet.connect(v); v.connect(out);
  };
  if (c) setup();
  s.unlock = () => { if (!c) { const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; c = new A(); setup(); } if (c.state !== 'running') c.resume(); };
  s.setOn = v => { s.on = v; if (out) out.gain.setTargetAtTime(v ? s.volume : 0, c.currentTime, 0.02); };
  const env = (g, t, v, d, a = 0.002) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const pan = p => { const n = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (n.pan) n.pan.value = clamp(p || 0, -0.8, 0.8); n.connect(out); n.connect(wet); return n; };
  s.hit = (force, kind = 'stone', p = 0, when = 0) => {
    if (!c || force < 0.02) return; const t = when || c.currentTime + 0.001, m = stuff[kind]; force = Math.min(1, force); if (!when) { const l = last[kind]; if ((l && t - l[0] < 0.035 && force < l[1] * 1.4) || live > 40) return; last[kind] = [t, force]; }
    const o = pan(p), v = Math.pow(force, 0.95) * 1.9, j = 1 + (R3.hash2(Math.floor(t * 1e4), 1, 1) - 0.5) * 0.16, size = 1.25 - 0.4 * force; let end = null;
    const b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); b.buffer = nz; f.type = 'lowpass'; f.frequency.setValueAtTime(m.cut * (0.35 + force), t); f.frequency.exponentialRampToValueAtTime(m.cut * 0.15, t + 0.12 + m.d * 0.5); env(g, t, v * m.noise * 0.9, 0.05 + m.d * (0.6 + force * 0.7)); b.connect(f); f.connect(g); g.connect(o); b.start(t, R3.hash2(Math.floor(t * 1e4), 2, 1)); b.stop(t + 1); 
    m.m.forEach((q, i) => { const w = c.createOscillator(), h = c.createGain(); w.frequency.value = m.f * q * j * size; env(h, t, v * 0.32 / (1 + i * 0.8), m.d * (1.4 - i * 0.2)); w.connect(h); h.connect(o); w.start(t); w.stop(t + m.d * 2 + 0.1); });
    if (m.low && force > 0.25) { const w = c.createOscillator(), h = c.createGain(); w.frequency.setValueAtTime(m.low * 2.4, t); w.frequency.exponentialRampToValueAtTime(m.low * 0.7, t + 0.09); env(h, t, v * 0.9, 0.16 + force * 0.25); w.connect(h); h.connect(o); w.start(t); w.stop(t + 0.7); }
    live++; b.onended = () => { live--; o.disconnect(); };
  };
  return s;
}
return { hex, blend, Shape, shape, start, sound, stuff };
})();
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
/* All words of the page, German and English. */
const DE = document.documentElement.lang === 'de', T = (d, e) => DE ? d : e;
const NAME = DE ?
  { butler: 'Butler', maid: 'Zofe', general: 'General', cook: 'Koch', dancer: 'Tänzerin', banker: 'Bankier', twins: 'Zwillinge', vicar: 'Pfarrer', widow: 'Witwe', huntress: 'Jägerin', notary: 'Notar', medium: 'Medium', gravedigger: 'Totengräber', nanny: 'Amme', fireworker: 'Feuerwerker', cousin: 'Cousin', thief: 'Diebin', doctor: 'Doktor' } :
  { butler: 'Butler', maid: 'Maid', general: 'General', cook: 'Cook', dancer: 'Dancer', banker: 'Banker', twins: 'Twins', vicar: 'Vicar', widow: 'Widow', huntress: 'Huntress', notary: 'Notary', medium: 'Medium', gravedigger: 'Gravedigger', nanny: 'Nanny', fireworker: 'Firework maker', cousin: 'Cousin', thief: 'Thief', doctor: 'Doctor' };
const TXT = DE ?
  { butler: 'Reißt den Nächsten mit, im Uhrzeigersinn.', maid: 'Reißt den Nächsten mit, gegen den Uhrzeigersinn.', general: 'Schießt quer über den Tisch.', cook: 'Reißt beide Nachbarn mit.', dancer: 'Tritt den Übernächsten.', banker: 'Sehr reich. Reißt niemanden mit.', twins: 'Fallen einzeln: erst im, dann gegen den Uhrzeigersinn.', vicar: 'Weckt den, der vor ihm fiel, und schlägt zu wie die Zofe.', widow: 'Wird mit jedem toten Nachbarn reicher.', huntress: 'Trifft den Reichsten, der noch sitzt.', notary: 'Zählt für vier. Trifft quer.', medium: 'Macht nach, was der Letzte tat.', gravedigger: '+2 für jeden, der schon liegt.', nanny: 'Trifft den Ärmsten, der noch sitzt.', fireworker: 'Beide Nachbarn und quer.', cousin: '+4 für jeden Cousin, der schon liegt.', thief: 'Vererbt so viel wie der Reichste am Tisch.', doctor: 'Weckt beide Nachbarn. Trifft quer.' } :
  { butler: 'Takes the next one along, clockwise.', maid: 'Takes the next one along, counter-clockwise.', general: 'Shoots straight across the table.', cook: 'Takes both neighbours along.', dancer: 'Kicks the one after next.', banker: 'Very rich. Takes nobody along.', twins: 'Fall one by one: first clockwise, then back.', vicar: 'Wakes the one who fell before him, then strikes like the maid.', widow: 'Gets richer with every dead neighbour.', huntress: 'Hits the richest one still sitting.', notary: 'Counts as four. Strikes across.', medium: 'Repeats what the last one did.', gravedigger: '+2 for everyone already down.', nanny: 'Hits the poorest one still sitting.', fireworker: 'Both neighbours and across.', cousin: '+4 for every cousin already down.', thief: 'Leaves as much as the richest at the table.', doctor: 'Wakes both neighbours. Strikes across.' };
/* the half sentence the arrow shows at the table: for the list below and for whoever listens */
const ALSO = DE ?
  { widow: 'Reißt den Nächsten mit, im Uhrzeigersinn.', gravedigger: 'Reißt den Nächsten mit, im Uhrzeigersinn.', thief: 'Reißt den Nächsten mit, gegen den Uhrzeigersinn.', cousin: 'Tritt den Übernächsten.' } :
  { widow: 'Takes the next one along, clockwise.', gravedigger: 'Takes the next one along, clockwise.', thief: 'Takes the next one along, counter-clockwise.', cousin: 'Kicks the one after next.' };
const full = id => TXT[id] + (ALSO[id] ? ' ' + ALSO[id] : '');
const EXTRA = DE ?
  { arm: ['×2', 'Sessel', 'Wer dort fällt, vererbt doppelt.'], draught: ['+1', 'Durchzug', 'Wer dort fällt, zählt für zwei.'], cloth: ['', 'Langes Tischtuch', 'Geht ein Schlag ins Leere, trifft er den Nächsten. Einmal je Glas.'], portrait: ['', 'Familienbild', 'Gleiche nebeneinander vererben 3 mehr.'] } :
  { arm: ['×2', 'Armchair', 'Whoever falls there leaves double.'], draught: ['+1', 'Draught', 'Whoever falls there counts as two.'], cloth: ['', 'Long tablecloth', 'The first blow that hits nobody goes on to the next guest. Once per glass.'], portrait: ['', 'Family portrait', 'Two alike side by side leave 3 more.'] };
const ZAHL = DE ? ['Niemand', 'Einer', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht'] : ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
const dead = k => k === 8 ? T('Alle acht tot', 'All eight dead') : T(`${ZAHL[k]} von acht tot`, `${ZAHL[k]} of eight dead`);
const dayName = n => dayDate(n).toLocaleDateString(DE ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
/* The guests: painted porcelain, turned on a wheel. Face looks to +z, foot at y 0. Everything is shaped here, nothing is loaded. */
const FIG=(()=>{const S=G3.shape,hx=G3.hex;
const P={skin:'#f3dcc4',white:'#f8f2e6',ink:'#1c1a22',gold:'#e0a53c',red:'#b8202f',cheek:'#e08a78',hair:'#4a2a1c'};
const gl=.52,au=(s)=>s.paint(P.gold,{gloss:.86}),pt=(s,c,g)=>s.paint(c,{gloss:g===undefined?gl:g});
const ball=(r,x,y,z,c,sx=1,sy=1,sz=1,d=2,g)=>pt(S.ball(r,d).size(sx,sy,sz).move(x,y,z),c,g);
const lathe=(p,c,n=22,g)=>pt(S.lathe(p,n,{soft:true}),c,g);
const box=(w,h,d,x,y,z,c,g)=>pt(S.box(w,h,d,Math.min(w,h,d)*.3),c,g).move(x,y,z);
const tube=(p,r,c,g)=>pt(S.tube(p,r,7),c,g);
const HY=1.42,HR=.45;
function bell(c,wide=1,trim){const s=lathe([[0,0],[.56*wide,0],[.6*wide,.05],[.57*wide,.2],[.47*wide,.5],[.36,.8],[.24,.98],[.16,1.06],[0,1.1]],c,26);
 s.add(au(S.ring(.585*wide,.035,30,6).move(0,.06,0)));if(trim)s.add(pt(S.ring(.5*wide,.028,30,6).move(0,.42,0),trim));return s}
function head(skin=P.skin,cheek=P.cheek){const s=ball(HR,0,HY,0,skin,1,1.05,.96,3);for(const q of[-1,1])s.add(ball(.085,q*.25,HY-.11,.345,cheek,1,.75,.35,1));s.add(ball(.055,0,HY-.03,.44,skin,1,1,1,1));return s}
const collar=(c=P.white)=>pt(S.ring(.2,.075,22,7).move(0,1.02,0),c);
const mous=(c,w=1)=>{const s=ball(.09,-.09*w,HY-.13,.42,c,1.4*w,.62,.6,1);return s.add(ball(.09,.09*w,HY-.13,.42,c,1.4*w,.62,.6,1))};
const hairCap=(c,k=1.05,y=.05,z=-.06)=>{const s=S.ball(HR*k,3).move(0,HY+y,z);s.t=s.t.filter(t=>{const m=t.p[0];return m[2]<.16+(m[1]-HY)*.75});return pt(s,c,.4)};
const glasses=(c=P.gold)=>{const s=new G3.Shape();for(const q of[-1,1])s.add(pt(S.ring(.115,.02,18,5).turn(1,0,0,Math.PI/2).move(q*.155,HY+.04,.435),c,.86));return s.add(box(.08,.025,.02,0,HY+.05,.45,c,.86))};
const F={
butler(){const s=bell('#23242f').add(head()).add(collar()).add(hairCap('#17131a')).add(mous('#17131a',.8));const f=lathe([[0,0],[.2,.02],[.17,.3],[.1,.55],[0,.6]],P.white,16);s.add(f.size(1,1,.5).move(0,.42,.32));for(const q of[-1,1])s.add(pt(S.ball(.09,1).size(1.2,.8,.6),P.ink).move(q*.09,1,.25));s.add(box(.5,.09,.02,.3,.5,.45,P.white,.3));return s},
maid(){const s=bell('#2f4f86').add(head()).add(collar()).add(hairCap('#7a4526',1.08));s.add(ball(.2,0,HY+.42,-.22,'#7a4526'));const c=new G3.Shape();for(let i=-3;i<=3;i++)c.add(ball(.11,i*.105,HY+.47-Math.abs(i)*.035,.13-Math.abs(i)*.02,P.white,1,1.25,.6,1));s.add(c);s.add(lathe([[0,0],[.36,.02],[.32,.4],[.2,.62],[0,.64]],P.white,18).size(1,1,.55).move(0,.16,.32));return s},
general(){const s=bell('#a32430').add(head()).add(collar(P.gold)).add(hairCap('#cfc7bb'));s.add(pt(S.prism([[-.62,0],[-.3,.16],[0,.42],[.3,.16],[.62,0],[.3,-.02],[-.3,-.02]],.3,.05),'#1b2744').move(0,HY+.3,.04));s.add(ball(.07,0,HY+.48,.2,P.gold,1,1,.6,1,.86)).add(mous('#e8e2d6',1.35));for(const q of[-1,1]){s.add(au(S.cyl(.17,.17,.06,14)).move(q*.38,.86,0));for(const y of[.4,.6,.78])s.add(ball(.04,q*.1,y,.5-(y-.3)*.38,P.gold,1,1,1,1,.86))}return s},
cook(){const s=bell(P.white,1.1).add(head()).add(collar(P.red)).add(mous('#5a3420',.9));s.add(pt(S.cyl(.33,.36,.3,20),P.white).move(0,HY+.48,-.02));for(let i=0;i<7;i++){const a=i*.9;s.add(ball(.21,Math.cos(a)*.22,HY+.74,Math.sin(a)*.22,P.white,1,.85,1,2))}s.add(ball(.24,0,HY+.8,0,P.white,1,.8,1,2));for(const q of[-1,1])for(const y of[.45,.65])s.add(ball(.045,q*.13,y,.55-(y-.3)*.4,P.ink,1,1,1,1));return s},
dancer(){const s=lathe([[0,.18],[.7,.2],[.76,.27],[.66,.36],[.3,.55],[.2,.8],[.18,1.02],[0,1.08]],'#d9447e',26);s.add(lathe([[0,0],[.42,0],[.36,.1],[.16,.2],[0,.22]],P.white));for(let i=0;i<14;i++){const a=i/14*6.283;s.add(ball(.1,Math.cos(a)*.7,.25,Math.sin(a)*.7,'#f3a3c0',1,.8,1,1))}s.add(au(S.ring(.42,.03,28,6).move(0,.02,0)));s.add(head()).add(hairCap('#15131c',1.07)).add(ball(.19,0,HY+.45,-.1,'#15131c'));s.add(tube([[.2,HY+.35,.1],[.34,HY+.72,.02],[.3,HY+1,-.1]],t=>.075*(1-t*.6),'#2aa198'));s.add(ball(.07,0,HY-.2,.42,P.red,1.2,.6,.5,1));return s},
banker(){const s=bell('#1f5a43',1.22).add(head(P.skin,'#dd6a5a')).add(collar());s.add(ball(.42,0,.5,.18,'#d8a83e',1,1.1,1,3,.5));s.add(pt(S.cyl(.5,.5,.05,24),P.ink).move(0,HY+.34,0)).add(pt(S.cyl(.33,.37,.52,22),P.ink).move(0,HY+.6,0)).add(pt(S.cyl(.375,.375,.1,22),P.red).move(0,HY+.41,0));s.add(au(S.ring(.13,.025,18,6).turn(1,0,0,Math.PI/2)).move(.16,HY+.04,.43)).add(mous('#8a8178',1));s.add(tube([[-.3,.62,.42],[0,.42,.62],[.3,.62,.42]],.025,P.gold,.86));return s},
twins(){const one=(x)=>{const b=bell('#7d8fd0',.62).size(1,.86,1);const h=head().size(.76,.76,.76).move(0,-.16,0);b.add(h).add(collar().size(.8,1,.8).move(0,-.13,0));const c=hairCap('#c9772c',1.08).size(.76,.76,.76).move(0,-.16,0);b.add(c).add(ball(.12,0,1.36,-.02,'#c9772c'));b.add(ball(.1,-.11,1.32,.12,P.red,1.2,.7,.6,1)).add(ball(.1,.11,1.32,.12,P.red,1.2,.7,.6,1));return b.move(x,0,0)};return one(-.34).add(one(.34))},
vicar(){const s=bell(P.ink,1).add(head()).add(collar()).add(hairCap('#b9b1a5',1.03,0,-.09));s.add(pt(S.box(.72,.16,.72,.05),P.ink).turn(0,1,0,.78).move(0,HY+.42,0)).add(ball(.09,0,HY+.55,0,P.red));s.add(au(S.box(.07,.36,.04,.015)).move(0,.62,.46)).add(au(S.box(.22,.07,.04,.015)).move(0,.69,.46));return s},
widow(){const s=bell('#2c2036',1.05).add(head('#efe2d6','#c98a90')).add(hairCap('#241a2c',1.12));const v=S.lathe([[.62,-.7],[.6,-.2],[.52,.2],[.3,.48],[0,.56]],22,{soft:true}).move(0,HY,0);v.t=v.t.filter(t=>t.p[0][2]<.1);s.add(pt(v,'#1b1322',.3));s.add(ball(.13,.28,HY+.4,.22,P.red,1,1,1,2)).add(ball(.06,0,HY-.2,.42,P.red,1.2,.6,.5,1));s.add(ball(.05,-.18,HY-.1,.43,'#8fc7e8',.8,1.5,.6,1,.7));return s},
huntress(){const s=bell('#4d7335').add(head()).add(hairCap('#c2622b',1.12)).add(collar('#e3c58a'));s.add(pt(S.cyl(.6,.56,.06,24),'#2f4a22').move(0,HY+.3,0)).add(lathe([[.38,0],[.36,.2],[.2,.34],[0,.3]],'#2f4a22').move(0,HY+.32,0));s.add(tube([[.3,HY+.42,.1],[.46,HY+.8,-.05],[.36,HY+1.05,-.2]],t=>.06*(1-t*.7),P.red));return s},
nanny(){const s=bell('#69b0a5',1.14).add(head(P.skin,'#e57a6c')).add(hairCap('#d8d2c9',1.08)).add(collar());s.add(lathe([[.4,0],[.46,.12],[.36,.34],[0,.4]],P.white).move(0,HY+.22,-.05));for(const q of[-1,1])s.add(ball(.07,q*.05,HY+.42,.36,P.red,1,1,.5,1));s.add(lathe([[0,0],[.4,.02],[.36,.4],[.2,.6],[0,.62]],P.white,18).size(1,1,.55).move(0,.14,.36));return s},
medium(){const s=bell('#6d3a99',1.08,P.gold).add(head()).add(collar(P.gold));s.add(ball(.47,0,HY+.27,-.04,'#e2a62c',1,.62,1,3)).add(pt(S.ring(.36,.13,24,8),'#c4811b').move(0,HY+.2,0));s.add(ball(.13,0,HY+.36,.42,P.white,1,1,.5,2)).add(ball(.07,0,HY+.36,.48,'#2456a6',1,1,.5,1));s.add(ball(.17,0,.52,.52,'#bfe3ea',1,1,1,2,.72));return s},
notary(){const s=bell('#8b6f4e').add(head()).add(collar()).add(glasses());for(const q of[-1,1])for(let i=0;i<3;i++)s.add(ball(.14,q*(.4+.02*i),HY+.14-i*.18,-.08,'#ece7dc',.8,1,1,1));s.add(box(.44,.56,.06,.02,.5,.52,P.white,.3)).add(box(.3,.03,.02,0,.62,.56,P.ink)).add(box(.3,.03,.02,0,.52,.56,P.ink)).add(ball(.06,.1,.34,.56,P.red,1,1,.4,1));return s},
fireworker(){const s=bell('#e0702a').add(head('#e9cbb0')).add(collar('#3a2a22'));for(let i=0;i<11;i++){const a=i/11*6.283,r=.3;s.add(pt(S.lathe([[.13,0],[.08,.2],[0,.46]],7,{soft:true}),'#33231d',.3).turn(1,0,0,.55).turn(0,1,0,-a+1.57).move(Math.cos(a)*r,HY+.25,Math.sin(a)*r-.05))}s.add(glasses('#6e7480')).add(ball(.09,-.155,HY+.04,.42,'#a9d8e6',1,1,.4,1,.7)).add(ball(.09,.155,HY+.04,.42,'#a9d8e6',1,1,.4,1,.7));for(const q of[-.2,.1,.32])s.add(pt(S.cyl(.06,.06,.42,10),P.red).move(q,.62,.42)).add(pt(S.ball(.05,1),'#ffd36a').move(q,.86,.42));return s},
thief(){const s=bell('#31313d').add(head()).add(hairCap('#6d4a86',1.08)).add(collar('#d23b4a'));for(let i=0;i<3;i++)s.add(pt(S.ring(.545-.07*i,.045,28,6).move(0,.2+.22*i,0),P.white));s.add(ball(.2,-.17,HY+.05,.31,P.ink,1.15,.72,.7,2,.3)).add(ball(.2,.17,HY+.05,.31,P.ink,1.15,.72,.7,2,.3));s.add(lathe([[.43,0],[.4,.2],[.2,.36],[0,.38]],'#23222b').move(0,HY+.22,-.05));return s},
gravedigger(){const s=bell('#6a5038',1.08).add(head('#e6cbb2')).add(collar('#8a8a72'));s.add(pt(S.cyl(.62,.58,.07,20),'#3b2f26').move(0,HY+.28,0)).add(lathe([[.4,0],[.37,.2],[.26,.28],[0,.26]],'#4c3d31').move(0,HY+.3,0));s.add(ball(.26,0,HY-.26,.22,'#8d8172',1.1,.75,.8,2,.2));s.add(pt(S.cyl(.035,.035,1.5,8),'#9a7348').move(.62,.86,.14)).add(pt(S.box(.3,.4,.05,.02),'#a9b0ba',.86).move(.62,1.74,.14));return s},
cousin(){const s=bell('#d3a62d',1.04).add(head(P.skin,'#ef7a5e')).add(collar());s.add(hairCap('#e0682a',1.1)).add(ball(.2,.1,HY+.46,.12,'#e0682a',1.2,.7,1,2));s.add(pt(S.prism([[-.2,.1],[0,0],[-.2,-.1]],.08,.02),P.red).move(0,.98,.26)).add(pt(S.prism([[.2,.1],[0,0],[.2,-.1]],.08,.02),P.red).move(0,.98,.26));return s},
doctor(){const s=bell('#eef1ee',1.04).add(head()).add(collar('#7d9aa8')).add(hairCap('#6b5647',1.03,0,-.08));s.add(ball(.24,0,HY-.28,.24,'#6b5647',1,.9,.7,2,.2));s.add(pt(S.ring(.44,.03,28,6),P.ink).move(0,HY+.2,0)).add(pt(S.ball(.13,2).size(1,1,.35),'#dfe7ea',.86).move(.05,HY+.28,.43));s.add(tube([[-.2,1,.2],[-.2,.65,.46],[.05,.5,.56],[.2,.7,.44],[.2,1,.2]],.028,P.ink)).add(ball(.08,.05,.48,.56,'#dfe7ea',1,1,.6,1,.86));return s}
};
const eyes=(()=>{const s=new G3.Shape();for(const q of[-1,1])s.add(ball(.062,q*.155,HY+.04,.415,P.ink,1,1.3,.6,2,.7)).add(ball(.018,q*.155+.02,HY+.075,.452,'#ffffff',1,1,1,0,.3));return s})();
const cross=(()=>{const s=new G3.Shape();for(const q of[-1,1])for(const a of[-.78,.78])s.add(pt(S.box(.2,.045,.05,.012),P.ink,.2).turn(0,0,1,a).move(q*.155,HY+.04,.43));s.add(ball(.07,.02,HY-.22,.41,P.ink,1.1,.6,.5,1,.2));s.add(ball(.075,.05,HY-.27,.43,'#5f9a52',.8,1.3,.5,1,.6));return s})();
const oh=ball(.065,0,HY-.21,.425,P.ink,.9,1.2,.5,1,.2);
// an arm that points at the one he takes along: lies along +z, 1 long
const arm=(()=>{const s=pt(S.tube([[0,0,.1],[0,.1,.4],[0,.02,.78]],t=>.1-.03*t,9),'#ffffff');for(const t of s.t)t.paint=1;s.add(ball(.105,0,.01,.86,P.white,1,.8,1.1,2)).add(tube([[.02,.01,.92],[0,.01,1.13]],.036,P.white));s.add(au(S.ring(.085,.025,14,5).turn(1,0,0,Math.PI/2)).move(0,.03,.74));return s})();
const COAT={butler:'#23242f',maid:'#2f4f86',general:'#a32430',cook:'#f8f2e6',dancer:'#d9447e',banker:'#1f5a43',twins:'#7d8fd0',vicar:'#1c1a22',widow:'#2c2036',huntress:'#4d7335',nanny:'#69b0a5',medium:'#6d3a99',notary:'#8b6f4e',fireworker:'#e0702a',thief:'#31313d',gravedigger:'#6a5038',cousin:'#d3a62d',doctor:'#eef1ee'};
return{F,eyes,cross,oh,arm,COAT,P,HY,ball,lathe,box,tube,pt,au}})();
/* The dining room: table, chairs, plates, light, camera. Everything is drawn with our own WebGL2 base (basis.js); nothing is loaded. */
const $ = id => document.getElementById(id), stage = $('dinner'), gc = $('g'), oc = $('o'), x = oc.getContext('2d');
const RMQ = matchMedia('(prefers-reduced-motion: reduce)'); let RM = RMQ.matches; RMQ.addEventListener('change', () => { RM = RMQ.matches; });
const LOOK = { sun: [-.42, .8, .36], sunCol: ['#ffdcaa', 2.15], top: '#0c2624', hor: '#55776c', floor: ['#5a3b28', .5], sky: .62, halo: ['#ffe0b0', .1], fog: .004, low: 0, exp: .84, bloom: .05, sat: 1.1, tint: '#fffaf2', vig: .42, stars: 0, cloud: 0, disc: 0, rim: .4, softness: 3.4 };
const G = G3.start(gc, { particles: 900, maxDpr: 2 }); G.setLook(LOOK); G.floor = () => .02;
const sh = G3.shape, HX = G3.hex, P_ = FIG.P, { lathe, ball, box, tube, pt, au } = FIG;
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qa = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };

/* parts of the room. A figure is made when somebody of that kind is first needed: the first table shows five kinds */
const tintable = s => { for (const t of s.t) t.paint = 1; return s; };
const B = {}, guestB = id => B[id] || (B[id] = G.batch(tintable(FIG.F[id]()), 4));
const twinK = s => { const a = s.copy().size(.76, .76, .76).move(-.34, -.16, 0); return a.add(s.copy().size(.76, .76, .76).move(.34, -.16, 0)); };
B.eyes = G.batch(FIG.eyes, 24); B.cross = G.batch(FIG.cross, 24); B.oh = G.batch(FIG.oh, 24); B.eyes2 = G.batch(twinK(FIG.eyes), 6); B.cross2 = G.batch(twinK(FIG.cross), 6); B.oh2 = G.batch(twinK(FIG.oh), 6);
B.arm = G.batch(FIG.arm, 64);
const seatOf = (c, g) => lathe([[0, 0], [.34, 0], [.3, .06], [.08, .12], [.07, .34], [.42, .4], [.5, .46], [.5, .56], [.4, .62], [0, .63]], c, 22, g);
B.stool = G.batch(seatOf('#8c1d2c', .25).add(au(sh.ring(.5, .03, 26, 6).move(0, .46, 0))), 12);
B.throne = G.batch(lathe([[0, 0], [.42, 0], [.36, .08], [.12, .14], [.1, .34], [.5, .4], [.6, .46], [.6, .58], [.48, .66], [0, .68]], '#d9a02e', 26, .86).add(lathe([[0, .66], [.44, .66], [.36, .74], [0, .75]], '#b8202f', 22, .2)).add((() => { const s = new G3.Shape(); for (const [a, b] of [[.55, 0], [-.55, 0], [0, .55], [0, -.55]]) s.add(ball(.09, a, .5, b, '#b8202f')); return s; })()), 2);
B.draught = G.batch(seatOf('#8fc3dd', .4).add(pt(sh.ring(.5, .035, 26, 6).move(0, .46, 0), P_.white)), 2);
B.plate = G.batch(lathe([[0, 0], [.2, .01], [.36, .05], [.34, .06], [.19, .03], [0, .03]], P_.white, 24, .6).add(au(sh.ring(.345, .012, 28, 5).move(0, .055, 0))), 12);
/* clear water in the small glasses */
B.water = G.batch(lathe([[0, 0], [.12, 0], [.12, .015], [.02, .03], [.02, .2], [.09, .24], [.13, .33], [.12, .44], [.1, .44], [.108, .33], [0, .27]], '#e4eef0', 16, .8).add(lathe([[0, .3], [.095, .31], [.115, .39], [0, .4]], '#a9d3e4', 14, .9)), 12);
B.poison = G.batch((() => { const s = lathe([[0, 0], [.26, 0], [.26, .03], [.045, .07], [.04, .42], [.2, .5], [.3, .72], [.27, 1], [.24, 1], [.25, .72], [0, .55]], '#dff3e6', 22, .7).add(pt(lathe([[0, .54], [.19, .56], [.262, .73], [.25, .84], [0, .85]], '#3fd45a', 20, .5), '#3fd45a', .5)); for (const t of s.t) if (t.c[1] > t.c[0] * 2) t.glow = .1; return s; })(), 4);
B.candle = G.batch(lathe([[0, 0], [.3, 0], [.28, .05], [.06, .12], [.05, .5], [.16, .56], [.17, .62], [0, .62]], '#d9a02e', 18, .86).add(lathe([[0, .62], [.075, .62], [.07, 1.15], [0, 1.17]], '#f7efdc', 12, .3)), 3);
B.flame = G.batch(sh.lathe([[0, 0], [.05, .05], [.035, .15], [0, .26]], 8, { soft: true }).paint('#ffc15a', { glow: .9 }), 3, { cast: false });
B.gold = G.batch(au(sh.cyl(.13, .13, .045, 14, { bevel: .012 })), 90);
B.chip = G.debris(sh.box(1, .5, 1, .1), 160); B.coin = G.debris(au(sh.cyl(.5, .5, .12, 12)), 200);
B.floor = G.batch((() => { const s = new G3.Shape(); for (let i = -10; i < 10; i++) for (let j = -8; j < 8; j++) s.add(sh.box(1.96, .1, 1.96, .02).paint((i + j) & 1 ? '#17403a' : '#123430', { gloss: .34 }).move(i * 2 + 1, -.05, j * 2 + 1)); return s.add(sh.box(90, .1, 90, 0).paint('#143631', { gloss: .3 }).move(0, -.12, 0)); })(), 1);
/* the dessert: comes when nobody is left to eat it */
const pudding = () => B.pudding || (B.pudding = G.batch((() => {
  const s = lathe([[0, 0], [.62, .01], [.86, .09], [.82, .12], [.6, .05], [0, .05]], P_.white, 30, .6).add(au(sh.ring(.84, .02, 34, 5).move(0, .105, 0)));
  const w = sh.lathe([[.6, .05], [.57, .3], [.47, .58], [.4, .66], [0, .7]], 40, { soft: true }).map(p => { const a = Math.atan2(p[2], p[0]), k = 1 + .055 * Math.cos(a * 10) * (p[1] < .62 ? 1 : .3); return [p[0] * k, p[1], p[2] * k]; });
  s.add(w.paint('#f3cf86', { gloss: .75 })).add(lathe([[.0, .66], [.43, .655], [.45, .69], [.3, .75], [0, .76]], '#8a4310', 26, .85));
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + .4; s.add(ball(.06, Math.cos(a) * .43, .57 - (i % 2) * .09, Math.sin(a) * .43, '#8a4310', 1, 2.1, 1, 1, .85)); }
  return s.add(ball(.13, 0, .87, 0, '#c21528', 1, .95, 1, 2, .9)).add(tube([[0, .97, 0], [.05, 1.13, 0], [.15, 1.23, 0]], .014, '#3d5a22'));
})(), 1));
const portraitB = () => B.portrait || (B.portrait = G.batch(box(.52, .62, .05, 0, .33, 0, P_.gold, .86).add(box(.4, .5, .06, 0, .33, 0, '#24483f')).add(ball(.09, -.08, .38, .03, P_.skin, 1, 1.1, .4)).add(ball(.09, .08, .38, .03, P_.skin, 1, 1.1, .4)).add(ball(.1, -.08, .22, .03, P_.red, 1, .9, .4)).add(ball(.1, .08, .22, .03, '#2f4f86', 1, .9, .4)), 1));

/* round pictures of the guests, all in one picture and cut apart */
const CAM = {};
function picture(w, h, paint) { /* a picture of another size; the visible one is drawn again before the eye sees it */
  const k = G.scale, m = G.maxScale; gc.style.width = w + 'px'; gc.style.height = h + 'px'; G.maxScale = 1; G.scale = 1; const c = Object.assign({}, G.cam); G.begin(); const r = paint();
  Object.assign(G.cam, c); gc.style.width = ''; gc.style.height = ''; G.maxScale = m; G.scale = k; G.begin(); return r;
}
function portraits() {
  if (CAM.cook) return;
  picture(840, 600, () => {
    G.lights = []; G.shadowSize = 9; G.shadowAhead = 0; G.cam.jump(0, 3.2, 40, 0, 0, 0); Object.assign(G.cam, { fov: 16.5, near: 5, far: 90, shake: 0, punch: 0 });
    const at = i => [(i % 6 - 2.5) * 2.3, 1.85 - Math.floor(i / 6) * 2.5];
    ALL.forEach((id, i) => { const [a, b] = at(i); guestB(id).put(a, b, 0, 0, 0, 0, 1, .95, .95, .95); (id === 'twins' ? B.eyes2 : B.eyes).put(a, b, 0, 0, 0, 0, 1, .95, .95, .95); });
    G.update(.001); G.render(); const c = document.createElement('canvas'), z = 116, y = c.getContext('2d'); c.width = c.height = z;
    ALL.forEach((id, i) => { const [a, b] = at(i), p = G.screen(a, b + 1.28, 0), q = G.screen(a, b + 2.28, 0), u = Math.abs(p[1] - q[1]) * 1.08; y.clearRect(0, 0, z, z); y.drawImage(gc, p[0] - u, p[1] - u, u * 2, u * 2, 0, 0, z, z); CAM[id] = c.toDataURL('image/jpeg', .84); });
  });
}

/* ---- the table and where it lies: the oval turns with the free area ---- */
let W = 0, H = 0, wide = false, figK = 1, RX = 2.8, RZ = 4, camA = { x: 0, y: 14, z: 9, tx: 0, ty: .8, tz: 0 }, zoom = null, cloth = null, clothK = '', free = { x0: 0, y0: 0, x1: 1, y1: 1 };
const FOV = 34, TOP = .98, clamp = R3.clamp;
const angle = i => Math.PI / 2 + i * Math.PI / 4, seatP = (i, k = 1) => [Math.cos(angle(i)) * RX * k, Math.sin(angle(i)) * RZ * k];
const column = () => clamp(W * .31, 236, 430);
function area() {
  const top = $('oben'), y = top.offsetTop + top.offsetHeight, card = $('card').firstElementChild && $('card'), low = card ? card.offsetHeight + 14 : 0;
  if (wide) return { x0: Math.max(column(), card ? card.offsetWidth + 26 : 0), x1: W - 14, y0: H < 480 ? 34 : 60, y1: H - (H < 480 ? 6 : 22) };
  return { x0: 8, x1: W - 8, y0: low ? 48 : y + 4, y1: H - (low || footH()) };
}
const footH = () => Math.min(150, Math.max(116, H * .17));
function layout() {
  W = stage.clientWidth; H = stage.clientHeight; wide = W > H * 1.12; stage.classList.toggle('breit', wide); stage.style.setProperty('--col', column() + 'px'); fitFoot(); free = area();
  const f = clamp((free.y1 - free.y0) / (free.x1 - free.x0) * 1.45, .62, 2.15); RX = Math.sqrt(11.4 / f); RZ = Math.max(2.5, 11.4 / RX);
  const key = RX.toFixed(2);
  if (key !== clothK) {
    clothK = key; if (cloth) { cloth.show = false; G.batches.splice(G.batches.indexOf(cloth), 1); G.gl.deleteBuffer(cloth.ib); G.gl.deleteVertexArray(cloth.vao); }
    const a = RX - .72, b = RZ - .72, s = new G3.Shape(), c = sh.lathe([[1.02, -.62], [1, -.34], [1, -.07], [.985, -.02], [.9, 0], [0, 0]], 64, { soft: true }).paint('#f1e6cf', { gloss: .12 });
    c.map(p => { const w = Math.atan2(p[2], p[0]), r = p[1] < -.1 ? 1 + .018 * Math.sin(w * 22) * (-p[1] * 2) : 1; return [p[0] * a * r, p[1], p[2] * b * r]; }); s.add(c);
    s.add(pt(sh.ring(1, .012, 72, 5).map(p => [p[0] * a * .55, p[1] * 1.5 + .004, p[2] * b * .55]), '#c9a24f', .6)).add(pt(sh.ring(1, .012, 72, 5).map(p => [p[0] * a * .955, p[1] * 1.5 + .004, p[2] * b * .955]), '#b8202f', .2)); cloth = G.batch(s, 1);
  }
  fit();
}
const tanV = () => Math.tan(FOV * Math.PI / 360) * (W < H ? Math.pow(H / W, .55) : 1);
function project(c, p) {
  const z = [c.x - c.tx, c.y - c.ty, c.z - c.tz], l = Math.hypot(...z); z[0] /= l; z[1] /= l; z[2] /= l;
  const xl = Math.hypot(z[2], z[0]), X = [z[2] / xl, 0, -z[0] / xl], Y = [z[1] * X[2] - z[2] * X[1], z[2] * X[0] - z[0] * X[2], z[0] * X[1] - z[1] * X[0]], d = [p[0] - c.x, p[1] - c.y, p[2] - c.z], tv = tanV();
  const a = d[0] * X[0] + d[1] * X[1] + d[2] * X[2], b = d[0] * Y[0] + d[1] * Y[1] + d[2] * Y[2], w = -(d[0] * z[0] + d[1] * z[1] + d[2] * z[2]); return [(a / w / tv / (W / H) * .5 + .5) * W, (.5 - b / w / tv * .5) * H];
}
/* the camera looks down about 57 degrees and moves until all eight, with hats and coins, fill the free area */
function fit() {
  const el = 1; let d = 14, tx = 0, tz = 0; const pts = []; for (let i = 0; i < 8; i++) { const [a, b] = seatP(i); pts.push([a - .62, .7, b], [a + .62, .7, b], [a, 2.62, b], [a, .35, b + .5]); }
  for (let k = 0; k < 46; k++) {
    const c = { x: tx, y: .8 + Math.sin(el) * d, z: tz + Math.cos(el) * d, tx, ty: .8, tz }; let a = 1e9, b = -1e9, u = 1e9, v = -1e9;
    for (const p of pts) { const q = project(c, p); a = Math.min(a, q[0]); b = Math.max(b, q[0]); u = Math.min(u, q[1]); v = Math.max(v, q[1]); }
    d = clamp(d * (1 + (Math.max((b - a) / (free.x1 - free.x0), (v - u) / (free.y1 - free.y0)) - 1) * .7), 4, 80);
    tx += ((a + b) / 2 - (free.x0 + free.x1) / 2) / W * 2 * d * tanV() * W / H * .8; tz += ((u + v) / 2 - (free.y0 + free.y1) / 2) / H * d * .7; camA = c;
  }
}
/* a point of the floor under a point of the screen, and how large one unit is there */
function under(sx, sy, h) { let lo = camA.tz - 20, hi = camA.z - 1, b = 0; for (let k = 0; k < 30; k++) { b = (lo + hi) / 2; if (project(camA, [camA.tx, h, b])[1] < sy) lo = b; else hi = b; } const p = project(camA, [camA.tx, h, b]), q = project(camA, [camA.tx + 1, h, b]); return [camA.tx + (sx - p[0]) / (q[0] - p[0]), b, q[0] - p[0]]; }

/* ---- a guest: where, how tall, how far he has fallen, which way he looks ---- */
const DOWN = [.74, .86, .66];
function fig(id, X, Y, Z, s, o = {}) {
  let q = qm(qa(0, 1, 0, o.yaw === undefined ? Math.atan2(camA.x - X, camA.z - Z) * .8 : o.yaw), qa(1, 0, 0, o.lean === undefined ? -.26 : o.lean)); if (o.tilt) q = qm(qa(Math.sin(o.dir), 0, -Math.cos(o.dir), o.tilt), q);
  guestB(id).put(X, Y, Z, q[0], q[1], q[2], q[3], s, s, s, o.dead ? DOWN : null, o.glow || 0, 0, o.flash || 0);
  const w = id === 'twins' ? '2' : '', face = k => B[k + w].put(X, Y, Z, q[0], q[1], q[2], q[3], s, s, s); face(o.dead ? 'cross' : 'eyes'); if (o.scared && !o.dead) face('oh');
}
function arm(X, Y, Z, dx, dz, id, s = .62, out = .4) { const l = Math.hypot(dx, dz) || 1, q = qa(0, 1, 0, Math.atan2(dx, dz)); B.arm.put(X + dx / l * out * s * 1.1, Y, Z + dz / l * out * s * 1.1, q[0], q[1], q[2], q[3], s, s, s, HX(FIG.COAT[id])); }
/* The game on the page: four tables that teach, then the dinner of the day. No menu, no account, no request; what is kept stays in localStorage. */
const KEY = 'dinner1', TODAY0 = dayNo();
const store = { intro: 0, snd: 1, d: {} };
/* what another tab has stored in the meantime comes in first: per day the higher result and the higher number of tries */
function pull() {
  let s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { } if (!s || typeof s !== 'object') return;
  store.intro = Math.max(store.intro, +s.intro || 0); if (s.snd !== undefined) store.snd = s.snd ? 1 : 0;
  for (const [k, q] of Object.entries(s.d && typeof s.d === 'object' ? s.d : {})) { if (!q || typeof q !== 'object' || !(+k > 0)) continue; const o = store.d[k] || (store.d[k] = { b: 0, n: 0, k: 0 }); if (+q.b > o.b) { o.b = +q.b; o.k = +q.k || 0; } o.n = Math.max(o.n, +q.n || 0); }
}
pull();
const save = () => { const snd = store.snd; pull(); store.snd = snd; const k = Object.keys(store.d).sort((a, b) => b - a); for (const q of k.slice(90)) delete store.d[q]; try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { } };

/* ---- sound: china, glass, a small glass harp; made here, silent until the first touch ---- */
G3.stuff.china = { f: 980, m: [1, 1.83, 2.71, 4.2], d: .13, noise: .8, cut: 7200, low: 0 }; G3.stuff.table = { f: 120, m: [1, 1.6], d: .16, noise: .5, cut: 700, low: 58 }; G3.stuff.glass = G3.stuff.glass || { f: 1650, m: [1, 2.4, 4.1], d: .3, noise: .2, cut: 8000, low: 0 };
let ac = null, SND = null;
function wake() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); SND = G3.sound(ac); SND.setOn(!!store.snd); } if (ac.state !== 'running') ac.resume(); }
function note(f, d, v, ty = 'sine', t0 = 0, f2) { if (!ac || !store.snd) return; const t = ac.currentTime + t0 + .001, o = ac.createOscillator(), g = ac.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .05); }
const STEPS = [0, 2, 3, 5, 7, 8, 11, 12, 14, 15, 17, 19, 20, 23, 24], WALTZ = [0, 7, 12, -2, 7, 10, -4, 3];
const harp = (k, v = .13, t = 0, d = 1.1) => { const f = 196 * Math.pow(2, k / 12); note(f * 2, d, v, 'sine', t); note(f * 4.02, d * .5, v * .35, 'sine', t); note(f * 6.7, d * .18, v * .18, 'sine', t); };
const hit = (f, k, p) => { if (SND && store.snd) SND.hit(f, k, p); }, buzz = m => { if (navigator.vibrate && ac) try { navigator.vibrate(m); } catch (e) { } };
const S_ = {
  sit(k) { hit(.35, 'wood'); harp(WALTZ[k % 8] + 12, .07, 0, .6); }, ghost() { note(900, .03, .03, 'triangle'); }, clink() { hit(.5, 'glass'); harp(24, .05, .02, .9); },
  fall(n, p) { hit(.75, 'table', p); hit(.45 + Math.min(.4, n * .03), 'china', p); harp(STEPS[Math.min(14, n - 1)] + 12, .14, .02, 1); },
  last() { hit(1, 'table'); hit(.9, 'china'); note(49, 1.6, .4, 'sine', 0, 36); [0, 3, 7, 12].forEach((q, i) => harp(q + 12, .13, .05 + i * .07, 2.4)); for (let i = 0; i < 7; i++) note(1500 - i * 20, .05, .05 * (1 - i / 8), 'triangle', .9 + i * .12 * (1 - i * .06)); },
  beat() { note(58, .16, .34, 'sine', 0, 42); note(52, .14, .22, 'sine', .17, 40); }, miss() { note(180, .07, .06, 'square', 0, 140); }, raise() { [0, 1, 2, 3].forEach(i => harp(19 + i * 3, .06, i * .05, .5)); note(220, .5, .07, 'sine', 0, 880); },
  lose() { [7, 3, 0, -5].forEach((q, i) => harp(q, .13, i * .28, 1.8)); note(55, 2.4, .22, 'triangle', .9); }, good() { [0, 4, 7, 12].forEach((q, i) => harp(q + 12, .09, i * .07, 1.3)); },
  plop() { note(150, .16, .28, 'sine', 0, 420); [0, 1, 2].forEach(i => note(300 - i * 30, .07, .06 / (i + 1), 'sine', .2 + i * .11, 380 - i * 30)); }
};

/* ---- what is going on ---- */
/* phase: seat, wait, glass, chain, done, show */
let now = 0, cur = { mode: 'none', need: 0, th: {} }, table = [], queue = [], hand0 = [], st = null, gl = 0, phase = 'seat', hover = -1, keyed = false, seq = [], L0 = [], evPay = 0, shown = 0, place = 0, anim = [], animT = 0, step = 0, fallT = [], riseT = [], sitT = [], halfT = [], slowI = -1, tee = -1, stare = -1,
  pops = [], later = [], shake = 0, cl = { x: 0, z: 0, vx: 0, vz: 0 }, hold = 0, moved = 0, holdT = 0, foreT = 0, glassFly = null, chT = -9, dessertT = 0, running = false;
const at = (d, f) => later.push({ t: now + d, f }), BEST = {}, lost = {};
let worker = null, asked = {};
/* the best table of a day; asked of the worker, on the page itself only where there are no workers */
function best(day, f) {
  if (BEST[day]) return f(BEST[day]); if (asked[day]) return asked[day].push(f); asked[day] = [f];
  const done = b => { BEST[b.day] = b; const l = asked[b.day] || []; delete asked[b.day]; l.forEach(q => q(b)); }, self_ = d => setTimeout(() => { if (asked[d]) { const b = exact(dailyHand(d), dailyTh(d)); b.day = d; done(b); } }, 60);
  if (worker === null) try { worker = new Worker(stage.dataset.rechner); worker.onmessage = e => done(e.data); worker.onerror = () => { worker = false; Object.keys(asked).forEach(d => self_(+d)); }; } catch (e) { worker = false; }
  if (worker) worker.postMessage(day); else self_(day);
}
/* a teaching table: every way to seat the hand */
function solve(k) { const q = TEACH[k], t = q.t.map(id => id && guest(id)), f = t.map((c, i) => c ? -1 : i).filter(i => i >= 0), h = q.h.map(guest); let B = { pay: -1 }; (function go(n) { if (n === f.length) { const b = bestGlass(t, {}); if (b.pay > B.pay) B = { pay: b.pay, i: b.i, table: cp(t) }; return; } const seen = {}; for (let j = n; j < h.length; j++) { if (seen[h[j].id]) continue; seen[h[j].id] = 1; let z = h[n]; h[n] = h[j]; h[j] = z; t[f[n]] = h[n]; go(n + 1); t[f[n]] = null; z = h[n]; h[n] = h[j]; h[j] = z; } })(0); return B; }

function teach(k) { const q = TEACH[k]; begin({ mode: 'teach', k, th: {}, need: q.need, table: q.t.map(id => id && guest(id)), hand: q.h.map(guest), title: T(`Tisch ${k + 1} von 4`, `Table ${k + 1} of 4`) }); }
/* held: the dinner of a link, so that the four small tables lead back to it */
let held = null; const onward = () => held ? dinner(held[0], held[1]) : dinner(dayNo()), learn = () => { if (!held) clean(); teach(0); };
function dinner(day, host) { const td = dayNo(); day = clamp(day, 1, td + 1); held = host || day !== td ? [day, host] : null; begin({ mode: 'day', day, host: host || 0, th: dailyTh(day), need: 0, table: Array(8).fill(null), hand: dailyHand(day), title: day === td ? T('Dinner von heute, ', 'Tonight’s dinner, ') + dayName(day) : T('Dinner vom ', 'Dinner of ') + dayName(day) }); best(day, b => vouch(day, b)); }
/* a link can name any number: the host is shown when the best table is known, and dropped when he claims more than it gives */
function vouch(day, b) { if (held && held[0] === day && held[1] > b.pay) held = day === dayNo() ? null : [day, 0]; if (cur.mode !== 'day' || cur.day !== day || !cur.host) return; if (cur.host > b.pay) cur.host = 0; cur.sure = 1; hud(); layout(); }
function show(o) { begin(Object.assign({ mode: 'show', need: 0, hand: [] }, o)); phase = 'show'; foot(); at(.9, () => pour(o.i)); }
function begin(o) {
  closeCard(); cur = o; table = o.table.slice(); queue = o.hand.slice(); hand0 = o.hand.slice(); seq = []; st = null; gl = 1; L0 = []; evPay = shown = place = 0; anim = []; pops = []; later = []; zoom = null; glassFly = null; slowI = tee = stare = -1; hover = -1; dessertT = 0; moved = 0; foreT = now;
  fallT = Array(8).fill(0); riseT = Array(8).fill(-9); halfT = Array(8).fill(-9); sitT = table.map((c, i) => c ? now - .4 + (running ? i * .05 : 0) : -9); phase = 'seat'; if (queue.length) portraits(); if (!queue.length && o.mode !== 'show') toGlass(); if (o.mode === 'show') st = fresh(table);
  hud(); foot(); layout(); chairs(); prevKey = '';
}
function toGlass() { phase = 'glass'; st = fresh(table); moved = 0; holdT = foreT = now; S_.clink(); }
function seat(i) {
  const g = queue.shift(); seq.push(i); table[i] = g; sitT[i] = foreT = now; S_.sit(seq.length - 1); buzz(9); moved = 1; hover = -1; cl.vx -= Math.cos(angle(i)) * .5; cl.vz -= Math.sin(angle(i)) * .5;
  if (!queue.length) { phase = 'wait'; at(.25, () => { toGlass(); foot(); chairs(); tell(T('Alle sitzen. Wer bekommt das Glas?', 'Everybody is seated. Who gets the glass?')); }); } else tell(`${NAME[g.id]}: ${T('Stuhl', 'chair')} ${i + 1}. ${T('Als Nächstes', 'Next')}: ${NAME[queue[0].id]}, ${queue[0].w}. ${full(queue[0].id)}`);
  foot(); hud(); chairs();
}
function pour(i) {
  gl = 0; hover = -1; const t0 = cp(table), L = []; toast(table, st, i, cur.th, L); table.forEach((c, k) => { if (c) c.w0 = t0[k].w; }); L0 = L; anim = L.slice(); phase = 'chain'; step = 0; place = 0; glassFly = { i, t: now }; S_.clink(); buzz(12); animT = now + .5;
  let li = -1, n = 0; L.forEach((e, k) => { if (e.k === 'fall') { li = k; n = e.n; } }); slowI = n >= 4 ? li : -1; foot(); hud(); chairs();
}
function impact(e, last) {
  place = e.n; evPay += e.p; const px = Math.cos(angle(e.i)); if (last) S_.last(); else S_.fall(e.n, px * .6); buzz(last ? [40, 60, 90] : 12 + Math.min(30, e.n * 2)); shake = Math.min(1, last ? .75 : .12 + e.n * .035) * (RM ? 0 : 1); if (!RM) G.cam.hit(shake * .45); hold = RM ? 0 : last ? .09 : .02 + Math.min(.03, e.n * .003);
  const [a, b] = seatP(e.i, .72); G.floor = () => TOP; B.chip.burst(a, TOP + .2, b, last ? 26 : 9, last ? 3.4 : 2.2, HX('#fbf6ea'), { size: .075, vy: 1.6, life: 2.6 }); B.coin.burst(a, TOP + .3, b, Math.min(18, 2 + Math.ceil(e.p / 5)), 2.4, HX('#ffffff'), { size: .13, vy: 2.4, life: 2 }); G.puff(a, TOP + .1, b, 3, 1, HX('#efe2c8'), { size: .25, alpha: .25 }); if (e.p > 30 || last) G.spark(a, TOP + .3, b, 18, 4, HX('#ffc65a', 2.4), { size: .03, vy: 2 });
  cl.vx += px * (last ? 2.6 : 1.1); cl.vz += Math.sin(angle(e.i)) * (last ? 2.6 : 1.1); pops.push({ k: 'pay', i: e.i, t: now, d: last ? 1.9 : 1.2, p: e.p, big: last }); hud();
}
function stepAnim() {
  const k = L0.length - anim.length, e = anim.shift(); step++; const dt = Math.max(.17, .46 - .022 * step);
  if (e.k === 'fall') {
    const last = k === slowI;
    if (e.half) { halfT[e.i] = now; at(.2, () => impact(e, false)); animT = now + dt; return; }
    if (last) { const tt = RM ? .25 : 1.35; fallT[e.i] = now + tt; halfT[e.i] = -9; const [a, b] = seatP(e.i); zoom = RM ? null : { x: a, z: b }; if (!RM) { S_.beat(); at(.5, S_.beat); at(1, S_.beat); buzz([20, 480, 20, 480, 20]); } tee = e.i; at(tt + .3, () => { impact(e, true); tee = -1; }); at(tt + .95, () => { zoom = null; }); animT = now + tt + 1.15; }
    else { fallT[e.i] = now; at(.24, () => impact(e, false)); animT = now + dt; }
  } else if (e.k === 'miss') { S_.miss(); pops.push({ k: 'miss', i: e.i, t: now, d: .4 }); animT = now + .07; }
  else if (e.k === 'raise') { fallT[e.i] = 0; riseT[e.i] = now; S_.raise(); buzz([10, 30, 10]); const [a, b] = seatP(e.i); G.spark(a, 1.6, b, 16, 2.6, HX('#9fe8ff', 2.2), { size: .035, vy: 1.5 }); pops.push({ k: 'txt', i: e.i, t: now, d: 1.1, s: T('Noch einmal!', 'Once again!'), c: '#bfeeff' }); animT = now + .42; }
  else if (e.k === 'grow') { pops.push({ k: 'txt', i: e.i, t: now, d: .9, s: '+1', c: '#f0c05c' }); animT = now + .05; }
  else if (e.k === 'slide') { pops.push({ k: 'miss', i: e.i, t: now, d: .4 }); animT = now + .1; }
  if (!anim.length) animT = Math.max(animT, now + .6);
}
const lying = () => st ? st.down.reduce((a, v, i) => a + (table[i] && v ? 1 : 0), 0) : 0;
function endGlass() {
  const k = lying(), all = k === 8, w = all ? 1.95 : .75; phase = 'done';
  tell(L0.filter(e => e.k === 'fall').map(e => `${NAME[table[e.i].id]} ×${e.n}`).join(', ') + `. ${T('Geerbt', 'Inherited')}: ${evPay}. ${all ? T('Niemand übrig.', 'Nobody left.') : dead(k) + '.'}${cur.mode === 'teach' && cur.need ? ` ${T('Rechnung', 'The bill')}: ${cur.need}. ${evPay >= cur.need ? T('Bezahlt.', 'Paid.') : T('Zu wenig geerbt.', 'Not enough inherited.')}` : ''}`);
  if (all) { pops.push({ k: 'mid', t: now + .35, d: 1.7, s: T('Niemand übrig', 'Nobody left') }); pudding(); at(.55, () => { dessertT = now; S_.plop(); }); }
  if (cur.mode === 'show') { at(all ? 2 : 1.1, cur.end); return; }
  if (cur.mode === 'teach') {
    /* only the banker fell on the first table: the others turn their heads, he sits up, the glass is full again */
    if (!cur.need && !all) { const b = L0[0].i; stare = b; at(.7, () => { fallT[b] = 0; riseT[b] = now; S_.raise(); pops.push({ k: 'txt', i: b, t: now, d: 1.4, s: T('Ich reiße niemanden mit.', 'I take nobody along.'), c: '#f7e3b0' }); evPay = shown = place = 0; st = fresh(table); }); at(1.5, () => { stare = -1; gl = 1; toGlass(); foot(); hud(); chairs(); }); return; }
    if (evPay >= cur.need) { S_.good(); lost.n = 0; const n = cur.k + 1; store.intro = Math.max(store.intro, n); save(); at(w, () => n < 4 ? teach(n) : onward()); } else at(w, miss);
    return;
  }
  pull(); const q = store.d[cur.day] || (store.d[cur.day] = { b: 0, n: 0, k: 0 }); q.n++; cur.better = q.n > 1 && evPay > q.b; if (evPay > q.b) { q.b = evPay; q.k = k; } save(); if (all) S_.good(); at(all ? 2.3 : w, () => best(cur.day, b => { if (phase === 'done' && cur.mode === 'day') result(b); }));
}

/* ---- words on the page. The page allows no inline styles: widths are set by hand after the insertion ---- */
const cam = (id, c, w) => `<span class="cam ${c}"><img src="${CAM[id]}" alt="">${w === undefined ? '' : `<b>${w}</b>`}</span>`;
const but = (a, s, c = '') => `<button type="button" class="k ${c}" data-a="${a}">${s}</button>`;
const bar = (l, v, m, c) => `<div class="bar ${c}"><span>${l}</span><b>${v}</b><s><u data-w="${Math.max(2, Math.round(100 * v / m))}"></u></s></div>`;
const dress = e => e.querySelectorAll('[data-w]').forEach(u => { u.style.width = u.dataset.w + '%'; });
let sayT = 0; const tell = s => { $('ansage').textContent = s; };
function say(s, d = 2.2) { const e = $('say'); e.textContent = s; e.className = 'say an'; clearTimeout(sayT); sayT = setTimeout(() => { e.className = 'say'; }, d * 1000); }
function hud() {
  $('titel').textContent = cur.title || ''; const b = $('bill'), n = cur.need;
  if (n) {
    if (b.dataset.k !== 'n' + n) { b.dataset.k = 'n' + n; b.innerHTML = `<small>${T('Rechnung', 'The bill')}</small><b></b><s><i></i><u></u></s>`; }
    b.className = 'bill' + (evPay >= n ? ' ok' : ''); b.children[1].textContent = evPay ? `${evPay} / ${n}` : n; b.querySelector('u').style.width = Math.min(100, 100 * evPay / n) + '%';
  } else if (cur.day) {
    const e = Object.keys(EXTRA).filter(k => cur.th[k] !== undefined), q = store.d[cur.day], s = e.map(k => `<p>${EXTRA[k][0] ? `<b class="${k}">${EXTRA[k][0]}</b>` : ''}<span><strong>${EXTRA[k][1]}:</strong> ${EXTRA[k][2]}</span></p>`).join('') + (cur.host && cur.sure ? `<p class="gast">${T('Dein Gastgeber', 'Your host')}: ${cur.host}</p>` : q && q.b ? `<p class="gast">${T('Dein Bestwert', 'Your best')}: ${q.b}</p>` : '');
    if (b.dataset.k !== s) { b.dataset.k = s; b.innerHTML = s; } b.className = 'bill tag';
  } else { b.dataset.k = ''; b.innerHTML = ''; b.className = 'bill weg'; }
  $('neu').hidden = !(cur.mode === 'day' && phase === 'seat' && seq.length || cur.mode === 'teach' && phase === 'seat' && seq.length);
}
function foot() {
  const f = $('foot'), one = (g, more) => `<div class="t"><h2>${NAME[g.id]} <em>${g.w}</em></h2><p>${TXT[g.id]}</p>${more}</div>`; let s = '';
  if (!lowCard()) {
    if (phase === 'seat' && queue.length) { const n = queue.slice(1); s = one(queue[0], `<div class="n">${n.map(c => cam(c.id, n.length > 4 ? 's28' : 's34')).join('')}</div>`); }
    else if (phase === 'glass') s = hover >= 0 && table[hover] ? one(table[hover], '').replace('class="t"', 'class="t frei"') : `<div class="mid">${T('Wer bekommt das Glas?', 'Who gets the glass?')}</div>`;
    else if (phase === 'show' || cur.mode === 'show' && phase !== 'done') s = `<div class="mid">${cur.foot || ''}</div>`;
  }
  if (f.dataset.s !== s) { f.dataset.s = s; f.innerHTML = s; } fitFoot();
}
/* phone lying down: a notice with three lines and the guest in the hand share one column. The guest gets smaller until his name is free */
function fitFoot() {
  const base = Math.min(170, H * .34), set = v => stage.style.setProperty('--fig', v + 'px'); figK = 1; set(base); const h = wide && $('foot').querySelector('.t:not(.frei) h2'); if (!h || cur.need) return;
  const over = $('bill').getBoundingClientRect().bottom + 4 - h.getBoundingClientRect().top; if (over > 0) { figK = Math.max(.6, 1 - over / base); set(base * figK); }
}
let H_ = {}, keys = false; const lowCard = () => !!$('card').firstElementChild;
function card(html, h) { H_ = h || {}; const c = $('card'); c.innerHTML = `<div class="c" role="group" aria-labelledby="c-h">${html}</div>`; dress(c); c.className = 'karte an'; c.scrollTop = 0; foot(); hud(); layout(); chairs();
  const q = $('c-h'), was = document.activeElement; q.tabIndex = -1; if (!was || was === document.body || stage.contains(was)) q.focus({ preventScroll: true }); }   /* the chairs are gone now: whoever listens goes on at the heading */
function closeCard() { const c = $('card'); if (c.contains(document.activeElement)) stage.focus({ preventScroll: true }); c.className = 'karte'; c.innerHTML = ''; }
$('card').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; wake(); hit(.2, 'wood'); const f = H_[b.dataset.a]; if (f) f(b); });

/* the fallen in a row with their places, the rich one large; who still sits stands behind the point where the arrows broke */
function lossPicture(small) {
  const L = L0.filter(e => e.k === 'fall'), w = i => table[i].w0 === undefined ? table[i].w : table[i].w0; let r = 0; for (let i = 1; i < 8; i++) if (w(i) > w(r)) r = i; if (small) r = -1;
  const s = L.map(e => `<li class="${e.i === r ? 'reich' : ''}">${cam(table[e.i].id, e.i === r ? 's54' : 's34', e.i === r ? w(r) : undefined)}<span>×${e.n}${e.i === r ? ' = ' + e.p : ''}</span></li>`), left = table.map((c, i) => i).filter(i => !st.down[i]);
  if (left.length) s.push(`<li class="bruch" role="img" aria-label="${T('Hier riss die Kette', 'Here the chain broke off')}">×</li>`, ...left.map(i => `<li class="sitzt">${cam(table[i].id, i === r ? 's54' : 's34', i === r ? w(r) : undefined)}<span class="nur-sr">${NAME[table[i].id]} ${T('sitzt noch', 'still sitting')}</span></li>`));
  const f = L.filter(e => e.i === r).pop(); if (!small && (!f || f.n < 8)) s.push(`<li class="reich leer">${cam(table[r].id, 's54')}<span>×8 = ${w(r) * 8}</span></li>`);
  return `<ul class="reihe${small ? ' eng' : ''}">${s.join('')}</ul>`;
}
function miss() {
  S_.lose(); buzz([60, 60, 120]); lost.n = (lost.n || 0) + 1; portraits(); const k = cur.k, m = Math.max(cur.need, evPay);
  card(`<h2 id="c-h">${T('Zu wenig geerbt', 'Not enough inherited')}</h2>${lossPicture()}<div class="paar">${bar(T('Geerbt', 'Inherited'), evPay, m, 'gold')}${bar(T('Rechnung', 'The bill'), cur.need, m, 'rot')}</div>${but('again', T('Noch einmal', 'Once more'), 'rot')}${lost.n > 2 ? `<div class="zwei">${but('show', T('Zeig es mir', 'Show me'))}${but('day', held ? T('Zurück zum Dinner', 'Back to the dinner') : T('Zum Dinner von heute', 'On to tonight’s dinner'))}</div>` : ''}`,
    { again: () => { const n = lost.n; teach(k); lost.n = n; cur.lost = 1; }, day: () => { store.intro = 4; save(); onward(); }, show: () => { const b = solve(k); show({ title: cur.title, th: {}, table: b.table, i: b.i, foot: T('So geht es', 'This is one way'), end: () => { teach(k); cur.lost = 1; } }); } });
}
/* the end of a dinner of the day */
function result(b) {
  const c = cur, k = lying(), q = Object.assign({ top: store.d[c.day].b >= b.pay }, store.d[c.day]), pc = Math.floor(100 * evPay / b.pay), td = dayNo(), old = c.day < td, y = td - 1; portraits();
  const line = c.host ? evPay > c.host ? T(`Mehr als dein Gastgeber (${c.host})`, `More than your host (${c.host})`) : evPay === c.host ? T('Genau wie dein Gastgeber', 'Exactly like your host') : T(`Dein Gastgeber hatte ${c.host}`, `Your host had ${c.host}`) : evPay >= b.pay ? T('Besser geht es nicht.', 'It cannot be done better.') : k === b.most && k < 8 ? T('Mehr Tote gibt dieser Tisch nicht her.', 'This table yields no more dead.') : c.better ? T('Dein neuer Bestwert', 'Your new best') : q.n > 1 ? T(`Dein Bestwert: ${q.b}`, `Your best: ${q.b}`) : pc >= 80 ? T('Du hast Übung. Das beunruhigt uns.', 'You have done this before. We are concerned.') : T('Da liegt noch Geld auf dem Tisch.', 'There is still money on the table.');
  if (k < 8) S_.lose();
  const top = evPay >= b.pay, againB = but('again', T('Anders setzen', 'Seat them differently'), top ? 'schwarz' : 'rot'), sendB = but('send', `${T('Jemandem schicken', 'Send it to somebody')}<small>${words(q)}</small>`, top ? 'rot' : 'schwarz');
  card(`<div class="kopf"><div class="gross">${evPay}</div><div><h2 id="c-h">${dead(k)}</h2><p>${line}</p></div></div>${k < 8 ? lossPicture(1) : ''}${evPay < b.pay ? bar(T(`${pc} % des Möglichen`, `${pc}% of what is possible`), b.pay, b.pay, 'gruen') : ''}
<div class="haupt">${evPay >= b.pay ? sendB + againB : againB + sendB}</div>
<div class="zwei drei">${but('pic', T('Als Bild', 'As a picture'))}${old ? but('today', T('Dinner von heute', 'Tonight’s dinner')) : but('yest', T('Beste von gestern', 'Best of yesterday'))}${old ? but('sol', T('Beste Tafel zeigen', 'Show the best table')) : ''}${store.intro < 4 ? but('learn', T('Vier kleine Tische', 'Four small tables')) : ''}</div>
${old ? '' : `<p class="q">${T('Morgen: acht neue Gäste und die beste Tafel von heute.', 'Tomorrow: eight new guests, and today’s best table.')}</p>`}`,
    { again: () => dinner(c.day, c.host), send: () => send(q, c.day), pic: () => sendPicture(q, c.day), today: () => { clean(); dinner(dayNo()); }, yest: () => solution(y, () => dinner(c.day, c.host)), sol: () => solution(c.day, () => dinner(c.day, c.host)), learn });
  const f = $('card').querySelector('[data-w]'); if (f && evPay < b.pay) f.style.width = pc + '%';
}
const clean = () => { if (location.hash) history.replaceState(null, '', location.pathname + location.search); };
function solution(day, back) {
  if (!BEST[day]) say(T('Wir decken noch einmal …', 'Laying the table again …'), .8);
  best(day, b => show({ day, title: T('Beste Tafel vom ', 'Best table of ') + dayName(day), th: dailyTh(day), table: cp(b.table), i: b.i, foot: T(`So gingen ${b.pay}`, `This is how to get ${b.pay}`), end: () => {
    card(`<div class="kopf"><div class="gross">${b.pay}</div><div><h2 id="c-h">${T('Mehr gab es nicht', 'There was no more')}</h2><p>${T('Das war die beste Tafel vom ', 'That was the best table of ')}${dayName(day)}.${store.d[day] ? ' ' + T(`Du hattest ${store.d[day].b}.`, `You had ${store.d[day].b}.`) : ''}</p></div></div>${but('back', T('Zurück an meinen Tisch', 'Back to my table'), 'rot')}${but('again', T('Noch einmal zeigen', 'Show it again'))}`, { back, again: () => solution(day, back) });
  } }));
}

/* ---- to somebody else: the text with the link to the same date, or a picture. Neither shows who sat where ---- */
const iso = d => dayDate(d).toISOString().slice(0, 10), link = (d, b) => `${stage.dataset.adresse}#${iso(d)}.${b}`;
const words = q => `${dead(q.k)}, ${q.b}. ${q.top ? T('Schaffst du das auch?', 'Can you match it?') : T('Schaffst du mehr?', 'Can you beat it?')}`;
function send(q, day) { const t = words(q), u = link(day, q.b), copy = () => { const ok = () => say(T('Kopiert. Jetzt nur noch einfügen.', 'Copied. Now paste it somewhere.')), no = () => say(u, 6); if (navigator.clipboard) navigator.clipboard.writeText(t + '\n' + u).then(ok, no); else no(); }; if (navigator.share) navigator.share({ text: t, url: u }).catch(e => { if (e.name !== 'AbortError') copy(); }); else copy(); }
/* the picture: everybody in the order in which they came in, fallen, with the dessert; for the site it is also made in 1200 x 630 */
function drawPicture(w, h, day, k, big, lines) {
  const c = document.createElement('canvas'), y = c.getContext('2d'); c.width = w; c.height = h; const flat = w > h, hand = dailyHand(day).map(g => g.id);
  const old = [W, H, wide, RX, RZ, camA, free, cloth, now]; pudding();
  picture(w, h, () => {
    W = w; H = h; wide = flat; free = flat ? { x0: w * .43, y0: 20, x1: w - 24, y1: h - 16 } : { x0: 40, y0: h * .3, x1: w - 40, y1: h - 120 }; const f = clamp((free.y1 - free.y0) / (free.x1 - free.x0) * 1.45, .62, 2.15); const s0 = RX / Math.sqrt(11.4 / f); RX = Math.sqrt(11.4 / f); RZ = Math.max(2.5, 11.4 / RX); fit();
    const s1 = [RX, RZ].map((v, i) => (v - .72) / (old[3 + i] - .72)); cloth.put(0, TOP, 0, 0, 0, 0, 1, s1[0], 1, s1[1]); room(); B.floor.at(0, 0, 0); G.time = 1;
    hand.forEach((id, i) => { const [a, b] = seatP(i), lies = i < k, d = angle(i), [X, Z] = seatP(i, lies ? .94 : 1); B.stool.at(a, 0, b); const [pa, pb] = seatP(i, .735); B.plate.put(pa, TOP + .01, pb, 0, 0, 0, 1, 1, 1, 1); const [wa, wb] = seatP(i + .24, .67); B.water.put(wa, TOP + (lies ? .12 : .02), wb, ...qa(-Math.sin(d), 0, Math.cos(d), lies ? 1.5 : 0), 1, 1, 1); fig(id, X, lies ? .76 : .6, Z, .86, { tilt: lies ? 1.28 : 0, dir: d + Math.PI, dead: lies, scared: !lies }); });
    pudding().at(0, TOP, 0, 1.15); lights(1);
    Object.assign(G.cam, { x: camA.x, y: camA.y, z: camA.z, tx: camA.tx, ty: camA.ty, tz: camA.tz, fov: FOV, near: .5, far: 90, shake: 0, punch: 0, vx: 0, vy: 0, vz: 0 }); G.update(1e-4); G.render(); y.drawImage(gc, 0, 0, w, h);
  });
  [W, H, wide, RX, RZ, camA, free, cloth, now] = old;
  const cx = flat ? w * .225 : w / 2, z = flat ? h / 630 : w / 1080, put = (s, a, size, col, face = 700, font = FF) => { y.font = `${face} ${size * z}px ${font}`; y.textAlign = 'center'; y.textBaseline = 'alphabetic'; y.fillStyle = col; y.fillText(s, cx, a * z); };
  const g = flat ? y.createLinearGradient(0, 0, w * .5, 0) : y.createLinearGradient(0, 0, 0, h * .34); g.addColorStop(0, 'rgba(4,16,15,.9)'); g.addColorStop(.7, 'rgba(4,16,15,.55)'); g.addColorStop(1, 'rgba(4,16,15,0)'); y.fillStyle = g; y.fillRect(0, 0, flat ? w * .5 : w, flat ? h : h * .34);
  lines(put, big); again(); return c;
}
function sendPicture(q, day) {
  const c = drawPicture(1080, 1350, day, q.k, q.b, put => { put('Tot vorm Dessert,Dead Before Dessert'.split(',')[DE ? 0 : 1], 92, 62, '#f3d48c'); put(String(q.b), 300, 220, '#fff4e0'); put(dead(q.k), 388, 66, '#ff8b7a'); });
  const y = c.getContext('2d'); y.fillStyle = '#17151c'; y.fillRect(0, 1262, 1080, 88); y.fillStyle = '#f3ead8'; y.textAlign = 'center'; y.font = `700 38px ${FF}`; y.fillText(`${dayName(day)} · kodewerft.de/${stage.dataset.adresse.split('/').slice(3).join('/').replace(/\/$/, '')}`, 540, 1319, 1020);
  c.toBlob(b => { if (!b) return; const name = `${T('Tot vorm Dessert', 'Dead Before Dessert')} ${iso(day)}.jpg`, f = new File([b], name, { type: 'image/jpeg' }); if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(() => { }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say(T('Bild gesichert', 'Picture saved')); } }, 'image/jpeg', .9);
}
/* a tail that a messenger hangs on is let through; a date without a dinner leads to tonight's table, and the page says so */
function fromLink() {
  const m = location.hash.match(/^#(\d{4})-(\d\d)-(\d\d)(?:\.(\d{1,4}))?(?:\D.*)?$/); if (!m) return false; const d = dayOf(+m[1], +m[2], +m[3]), td = dayNo();
  if (d >= 1 && d <= td + 1 && iso(d) === `${m[1]}-${m[2]}-${m[3]}`) { dinner(d, m[4] ? +m[4] : 0); return true; }
  clean(); dinner(td); say(T('Zu diesem Link gibt es kein Dinner. Hier ist das von heute.', 'There is no dinner for this link. Here is tonight’s.'), 5); return true;
}
/* One moment of the picture, what is written over the table, and the hand. */
const EZ = t => t * t * (3 - 2 * t), FF = '"Bodoni 72","Didot","Bodoni MT","Playfair Display",ui-serif,Georgia,serif', PAPER = 'rgba(247,238,218,.92)';
function tiltOf(i) {
  const f = fallT[i];
  if (f > 0) { const u = now - f; if (u < 0) return tee === i && !RM ? .13 * Math.sin(u * 9) * (1.35 + u / 1.35) : 0; if (RM) return u < .2 ? 1.28 * u / .2 : 1.28; if (u < .06) return -.05 * (u / .06); if (u < .3) { const k = (u - .06) / .24; return -.05 + 1.33 * k * k; } const b = u - .3; return 1.28 - .13 * Math.abs(Math.sin(b * 15)) * Math.exp(-b * 8); }
  const r = now - riseT[i]; if (r < .4 && riseT[i] > 0) return 1.28 * (1 - EZ(r / .4)); const h = now - halfT[i]; return h < .5 && halfT[i] > 0 ? .55 * Math.sin(h / .5 * Math.PI) : 0;
}
const downNow = i => fallT[i] > 0 && now > fallT[i] + .2;
/* the chain that lies in the table right now, or would with the guest in the hand */
let prevL = null, prevKey = '';
function preview() {
  const k = phase + hover + '.' + seq.length + '.' + place; if (k === prevKey) return prevL; prevKey = k; prevL = null;
  if (phase === 'seat' && queue.length) { const b = look(table, cur.th); if (hover >= 0 && !table[hover]) { const t = table.slice(); t[hover] = queue[0]; prevL = look(t, cur.th); prevL.t = t; prevL.base = b ? b.p : 0; } else if (b) { prevL = b; b.t = table; b.idle = 1; } }
  else if (phase === 'glass') { if (hover >= 0 && table[hover]) { prevL = chain(table, hover, cur.th); prevL.t = table; } else if (!(cur.mode === 'teach' && !cur.need)) { const b = bestGlass(table, cur.th); if (b.i >= 0) { prevL = chain(table, b.i, cur.th); prevL.t = table; prevL.idle = 1; } } }
  foreT = now; return prevL;
}
const dirTo = (i, j) => { const a = seatP(i), b = seatP(j); return [b[0] - a[0], b[1] - a[1]]; };
function strikes(t, i, half) { const g = GU[t[i].id], s = half && g.s2 ? g.s2 : g.s; return s[0] === 'copy' ? [] : targets(t, { down: t.map((q, k) => q && fallT[k] > 0 && downNow(k) ? 1 : 0) }, i, s); }
function room() { G.lights = []; const kz = RZ > RX ? RZ * .36 : 0, kx = RZ > RX ? 0 : RX * .36; for (const q of [-1, 1]) { B.candle.at(q * kx + cl.x, TOP, q * kz + cl.z, .95); B.flame.at(q * kx + cl.x, TOP + 1.1, q * kz + cl.z, 1 + (RM ? 0 : .12 * Math.sin(now * 13 + q)), now * 2); } }
function lights(f) { const kz = RZ > RX ? RZ * .36 : 0, kx = RZ > RX ? 0 : RX * .36; G.lights = [-1, 1].map(q => ({ x: q * kx, y: TOP + 1.5, z: q * kz, r: 6, c: HX('#ff9b3d', 1.5 + (RM ? 0 : .25 * Math.sin(now * 11 + q * 2))) })); if (phase === 'glass') G.lights.push({ x: 0, y: TOP + .9, z: 0, r: 3.4, c: HX('#4dff70', 1.1) }); G.shadowSize = Math.max(RX, RZ) + 2.8 + Math.hypot(camA.tx, camA.tz); G.shadowAhead = Math.hypot(camA.x - camA.tx, camA.z - camA.tz) / G.shadowSize; }
const handAtFoot = () => wide ? [column() * .33, H - H * .1, Math.min(150, H * .25) * figK] : [W * .165, H - Math.max(24, footH() * .24), Math.min(footH() * .82, W * .31, 132)];
let sitT0 = 0;
function scene(dt) {
  B.floor.at(0, 0, 0); cloth.at(cl.x, TOP, cl.z); const pv = preview(), pay = {}, lowered = cur.th.cloth ? 1 : 0;
  if (pv && pv.L) for (const e of pv.L) if (e.k === 'fall') pay[e.i] = (pay[e.i] || 0) + e.p;
  cl.vx += (-cl.x * 90 - cl.vx * 9) * dt; cl.vz += (-cl.z * 90 - cl.vz * 9) * dt; cl.x += cl.vx * dt; cl.z += cl.vz * dt; if (RM) cl.x = cl.z = 0;
  for (let i = 0; i < 8; i++) {
    const [a, b] = seatP(i), c = table[i], hot = phase === 'seat' && !c, d = angle(i); (cur.th.arm === i ? B.throne : cur.th.draught === i ? B.draught : B.stool).at(a, 0, b, 1, 0, null, hot ? (hover === i ? .7 : .14 + (RM ? 0 : .08 * Math.sin(now * 4))) : 0);
    const f = fallT[i] > 0 ? Math.max(0, now - fallT[i] - .22) : 0, jump = f > 0 && f < .45 && !RM ? Math.sin(f / .45 * Math.PI) * .22 : 0, [pa, pb] = seatP(i, .735);
    B.plate.put(pa + cl.x, TOP + .01 + jump, pb + cl.z, ...(jump ? qa(1, 0, .4, Math.sin(f * 24) * .25 * (1 - f / .45)) : [0, 0, 0, 1]), 1, 1, 1);
    const [wa, wb] = seatP(i + .24, .67), tip = f > 0 ? Math.min(1, f * 6) : 0; B.water.put(wa + cl.x, TOP + .02 + tip * .1, wb + cl.z, ...qa(-Math.sin(d), 0, Math.cos(d), tip * 1.5), 1, 1, 1);
    if (!c) continue;
    /* gold in front of him: what he would leave */
    if (!(fallT[i] > 0) && phase !== 'chain' && phase !== 'done') { const v = Math.max(pay[i] || 0, c.w), n = Math.min(14, Math.ceil(Math.sqrt(v) * 1.35)), [ga, gb] = seatP(i - .25, .66), k = RM ? 1 : clamp((now - foreT) * 5, .4, 1); for (let q = 0; q < Math.ceil(n * k); q++) B.gold.at(ga + cl.x + Math.sin(q * 5 + i) * .012, TOP + .03 + q * .046, gb + cl.z + Math.cos(q * 7) * .012, 1); }
    let y = .6; const s = .86, ins = RM ? 1 : Math.min(1, (now - sitT[i]) / .2); if (ins < 1) y += (1 - ins) * (1 - ins) * 1.6; const t = tiltOf(i), lies = downNow(i), danger = phase === 'chain' && !lies, wob = RM ? 0 : danger ? Math.sin(now * 34 + i * 2) * .02 : Math.sin(now * 1.7 + i * 1.9) * .012, [X, Z] = seatP(i, lies ? .94 : 1);
    const o = { tilt: t + wob, dir: t ? d + Math.PI : now % 7, dead: lies, scared: danger, flash: riseT[i] > 0 && now - riseT[i] < .3 ? .5 * (1 - (now - riseT[i]) / .3) : 0, glow: hover === i && phase === 'glass' ? .14 : 0 }; if (stare >= 0 && stare !== i && !lies) { const v = dirTo(i, stare); o.yaw = Math.atan2(v[0], v[1]) * .75; }
    fig(c.id, X, y + (lies ? .16 : 0), Z, s, o); if (!lies && t < .3) for (const j of strikes(table, i, st && st.hp[i] === 1)) { const v = dirTo(i, j); arm(X, y + .62, Z, v[0], v[1], c.id); }
  }
  /* the guest in the hand: over a chair, else at the foot of the picture */
  if (phase === 'seat' && queue.length) {
    const g = queue[0];
    if (hover >= 0 && !table[hover]) { const [a, b] = seatP(hover), y = .95 + (RM ? 0 : .05 * Math.sin(now * 8)), t = table.slice(); fig(g.id, a, y, b, .9, { glow: .12 }); t[hover] = g; for (const j of strikes(t, hover)) { const v = dirTo(hover, j); arm(a, y + .62, b, v[0], v[1], g.id, .75); } }
    else if (!lowCard()) { const [hx, hy, hh] = handAtFoot(), e = RM ? 1 : Math.min(1, (now - (seq.length ? sitT[seq[seq.length - 1]] : sitT0)) / .25), p = under(hx - (1 - e) * W * .3, hy, 0), s = hh / p[2] / 2.05; fig(g.id, p[0], RM ? 0 : Math.abs(Math.sin(now * 3)) * .06, p[1], s); for (const q of GU[g.id].s) { const j = typeof q === 'number' ? (q + 8) % 8 : q === 'x' ? 4 : -1; if (j >= 0) { const v = dirTo(0, j); arm(p[0], .62 * s, p[1], v[0], v[1], g.id, .72 * s); } } }
  }
  if (gl && phase !== 'show') { const g = phase === 'glass'; B.poison.at(cl.x, TOP + (g ? .12 + (RM ? 0 : .08 * Math.sin(now * 3)) : .01), cl.z, g ? 1.5 : 1.1, now * .6, null, g ? .25 : .05); }
  if (glassFly) { const u = (now - glassFly.t) / .42; if (u < 1 && !RM) { const [a, b] = seatP(glassFly.i, .8), k = EZ(u); B.poison.put(a * k, TOP + .1 + Math.sin(u * Math.PI) * 1.5 + .5 * k, b * k, ...qa(0, 0, 1, u > .7 ? (u - .7) * 3 : 0), 1.2, 1.2, 1.2, null, .3); } else glassFly = null; }
  if (dessertT) { const u = now - dessertT, k = RM ? 1 : Math.min(1, u / .22), w = RM ? 0 : Math.sin(u * 19) * Math.exp(-u * 3.2) * .16, [dx, dz] = RZ > RX ? [0, RZ * .1] : [RX * .06, .1]; pudding().put(dx + cl.x, TOP + (1 - k) * (1 - k) * 3.2, dz + cl.z, ...qa(0, 0, 1, w * .5), 1.08 * (1 + w), 1.08 * (1 - w), 1.08 * (1 + w)); }
  if (cur.th.portrait) portraitB().at((RZ > RX ? -RX * .3 : -RX * .16) + cl.x, TOP, (RZ > RX ? -RZ * .2 : -RZ * .34) + cl.z, 1.15, .25);
  room(); lights();
  if (lowered) for (const q of [0, 1]) { /* the long cloth reaches the floor: a second hem */ cloth.put(0 + cl.x * .5, .54, 0 + cl.z * .5, 0, 0, 0, 1, 1.03 + q * .02, .82, 1.03 + q * .02); }
}
let camK = '';
function camera(dt) {
  const c = G.cam; let e = camA; c.near = .5; c.far = 90; c.fov = FOV;
  if (zoom) { const k = .42, cx = (zoom.x - camA.tx * 0) * .85; e = { x: camA.x + (zoom.x - camA.x) * k, y: camA.y + (1.2 - camA.y) * k, z: camA.z + (zoom.z - camA.z) * k * .8, tx: cx + (wide ? (camA.tx) * .5 : 0), ty: 1.3, tz: camA.tz + (zoom.z - camA.tz) * .85 }; if (wide) e.x += camA.tx * .3; }
  if (camK !== 'an') { camK = 'an'; c.jump(e.x, e.y, e.z, e.tx, e.ty, e.tz); } else if (RM) c.jump(e.x, e.y, e.z, e.tx, e.ty, e.tz); else c.follow(dt, e.x, e.y, e.z, e.tx, e.ty, e.tz, ...(zoom ? [.55, .4] : [.3, .25]));
}

/* ---- written over the table ---- */
function txt(s, a, b, z, col, o = {}) { x.font = `${o.w || 700} ${z}px ${FF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; if (o.st) { x.lineWidth = o.sw || z * .2; x.lineJoin = 'round'; x.strokeStyle = o.st; x.strokeText(s, a, b); } x.fillStyle = col; x.fillText(s, a, b); }
const disc = (a, b, r, c, e) => { x.fillStyle = e; x.beginPath(); x.arc(a, b, r + 2, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
const S3 = (a, y, b) => G.screen(a, y, b) || [-99, -99];
function edge(i, j, col, w, dash, k = 1, blocked) {
  const A = seatP(i, .7), C = seatP(j, blocked ? .78 : .7), d = (j - i + 8) % 8, q = d === 1 || d === 7 ? .8 : .55, M = d === 4 ? [(A[0] + C[0]) / 2 + (C[1] - A[1]) * .08, (A[1] + C[1]) / 2 - (C[0] - A[0]) * .08] : [(A[0] + C[0]) / 2 * q, (A[1] + C[1]) / 2 * q];
  const a = S3(A[0], TOP + .05, A[1]), m = S3(M[0], TOP + .05, M[1]), c = S3(C[0], TOP + .05, C[1]), cx = 2 * m[0] - (a[0] + c[0]) / 2, cy = 2 * m[1] - (a[1] + c[1]) / 2; let tx = c[0] - cx, ty = c[1] - cy; const l = Math.hypot(tx, ty) || 1, h = w * 2.7; tx /= l; ty /= l;
  const e = blocked ? [c[0], c[1]] : [c[0] - tx * h, c[1] - ty * h], c1 = [a[0] + (cx - a[0]) * k, a[1] + (cy - a[1]) * k], u = [cx + (e[0] - cx) * k, cy + (e[1] - cy) * k], e1 = [c1[0] + (u[0] - c1[0]) * k, c1[1] + (u[1] - c1[1]) * k];
  x.strokeStyle = x.fillStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.setLineDash(dash || []); x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo(c1[0], c1[1], e1[0], e1[1]); x.stroke(); x.setLineDash([]); if (k < 1) return;
  if (blocked) { x.lineWidth = 4; x.beginPath(); for (const s of [-1, 1]) { x.moveTo(c[0] - 6, c[1] - 6 * s); x.lineTo(c[0] + 6, c[1] + 6 * s); } x.stroke(); return; }
  x.beginPath(); x.moveTo(c[0], c[1]); x.lineTo(c[0] - tx * h * 1.5 - ty * h * .8, c[1] - ty * h * 1.5 + tx * h * .8); x.lineTo(c[0] - tx * h * 1.5 + ty * h * .8, c[1] - ty * h * 1.5 - tx * h * .8); x.fill();
}
let oW = 0, oH = 0;
function overlay() {
  const d = Math.min(3, devicePixelRatio || 1); if (oW !== W * d || oH !== H * d) { oc.width = oW = W * d; oc.height = oH = H * d; } x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H);
  const pv = preview(), u = clamp(Math.min((free.x1 - free.x0) / 24, (free.y1 - free.y0) / 23), 11, 21), long = RZ > RX, mid = S3(0, TOP, 0), before = phase === 'seat' || phase === 'glass' || phase === 'wait', leaves = {};
  if (before) {
    const rank = Array.from({ length: 8 }, () => []), used = {}, list = []; let open = 0, end = null;
    if (pv) for (const e of pv.L) { if (e.k === 'fall') { rank[e.i].push(e.n); leaves[e.i] = { w: e.w, n: e.n, m: e.m, p: (leaves[e.i] ? leaves[e.i].p : 0) + e.p }; if (e.f >= 0 && !used[e.f * 8 + e.i]) { used[e.f * 8 + e.i] = 1; list.push([e.f, e.i, 1]); } end = null; } else if (e.k === 'miss' && !pv.t[e.i]) { open = 1; if (!used[e.f * 8 + e.i]) { used[e.f * 8 + e.i] = 1; list.push([e.f, e.i, 2]); } } else if (e.k === 'miss') end = e; }
    if (end && !open && !pv.idle && !used[end.f * 8 + end.i]) { used[end.f * 8 + end.i] = 1; list.push([end.f, end.i, 3]); }
    const t = pv ? pv.t : table; for (let i = 0; i < 8; i++) if (t[i]) for (const j of strikes(t, i)) if (!used[i * 8 + j]) edge(i, j, 'rgba(110,84,60,.36)', 2);
    list.forEach(([i, j, k], n) => { const g = RM || pv.idle ? 1 : clamp((now - foreT - n * .035) / .1, 0, 1); if (g <= .02) return; if (k === 2) edge(i, j, '#c98d1e', 3.4, [3, 8], g); else edge(i, j, pv.idle ? 'rgba(176,28,46,.66)' : '#c01b30', pv.idle ? 3 : 4.5, null, g, k === 3); });
    const mz = phase === 'glass' ? S3(0, TOP, Math.min(1.35, RZ * .33)) : S3(long ? 0 : -RX * .36 * .5, TOP, long ? -1.05 : .1);
    if (pv && !pv.idle) { const k = RM ? 0 : Math.max(0, 1 - (now - foreT) / .14); txt(pv.p, mz[0], mz[1], u * (3.1 + .8 * k), '#17151c', { st: PAPER, sw: 8 }); if (phase === 'seat' && pv.base > 0) { const q = pv.p - pv.base; txt((q > 0 ? '+' : q < 0 ? '−' : '±') + Math.abs(q), mz[0], mz[1] + u * 2.4, u * 1.8, q > 0 ? '#2f7d42' : q < 0 ? '#a11c2b' : '#7d7367', { st: PAPER, sw: 6 }); } }
    else if (pv && pv.p > 0) txt(pv.p, mz[0], mz[1], u * 2.4, 'rgba(23,21,28,.42)');
    rank.forEach((r, i) => { if (!r.length) return; const [a, b] = seatP(i), p = S3(a, i === hover && phase === 'seat' ? 3 : 2.72, b); r.forEach((n, k) => { const q = p[0] + (k - (r.length - 1) / 2) * u * 2.1; disc(q, p[1], u * .92, i === pv.i && !k ? '#2f8a45' : '#c01b30', '#fff3dc'); txt(n, q, p[1] + 1, u * (n > 9 ? 1.1 : 1.3), '#fff'); }); });
  }
  if ((phase === 'chain' || phase === 'done') && place && !zoom && tee < 0) { const k = RM ? 0 : Math.max(0, 1 - (now - chT) / .18), up = dessertT ? (long ? S3(0, TOP, -RZ * .36)[1] - mid[1] - u * .5 : -u * 5.2) : 0, side = dessertT && !long ? S3(-RX * .3, TOP, 0)[0] - mid[0] : 0, y = mid[1] + (long ? up : 0); if (!dessertT) { txt('×' + place, mid[0], y - u * 1.7, u * (4 + Math.min(place, 14) * .14 + k * 2.2), '#a11c2b', { st: PAPER, sw: 9 }); txt(Math.round(shown), mid[0], y + u * 1.7, u * 2.5, '#17151c', { st: PAPER, sw: 7 }); } else txt(Math.round(shown), mid[0] + side, y, u * 3.4, '#a11c2b', { st: PAPER, sw: 9 }); }
  /* purses, or what he would leave: 8×4. Marks of the special chair */
  for (let i = 0; i < 8; i++) {
    const c = table[i] || (hover === i && phase === 'seat' && queue[0]), [a, b] = seatP(i);
    if (c && before && now - sitT[i] > .1 || c && phase === 'show' || c && phase === 'chain' && !(fallT[i] > 0) && !zoom) {
      const p = S3(a + .42, .95, b + .35), l = leaves[i]; if (l && (!pv.idle || phase === 'glass')) { const s = `${l.w}×${l.n}${l.m > 1 ? '×2' : ''}`, z = u * (1.05 + Math.min(.4, l.p / 150)); x.font = `700 ${z}px ${FF}`; const w = x.measureText(s).width + z * .8, q = Math.min(p[0], W - w / 2 - 4); x.fillStyle = '#17151c'; x.beginPath(); x.roundRect(q - w / 2 - 2, p[1] - z * .7 - 2, w + 4, z * 1.4 + 4, z); x.fill(); x.fillStyle = '#f0b74e'; x.beginPath(); x.roundRect(q - w / 2, p[1] - z * .7, w, z * 1.4, z); x.fill(); txt(s, q, p[1] + 1, z, '#17151c'); }
      else { disc(p[0], p[1], u * .74, '#f0b74e', '#17151c'); txt(c.w, p[0], p[1] + 1, u * 1.1, '#17151c'); }
      if (c.id === 'medium') { const q = S3(a - .5, 1.5, b + .3); txt('?', q[0], q[1], u * 1.6, '#fff', { st: '#17151c' }); }
    }
    if ((cur.th.arm === i || cur.th.draught === i) && !zoom && phase !== 'done') { const p = S3(a, -.05, b + .58); txt(cur.th.arm === i ? '×2' : '+1', p[0], p[1], u * 1.35, cur.th.arm === i ? '#ffd77a' : '#bfe6fb', { st: '#17151c', sw: 5 }); }
  }
  pops = pops.filter(p => now - p.t < p.d);
  for (const p of pops) {
    const k = (now - p.t) / p.d; if (k < 0) continue; x.globalAlpha = 1 - k * k * k; const lift = RM ? 0 : k;
    if (p.k === 'pay') { const [a, b] = seatP(p.i, .8), q = S3(a, TOP + .5 + lift * 1.1, b), z = u * (p.big ? 3.3 : 1.6 + Math.min(1.1, p.p / 55)) * (1 + (RM ? 0 : .5 * Math.max(0, 1 - k * 7))); txt('+' + p.p, q[0], q[1], z, '#ffd36a', { st: '#17151c' }); }
    else if (p.k === 'txt') { const [a, b] = seatP(p.i), q = S3(a, 2.7 + lift * .4, b), z = u * 1.45; x.font = `700 ${z}px ${FF}`; const w = x.measureText(p.s).width / 2 + 8; txt(p.s, clamp(q[0], w, W - w), q[1], z, p.c || '#fff', { st: '#17151c' }); }
    else if (p.k === 'miss') { const [a, b] = seatP(p.i, .8), q = S3(a, TOP + .3, b); x.strokeStyle = '#8d8171'; x.lineWidth = 3; x.beginPath(); x.arc(q[0], q[1], 8 + lift * 18, 0, 7); x.stroke(); }
    else { const s = RM ? 1 : Math.min(1, k * 9), w = Math.min(free.x1 - free.x0 - 10, u * 21), z = u * 2.1, y = long ? free.y0 + z * 1.1 : Math.max(mid[1] - u * 7.4, free.y0 + z * .2), q = (free.x0 + free.x1) / 2; x.fillStyle = '#17151c'; x.fillRect(q - w / 2 * s, y - z * .95, w * s, z * 1.9); x.strokeStyle = 'rgba(224,165,60,.7)'; x.lineWidth = 1; x.strokeRect(q - w / 2 * s + 5, y - z * .95 + 5, Math.max(0, w * s - 10), z * 1.9 - 10); txt(p.s, q, y + 1, z * s, '#f3d48c'); }
    x.globalAlpha = 1;
  }
  /* the hand shows only the gesture, never one certain chair */
  if (!moved && hover < 0 && !keys && !cur.lost && (cur.mode === 'teach' || cur.mode === 'day' && !Object.values(store.d).some(q => q.n)) && (phase === 'seat' || phase === 'glass') && now - holdT > .9) {
    const k = RM ? .9 : ((now - holdT - .9) % 2.2) / 1.5, e = RM ? .8 : EZ(Math.min(1, k)), h = handAtFoot(), p = phase === 'glass' ? S3(0, TOP + .4, 0) : [h[0], h[1] - h[2] * .5], q = phase === 'glass' ? S3(long ? 0 : RX * .3, 1, long ? RZ * .98 : RZ) : S3(0, TOP, long ? RZ * .25 : .3);
    x.save(); x.translate(p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e + 6); x.rotate(-.22); x.globalAlpha = k > 1 ? Math.max(0, 1 - (k - 1) * 3) : 1; const r = (X, Y, w, h_, R, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(X, Y, w, h_, R); x.fill(); };
    r(-9, -4, 18, 40, 9, '#17151c'); r(-13, 20, 40, 32, 12, '#17151c'); r(-6.5, -1.5, 13, 38, 6.5, '#fff8ea'); r(-10.5, 22.5, 35, 27, 10, '#fff8ea'); r(-15, 47, 45, 14, 3, '#a11c2b'); x.restore();
  }
}
/* the pale bar in the bill: what the chain on the table would bring against what is asked */
let barK = ''; function billBar() { if (!cur.need) return; const i = $('bill').querySelector('i'); if (!i) return; const v = phase === 'seat' || phase === 'glass' || phase === 'wait' ? (prevL ? prevL.p : 0) : 0, k = Math.min(100, 100 * v / cur.need) + '%'; if (barK !== k || i.style.width !== k) { barK = k; i.style.width = k; } }

/* ---- one moment ---- */
function tick(dt) {
  if (hold > 0) { hold -= dt; dt *= .05; } now += dt; const l = later; later = []; for (const q of l) if (q.t <= now) q.f(); else later.push(q);
  if (shown < evPay) { if (chT < now - .18 || !shown) chT = now; shown = Math.min(evPay, shown + Math.max(1, (evPay - shown) * .35)); }
  if (phase === 'chain' && now > animT) { if (anim.length) stepAnim(); else if (!later.length) endGlass(); }
  stage.classList.toggle('nah', !!zoom); G.begin(); scene(dt); B.chip.update(dt); B.coin.update(dt); camera(Math.max(dt, 1e-3)); G.update(dt); billBar();
}
const draw = () => { G.render(); overlay(); };
const again = () => { tick(1e-4); draw(); };   /* after a picture of another size: the table is back before anybody sees it */
let lastMs = 0, seen = true, ticks = 0;
function frame(ms) { requestAnimationFrame(frame); const dt = clamp((ms - lastMs) / 1000, .001, .05); if (document.hidden || !seen) { lastMs = ms; return; } G.pace((ms - lastMs) / 1000); lastMs = ms; tick(dt); draw(); if (++ticks % 12 === 0) placeChairs(); }

/* ---- eight real buttons over the chairs: for the keyboard and for whoever listens instead of looking ---- */
const CH = Array.from({ length: 8 }, (_, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'stuhl'; b.tabIndex = i ? -1 : 0; $('stuehle').append(b); b.addEventListener('focus', () => { if (keys || performance.now() - lastP > 900) { keyed = true; aim(i); CH.forEach((c, k) => { c.tabIndex = k === i ? 0 : -1; }); } }); b.addEventListener('blur', () => { if (keyed) { keyed = false; hover = -1; foot(); } }); b.addEventListener('click', () => { if (performance.now() - lastP < 900) return; wake(); hover = can(i) ? i : -1; commit(); }); return b; });
const can = i => i >= 0 && (phase === 'seat' ? queue.length > 0 && !table[i] : phase === 'glass' && !!table[i]);
function aim(i) { hover = can(i) ? i : -1; foot(); if (hover < 0) return; const p = preview(); if (p) tell(phase === 'seat' ? T(`${NAME[queue[0].id]} hier: Kette ${p.p}${p.base ? ' statt ' + p.base : ''}`, `${NAME[queue[0].id]} here: chain ${p.p}${p.base ? ' instead of ' + p.base : ''}`) : T(`Kette ${p.p}, ${lies8(p)} fallen`, `Chain ${p.p}, ${lies8(p)} fall`)); }
const lies8 = p => p.st.down.reduce((a, v) => a + (v ? 1 : 0), 0);
function chairs() {
  CH.forEach((b, i) => { const c = table[i], e = cur.th.arm === i ? EXTRA.arm : cur.th.draught === i ? EXTRA.draught : null; let s = `${T('Stuhl', 'Chair')} ${i + 1}${e ? `, ${e[1]} ${e[0]}` : ''}: `; if (!c) s += T('frei', 'free'); else { const a = strikes(table, i); s += `${NAME[c.id]}, ${c.w}${st && st.down[i] ? T(', liegt', ', down') : a.length ? `, ${T('zeigt auf', 'points at')} ${a.map(j => table[j] ? NAME[table[j].id] : `${T('Stuhl', 'chair')} ${j + 1}`).join(T(' und ', ' and '))}` : ''}`; } b.setAttribute('aria-label', s); b.setAttribute('aria-disabled', can(i) ? 'false' : 'true'); });
  $('stuehle').setAttribute('aria-label', cur.title + (phase === 'seat' && queue.length ? `. ${T('In der Hand', 'In your hand')}: ${NAME[queue[0].id]}, ${queue[0].w}. ${full(queue[0].id)}` : phase === 'glass' ? `. ${T('Wer bekommt das Glas?', 'Who gets the glass?')}` : '')); $('stuehle').hidden = lowCard(); placeChairs();
}
function placeChairs() { if (zoom || !G.VP) return; CH.forEach((b, i) => { const [a, c] = seatP(i), p = S3(a, 1.15, c), t = `translate(${Math.round(p[0] - 32)}px,${Math.round(p[1] - 40)}px)`; if (b.style.transform !== t) b.style.transform = t; }); }

/* ---- the hand: press shows, letting go does. With a mouse, hovering shows ---- */
let dn = null, lastP = -9e9;
function near(px, py) { let b = -1, d = 1e9; for (let i = 0; i < 8; i++) { if (!can(i)) continue; const [a, c] = seatP(i); for (const y of table[i] ? [.8, 1.75] : [.75]) { const p = S3(a, y, c), q = Math.hypot(p[0] - px, p[1] - py); if (q < d) { d = q; b = i; } } } return d < Math.max(44, Math.min(W, free.x1 - free.x0) * .13) ? b : -1; }
const xy = e => { const r = gc.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function upd(e) { const i = near(...xy(e)); if (i === hover) return; hover = i; keyed = false; if (i >= 0) { S_.ghost(); if (e.pointerType !== 'mouse') buzz(5); } gc.classList.toggle('zeigt', i >= 0); foot(); }
function commit() { const i = hover; if (!can(i)) return; hover = -1; if (phase === 'seat') seat(i); else { moved = 1; pour(i); } }
gc.addEventListener('touchstart', e => { if (e.touches.length === 1) { const t = e.touches[0]; if (near(...xy(t)) >= 0) e.preventDefault(); } }, { passive: false });   /* beside the chairs a finger scrolls the page */
gc.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button) return; wake(); keys = false; lastP = performance.now(); dn = { t: lastP }; upd(e); if (hover >= 0) try { gc.setPointerCapture(e.pointerId); } catch (_) { } });
gc.addEventListener('pointermove', e => { if (e.isPrimary && (dn || e.pointerType === 'mouse')) { if (!dn && keyed) return; upd(e); } });
gc.addEventListener('pointerup', e => { if (!dn || !e.isPrimary) return; const quick = performance.now() - dn.t < 200 && e.pointerType !== 'mouse'; dn = null; lastP = performance.now(); if (hover < 0) return; if (quick) { const h = hover, p = phase; setTimeout(() => { if (hover === h && phase === p && !dn) commit(); }, p === 'seat' ? 260 : 200); } else commit(); });
gc.addEventListener('pointercancel', () => { dn = null; hover = -1; foot(); }); gc.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !dn && !keyed) { hover = -1; foot(); } });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const inside = CH.includes(document.activeElement), body = document.activeElement === document.body || document.activeElement === stage; if (e.key === 'Tab') { keys = true; return; }
  const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: 7, ArrowDown: 7 }[e.key]; if (s && (inside || body && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) && (phase === 'seat' || phase === 'glass') && !lowCard()) { keys = true; e.preventDefault(); let i = inside ? CH.indexOf(document.activeElement) : 7; for (let k = 0; k < 8; k++) { i = (i + s) % 8; if (can(i)) break; } CH[i].focus({ preventScroll: true }); aim(i); }
  if ((e.key === 'Enter' || e.key === ' ') && (inside || body)) keys = true;
});

/* ---- start ---- */
const SVG = { on: '<path d="M4 9v6h4l5 4V5L8 9z"/><path class="l" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>', off: '<path d="M4 9v6h4l5 4V5L8 9z"/><path class="l" d="M16 9.5l5 5M21 9.5l-5 5"/>' };
function tone() { const b = $('ton'); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${store.snd ? SVG.on : SVG.off}</svg>`; b.setAttribute('aria-pressed', store.snd ? 'true' : 'false'); }
$('ton').addEventListener('click', () => { store.snd = store.snd ? 0 : 1; wake(); if (SND) SND.setOn(!!store.snd); save(); tone(); });
addEventListener('storage', e => { if (e.key !== KEY) return; pull(); if (SND) SND.setOn(!!store.snd); tone(); hud(); layout(); });
$('neu').addEventListener('click', () => { wake(); if (cur.mode === 'day') dinner(cur.day, cur.host); else { const l = cur.lost; teach(cur.k); cur.lost = l; } });
$('lernen').addEventListener('click', () => { learn(); stage.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); });
$('heute').addEventListener('click', () => { clean(); dinner(dayNo()); stage.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); });
new ResizeObserver(() => { if (table.length && (stage.clientWidth !== W || stage.clientHeight !== H)) { layout(); camK = ''; } }).observe(stage);
new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }).observe(stage);
addEventListener('hashchange', fromLink);
gc.addEventListener('webglcontextlost', e => e.preventDefault()); gc.addEventListener('webglcontextrestored', () => location.reload());   /* a phone may take the picture away in the background; results are stored */
document.addEventListener('visibilitychange', () => { if (!document.hidden && cur.mode === 'day' && !cur.host && !seq.length && cur.day < dayNo() && cur.day >= dayNo() - 1 && !location.hash) dinner(dayNo()); });
/* the rest of the guests are made while nobody waits for them */
function rest() { const todo = ALL.filter(id => !B[id]); if (!todo.length) { if (phase !== 'chain') { const neu = !CAM.cook; portraits(); if (neu && ticks) again(); faces(); return; } } else guestB(todo[0]); setTimeout(rest, todo.length ? 40 : 300); }
function faces() { document.querySelectorAll('#gaeste [data-g]').forEach(e => { const i = new Image(); i.alt = ''; i.width = i.height = 58; i.src = CAM[e.dataset.g]; e.replaceChildren(i); }); }
tone(); stage.classList.remove('leer');
if (!fromLink()) { if (store.intro < 4) teach(store.intro); else dinner(dayNo()); }
tick(.01); running = true; draw(); placeChairs(); stage.dataset.da = Math.round(performance.now()); requestAnimationFrame(frame); setTimeout(rest, 500);
