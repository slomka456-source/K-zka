// Kózka: siatka z pola odległości (SDF), szkielet, futro z warstw, animacje.
import * as THREE from 'three';
import { real, isReal } from './styl.js';
import { model } from './model.js';
import { wlosy } from './wlosy.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

export const time = { value: 0 };
export const quality = { shells: 22 };

/* ---------- umaszczenia ---------- */
export const COATS = {
  karmel:    { name: 'Karmelowa',   a: '#b98458', b: '#fbf1e2', c: '#74492e', type: 'points', nose: '#d99a8c' },
  mleczna:   { name: 'Mleczna',     a: '#fbf3e6', b: '#f6e3c8', c: '#efd9ba', type: 'plain',  nose: '#e8a79c' },
  latka:     { name: 'Łaciata',     a: '#fbf4ea', b: '#9c6a48', c: '#5f3d2a', type: 'patch',  nose: '#dd9c90' },
  srebrna:   { name: 'Srebrna',     a: '#a9a5a3', b: '#f4f0ea', c: '#47423f', type: 'agouti', nose: '#8d7671' },
  kakao:     { name: 'Kakaowa',     a: '#6b4430', b: '#e9c9a0', c: '#3a2419', type: 'points', nose: '#a87468' },
  pas:       { name: 'Czarno-biała', a: '#37312f', b: '#fbf5ec', c: '#241f1e', type: 'belt',  nose: '#8a6a66' },
};

const N3 = 64;
let noiseData, noiseTex;
function noise3() {
  if (noiseTex) return noiseTex;
  // rozmyty biały szum, kafelkowany: z niego powstają kosmyki
  const r = new Float32Array(N3 ** 3), o = new Float32Array(N3 ** 3);
  let s = 1234567;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < r.length; i++) r[i] = rnd();
  const id = (x, y, z) => ((x + N3) % N3) + N3 * (((y + N3) % N3) + N3 * ((z + N3) % N3));
  let mi = 9, ma = -9;
  for (let z = 0; z < N3; z++) for (let y = 0; y < N3; y++) for (let x = 0; x < N3; x++) {
    const v = r[id(x, y, z)] * 2 + r[id(x + 1, y, z)] + r[id(x - 1, y, z)] + r[id(x, y + 1, z)] * 1.2 + r[id(x, y - 1, z)] * 1.2 + r[id(x, y, z + 1)] + r[id(x, y, z - 1)];
    o[id(x, y, z)] = v; mi = Math.min(mi, v); ma = Math.max(ma, v);
  }
  noiseData = new Uint8Array(o.length);
  for (let i = 0; i < o.length; i++) noiseData[i] = clamp(((o[i] - mi) / (ma - mi) - .5) * 1.7 + .5) * 255;
  noiseTex = new THREE.Data3DTexture(noiseData, N3, N3, N3);
  noiseTex.format = THREE.RedFormat;
  noiseTex.wrapS = noiseTex.wrapT = noiseTex.wrapR = THREE.RepeatWrapping;
  noiseTex.minFilter = THREE.LinearMipmapLinearFilter; noiseTex.magFilter = THREE.LinearFilter;
  noiseTex.generateMipmaps = true; noiseTex.needsUpdate = true;
  return noiseTex;
}
function vnoise(x, y, z) {
  noise3();
  const f = Math.floor, X = f(x), Y = f(y), Z = f(z), u = x - X, v = y - Y, w = z - Z;
  const g = (a, b, c) => noiseData[((X + a) & 63) + 64 * (((Y + b) & 63) + 64 * ((Z + c) & 63))] / 255;
  const s = t => t * t * (3 - 2 * t), U = s(u), W = s(v), Q = s(w);
  return lerp(lerp(lerp(g(0, 0, 0), g(1, 0, 0), U), lerp(g(0, 1, 0), g(1, 1, 0), U), W), lerp(lerp(g(0, 0, 1), g(1, 0, 1), U), lerp(g(0, 1, 1), g(1, 1, 1), U), W), Q);
}

/* ---------- proporcje ---------- */
const B = { root: 0, body: 1, neck: 2, head: 3, jaw: 4, earL: 5, earR: 6, tail: 7, FL: 8, FL2: 9, FR: 10, FR2: 11, BL: 12, BL2: 13, BR: 14, BR2: 15 };
// realistyczna sylwetka: smukłe nogi, szyja, wydłużony pyszczek; jedna bryła wzorcowa rozciągana dla dużych i małych
function dimsReal(kid) {
  const K = kid ? { X: 1.03, Y: .412, L: .86, Zf: .95, Zr: .88, H: 1.27, cy: .59, cz: .235 } : { X: 1.3, Y: .5, L: 1.03, Zf: 1.3, Zr: 1.32, H: 1.2, cy: .735, cz: .33 };
  const T = K.T = (x, y, z) => V(x * K.X, (y - .47) * K.X + K.Y, z * (z > 0 ? K.Zf : K.Zr)), G = K.G = (x, y, z) => V(x * (kid ? 1 : 1.18), y * K.L, z * (z > 0 ? K.Zf : K.Zr)), M = K.M = (x, y, z) => V(x * K.H, (y - .7) * K.H + K.cy, (z - .3) * K.H + K.cz);
  const hs = K.H * .57, h = M(0, .795, .335), tip = M(0, .7455, .492), d = { real: 1, K, hs, r: .13 * K.X, len: .14 * K.Zf, neck: .2, lr: .021 * (kid ? 1 : 1.3), y: K.Y, h, nb: T(0, .53, .185), R: .148 * hs, lx: G(.0645, 0, 0).x, fz: G(0, 0, .15).z, bz: G(0, 0, -.185).z };
  d.leg = G(0, .225, 0).y / .54; d.dk = kid ? .9 : 1.03; d.mz = V(0, tip.y - .03 * hs, tip.z - .05 * hs); d.nk = [.096 * K.X / d.r, .07 * K.H / hs]; return d;
}
function sdfReal(d) {
  const P = [], { T, G, M, X, H } = d.K, g = X * (d.K.L > 1 ? 1 : .98), k2 = d.K.Zf;
  const ell = (c, r, bone, k) => P.push({ bone, k, f: (x, y, z) => { const a = (x - c.x) / r.x, b = (y - c.y) / r.y, e = (z - c.z) / r.z, q = Math.hypot(a, b, e), n = Math.hypot(a / r.x, b / r.y, e / r.z); return n < 1e-6 ? -Math.min(r.x, r.y, r.z) : q * (q - 1) / n; } });
  const cap = (a, b, r1, r2, bone, k) => { const D = b.clone().sub(a), L = D.lengthSq(); P.push({ bone, k, f: (x, y, z) => { const px = x - a.x, py = y - a.y, pz = z - a.z, t = clamp((px * D.x + py * D.y + pz * D.z) / L); return Math.hypot(px - D.x * t, py - D.y * t, pz - D.z * t) - lerp(r1, r2, t); } }); };
  const R = (x, y, z) => V(x * X, y * X, z * k2), h = (x, y, z) => V(x * H, y * H, z * H);
  ell(T(0, .47, 0), R(.122, .132, .2), B.body, .05); ell(T(0, .478, .14), R(.105, .135, .11), B.body, .07); ell(T(0, .487, -.165), R(.112, .122, .115), B.body, .07);
  cap(T(0, .53, .17), M(0, .725, .3), .098 * X, .066 * H, B.neck, .09);
  ell(M(0, .799, .335), h(.083, .081, .086), B.head, .05); ell(M(0, .824, .361), h(.061, .048, .052), B.head, .05);
  cap(M(0, .768, .38), M(0, .747, .455), .057 * H, .042 * H, B.head, .055); cap(M(0, .744, .36), M(0, .724, .441), .046 * H, .029 * H, B.jaw, .045);
  for (const s of [1, -1]) {
    ell(M(s * .039, .757, .374), h(.045, .045, .052), B.head, .055); ell(M(s * .02, .7415, .47), h(.022, .02, .019), B.head, .025); ell(M(s * .056, .79, .385), h(.031, .033, .031), B.head, .05);
    let u = s > 0 ? B.FL : B.FR, l = u + 1;
    ell(T(s * .07, .43, .135), R(.044, .095, .058), u, .05); cap(T(s * .07, .385, .14), G(s * .064, .22, .148), .037 * g, .0215 * g, u, .04); cap(G(s * .064, .22, .149), G(s * .063, .075, .146), .0205 * g, .0165 * g, l, .025); ell(G(s * .063, .07, .147), V(.018 * g, .022, .02 * g), l, .03); cap(G(s * .063, .068, .148), G(s * .063, .035, .16), .0185 * g, .0195 * g, l, .02);
    u = s > 0 ? B.BL : B.BR; l = u + 1;
    ell(T(s * .07, .435, -.17), R(.052, .1, .078), u, .05); cap(T(s * .074, .38, -.155), G(s * .066, .24, -.212), .046 * g, .024 * g, u, .04); cap(G(s * .066, .235, -.216), G(s * .064, .075, -.196), .0215 * g, .0165 * g, l, .025); ell(G(s * .064, .07, -.194), V(.018 * g, .022, .02 * g), l, .03); cap(G(s * .064, .068, -.193), G(s * .064, .035, -.18), .0185 * g, .0195 * g, l, .02);
  }
  return P;
}
function dims(kid) {
  const d = kid
    ? { leg: .31, r: .16, len: .12, hs: 1.14, neck: .17, lr: .043 }
    : { leg: .31, r: .205, len: .19, hs: 1, neck: .22, lr: .05 };
  if (isReal()) return dimsReal(kid);
  d.nk = [.66, .088]; // grubość szyi u nasady i pod głową
  d.y = d.leg + d.r * .82;
  d.nb = V(0, d.y + d.r * .38, d.len + d.r * .32);          // nasada szyi
  d.h = V(0, d.nb.y + d.neck + .06, d.nb.z + d.neck * .48);  // środek głowy
  d.R = .148 * d.hs;
  d.lx = d.r * .53; d.fz = d.len * .92; d.bz = -d.len * 1.12;
  d.mz = V(0, d.h.y - .068 * d.hs, d.h.z + (kid ? .142 : .158) * d.hs + (d.real ? .022 : 0));     // koniec pyszczka
  return d;
}

/* ---------- SDF -> siatka (surface nets) ---------- */
function sdfParts(d, kid) {
  if (d.real) { const P = d.K.P ||= sdfReal(d); return { P, f: (x, y, z) => { let v = 9; for (const p of P) { const b = p.f(x, y, z), q = Math.max(p.k - Math.abs(v - b), 0) / p.k; v = Math.min(v, b) - q * q * p.k * .25; } return v; } }; }
  const P = [];
  const ell = (c, r, bone, k = .06) => P.push({ bone, k, f: (x, y, z) => {
    const a = (x - c.x) / r.x, b = (y - c.y) / r.y, e = (z - c.z) / r.z, q = Math.hypot(a, b, e);
    const g = Math.hypot(a / r.x, b / r.y, e / r.z); return g < 1e-6 ? -Math.min(r.x, r.y, r.z) : q * (q - 1) / g;
  } });
  const cap = (a, b, r1, r2, bone, k = .05) => {
    const D = b.clone().sub(a), L = D.lengthSq();
    P.push({ bone, k, f: (x, y, z) => {
      const px = x - a.x, py = y - a.y, pz = z - a.z, t = clamp((px * D.x + py * D.y + pz * D.z) / L);
      return Math.hypot(px - D.x * t, py - D.y * t, pz - D.z * t) - lerp(r1, r2, t);
    } });
  };
  const { r, y, len, h, hs, mz, nb, nk } = d;
  ell(V(0, y, 0), V(r * 1.06, r * 1.0, r * 1.25), B.body);
  ell(V(0, y + .012, len * .85), V(r * .9, r * .95, r * .95), B.body);
  ell(V(0, y + .02, -len * .95), V(r * .94, r * .94, r * .92), B.body);
  cap(V(0, nb.y - .05, nb.z - .05), V(0, h.y - .05, h.z - .035), r * nk[0], nk[1] * hs, B.neck, .08);
  // głowa
  ell(V(0, h.y + .012, h.z - .005), V(.146 * hs, .14 * hs, .142 * hs), B.head, .05);
    ell(V(0, h.y - .042 * hs, h.z + .055 * hs), V(.128 * hs, .088 * hs, .092 * hs), B.head, .07);
    cap(V(0, h.y - .02 * hs, h.z + .06 * hs), V(0, mz.y + .012 * hs, mz.z - .012), .078 * hs, .061 * hs, B.head, .07);
    cap(V(0, h.y - .085 * hs, h.z + .05 * hs), V(0, mz.y - .022 * hs, mz.z - .035), .05 * hs, .036 * hs, B.jaw, .025);
  // nogi
  for (const [s, u, l] of [[1, B.FL, B.FL2], [-1, B.FR, B.FR2]]) {
    const x = s * d.lx, z = d.fz, kn = d.leg * .52;
    cap(V(x * 1.03, d.y - r * .1, z), V(x, kn, z + .006), d.lr * 1.75, d.lr * 1.08, u, .045);
    cap(V(x, kn, z + .006), V(x, .045, z), d.lr * 1.08, d.lr * .86, l, .02);
  }
  for (const [s, u, l] of [[1, B.BL, B.BL2], [-1, B.BR, B.BR2]]) {
    const x = s * d.lx * 1.04, z = d.bz, kn = d.leg * .55;
    ell(V(x * 1.12, d.y - r * .28, z + .02), V(r * .46, r * .74, r * .62), u, .05);
    cap(V(x * 1.05, d.y - r * .5, z), V(x, kn, z - .028), d.lr * 1.5, d.lr * 1.05, u, .04);
    cap(V(x, kn, z - .028), V(x, .045, z - .006), d.lr * 1.05, d.lr * .86, l, .02);
  }
  const smin = (a, b, k) => { const q = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - q * q * k * .25; };
  const f = (x, yy, z) => { let v = 9; for (const p of P) v = smin(v, p.f(x, yy, z), p.k); return v; };
  return { P, f };
}

export function surfaceNets(f, lo, hi, s) {
  const nx = Math.ceil((hi.x - lo.x) / s), ny = Math.ceil((hi.y - lo.y) / s), nz = Math.ceil((hi.z - lo.z) / s);
  const G = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) G[id(i, j, k)] = f(lo.x + i * s, lo.y + j * s, lo.z + k * s);
  const vi = new Int32Array(G.length).fill(-1), pos = [], idx = [];
  const e = .004;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0, c = 0, X = 0, Y = 0, Z = 0;
    const v = []; for (let q = 0; q < 8; q++) { v[q] = G[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) m++; }
    if (!m || m === 8) continue;
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) if (!(q & b) && (v[q] < 0) !== (v[q | b] < 0)) {
      const t = v[q] / (v[q] - v[q | b]);
      X += (q & 1) + (b === 1 ? t : 0); Y += (q >> 1 & 1) + (b === 2 ? t : 0); Z += (q >> 2) + (b === 4 ? t : 0); c++;
    }
    let x = lo.x + (i + X / c) * s, y = lo.y + (j + Y / c) * s, z = lo.z + (k + Z / c) * s;
    const g = V(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(), D = f(x, y, z);
    x -= g.x * D; y -= g.y * D; z -= g.z * D;
    vi[id(i, j, k)] = pos.length / 3; pos.push(x, y, z);
  }
  const quad = (a, b, c, d, fl) => { if (fl) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = G[id(i, j, k)] < 0;
    if (a !== G[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], a);
    if (a !== G[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], a);
    if (a !== G[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], a);
  }
  return { pos, idx };
}

const cache = {};
function buildGeo(kid) {
  const key = (kid ? 'kid' : 'adult') + real.value; if (cache[key]) return cache[key];
  const d = dims(kid), { P, f } = sdfParts(d, kid), e = .004;
  const w = d.r + (d.real ? .05 : .09);
const M0 = d.real ? model(kid ? 'kid' : 'adult') : null, { pos, idx } = M0 || surfaceNets(f, V(-w, -.03, -d.len - d.r - .08), V(w, d.h.y + .22, d.mz.z + .12), kid ? .0185 : .0205);
  const n = pos.length / 3, nor = [], fur = [], flow = [], aq = [], si = [], sw = [], part = [];
  const eyeC = [1, -1].map(s => eyePos(d, s)); let mn = null; if (M0) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); mn = q.attributes.normal; }
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    const g = V(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize();
    if (mn) g.fromBufferAttribute(mn, i); nor.push(g.x, g.y, g.z);
    const W = new Map(); for (const p of P) { const q = Math.exp(-Math.max(p.f(x, y, z), 0) * (p.bone === B.jaw ? 90 : d.real ? 55 : 42)); W.set(p.bone, Math.max(W.get(p.bone) || 0, q)); }
    const top = [...W].sort((a, b) => b[1] - a[1]).slice(0, 4); while (top.length < 4) top.push([0, 0]);
    const S = top.reduce((a, b) => a + b[1] ** 2, 0); for (const [b, v] of top) { si.push(b); sw.push(v * v / S); }
    // długość futra
    const head = sstep(d.h.y - .16, d.h.y - .06, y) * sstep(d.h.z - .12, d.h.z - .02, z);
    const face = sstep(d.h.z + .0, d.h.z + .1, z) * head;
    if (d.real) { // kierunek czesania: tułów do tyłu i w dół, nogi i szyja w dół, pyszczek od nosa ku górze
      const leg = sstep(d.y - d.r * .2, d.y - d.r * .9, y), nek = sstep(d.nb.y - .02, d.nb.y + .06, y) * sstep(d.len * .5, d.len + d.r * .4, z) * (1 - head);
      const F = V(0, -.5, -.8).lerp(V(0, -1, -.1), Math.max(leg, nek)).lerp(V(x * 4, y > d.mz.y ? .5 : -.6, -.8), head), tf = sstep(.045, 0, Math.abs(x)) * sstep(d.h.y + .07, d.h.y + .13, y) * head; F.lerp(V(x * 5, 0, .9), tf); { const u = F.clone().normalize(), C = V(0, d.y, 0).lerp(V(0, d.h.y, d.h.z + .05), head), k = u.dot(V(x, y, z).sub(C)) * .82; aq.push(x - u.x * k, y - u.y * k, z - u.z * k); }
      F.addScaledVector(g, -F.dot(g)).normalize(); flow.push(F.x, F.y, F.z);
    } else { flow.push(0, 0, 0); aq.push(x, y, z); }
    let L;
    if (d.real) { // krótka, gładka sierść; dłuższa na piersi, brzuchu i na czubku głowy
      const q = d.hs / .72, leg = sstep(d.y - d.r * .55, d.y - d.r * 1.25, y), nek = sstep(d.nb.y - .02, d.nb.y + .06, y) * (1 - head);
      L = .022 + .012 * sstep(d.len * .6, d.len + d.r * .5, z) * (1 - head) * (1 - nek) + .009 * sstep(d.y - d.r * .3, d.y - d.r * .9, y) * (1 - leg); L = lerp(L, .0065, leg); L = lerp(L, .012 - .0065 * sstep(d.h.z + .03, d.h.z + .13 * q, z), head);
      L += .034 * sstep(.035 * q, 0, Math.abs(x)) * sstep(d.h.y + .055 * q, d.h.y + .095 * q, y) * head + .006 * sstep(d.mz.y + .01, d.mz.y - .03, y) * head * sstep(d.h.z + .05, d.h.z + .1, z); L *= sstep(.035, .05, y);
      for (const c of eyeC) L *= sstep(OKO * .95 * d.hs, OKO * 1.25 * d.hs, Math.hypot(x - c.x, y - c.y, z - c.z)); L *= sstep(.014 * q, .03 * q, Math.hypot(x * .8, (y - d.mz.y - .02) * 1.1, z - d.mz.z - .035));
    } else {
    L = kid ? .021 : .024;
    L += .01 * sstep(d.y + .02, d.y - d.r, y) * sstep(d.leg * .6, d.leg * .9, y);           // brzuch
    L += .01 * sstep(d.len, d.len + d.r, z) * (1 - head);                                  // pierś
    L = lerp(L, .019, head); L = lerp(L, .0075, face);
    if (head > .5) L += (d.real ? .032 : .016) * sstep(d.real ? .042 : .05, 0, Math.abs(x)) * sstep(d.h.y + .08, d.h.y + .14, y);   // grzywka
    L = lerp(.012, L, sstep(d.leg * .3, d.leg * .95, y));
    L *= sstep(.045, .07, y);
    for (const c of eyeC) L *= sstep(d.real ? .03 : .034, d.real ? .05 : .07, Math.hypot(x - c.x, y - c.y, z - c.z));
    L *= sstep(d.real ? .016 : .03, d.real ? .045 : .075, Math.hypot(x * (d.real ? .62 : .8), y - d.mz.y - (d.real ? .01 : .018), z - d.mz.z - (d.real ? .03 : .05)));
    }
    fur.push(L); part.push(head > .4 ? 1 : 0);
  }
  // elementy doklejane: kształt z kuli
  const add = (nu, nv, map, bone, furF, tag) => {
    const base = pos.length / 3, sp = new THREE.SphereGeometry(1, nu, nv), q = sp.attributes.position;
    const T = V(), A = V(), C = V();
    for (let i = 0; i < q.count; i++) {
      T.fromBufferAttribute(q, i); const u = T.clone(); const pnt = map(u.clone());
      const t1 = Math.abs(u.y) < .9 ? V(0, 1, 0).cross(u).normalize() : V(1, 0, 0).cross(u).normalize(), t2 = u.clone().cross(t1);
      A.copy(map(u.clone().addScaledVector(t1, .02).normalize())).sub(pnt); C.copy(map(u.clone().addScaledVector(t2, .02).normalize())).sub(pnt);
      const N = A.cross(C).normalize();
      if (N.lengthSq() < .5) N.copy(u);
      pos.push(pnt.x, pnt.y, pnt.z); nor.push(N.x, N.y, N.z); fur.push(furF(u)); { const F = map.fl ? map.fl.clone().addScaledVector(N, -map.fl.dot(N)) : V(); flow.push(F.x, F.y, F.z); const k = F.dot(pnt) * .82; aq.push(pnt.x - F.x * k, pnt.y - F.y * k, pnt.z - F.z * k); } si.push(bone, 0, 0, 0); sw.push(1, 0, 0, 0); part.push(tag);
    }
    for (const i of sp.index.array) idx.push(base + i);
    for (let i = 0; i < 1; i++);
    if (map.flip) { for (let i = idx.length - sp.index.count; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } for (let i = base * 3; i < nor.length; i++) nor[i] *= -1; }
  };
  for (const s of [1, -1]) {
    const o = earPos(d, s), L = (d.real ? .118 : .105) * d.hs;
    const m = d.real ? u => { const H = d.K.H, t = (u.x + 1) / 2, wd = .043 * Math.sqrt(Math.max(.02, Math.sin(Math.PI * (t * .84 + .14)))) * (1.05 - .3 * t), O = d.K.M(s * .06, .826, .312); return O.add(V(s * t * .152 * H, (-t * .045 - t * t * .03 + u.y * wd) * H, (.012 * Math.sin(t * 3) - t * .012 + u.y * u.y * .02 * (1 - t) + u.z * .0055) * H)); } : u => { // liść ucha: w bok i lekko w dół
      const t = (u.x + 1) / 2, wd = .047 * d.hs * (1.05 - .35 * t) * (.55 + .45 * Math.sqrt(t * 1.1));
      return V(o.x + s * (t * 2 * L * .97), o.y - t * t * (d.real ? .085 : .062) + u.y * wd, o.z - .012 * t + u.z * .013 + (u.y * u.y) * .026 - .01);
    };
    m.flip = s < 0; if (d.real) m.fl = V(s * .95, -.3, 0);
    add(18, 14, m, s > 0 ? B.earL : B.earR, u => d.real ? u.z > .1 ? .003 + .013 * sstep(.35, .8, Math.abs(u.y)) : .011 : u.z > .1 ? 0 : .007, s > 0 ? 2 : 3);
  }
  if (d.real) { const m = u => { const t = (u.y + 1) / 2, O = d.K.T(0, .555, -.262), k = d.K.X; return O.add(V(u.x * .021 * k * (1.2 - t * .55), t * .085 * k, (-t * .05 + u.z * .02) * k)); }; m.fl = V(0, .8, -.6); add(14, 12, m, B.tail, () => .034, 4); }
  else { const o = tailPos(d); add(12, 10, u => { const t = (u.y + 1) / 2; return V(u.x * .034 * (1.15 - t * .6), o.y + t * .115, o.z - .012 - t * .055 + u.z * .024); }, B.tail, () => .03, 4); }
  for (const [s, z, b] of [[1, d.fz, B.FL2], [-1, d.fz, B.FR2], [1, d.bz - .006, B.BL2], [-1, d.bz - .006, B.BR2]])
    for (const t of [1, -1]) if (d.real) { const k = kid ? 1 : 1.25; add(12, 10, u => { const c = 1 - .2 * Math.max(0, u.y); return V(s * d.lx + (t * .0125 + u.x * .0125 * c) * k, (.021 + Math.max(-.021, u.y * (u.y < 0 ? .034 : .021))) * k, z + (.016 + (u.z * .025 - (u.z > 0 ? .004 * u.y : 0)) * c) * k); }, b, () => 0, 5); } else add(10, 8, u => V(s * d.lx * (z < 0 ? 1.04 : 1) + t * .021 + u.x * .026, .033 + u.y * (u.y < 0 ? .033 : .04), z + .012 + u.z * (.047 + (u.y < 0 ? .008 : 0))), b, () => 0, 5);
  if (!kid) add(10, 10, u => { const t = (1 - u.y) / 2; return V(u.x * .02 * (1.2 - t), d.mz.y - (d.real ? .022 : .055) - t * .065, d.mz.z - (d.real ? .05 : .062) + u.z * .018 * (1.2 - t) + t * .012); }, B.jaw, () => .026, 1);
  const g = { d, ao: M0?.ao, n: pos.length / 3, pos: new Float32Array(pos), nor: new Float32Array(nor), fur: new Float32Array(fur), flow: new Float32Array(flow), aq: new Float32Array(aq), si: new Uint16Array(si), sw: new Float32Array(sw), idx: new Uint32Array(idx), part };
  return cache[key] = g;
}
// punkt na powierzchni głowy w kierunku oka
const OKO = .0445; // promień oka względem głowy
const eyePos = (d, s) => { const o = V(0, d.h.y, d.h.z + (d.real ? .03 * d.hs : .012)), v = (d.real ? V(s * .68, -.075, .73) : V(s * .62, -.02, .78)).normalize(); if (!d.eyeR) { const f = sdfParts(d).f; let t = d.R * 1.8; for (let i = 0; i < 60; i++) { const q = o.clone().addScaledVector(v, t), D = f(q.x, q.y, q.z); if (D < .0004) break; t -= D * .7; } d.eyeR = t; } return v.multiplyScalar(d.eyeR - (d.real ? .0265 : .012) * d.hs).add(o); };
const earPos = (d, s) => d.real ? d.K.M(s * .06, .826, .312) : V(s * .112 * d.hs, d.h.y + .052 * d.hs, d.h.z - .045 * d.hs);
const tailPos = d => d.real ? d.K.T(0, .555, -.262) : V(0, d.y + d.r * .55, -d.len - d.r * .68);

const DARK_ = new THREE.Color('#2a1710'), WHITE_ = new THREE.Color('#fbeee6'); const ROZ_ = new THREE.Color('#ea8f80'), PIASEK_ = new THREE.Color('#f0c8a0');
/* ---------- kolory sierści ---------- */
function paint(g, coat, seed) {
  const { d, pos, n, part, nor } = g, col = new Float32Array(n * 3);
  const A = new THREE.Color(coat.a), Bc = new THREE.Color(coat.b), C = new THREE.Color(coat.c), hoof = new THREE.Color('#57463c'), pink = new THREE.Color('#e9b3a2'), nose = new THREE.Color(coat.nose), c = new THREE.Color();
  if (isReal()) { for (const q of [A, Bc, C]) { const h = q.getHSL({}); if (h.s > .12 && h.l > .16 && h.l < .8) q.lerp(PIASEK_, .24); } pink.set('#eda296'); } // spokojniejsze, piaskowe odcienie
  const o = seed * 7.31;
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], p = part[i], ax = Math.abs(x), mzd = d.real ? .045 : 0;
    const nz = vnoise(x * 9 + o, y * 9, z * 9 + o) - .5, big = vnoise(x * 4.2 + o, y * 4.2 + 3, z * 4.2 + o);
    const head = p === 1, hy = y - d.h.y, hz = z - d.h.z;
    const blaze = head ? sstep(.042 + nz * .02, .02 + nz * .02, ax * (d.real ? 1.75 : 1) - Math.max(0, .03 - hy * .25) * .5) * sstep(-.02, .05, hz) : 0;
    const muz = head ? sstep(.105 + mzd, .135 + mzd, hz + nz * .03) : 0;
    const belly = sstep(d.y - d.r * .45, d.y - d.r * .75, y + nz * .08) * sstep(d.leg * .55, d.leg * .8, y);
    const sock = sstep(d.leg * .5, d.leg * .38, y + nz * .05);
    c.copy(A);
    if (coat.type === 'points') { c.lerp(Bc, Math.max(belly, muz, blaze) * .95); if (!head) c.lerp(C, sstep(.05, .015, ax + nz * .05) * sstep(d.y + .1, d.y + .16, y) * .55); c.lerp(Bc, sock * .95); if (p === 4) c.lerp(Bc, .35); }
    if (coat.type === 'plain') { c.lerp(Bc, clamp(belly + sstep(.5, .75, big) * .6)); c.lerp(C, sock * .5); }
    if (coat.type === 'patch') { const m = d.real ? sstep(.41, .44, big + nz * .05) * sstep(d.leg * .5, d.leg * .72, y + nz * .06) : sstep(.5, .54, big + nz * .05); c.lerp(big > .7 ? C : Bc, m * (head ? 0 : 1)); if (head && d.real) c.lerp(Bc, (1 - blaze) * (1 - muz)); else if (head) c.lerp(Bc, (1 - blaze) * (1 - muz) * (x * (seed % 2 ? 1 : -1) > -.03 ? 1 : big > .5 ? 1 : 0)); if (p === 2 || p === 3) c.copy(Bc); }
    if (coat.type === 'agouti') { c.lerp(Bc, (vnoise(x * 40, y * 40, z * 40) - .3) * .35); c.lerp(C, Math.max(sock, sstep(.05, .01, ax + nz * .06) * sstep(d.y + .08, d.y + .15, y) * (head ? 0 : 1)) * .9); c.lerp(Bc, Math.max(muz, blaze * .8, p === 2 || p === 3 ? .5 : 0)); }
    if (coat.type === 'belt') { if (!head && p === 0) c.lerp(Bc, sstep(.1, .075, Math.abs(z + .0) + nz * .07)); c.lerp(Bc, Math.max(blaze, muz, sock)); if (p === 4) c.copy(Bc); }
    if ((p === 2 || p === 3) && nor[i * 3 + 2] > .35) c.lerp(pink, d.real ? .85 : .72);
    if (head) c.lerp(nose, sstep(d.real ? .028 : .0285, d.real ? .021 : .019, Math.hypot(x * (y > d.mz.y + .03 ? .8 : 1.05), (y - d.mz.y - (d.real ? .027 : .032)) * (d.real ? 1.5 : 1.35))) * sstep(d.mz.z + .01, d.mz.z + .03, z) * .85);
    if (d.real && coat.type === 'patch' && !head && p === 0) c.lerp(Bc, sstep(.13, .1, Math.hypot(x * 1.1, y - lerp(d.y, d.nb.y, .45), (z - d.len - d.r * .7) * .8) + nz * .05) * .95);
    if (d.real && head) c.lerp(coat.type === 'patch' ? Bc : A, sstep(.08, .112, hy / d.hs + nz * .05) * sstep(.05, .025, ax) * .7); // grzywka
    if (d.real) { c.multiplyScalar(.84 + .14 * nz); if (p === 2 || p === 3) { const E = d.K.M((p === 2 ? 1 : -1) * .06, .826, .312), t = clamp((ax - Math.abs(E.x)) / (.152 * d.K.H)), v = Math.abs(y - E.y + (t * .045 + t * t * .03) * d.K.H) / (.043 * d.K.H), F = nor[i * 3 + 2] > .35; if (F) c.lerp(WHITE_, clamp(sstep(.42, .72, v) + sstep(.8, .95, t)) * .92); } }
    if (d.real && head) { const E = eyePos(d, x < 0 ? -1 : 1), D = Math.hypot(x - E.x, y - E.y, z - E.z) / d.hs;  c.lerp(ROZ_, Math.exp(-(((ax / d.hs - .072) / .026) ** 2 + ((hy / d.hs + .062) / .022) ** 2)) * sstep(0, .05, hz) * .2 * Math.min(1, c.g * 3)); }
    if (p === 5) { c.copy(hoof); if (d.real) c.multiplyScalar(.5); }
    // miękkie cieniowanie od spodu
    const ao = g.ao && p < 2 && i < g.ao.length ? lerp(.5, 1.04, g.ao[i]) : lerp(.72, 1, sstep(-.9, .1, nor[i * 3 + 1])); c.multiplyScalar(p === 0 || g.ao ? ao : lerp(1, ao, .6));
    col.set([c.r, c.g, c.b], i * 3);
  }
  return col;
}

/* ---------- futro ---------- */
export const rim = { value: 1 }, jeden = { value: 1 };
const BRUD = `float mud=smoothstep(1.02-uDirt*.75,1.12-uDirt*.6,cl*.75+.55-vRest.y*.55);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.115,.06)*(.7+.5*st),mud*.88*step(.01,uDirt));`, SWIATLO = `
      float rr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.6);
      if(uReal>.5){
        outgoingLight+=diffuseColor.rgb*rr*uRim*.3;
        #if NUM_DIR_LIGHTS > 0
          vec3 vv=normalize(vViewPosition), ll=directionalLights[0].direction; float sun=dot(reflectedLight.directDiffuse,vec3(.33))/max(.02,dot(diffuseColor.rgb,vec3(.33)));
          if(dot(vTan,vTan)>.05){ vec3 tt=normalize(vTan), hh=normalize(ll+vv); float th=dot(tt,hh), sn=sqrt(max(0.,1.-th*th)); outgoingLight+=(diffuseColor.rgb*.7+.05)*(pow(sn,48.)*.42+pow(sn,10.)*.1)*min(sun,1.2)*vSh; }
          outgoingLight+=directionalLights[0].color*diffuseColor.rgb*pow(max(0.,dot(-ll,vv)*.5+.5),3.)*rr*.55;
        #endif
      } else outgoingLight+=(diffuseColor.rgb*.75+.05)*rr*uRim*.62;
      if(!(outgoingLight.r+outgoingLight.g+outgoingLight.b<1e4)) outgoingLight=diffuseColor.rgb*.5;
      #include <opaque_fragment>`;
export function furMaterial(u) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, { uTime: time, uRim: rim, uFk: u.uFk || jeden, uReal: real, uNoise: { value: noise3() } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float aShell; attribute float aFur; attribute vec3 aFlow; attribute vec3 aQ; uniform float uFk; uniform float uTime; uniform float uReal; varying vec3 vQ; varying vec3 vTan; varying vec3 vRest; varying float vSh; varying float vFur;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vRest=position; vSh=aShell; vFur=aFur;
      float w=sin(uTime*1.7+position.z*7.+position.x*5.)*.12;
      vQ=dot(aFlow,aFlow)>.05?aQ:position; vTan=vec3(0.);
      if(uReal>.5&&aFur>.003){ vec3 F=dot(aFlow,aFlow)>.05?aFlow:vec3(0.,-.55,-.5); float q=aShell*aShell;
        transformed+=(normal*aFur*aShell*(.72-.24*aShell)+F*aFur*(aShell*.3+.5*q)+vec3(w*.35,-.1,0.)*aFur*q)*uFk;
        #ifdef USE_SKINNING
          F=(bindMatrixInverse*skinMatrix*bindMatrix*vec4(F,0.)).xyz;
        #endif
        vTan=normalMatrix*F;
      } else transformed+=normal*aFur*aShell+(vec3(w,-.3,-.36)*aFur*aShell*aShell);
      if(aShell>0.&&aFur<.003) transformed=position-normal*.006;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler3D; uniform sampler3D uNoise; uniform float uDirt; uniform float uRim; uniform float uReal; varying vec3 vQ; varying vec3 vTan; varying vec3 vRest; varying float vSh; varying float vFur;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float st,cl;
      if(uReal>.5){ // cienkie włosy ułożone wzdłuż kierunku czesania
        vec3 q=vQ; cl=texture(uNoise,q*2.3+.3).r; float s2=texture(uNoise,q*11.+.6).r; st=texture(uNoise,q*27.).r; float hv=st*.62+s2*.34+cl*.08, lg=smoothstep(.003,.018,vFur);
        if(vSh>0.&&hv<.2+vSh*.5) discard;
        diffuseColor.rgb*=mix(1.,mix(.62,1.08,pow(clamp(vSh,0.,1.),.8)),lg)*(.7+.34*st+.28*s2)*(.93+.14*cl);
      } else {
      st=texture(uNoise,vRest*vec3(5.6,4.1,4.8)).r;
      cl=texture(uNoise,vRest*.34+.3).r;
      if(vSh>0.){ if(st*.9+cl*.14 < .14+vSh*.62) discard; }
      float depth=mix(1.,mix(.8,1.06,vSh),smoothstep(.003,.02,vFur));
      diffuseColor.rgb*=depth*(.95+.1*st)*(.95+.1*cl);
      }
      if(uReal>.5) cl=texture(uNoise,vRest*.34+.3).r;
${BRUD}`)
      .replace('#include <opaque_fragment>', `${SWIATLO}`);
  };
  return m;
}

let et2, eyeMat, envT;
export const realEye = () => { // szklane, ciemne oko z miękkim, ciepłym blaskiem od dołu
  if (eyeMat) return eyeMat; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#140c09'; x.fillRect(0, 0, 256, 256); const g = x.createRadialGradient(128, 214, 6, 128, 190, 120); g.addColorStop(0, '#38241a'); g.addColorStop(.5, '#241610'); g.addColorStop(1, 'rgba(20,12,9,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const p = x.createRadialGradient(128, 116, 30, 128, 116, 84); p.addColorStop(0, '#0b0604'); p.addColorStop(1, 'rgba(11,6,4,0)'); x.fillStyle = p; x.fillRect(0, 0, 256, 256);
  et2 = new THREE.CanvasTexture(c); et2.colorSpace = THREE.SRGBColorSpace;
  const q = document.createElement('canvas'); q.width = 256; q.height = 128; const y = q.getContext('2d'), s = y.createLinearGradient(0, 0, 0, 128); s.addColorStop(0, '#5f7f9c'); s.addColorStop(.38, '#c9d3d8'); s.addColorStop(.47, '#cfc3a4'); s.addColorStop(.62, '#4a3d22'); s.addColorStop(1, '#1c150c'); y.fillStyle = s; y.fillRect(0, 0, 256, 128);
  envT = new THREE.CanvasTexture(q); envT.mapping = THREE.EquirectangularReflectionMapping; envT.colorSpace = THREE.SRGBColorSpace;
  return eyeMat = new THREE.MeshPhongMaterial({ map: et2, emissive: '#fff', emissiveMap: et2, emissiveIntensity: .25, shininess: 260, specular: '#000', envMap: envT, combine: THREE.AddOperation, reflectivity: .03 });
};
export function eyeTexture() { // łagodne, ciemne oko z ciepłym światłem od dołu
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#1d110c'; x.fillRect(0, 0, 128, 128);
  const g = x.createRadialGradient(64, 100, 2, 64, 92, 50); g.addColorStop(0, '#7a4a2e'); g.addColorStop(.5, '#4a2a1a'); g.addColorStop(1, 'rgba(29,17,12,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const white = new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false });
const hornMat = new THREE.MeshStandardMaterial({ color: '#c9b291', roughness: .6 });

export class Goat {
  constructor(o) { // {kid, coat, seed, dirt}
    this.root = new THREE.Group(); this.dirt = { value: 0 }; this.build(o);
    this.pose = { neck: 0, neckY: 0, headX: 0, headY: 0, headZ: 0, jaw: 0, y: 0, pitch: 0, roll: 0, lie: 0, lid: 0, happy: 0 };
    this.t = { ...this.pose }; this.ph = Math.random() * 6; this.speed = 0; this.air = 0; this.blink = 2; this.flick = 1; this.ear = [0, 0]; this.wag = 0; this.bleatT = 0; this.chew = 0; this.look = null; this.act = {}; this.still();
  }
  build({ kid, coat, seed = 1, horns = true }) {
    if (this.mesh) { this.root.remove(this.inner); this.mesh.geometry.dispose(); this.wl?.geometry.dispose(); this.wl?.material.dispose(); }
    const g = buildGeo(kid), d = this.d = g.d; this.kid = kid;
    const mk = () => { const b = new THREE.Bone(); return b; }, bones = Array.from({ length: 16 }, mk);
    const W = []; // pozycje spoczynkowe w świecie kozy
    W[B.root] = V(0, 0, 0); W[B.body] = V(0, d.y, 0); W[B.neck] = d.nb.clone(); W[B.head] = V(0, d.h.y - .045, d.h.z - .035); W[B.jaw] = V(0, d.h.y - .065, d.h.z + .03);
    W[B.earL] = earPos(d, 1); W[B.earR] = earPos(d, -1); W[B.tail] = tailPos(d);
    for (const [s, u, z, k, kz] of [[1, B.FL, d.fz, .52, .006], [-1, B.FR, d.fz, .52, .006], [1, B.BL, d.bz, .55, -.028], [-1, B.BR, d.bz, .55, -.028]]) { W[u] = V(s * d.lx, d.y - d.r * .3, z); W[u + 1] = V(s * d.lx, d.leg * k, z + kz); }
    const par = { [B.body]: B.root, [B.neck]: B.body, [B.head]: B.neck, [B.jaw]: B.head, [B.earL]: B.head, [B.earR]: B.head, [B.tail]: B.body, [B.FL]: B.body, [B.FR]: B.body, [B.BL]: B.body, [B.BR]: B.body, [B.FL2]: B.FL, [B.FR2]: B.FR, [B.BL2]: B.BL, [B.BR2]: B.BR };
    for (const k in par) { bones[par[k]].add(bones[k]); bones[k].position.copy(W[k]).sub(W[par[k]]); }
    this.W = W; this.b = bones;
    const col = paint(g, coat, seed);
    const attrs = q => { q.setIndex(new THREE.BufferAttribute(g.idx, 1)); q.setAttribute('position', new THREE.BufferAttribute(g.pos, 3)); q.setAttribute('normal', new THREE.BufferAttribute(g.nor, 3)); q.setAttribute('skinIndex', new THREE.BufferAttribute(g.si, 4)); q.setAttribute('skinWeight', new THREE.BufferAttribute(g.sw, 4)); return q; };
    const geo = attrs(new THREE.InstancedBufferGeometry());
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aFlow', new THREE.BufferAttribute(g.flow, 3)); geo.setAttribute('aQ', new THREE.BufferAttribute(g.aq, 3)); geo.setAttribute('aFur', new THREE.BufferAttribute(g.fur, 1));
    const S = quality.shells; geo.setAttribute('aShell', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: S }, (_, i) => i / (S - 1))), 1)); geo.instanceCount = S;
    const inner = this.inner = new THREE.Group(); this.root.add(inner); inner.add(bones[0]); inner.updateMatrixWorld(true);
    const sk = new THREE.Skeleton(bones, W.map(v => new THREE.Matrix4().makeTranslation(-v.x, -v.y, -v.z)));
    const mesh = this.mesh = new THREE.SkinnedMesh(geo, furMaterial({ uDirt: this.dirt, uFk: this.fut = { value: 1 } })); mesh.bind(sk, new THREE.Matrix4()); mesh.receiveShadow = true;
    const sh = new THREE.SkinnedMesh(attrs(new THREE.BufferGeometry()), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); sh.bind(sk, new THREE.Matrix4()); sh.castShadow = true;
    for (const m of [mesh, sh]) { m.frustumCulled = false; inner.add(m); }
    this.wl = null; this.mkWl = d.real ? () => { const q = wlosy(g, w => paint(w, coat, seed), vnoise, sk, { uDirt: this.dirt, uTime: time, uRim: rim, uNoise: { value: noise3() } }, SWIATLO, BRUD); inner.add(q); return q; } : null;
    // oczy
    const at = (bone, p, o) => { o.position.copy(p).sub(W[bone]); bones[bone].add(o); return o; };
    this.lids = []; const er = (d.real ? OKO : kid ? .039 : .035) * d.hs, et = eyeTexture();
    
    for (const s of [1, -1]) {
      const e = new THREE.Group(), p = eyePos(d, s); at(B.head, p, e);
      e.rotation.set(0, s * (d.real ? .7 : .62), 0, 'YXZ'); e.scale.set(d.real ? 1 : .94, d.real ? 1 : 1.1, d.real ? 1 : .8);
      const eg = new THREE.SphereGeometry(er, 24, 18), ep = eg.attributes.position, uv = eg.attributes.uv; for (let i = 0; i < ep.count; i++) uv.setXY(i, .5 + (d.real ? ep.getX(i) * 1.05 : ep.getX(i)) / er * .5, .5 + ep.getY(i) * (d.real ? 1.05 : 1) / er * .5);
      e.add(new THREE.Mesh(eg, d.real ? realEye() : new THREE.MeshPhongMaterial({ map: et, shininess: 40, specular: '#1c1c1c' })));
      const h = (r, x, y) => { const q = new THREE.Mesh(new THREE.SphereGeometry(er * r, 10, 8), white); q.position.set(x * er, y * er, Math.sqrt(Math.max(0, 1 - x * x - y * y)) * er * .97); q.scale.z = .35; q.lookAt(q.position.clone().multiplyScalar(9)); e.add(q); };
      if (d.real) { h(.25, -.24, .38); h(.11, .28, -.28); } else { h(.27, -.24, .4); h(.12, .3, -.3); }
      const lm = new THREE.MeshLambertMaterial({ color: '#3a241a' }), lash = new THREE.Mesh(new THREE.TorusGeometry(er * 1.01, er * .05, 6, 24, Math.PI * .8), lm); lash.rotation.set(-.5, 0, Math.PI * .1); if (!d.real) e.add(lash);
      // zamknięte oko: sam łuk na sierści, wesoły albo śpiący
      const up0 = d.real ? .0085 : .004, arc = k => { const pts = [], f = sdfParts(d, kid).f, X = V(1, 0, 0).applyEuler(e.rotation), Z = V(0, 0, 1).applyEuler(e.rotation); for (let i = 0; i <= 12; i++) { const u = i / 6 - 1, q = p.clone().addScaledVector(X, u * er * .95).add(V(0, k * er * (.42 - u * u * .62), 0)).addScaledVector(Z, .07); for (let j = 0; j < 30; j++) { const D = f(q.x, q.y, q.z); if (D < up0 + .0005) break; q.addScaledVector(Z, -(D - up0) * .8); } pts.push(q); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .0034 * d.hs, 6), lm); at(B.head, V(0, 0, 0), m); m.visible = false; return m; };
      let pw = null; if (d.real) { // powieka: kawałek gładkiej głowy z futerkiem, który przykrywa oczodół
        const f = sdfParts(d, kid).f, X = V(1, 0, 0).applyEuler(e.rotation), Z = V(0, 0, 1).applyEuler(e.rotation), P = [], N = [], F = [], L = [], Y = V(0, 1, 0), I = [], NR = 7, NA = 28, h = .003;
        for (let r = 0; r <= NR; r++) for (let a = 0; a < NA; a++) { const R = r / NR * 1.2 * er, A = a / NA * 6.2832, q = p.clone().addScaledVector(X, Math.cos(A) * R).addScaledVector(Y, Math.sin(A) * R).addScaledVector(Z, .07); for (let k = 0; k < 40; k++) { const D = f(q.x, q.y, q.z) - .0025 * (1 - (r / NR) ** 2); if (Math.abs(D) < .0003) break; q.addScaledVector(Z, -D * .8); }
          const n = V(f(q.x + h, q.y, q.z) - f(q.x - h, q.y, q.z), f(q.x, q.y + h, q.z) - f(q.x, q.y - h, q.z), f(q.x, q.y, q.z + h) - f(q.x, q.y, q.z - h)).normalize(), t = V(q.x * 4, .3, -.8); t.addScaledVector(n, -t.dot(n)).normalize(); P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); F.push(t.x, t.y, t.z); L.push(.0085);
          if (r < NR) { const b = r * NA + a, c = r * NA + (a + 1) % NA; I.push(b, b + NA, c, c, b + NA, c + NA); } }
        const G = new THREE.InstancedBufferGeometry(), n = P.length / 3, S = 10, at3 = (k, v, z) => G.setAttribute(k, new THREE.Float32BufferAttribute(v, z)); G.setIndex(I); at3('position', P, 3); at3('normal', N, 3); at3('aFlow', F, 3); at3('aQ', P.map((v, i) => v - F[i] * (F[i - i % 3] * P[i - i % 3] + F[i - i % 3 + 1] * P[i - i % 3 + 1] + F[i - i % 3 + 2] * P[i - i % 3 + 2]) * .82), 3); at3('aFur', L, 1);
        G.setAttribute('color', new THREE.BufferAttribute(paint({ d, pos: P, nor: N, n, part: new Uint8Array(n).fill(1), }, coat, seed), 3)); G.setAttribute('aShell', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: S }, (_, i) => i / (S - 1))), 1)); G.instanceCount = S;
        pw = new THREE.Mesh(G, furMaterial({ uDirt: this.dirt })); pw.frustumCulled = false; pw.receiveShadow = true; pw.visible = false; at(B.head, V(0, 0, 0), pw); }
      this.lids.push({ e, pw, up: arc(1), dn: arc(-1) });
    }
    // nozdrza i uśmiech
    const dark = new THREE.MeshLambertMaterial({ color: d.real ? '#3b1d18' : '#9a6a5e' });
    this.nose = []; for (const s of [1, -1]) { const q = new THREE.Mesh(new THREE.SphereGeometry(.0052 * d.hs, 10, 8), dark); q.scale.set(1.3, .75, .5); q.rotation.set(0, s * .5, s * .5); if (d.real) q.scale.set(1.35, 1.15, .45); this.nose.push(q); this.stick(g, q, s * .0135 * d.hs, d.mz.y + .031 * d.hs, .0); }
    const surf = (x, y) => this.surf(x, y), ny = d.mz.y + .029 * d.hs, my = d.mz.y - .004 * d.hs, R = .021 * d.hs;
    const line = f => { const pts = []; for (let i = 0; i <= 10; i++) { const [x, y] = f(i / 10); pts.push(V(x, y, surf(x, y) + (d.real ? .004 : .0012))); } const q = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, (d.real ? .001 : .00135) * d.hs, 6), dark); at(B.head, V(0, 0, 0), q); };
    line(t => [0, ny - .012 * d.hs - t * (ny - .012 * d.hs - my)]); for (const s of [1, -1]) line(d.real ? t => [s * t * .036 * d.hs, my + (t * t * .017 - .001) * d.hs] : t => [s * t * R, my - Math.sin(t * Math.PI * .8) * .0085 * d.hs]);
    // rogi
    if (horns) for (const s of [1, -1]) {
      const L = d.real ? kid ? .05 : .14 : kid ? .062 : .15, r0 = d.real ? kid ? .0125 : .019 : kid ? .0185 : .025, pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(V(s * ((d.real ? .034 : .045) + t * t * (kid ? .004 : .028)), t * L * .95 - (kid ? 0 : t * t * .035), -t * t * (kid ? .01 : .085))); }
      const cv = new THREE.CatmullRomCurve3(pts), hg = new THREE.TubeGeometry(cv, 34, 1, 12), hp = hg.attributes.position;
      for (let i = 0; i <= 34; i++) { const c = cv.getPointAt(i / 34), t = i / 34, r = r0 * (1 - t ** 1.6 * .82) * (1 + (kid ? 0 : .07 * Math.sin(t * 46))); for (let j = 0; j <= 12; j++) { const k = i * 13 + j, v = V().fromBufferAttribute(hp, k).sub(c).multiplyScalar(r).add(c); hp.setXYZ(k, v.x, v.y, v.z); } }
      hg.computeVertexNormals(); const q = new THREE.Mesh(hg, hornMat); q.castShadow = true; at(B.head, V(0, d.h.y + (d.real ? .13 : .118) * d.hs, d.h.z - .005), q);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(r0 * .2, 8, 6), hornMat); tip.position.copy(cv.getPointAt(1)); q.add(tip);
    }
    this.acc = {}; if (this.wear) this.dress(this.wear);
  }
  surf(x, y) { const f = sdfParts(this.d, this.kid).f; let z = this.d.mz.z + .14; for (let i = 0; i < 40; i++) { const q = f(x, y, z); if (q < .0004) break; z -= q * .8; } return z; }
  stick(g, o, x, y, k) { o.position.set(x, y, this.surf(x, y) + k).sub(this.W[B.head]); this.b[B.head].add(o); }
  // ubranka: {neck, head}
  dress(w) {
    this.wear = w; for (const k in this.acc) this.acc[k]?.removeFromParent(); this.acc = {};
    const d = this.d, std = (c, r = .75) => new THREE.MeshStandardMaterial({ color: c, roughness: r, side: 2 });
    if (w.neck) {
      const g = new THREE.Group(), [kind, c] = w.neck.split(':'), a = V(0, d.nb.y, d.nb.z), b = V(0, d.h.y - .05, d.h.z - .035), ax = b.clone().sub(a).normalize(), k = this.kid ? .5 : .46, p = a.clone().lerp(b, k), R = lerp(d.r * d.nk[0], d.nk[1] * d.hs, k) + (d.real ? 0 : .024);
      const ring = (r, t, m, y = 0) => { const q = new THREE.Mesh(new THREE.TorusGeometry(r, t, 12, 40), m); q.rotation.x = Math.PI / 2; q.position.y = y; q.castShadow = true; g.add(q); return q; };
      if (kind === 'dzwonek') {
        ring(R + .004, d.real ? .0095 : .0125, std(c)).scale.z = 1.35;
        const br = new THREE.MeshStandardMaterial({ color: '#e2b04a', roughness: .28, metalness: .55, emissive: '#5a3a08', emissiveIntensity: .5 });
        if (d.real) { const bl = new THREE.Mesh(new THREE.SphereGeometry(.021, 20, 16), br), rm = new THREE.Mesh(new THREE.TorusGeometry(.0208, .0022, 8, 28), br), hk = new THREE.Mesh(new THREE.TorusGeometry(.006, .0016, 6, 14), br), sl = new THREE.Mesh(new THREE.BoxGeometry(.022, .003, .004), std('#3a2408')); bl.scale.y = .86; bl.position.set(0, -.03, R + .026); rm.rotation.x = Math.PI / 2; hk.position.y = .024; sl.position.set(0, -.011, .0165); bl.add(rm, hk, sl); bl.castShadow = true; g.add(bl); const zl = new THREE.MeshPhongMaterial({ color: '#ffc14a', emissive: '#3a2204', envMap: (realEye(), envT), reflectivity: .8, combine: THREE.MultiplyOperation, specular: '#ffe2a0', shininess: 90 }); for (const q of [bl, rm, hk]) q.material = zl; }
        const pr = [[0, .03], [.012, .029], [.017, .02], [.02, .004], [.028, -.008], [.027, -.011], [0, -.011]].map(q => new THREE.Vector2(...q)), be = new THREE.Mesh(new THREE.LatheGeometry(pr, 20), br); be.position.set(0, d.real ? -.02 : -.04, R + (d.real ? .022 : .03)); be.rotation.x = -.35; be.scale.setScalar(1.7); if (!d.real) g.add(be);
        const cl = new THREE.Mesh(new THREE.SphereGeometry(.008, 10, 8), std('#6b4a1b', .4)); cl.position.y = -.013; be.add(cl);
      } else if (kind === 'szalik') {
        const m = std(c, .95), m2 = std('#fff4e2', .95); ring(R + .006, .027, m).scale.z = 1.1; ring(R + .002, .02, m, .026);
        for (const s of [0, 1]) { const q = new THREE.Mesh(new THREE.BoxGeometry(.055, .15 - s * .03, .014, 4, 6, 1), m); const f = new THREE.Mesh(new THREE.BoxGeometry(.056, .02, .0155), m2); f.position.y = -.045 + s * .015; q.add(f); q.position.set(.045 + s * .02, -.085, R + .022 - s * .006); q.rotation.set(-.42, .15, .12 + s * .22); q.castShadow = true; g.add(q); }
      } else if (kind === 'mucha') {
        ring(R + .004, .009, std(c)); for (const s of [1, -1]) { const q = new THREE.Mesh(new THREE.SphereGeometry(.036, 16, 12), std(c)); q.scale.set(1.05, .78, .42); q.position.set(s * .036, 0, R + .03); q.rotation.z = s * .12; g.add(q); } const q = new THREE.Mesh(new THREE.SphereGeometry(.015, 12, 10), std(c)); q.position.set(0, 0, R + .036); g.add(q);
      }
      g.quaternion.setFromUnitVectors(V(0, 1, 0), ax); g.position.copy(p).sub(this.W[B.neck]); this.b[B.neck].add(g); this.acc.neck = g;
    }
    if (w.head) {
      const g = new THREE.Group(), [kind, c] = w.head.split(':'), hs = d.hs;
      if (kind === 'wianek') {
        const cols = c === 'zloty' ? ['#e6b13a', '#f6dc8c', '#d9952e', '#fff3cf'] : c === 'polny' ? ['#f7f3ea', '#e9b949', '#c8574a', '#8b86c9'] : ['#f3c6c0', '#fff6ec', '#e39c94', '#fff6ec']; const stem = std('#6d8f4a'), R = .108 * hs;
        const q = new THREE.Mesh(new THREE.TorusGeometry(R, .01, 8, 36), stem); q.rotation.x = Math.PI / 2; g.add(q);
        for (let i = 0; i < 13; i++) { const f = new THREE.Group(), a = i / 13 * 6.283, m = std(cols[i % 4]), s = i % 2 ? 1 : .8; for (let k = 0; k < 6; k++) { const pt = new THREE.Mesh(new THREE.SphereGeometry(.0125, 8, 6), m); const u = k / 6 * 6.283; pt.position.set(Math.cos(u) * .014, Math.sin(u) * .014, 0); pt.scale.set(1, 1, .45); f.add(pt); } const ce = new THREE.Mesh(new THREE.SphereGeometry(.008, 8, 6), std('#e7b23c')); ce.position.z = .005; f.add(ce); f.scale.setScalar(s); f.position.set(Math.cos(a) * R, .006, Math.sin(a) * R); f.lookAt(f.position.clone().multiplyScalar(3).add(V(0, .16, 0))); g.add(f); }
        g.position.set(0, (d.real ? .112 : .098) * hs, .012); g.rotation.x = .12; if (d.real) g.scale.setScalar(1.2);
      } else if (kind === 'kapelusz') {
        const s = std('#e0bd77', .95), pr = [[0, .085], [.045, .083], [.07, .065], [.078, .012], [.09, .004], [.15, -.004], [.165, .008], [.15, -.009], [.078, -.004]].map(q => new THREE.Vector2(...q)); const h = new THREE.Mesh(new THREE.LatheGeometry(pr, 32), s); h.castShadow = true; g.add(h); const r = new THREE.Mesh(new THREE.CylinderGeometry(.0775, .0795, .02, 32, 1, true), std(c)); r.position.y = .021; g.add(r);
        g.position.set(0, .128 * hs, -.005); g.rotation.x = -.1;
      } else if (kind === 'mikolaj') {
        const m = std(c, .95), f = std('#f6f1ea', 1), R = .082, cv = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, .07, -.004), V(.018, .125, -.02), V(.062, .145, -.04), V(.105, .115, -.05)]), t = new THREE.TubeGeometry(cv, 26, 1, 20), P = t.attributes.position;
        for (let i = 0; i <= 26; i++) { const o = cv.getPointAt(i / 26), r = R * (1 - (i / 26) ** 1.25 * .84); for (let j = 0; j <= 20; j++) { const k = i * 21 + j, v = V().fromBufferAttribute(P, k).sub(o).multiplyScalar(r).add(o); P.setXYZ(k, v.x, v.y, v.z); } } t.computeVertexNormals(); const h = new THREE.Mesh(t, m); h.castShadow = true; g.add(h);
        const b = new THREE.Mesh(new THREE.TorusGeometry(R, .023, 12, 34), f); b.rotation.x = Math.PI / 2; b.castShadow = true; g.add(b); const p = new THREE.Mesh(new THREE.SphereGeometry(.028, 16, 12), f); p.position.set(.112, .1, -.052); g.add(p); g.position.set(0, .122 * hs, -.004); g.rotation.x = -.12;
      } else if (kind === 'kokarda') {
        for (const s of [1, -1]) { const q = new THREE.Mesh(new THREE.SphereGeometry(.034, 16, 12), std(c)); q.scale.set(1.1, .75, .45); q.position.x = s * .035; q.rotation.z = s * .3; g.add(q); } g.add(new THREE.Mesh(new THREE.SphereGeometry(.014, 12, 10), std(c))); g.position.set(.082 * hs, (d.real ? .138 : .118) * hs, d.real ? .042 : .03); g.rotation.set(-.2, .5, -.5); if (d.real) g.scale.setScalar(1.15);
      }
      g.position.y += .045; g.position.z += .035; this.b[B.head].add(g); this.acc.head = g;
    }
  }
  setShells(n, w = 0) { if (this.mkWl) { if (w) { (this.wl ||= this.mkWl()).ile(w); n = Math.max(5, n * .45 | 0); } if (this.wl) this.wl.visible = !!w; this.fut.value = w ? .5 : 1; } const q = this.mesh.geometry, a = q.attributes.aShell; n = Math.min(n, a.count); for (let i = 0; i < n; i++) a.array[i] = i / (n - 1); a.needsUpdate = true; q.instanceCount = n; }
  mouthWorld(v = V()) { const h = this.b[B.head], d = this.d; h.updateWorldMatrix(true, false); return h.localToWorld(v.set(0, d.mz.y, d.mz.z + .05).sub(this.W[B.head])); }
  // przyczepia drobiazg do boku kozy
  attach(o) { const d = this.d, f = sdfParts(d, this.kid).f, a = Math.random() * 6.28, up = .15 + Math.random() * .6, v = V(Math.cos(a) * 1.1, up, Math.sin(a) * .9).normalize(), c = V(0, d.y, 0); let t = .8; for (let i = 0; i < 50; i++) { const q = c.clone().addScaledVector(v, t), D = f(q.x, q.y, q.z); if (D < .016) break; t -= (D - .012) * .8; } o.position.copy(v).multiplyScalar(t); o.quaternion.setFromUnitVectors(V(0, 1, 0), v); this.b[B.body].add(o); }
  headWorld(v = V()) { this.b[B.head].updateWorldMatrix(true, false); return v.setFromMatrixPosition(this.b[B.head].matrixWorld); }
  sneeze() { this.snz = .9; }
  bleat() { this.bleatT = .9; }
  // zeruje pozę skoku: przysiad, wierzgnięcie, sztywne nogi, przechył, pochylenie
  still() { this.sq = this.kick = this.stiff = this.tw = this.pit = this.air = 0; }
  // act: {eat, drink, lie, sleep, happy, butt}
  update(dt) {
    const p = this.pose, t = this.t, a = this.act, b = this.b, d = this.d, T = time.value;
    t.neck = t.neckY = t.headX = t.headY = t.headZ = t.jaw = t.pitch = t.roll = t.y = 0; t.lie = a.lie || a.sleep ? 1 : 0; t.lid = 0; t.happy = a.happy && !a.sleep ? 1 : 0;
    const sp = this.speed, run = clamp(sp / 2.4), mv = clamp(sp / .5);
    this.ph += dt * (5.2 + sp * 4.6) * (mv > .02 ? 1 : 0);
    const idle = 1 - mv;
    t.neck += Math.sin(T * .7 + this.ph) * .04 * idle; t.headY += Math.sin(T * .43 + this.ph * 2) * .22 * idle; t.headZ += Math.sin(T * .31 + this.ph) * .09 * idle;
    if (this.look && !a.eat && !a.drink && !a.sleep) {
      const l = this.root.worldToLocal(this.look.clone()).sub(V(0, d.h.y, d.h.z)); const yaw = clamp(Math.atan2(l.x, l.z), -1.25, 1.25), pit = clamp(-Math.atan2(l.y, Math.hypot(l.x, l.z)), -.55, .5);
      t.headY = yaw * .62 + t.headY * .25; t.neckY = yaw * .38; t.headX += pit * .7; t.neck += pit * .25; t.headZ += Math.sin(T * .5 + this.ph) * .12;
    }
    // jedzenie: sięga, skubie i szarpie, a potem unosi głowę i żuje na boki; picie: chłepcze i oblizuje pyszczek
    let jy = 0; const chewing = () => { t.jaw = (.5 + .5 * Math.sin(T * 10)) * .11; jy = Math.sin(T * 5 + .6) * .3; t.headZ += Math.sin(T * 5) * .035; t.headX += Math.sin(T * 10) * .018; };
    this.bite = 0; this.lap = this.drip = false; if (a.eat || a.drink) this.et = (this.et || 0) + dt; else this.et = 0;
    const down = (k = 1) => { t.neck = (a.high ? 1.66 : 1.75) * k * (d.real ? d.dk ?? 1 : 1); t.headX = a.high ? -.75 : -.5; t.pitch = a.high ? .05 : .2; };
    if (a.eat) { const u = this.et % 3.5; if (u < 1.3) { down(); t.headY = Math.sin(this.et * 2) * .14; t.jaw = u < .7 ? .22 * Math.abs(Math.sin(u * 9)) : .03; if (u > .75) { const q = Math.sin((u - .75) / .55 * Math.PI); t.headX -= .2 * q; t.neck -= .14 * q; t.headZ = Math.sin(u * 26) * .12 * q; this.bite = 1; } } else { t.neck = a.high ? .5 : 1.12; t.headX = a.high ? 0 : -.3; t.pitch = a.high ? 0 : .1; t.headY = Math.sin(this.et * .9) * .3; this.bite = clamp(1 - (u - 1.3) / 1.7); chewing(); } }
    else if (a.drink) { const u = this.et % 4.6; if (u < 3.1) { down(); if (u > .45) { this.lap = true; t.headX += Math.sin(T * 12) * .05; t.neck += Math.sin(T * 12 - 1) * .025; t.jaw = (.5 + .5 * Math.sin(T * 12)) * .13; } } else { t.neck = .55; t.headX = -.12; t.headY = Math.sin(u * 2) * .15; t.jaw = u < 4 ? (.5 + .5 * Math.sin(T * 8)) * .1 : 0; jy = Math.sin(T * 8) * .15; this.drip = u > 3.25 && u < 4; if (u > 3.5) t.happy = t.lid = 1; } }
    else if (a.sniff) { t.neck = 1.35; t.headX = -.55 + Math.sin(T * 17) * .05; t.headY = Math.sin(T * 2.6) * .35; t.pitch = .05; }
    else if (a.duck) { t.neck = 1.15; t.headX = -.6; t.headY *= .3; }
    else if (this.chew > 0) { this.chew -= dt; chewing(); }
    if (a.happy) { t.headX -= .16; t.headZ += Math.sin(T * 2.4) * .16; t.lid = 1; t.neck -= .06; }
    if (a.sleep) { t.neck = .5; t.headX = .02; t.headY = .3; t.headZ = .16; t.neckY = .25; t.lid = 1; }
    if (a.sad && !a.eat && !a.sleep) { t.neck += .28; t.headX += .2; }
    if (a.butt) { t.neck = .75; t.headX = .35; }
    if (this.bleatT > 0) { this.bleatT -= dt; t.jaw = .3 + Math.sin(T * 56) * .1; t.headX = -.28; t.neck = -.08; }
    this.blink -= dt; if (this.blink < 0) { this.blink = 1.8 + Math.random() * 3.5; this.bk = .16; } this.bk = Math.max(0, (this.bk || 0) - dt);
    for (const k in p) p[k] = damp(p[k], t[k], k === 'jaw' ? 26 : k === 'lie' ? 4 : k === 'lid' ? 12 : 7, dt);
    const L = p.lie, sq = this.sq * (1 - L), br = Math.sin(T * (a.sleep ? 1.5 : 2.4) + this.ph) * .006;
    const bob = Math.abs(Math.sin(this.ph)) * .03 * mv * (1 + run);
    b[B.body].position.y = lerp(d.y, d.r * .8, L) + br + bob - Math.max(0, p.pitch - .06) * .22 - sq * .068; b[B.body].rotation.set(p.pitch + Math.sin(this.ph * (run > .6 ? 1 : 2)) * .05 * run - this.air * .1 + this.pit, 0, Math.sin(this.ph) * .035 * mv + this.tw); b[B.body].scale.set(1 + br * 1.2, 1 + br, 1);
    b[B.neck].rotation.set(p.neck + Math.sin(this.ph * 2) * .05 * mv, p.neckY, 0, 'YXZ'); b[B.head].rotation.set(p.headX - Math.sin(this.ph * 2 - .5) * .05 * mv, p.headY, p.headZ, 'YXZ'); if (this.shiver) { b[B.body].rotation.z += Math.sin(T * 38) * .007; b[B.head].rotation.z += Math.sin(T * 34) * .012; } if (this.snz > 0) { this.snz -= dt; const u = 1 - this.snz / .9; b[B.head].rotation.x += u < .62 ? -.42 * Math.sin(u / .62 * Math.PI / 2) : .5 * Math.sin((u - .62) / .38 * Math.PI); b[B.neck].rotation.x += u > .62 ? .3 * Math.sin((u - .62) / .38 * Math.PI) : -.08; } b[B.jaw].rotation.x = p.jaw; this.jy = damp(this.jy || 0, jy, 18, dt); b[B.jaw].rotation.y = this.jy;
    [B.FL, B.FR, B.BL, B.BR].forEach((k, i) => {
      const g = this.ph + (run > .55 ? [0, .5, 2.6, 3.1][i] : [0, Math.PI, Math.PI, 0][i]), A = (.42 + run * .3) * mv, up = Math.sin(g) * A, lo = Math.max(0, -Math.cos(g)) * (.75 + run * .5) * mv;
      const fr = i < 2, ly = fr ? [-1.2, 2.45] : [-1.35, 2.4], ar = this.air * (fr ? [-.75, .95][0] : .6), al = this.air * (fr ? 1.15 : .3);
      b[k].rotation.x = lerp(up + ar - p.pitch * (fr ? 1.9 : .9) + (fr ? 0 : this.kick * 1.15) + this.stiff * (fr ? -.16 : .16) - sq * .58, ly[0], L); b[k + 1].rotation.x = lerp(lo + al * (1 - this.kick * (fr ? 0 : 1.4)) + (fr ? Math.max(0, p.pitch - .06) * 1.6 : 0) + sq * 1.2, ly[1], L); b[k].rotation.z = L * (fr ? .05 : .22) * (i % 2 ? -1 : 1);
    });
    if (this.limp && L < .3 && !this.air) { const u = mv > .05 ? Math.max(0, Math.sin(this.ph)) * .5 + .25 : .55 + Math.sin(T * 1.3) * .06; b[B.FL].rotation.x -= u * .75; b[B.FL2].rotation.x += u * 1.35; b[B.body].rotation.z -= .05 * mv * Math.max(0, Math.sin(this.ph)); }
    this.flick -= dt; if (this.flick < 0) { this.flick = 1.2 + Math.random() * 4; this.fk = [Math.random() < .6 ? .35 : 0, Math.random() < .6 ? .35 : 0]; } this.fk = (this.fk || [0, 0]).map(v => Math.max(0, v - dt));
    const drop = (a.sad ? .38 : 0) + p.happy * -.35 + (a.sleep ? -.35 : 0) + run * .3 * Math.sin(this.ph * 2) - (this.air + this.stiff) * .5;
    b[B.earL].rotation.set(0, Math.sin(this.fk[0] * 36) * .35, -drop * -1 + p.headZ * -.6 + Math.sin(T * 1.1) * .04); b[B.earR].rotation.set(0, -Math.sin(this.fk[1] * 36) * .35, drop * -1 + p.headZ * -.6 - Math.sin(T * 1.1) * .04);
    this.wag = damp(this.wag, a.happy || a.eat || this.wagT > 0 ? 1 : 0, 6, dt); this.wagT = Math.max(0, (this.wagT || 0) - dt);
    b[B.tail].rotation.set(-.12 - this.wag * .1, 0, Math.sin(T * 21) * .6 * this.wag + Math.sin(T * 1.3) * .08);
    const lid = Math.max(p.lid, this.bk > 0 ? Math.sin(this.bk / .16 * Math.PI) : 0); for (const { e, up, dn, pw } of this.lids) { const shut = lid > (this.d.real ? .3 : .72); e.visible = !shut; if (pw) pw.visible = shut; e.scale.y = (this.d.real ? 1 : 1.1) * (1 - lid * .85); up.visible = shut && p.happy > .4; dn.visible = shut && !up.visible; }
  }
}
export const modelowanie = { OKO, dims, sdfParts, eyePos, surfaceNets }; // dla narzedzia/model
