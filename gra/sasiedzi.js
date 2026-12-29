// Sąsiedzi: cztery małe gospodarstwa obok zagrody, ich zwierzęta i gospodarze.
import * as THREE from 'three';
import { Goat, COATS, surfaceNets, furMaterial, eyeTexture, time, damp } from './goat.js';
import { isReal } from './styl.js';
import * as W from './world.js';
import { ell, cap, join } from './szop.js';
import { smooth } from './zdrowie.js';
import { pack } from './budynki.js';
import { houseWinter } from './zima.js';
import { owoc } from './wyprawy.js';
const { V, C, mesh, box, cyl, ball, wood, flat, FARM } = W, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const sm = (o, x, y, z) => { o.position.set(x, y, z); return o; };

/* ---------- miękkie bryły z krótkim futrem ---------- */
const geos = {}, czyste = { value: 0 }; let mat0;
function bryla(key, f, lo, hi, col, { fur = 0, sh = 1, step = .016, mat } = {}) {
  const g = geos[key] ||= (() => {
    const { pos, idx } = surfaceNets(f, lo, hi, step), N = [], K = [], F = [], c = new THREE.Color(), e = .003;
    for (let i = 0; i < pos.length; i += 3) { const x = pos[i], y = pos[i + 1], z = pos[i + 2], n = V(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(); N.push(n.x, n.y, n.z); col(c, x, y, z); c.multiplyScalar(lerp(.8, 1, ss(-.9, .2, n.y))); K.push(c.r, c.g, c.b); F.push(typeof fur === 'function' ? fur(x, y, z) : fur); }
    const g = new THREE.InstancedBufferGeometry(); g.setIndex(idx); for (const [k, a, n] of [['position', pos, 3], ['normal', N, 3], ['color', K, 3], ['aFur', F, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setAttribute('aShell', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: sh }, (_, i) => sh > 1 ? i / (sh - 1) : 0)), 1)); g.instanceCount = sh; g.computeBoundingSphere(); return g;
  })();
  const m = new THREE.Mesh(g, mat || (mat0 ||= furMaterial({ uDirt: czyste }))); m.castShadow = m.receiveShadow = true; return m;
}
const zf = (f, x, y, z0 = .5) => { let z = z0; for (let i = 0; i < 60; i++) z -= f(x, y, z) * .75; return z; };
const rura = (P, r, m) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 14, r, 7), m);
let et; const biel = new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }); biel.wspolny = 1;
// oczy tak samo łagodne jak u kózek; zwraca [otwarte, zamknięte]
function oczy(head, f, x0, y0, r, { yaw = .5, sy = 1.12, ink = '#3a241a', z0 = .5 } = {}) {
  et ||= eyeTexture(); const open = [], shut = [];
  for (const s of [1, -1]) {
    const e = new THREE.Group(), g = new THREE.SphereGeometry(r, 18, 14), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, .5 + p.getX(i) / r * .5, .5 + p.getY(i) / r * .5); e.add(new THREE.Mesh(g, new THREE.MeshPhongMaterial({ map: et, shininess: 40, specular: '#1c1c1c' })));
    for (const [k, x, y] of [[.3, -.22, .4], [.14, .32, -.28]]) { const q = new THREE.Mesh(new THREE.SphereGeometry(r * k, 8, 6), biel); q.position.set(x * r, y * r, Math.sqrt(1 - x * x - y * y) * r * .97); q.scale.z = .4; e.add(q); }
    e.position.set(s * x0, y0, zf(f, s * x0, y0, z0) - r * .25); e.rotation.y = s * yaw; e.scale.set(.92, sy, .55); head.add(e); open.push(e);
    const c = rura(Array.from({ length: 7 }, (_, i) => { const t = i / 3 - 1, x = s * x0 + t * r * .95, y = y0 + (1 - t * t) * r * .5 - r * .1; return V(x, y, zf(f, x, y, z0) + .003); }), r * .11, flat(ink)); c.visible = false; head.add(c); shut.push(c);
  }
  return [open, shut];
}
// wełna: chmura miękkich kulek na elipsoidzie
const welna = (a, b, c, r, n, x0 = 0, y0 = 0, z0 = 0) => { const P = [ell(x0, y0, z0, a, b, c)]; for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, q = Math.sqrt(1 - y * y), k = i * 2.39996; P.push(ell(x0 + Math.cos(k) * q * a * .86, y0 + y * b * .86, z0 + Math.sin(k) * q * c * .86, r, r, r)); } return join(.035, ...P); };

/* ---------- zwierzęta ---------- */
// circles: kółka ciała [przód/tył, promień], y: środek ciała, top: wysokość dymka
export const GAT = {
  swinka: { c: [[.24, .19], [-.12, .21]], y: .36, top: .86, sp: .5, sc: 1.05 },
  owca: { c: [[.26, .2], [-.12, .27]], y: .46, top: 1.12, sp: .45, sc: 1.05 },
  krolik: { c: [[.03, .19]], y: .2, top: .72, sp: .8, sc: 1.42 },
  koza: { c: [[.27, .17], [-.12, .21]], y: .48, top: 1.18, sp: .55, sc: .92 },
};
const KROL = [['#f6efe4', '#fffaf2', '#f3d3c9'], ['#a9805c', '#f0dfc8', '#e8b9a6'], ['#9b958f', '#efeae3', '#e3b7ad'], ['#e6c59a', '#fdf4e6', '#efc3b2'], ['#6e5444', '#e9d8c4', '#d9a596']];
export class Zwierz {
  constructor(kind, i = 0) {
    this.kind = kind; this.i = i; this.D = GAT[kind]; this.root = new THREE.Group(); this.ph = Math.random() * 6; this.blink = 1 + Math.random() * 3; this.e = 0; this.l = 0; this.j = 0; this.legs = []; this.ears = []; this.dirt = { value: 0 };
    if (kind === 'koza') { const k = ['srebrna', 'karmel', 'pas'][i % 3]; this.goat = new Goat({ kid: i === 2, coat: COATS[k], seed: 5 + i }); this.goat.setShells(8, isReal() ? 9000 : 0); this.root.add(this.goat.root); this.root.scale.setScalar(this.D.sc * (i === 2 ? .8 : 1)); return; }
    const b = this.body = new THREE.Group(), h = this.head = new THREE.Group(); this.root.add(b); b.add(h); this.root.scale.setScalar(this.D.sc * [1, .94, 1.03, .9, .97][i % 5]); this[kind](b, h, i); b.traverse(q => q.isMesh && (q.castShadow = q.material !== biel));
  }
  swinka(b, h, i) {
    const m = furMaterial({ uDirt: this.dirt }), P = C(['#efb2a4', '#f3c0b2', '#e9a698'][i % 3]), L = C('#fbd9cd'), S = C('#8b6a62'), N = C('#e08f84'), spot = (c, x, y, z) => { if (i % 3 === 1) c.lerp(S, .72 * ss(.03, -.02, Math.hypot((x - .1) * 1.1, y - .44, (z + .14) * .8) - .13) + .72 * ss(.03, -.02, Math.hypot(x + .14, y - .4, z - .1) - .085)); };
    const o = { fur: .006, sh: 3, mat: m, step: .0165 };
    b.add(bryla('sw' + i, join(.1, ell(0, .345, -.02, .195, .185, .3), ell(0, .35, -.2, .18, .18, .165), ell(0, .35, .16, .17, .168, .16)), V(-.26, .1, -.42), V(.26, .6, .38), (c, x, y, z) => { c.copy(P).lerp(L, ss(.26, .18, y) * .8); spot(c, x, y, z); }, o));
    h.position.set(0, .4, .27); const f = join(.045, ell(0, .02, .06, .152, .142, .14), ell(.07, -.035, .1, .068, .06, .066), ell(-.07, -.035, .1, .068, .06, .066), cap(V(0, -.018, .15), V(0, -.022, .222), .062, .056)), F = (x, y, z) => { const v = f(x, y, z), q = z - .246, k = .02, t = Math.max(k - Math.abs(v - q), 0) / k; return Math.max(v, q) + t * t * k * .25; };
    h.add(bryla('swg' + i, F, V(-.21, -.17, -.14), V(.21, .21, .31), (c, x, y, z) => { c.copy(P).lerp(L, ss(-.03, -.09, y) * .6); c.lerp(N, ss(.05, .03, Math.hypot(Math.abs(x) - .105, y + .035)) * ss(.06, .1, z) * .4); c.lerp(N, ss(.234, .244, z) * .62); }, { ...o, step: .0145, fur: (x, y, z) => .006 * ss(.17, .12, z) * ss(.03, .06, Math.hypot(Math.abs(x) - .068, y - .045)) }));
    for (const s of [1, -1]) { const n = ball(.0115, flat('#a85f58'), s * .021, -.018, .245, 12); n.scale.set(.75, 1.15, .4); h.add(n); }
    h.add(rura(Array.from({ length: 9 }, (_, k) => { const t = k / 4 - 1, x = t * .052, y = -.086 + t * t * .02; return V(x, y, zf(F, x, y) + .001); }), .003, flat('#b0665d')));
    [this.eo, this.es] = oczy(h, F, .068, .046, .0285, { yaw: .4 });
    for (const s of [1, -1]) { const e = new THREE.Group(); e.position.set(s * .092, .128, .035); e.add(bryla('swu' + i, join(.02, ell(0, .035, 0, .05, .058, .014), ell(0, .075, .012, .028, .034, .012)), V(-.08, -.05, -.05), V(.08, .14, .06), (c, x, y, z) => c.copy(P).lerp(N, z > .004 ? .5 : .1), { ...o, step: .011 })); e.rotation.set(.75, s * .3, -s * .35); h.add(e); this.ears.push(e); }
    this.nogi(b, 'swn' + i, .105, .16, -.2, .215, join(.02, cap(V(0, 0, 0), V(0, -.175, 0), .058, .047), ell(0, -.19, .006, .046, .022, .05)), (c, x, y) => c.copy(P).lerp(C('#a8786c'), ss(-.165, -.18, y)), m);
    const T = this.tail = new THREE.Group(); T.position.set(0, .42, -.345); T.add(rura(Array.from({ length: 22 }, (_, k) => { const a = k / 21 * 9; return V(Math.cos(a) * .026 - .026, Math.sin(a) * .026, -k * .0036); }), .0095, new THREE.MeshLambertMaterial({ color: P }))); b.add(T); this.hy = -.12; this.hz = .06; this.hr = .55;
  }
  owca(b, h, i) {
    const dk = i % 4 === 2, W1 = C(dk ? '#e9e2d6' : ['#f8f1e4', '#f4ead8', '#fff', '#efe3cf'][i % 4]), FC = C(dk ? '#5d4a40' : '#ecd6c0'), SK = C('#f3ddcb'), w = this.wool = new THREE.Group(); b.add(w); w.position.set(0, .46, -.02);
    w.add(bryla('ow' + i % 4, welna(.225, .195, .29, .1, 58), V(-.36, -.34, -.44), V(.36, .34, .44), (c, x, y, z) => c.copy(W1).multiplyScalar(.95 + .05 * Math.sin(x * 40 + z * 33)), { fur: .016, sh: 5, step: .02 }));
    const sh = this.shorn = bryla('owg', join(.08, ell(0, .445, -.03, .178, .165, .27), ell(0, .45, .12, .155, .15, .14)), V(-.24, .22, -.36), V(.24, .68, .32), c => c.copy(SK), { fur: .01, sh: 4, step: .018 }); sh.visible = false; b.add(sh);
    h.position.set(0, .6, .25); const F = join(.05, ell(0, .0, .06, .102, .112, .108), cap(V(0, -.03, .1), V(0, -.058, .172), .064, .052));
    h.add(bryla('owh' + dk, F, V(-.16, -.17, -.09), V(.16, .16, .27), (c, x, y, z) => { c.copy(FC); c.lerp(C('#e8a99b'), dk ? 0 : ss(.05, .02, Math.hypot(Math.abs(x) - .07, y + .035)) * .4); c.lerp(C(dk ? '#7d675b' : '#f6e8da'), ss(.15, .2, z) * .7); }, { fur: (x, y, z) => .007 * ss(.03, .06, Math.hypot(Math.abs(x) - .056, y - .018)) * ss(.2, .16, z), sh: 3, step: .0135 }));
    h.add(bryla('owc' + i % 4, welna(.088, .055, .08, .044, 16, 0, .1, .015), V(-.17, -.01, -.14), V(.17, .24, .16), c => c.copy(W1), { fur: .012, sh: 4, step: .014 }));
    const ink = dk ? '#2b1d17' : '#9a6a5e', n = ball(.018, flat(dk ? '#3b2b25' : '#d48f84'), 0, -.034, zf(F, 0, -.034) - .003, 12); n.scale.set(1.15, .7, .5); h.add(n); for (const s of [1, -1]) h.add(rura(Array.from({ length: 7 }, (_, k) => { const t = k / 6, x = s * t * .026, y = -.06 - Math.sin(t * 2.6) * .009; return V(x, y, zf(F, x, y) + .001); }), .0022, flat(ink)));
    [this.eo, this.es] = oczy(h, F, .06, .018, .027, { yaw: .55, ink: dk ? '#e9d6c6' : '#3a241a' });
    for (const s of [1, -1]) { const e = new THREE.Group(); e.position.set(s * .088, .04, .02); e.add(bryla('owu' + s + dk, ell(s * .052, -.004, 0, .062, .027, .015), V(-.14, -.05, -.04), V(.14, .05, .04), (c, x, y, z) => c.copy(FC).lerp(C('#e9b3a2'), z > .004 ? .55 : 0), { fur: .005, sh: 3, step: .011 })); e.rotation.z = -s * .3; h.add(e); this.ears.push(e); }
    this.nogi(b, 'own' + dk, .088, .13, -.17, .33, join(.02, cap(V(0, 0, 0), V(0, -.27, 0), .046, .035), ell(0, -.3, .008, .037, .028, .044)), (c, x, y) => c.copy(FC).lerp(C('#57463c'), ss(-.275, -.29, y))); const T = this.tail = sm(bryla('owt' + i % 4, welna(.03, .04, .03, .024, 9), V(-.09, -.1, -.09), V(.09, .1, .09), c => c.copy(W1), { fur: .012, sh: 4, step: .014 }), 0, .47, -.35); b.add(T); this.hy = -.25; this.hz = .09; this.hr = .62;
  }
  krolik(b, h, i) {
    const [a, w, p] = KROL[i % 5].map(C), o = { fur: .014, sh: 7, step: .0115 }, pl = i % 5 === 0;
    b.add(bryla('kr' + i, join(.05, ell(0, .135, -.055, .108, .115, .128), ell(0, .125, .055, .083, .09, .082), ell(.07, .075, -.08, .045, .062, .07), ell(-.07, .075, -.08, .045, .062, .07)), V(-.16, -.01, -.23), V(.16, .29, .18), (c, x, y, z) => { c.copy(a).lerp(w, Math.max(ss(.08, .04, y), ss(.09, .12, z) * ss(.16, .1, y)) * .85); if (pl) c.lerp(C('#8a6248'), .85 * ss(.02, -.02, Math.hypot(x - .05, y - .2, z + .1) - .075)); }, o));
    h.position.set(0, .22, .09); const F = join(.035, ell(0, .025, .02, .086, .08, .084), ell(.03, -.006, .075, .038, .033, .036), ell(-.03, -.006, .075, .038, .033, .036));
    h.add(bryla('krg' + i, F, V(-.12, -.08, -.1), V(.12, .14, .15), (c, x, y, z) => { c.copy(a).lerp(w, Math.max(ss(.01, -.02, y), ss(.075, .1, z)) * .8); if (pl) c.lerp(C('#8a6248'), .85 * ss(.0, -.03, x + .02) * ss(.0, .03, y) * ss(.07, .03, z)); }, { ...o, step: .0105, fur: (x, y, z) => .012 * ss(.025, .05, Math.hypot(Math.abs(x) - .05, y - .035)) * ss(.115, .08, z) + .0032 * ss(.02, .03, Math.hypot(Math.abs(x) - .05, y - .035)) }));
    const n = ball(.0095, flat('#d98d84'), 0, .012, zf(F, 0, .012) + .002, 12); n.scale.set(1.2, .8, .6); h.add(n); this.nos = n; for (const s of [1, -1]) h.add(rura(Array.from({ length: 7 }, (_, k) => { const t = k / 6, x = s * t * .019, y = -.006 - Math.sin(t * 2.6) * .007; return V(x, y, zf(F, x, y) + .001); }), .0017, flat('#a06a5e')));
    [this.eo, this.es] = oczy(h, F, .05, .035, .0225, { yaw: .65 });
    for (const s of [1, -1]) { const e = new THREE.Group(); e.position.set(s * .036, .085, -.005); e.add(bryla('kru' + i, ell(0, .085, 0, .028, .1, .0135), V(-.05, -.04, -.04), V(.05, .21, .04), (c, x, y, z) => { c.copy(a); if (z > .004) c.lerp(p, .8 * ss(.024, .014, Math.hypot(x, (y - .085) * .26))); }, { fur: .006, sh: 4, step: .0105 })); e.rotation.set(-.18, s * .2, -s * .16); h.add(e); this.ears.push(e); }
    for (const s of [1, -1]) for (const [x, z, k] of [[.042, .1, .8], [.078, -.02, 1.25]]) { const q = ball(.026, new THREE.MeshLambertMaterial({ color: w }), s * x, .02, z, 12); q.scale.set(.85, .72, 1.25 * k); b.add(q); }
    b.add(this.tail = sm(bryla('krt', ell(0, 0, 0, .042, .044, .036), V(-.08, -.08, -.08), V(.08, .08, .08), c => c.copy(C('#fffaf2')), { fur: .02, sh: 7, step: .012 }), 0, .14, -.185)); this.hy = -.085; this.hz = .035; this.hr = .5;
  }
  nogi(b, key, x, zf, zb, y, f, col, mat) { for (const [s, z] of [[1, zf], [-1, zf], [1, zb], [-1, zb]]) { const g = new THREE.Group(); g.position.set(s * x, y, z); g.add(bryla(key, f, V(-.09, -y - .02, -.09), V(.09, .09, .1), col, { mat, step: .014 })); this.root.add(g); this.legs.push(g); } this.ly = y; }
  headPos(v = V(0, 0, 0)) { if (this.goat) return this.goat.headWorld(v); return this.head.getWorldPosition(v); }
  update(dt, a) { // a: sp, eat, happy, lie, look
    const T = time.value; if (this.goat) { const g = this.goat; g.speed = a.sp; g.act = { eat: a.eat, happy: a.happy > 0, sleep: a.lie }; g.look = a.look || null; g.update(dt); return; }
    const mv = clamp(a.sp / .25), e = this.e = damp(this.e, a.eat ? 1 : 0, 6, dt), l = this.l = damp(this.l, a.lie ? 1 : 0, 3, dt), j = this.j = damp(this.j, a.happy > 0 ? 1 : 0, 7, dt), h = this.head, b = this.body; let hx = 0, hy = Math.sin(T * .5 + this.i * 2) * .22 * (1 - e);
    if (a.look && !a.eat) { const v = this.root.worldToLocal(a.look.clone()); hy = clamp(Math.atan2(v.x, v.z), -.9, .9); hx = -clamp(Math.atan2(v.y - .5, Math.hypot(v.x, v.z)), -.3, .45) * .7; }
    this.hy0 = damp(this.hy0 || 0, hy, 6, dt); this.hx0 = damp(this.hx0 || 0, hx, 6, dt); const base = this.kind === 'krolik' ? .22 : this.kind === 'owca' ? .6 : .4, bz = this.kind === 'krolik' ? .09 : this.kind === 'owca' ? .25 : .27;
    if (this.kind === 'krolik') { this.ph += dt * (a.sp > .05 ? 9 : 0); const u = a.sp > .05 ? Math.max(0, Math.sin(this.ph)) : 0, c = a.sp > .05 ? Math.cos(this.ph) : 0; this.up = damp(this.up || 0, u, 30, dt); b.position.y = this.up * .09 + Math.abs(Math.sin(T * 7)) * .035 * j - l * .012; b.rotation.x = -c * .16 * mv; b.scale.set(1, 1 - l * .1, 1); this.nos.scale.y = .8 + .2 * Math.sin(T * 13); this.ears.forEach((q, i) => { const s = i ? -1 : 1; q.rotation.set(-.18 - mv * .75 - l * 1.1 + Math.sin(T * 1.3 + i * 2 + this.i) * .08, s * .2, -s * (.16 + Math.max(0, Math.sin(T * .7 + i * 3 + this.i)) * .22)); }); }
    else { this.ph += dt * (4 + a.sp * 9) * (mv > .02 ? 1 : 0); this.legs.forEach((q, i) => { q.rotation.x = Math.sin(this.ph + [0, Math.PI, Math.PI, 0][i]) * .5 * mv + l * (i < 2 ? -1.35 : 1.35); q.position.y = this.ly - l * (this.ly - .07); }); b.position.y = Math.abs(Math.sin(this.ph)) * .014 * mv - l * (this.ly - .09) + Math.abs(Math.sin(T * 6)) * .025 * j; b.rotation.set(0, 0, Math.sin(this.ph) * .03 * mv); this.ears.forEach((q, i) => { const s = i ? -1 : 1, w = Math.sin(T * 1.6 + i * 2 + this.i) * .07 + Math.sin(T * 14) * .12 * j; if (this.kind === 'swinka') q.rotation.set(.75 + w + Math.sin(this.ph * 2) * .1 * mv, s * .3, -s * .35); else q.rotation.z = -s * (.3 + w); }); }
    h.position.set(0, base + this.hy * e - l * .03, bz + this.hz * e); h.rotation.set(this.hr * e + Math.sin(T * 11) * .07 * e + this.hx0 * (1 - e) + l * .12, this.hy0, Math.sin(T * .9 + this.i) * .05 + Math.sin(T * 5) * .12 * j); if (this.tail) this.tail.rotation[this.kind === 'swinka' ? 'z' : 'y'] = Math.sin(T * 13) * .35 * j + Math.sin(T * 2 + this.i) * .1;
    if ((this.blink -= dt) < 0) this.blink = 1.8 + Math.random() * 3.5; const cl = a.lie || j > .5 || this.blink < .13; this.eo.forEach(q => q.visible = !cl); this.es.forEach(q => q.visible = cl);
  }
  strzyz(p) { if (!this.wool) return; this.shorn.visible = p > 0; this.wool.visible = p < 1; this.wool.scale.setScalar(1 - p * .14); this.tail.position.z = p < 1 ? -.35 : -.31; }
}

/* ---------- gospodarze ---------- */
const SKIN = C('#f4cfb4'), ROZ = C('#eda891');
export const LUDZIE = {
  staszek: { sc: 1.1, hair: '#7d5a3e', brow: '#6b4a34', skin: '#f0c5a6', shirt: '#b9564a', krata: '#f0dccb', pants: '#5b7590', boot: '#6e5a45', hat: 'slomkowy', was: '#8a6446', kombinezon: 1 },
  antoni: { sc: 1.07, hair: '#d8d2c8', brow: '#bdb5aa', skin: '#f1c9ad', shirt: '#f3ead9', vest: '#6d7f4f', pants: '#7a6450', boot: '#5c4a3c', hat: 'kaszkiet', broda: '#e4ded4' },
  halinka: { sc: 1, hair: '#c9c1b8', brow: '#a79d92', skin: '#f5d3bb', shirt: '#a8697a', dress: 1, apron: '#f7efe0', pants: '#cdb7a4', boot: '#8a5f4d', hat: 'chustka', okulary: 1 },
  listonosz: { sc: 1.06, hair: '#7a5236', brow: '#66442c', skin: '#f3cbae', shirt: '#f3ead9', vest: '#3f6c98', pants: '#3b4d68', boot: '#5a4334', hat: 'kaszkiet', czapka: ['#3f6c98', '#2f5378'], torba: 1 },
  zuzia: { sc: .76, head: 1.24, hair: '#b9683a', brow: '#9a5730', skin: '#f8d6bf', shirt: '#e2ab3f', dress: 1, apron: '#f6e6bd', pants: '#f3ede2', boot: '#c05a48', warkocze: 1 },
};
export class Gospodarz {
  constructor(id, zima) {
    const K = this.K = LUDZIE[id], root = this.root = new THREE.Group(), b = this.body = new THREE.Group(); root.scale.setScalar(K.sc); root.add(b); this.eyes = []; this.shut = []; this.ph = 0; this.blink = 1.5;
    const sh = C(K.shirt), pn = C(K.pants), sk = C(K.skin), hr = C(K.hair), hr2 = hr.clone().lerp(C('#fff'), .16), bt = C(K.boot), kr = K.krata && C(K.krata), ap = K.apron && C(K.apron), vs = K.vest && C(K.vest);
    // tułów: sukienka albo koszula ze spodniami
    const tf = K.dress ? join(.1, ell(0, .86, 0, .135, .165, .102), ell(0, .66, 0, .148, .22, .118), ell(0, .46, 0, .2, .2, .165)) : join(.09, ell(0, .87, 0, .15, .16, .108), ell(0, .7, .006, .152, .2, id === 'staszek' ? .145 : .128), ell(0, .52, 0, .145, .13, .122)), lo = K.dress ? .37 : .4, cut = (x, y, z) => Math.max(tf(x, y, z), lo - y);
    const krata = (c, x, y) => { if (kr) c.lerp(kr, .5 * Math.max(ss(.75, .9, Math.sin(x * 95)), ss(.75, .9, Math.sin(y * 95)))); };
    b.add(smooth(cut, V(-.26, .33, -.23), V(.26, 1.08, .23), (c, x, y, z) => {
      c.copy(sh); krata(c, x, y); const ax = Math.abs(x);
      if (K.kombinezon) { const k = Math.max(ss(.715, .705, y), z > 0 ? ss(.098, .092, ax) * ss(.905, .895, y) : 0, ss(.018, .012, Math.abs(ax - .078)) * ss(.8, .82, y)); c.lerp(pn, k); if (z > 0) c.lerp(C('#4b627b'), ss(.052, .047, ax) * ss(.05, .045, Math.abs(y - .79)) * .5); }
      else if (vs) { c.lerp(vs, z > 0 ? ss(.03, .037, ax - Math.max(0, y - .82) * .5) : 1); c.lerp(pn, ss(.575, .565, y)); }
      else if (ap) c.lerp(ap, z > 0 ? Math.max(ss(.125, .118, ax) * ss(.7, .69, y) * ss(.405, .415, y), ss(.075, .068, ax) * ss(.885, .875, y) * ss(.68, .7, y)) : 0), c.lerp(ap, ss(.016, .01, Math.abs(y - .7)));
      if (!K.dress) c.lerp(pn, ss(.56, .55, y));
    }, .0095)); const zs = (x, y) => zf(tf, x, y, .3);
    if (K.kombinezon) for (const s of [1, -1]) b.add(ball(.011, flat('#e0b356'), s * .078, .885, zs(s * .078, .885) + .002, 10)); if (vs) for (const y of [.62, .69, .76]) b.add(ball(.0085, flat('#d8c08a'), .045, y, zs(.045, y) + .002, 10)); if (ap) { const q = mesh(new THREE.SphereGeometry(.05, 16, 8, 0, Math.PI, Math.PI / 2, Math.PI / 2), flat('#' + C(K.apron).multiplyScalar(.92).getHexString()), 0, .6, zs(0, .59) - .012); q.scale.set(1.15, 1, .35); b.add(q); }
    if (K.torba) { const m = flat('#a86a3a'), d = flat('#7d4b27'); b.add(rura([[-.085, .985], [-.045, .93], [.01, .85], [.06, .76], [.1, .67], [.125, .6]].map(([x, y]) => V(x, y, Math.max(-.01, zs(x, y)) + .008)), .011, d)); const q = new THREE.Group(); q.add(box(.2, .16, .075, m, 0, 0, 0, .02), box(.206, .085, .081, d, 0, .04, .002, .018), ball(.011, flat('#e0b356'), 0, .004, .045, 10)); for (const [x, r] of [[-.04, .12], [.035, -.1]]) { const l = box(.11, .08, .004, flat('#fbf3df'), x, .085, -.004, .002); l.rotation.z = r; q.add(l); } q.position.set(.165, .545, .1); q.rotation.y = .55; b.add(q); }
    // głowa jak u pani weterynarz: miękkie policzki, mały nos
    const h = this.head = new THREE.Group(); h.position.set(0, 1.16, .005); h.scale.setScalar(K.head || 1); b.add(h); const nos = id === 'staszek' || id === 'antoni' ? .019 : .013, face = join(.05, ell(0, .008, 0, .142, .148, .134), ell(.052, -.052, .042, .08, .064, .074), ell(-.052, -.052, .042, .08, .064, .074), ell(0, -.022, .138, nos, nos * .9, nos + .002)), hz = (x, y) => zf(face, x, y, .26);
    h.add(smooth(join(.03, face, ell(.142, -.012, -.004, .021, .032, .015), ell(-.142, -.012, -.004, .021, .032, .015), cap(V(0, -.1, -.01), V(0, -.2, -.012), .048, .052)), V(-.19, -.24, -.17), V(.19, .19, .2), (c, x, y, z) => { c.copy(sk); c.lerp(ROZ, ss(.05, .012, Math.hypot(Math.abs(x) - .084, y + .046)) * ss(.03, .07, z) * .8); c.lerp(ROZ, ss(.022, .004, Math.hypot(x, y + .022)) * ss(.12, .14, z) * .45); }, .0125));
    const pas = (x, y, z) => ss(.35, .65, .5 + .5 * Math.sin(Math.atan2(x, z + .3) * 46 + y * 9)), kol = (c, x, y, z) => c.copy(hr).lerp(hr2, pas(x, y, z) * .5), dam = K.dress, hf = dam ? (x, y, z) => Math.max(join(.04, ell(0, .024, -.016, .16, .163, .152), ell(.128, -.03, 0, .034, .075, .05), ell(-.128, -.03, 0, .034, .075, .05))(x, y, z), -join(.02, ell(-.018, -.05, .15, .126, .124, .125), ell(.05, -.04, .15, .1, .12, .12))(x, y, z), -.1 - y + z * .3) : (x, y, z) => Math.max(ell(0, .012, -.02, .155, .152, .148)(x, y, z), z * .9 - .035 - Math.max(0, y - .03) * .9, -.085 - y);
    if (K.warkocze) { const P = [hf]; for (const s of [1, -1]) for (let i = 0; i < 6; i++) P.push(ell(s * (.142 + Math.sin(i * .6) * .02), -.055 - i * .036, .03 + i * .004, .03 - i * .0022, .026, .028 - i * .002)); h.add(smooth(join(.012, ...P), V(-.23, -.31, -.21), V(.23, .23, .19), kol, .0118)); for (const s of [1, -1]) { h.add(sm(ball(.021, flat('#c05a48'), 0, 0, 0, 12), s * .15, -.262, .052)); } }
    else h.add(smooth(dam ? join(.02, hf, ell(0, .135, -.125, .07, .064, .062)) : hf, V(-.2, -.18, -.23), V(.2, .25, .19), kol, .0125));
    const er = .0245, dk = flat(K.brow), lip = flat('#b8605a'), luk = (x0, y0, k, w, r, m) => rura(Array.from({ length: 9 }, (_, i) => { const t = i / 4 - 1, x = x0 + t * w, y = y0 + (1 - t * t) * k; return V(x, y, hz(x, y) + .001); }), r, m); [this.eyes, this.shut] = oczy(h, face, .053, .004, er, { yaw: .32, sy: 1.2, z0: .26 });
    for (const s of [1, -1]) h.add(luk(s * .053, .051, .011, .025, dam ? .0033 : .0058, dk)); if (dam) for (const s of [1, -1]) h.add(luk(s * .053, .026, .0085, .024, .0027, flat('#3a241a'))); h.add(rura(Array.from({ length: 11 }, (_, i) => { const t = i / 5 - 1, x = t * .038, y = -.08 + t * t * .016; return V(x, y, hz(x, y) + .001); }), .0036, lip));
    if (K.was) h.add(smooth(join(.012, ...[1, -1].flatMap(s => [ell(s * .022, -.05, .13, .026, .0125, .014), ell(s * .05, -.054, .112, .02, .0105, .013)])), V(-.09, -.085, .06), V(.09, -.02, .165), (c, x, y, z) => c.copy(C(K.was)).multiplyScalar(.93 + .1 * Math.sin(x * 230)), .008));
    if (K.broda) h.add(smooth((x, y, z) => Math.max(join(.03, ell(0, -.075, .035, .125, .082, .102), ell(0, -.125, .06, .075, .06, .06), ell(.115, -.02, .0, .03, .07, .045), ell(-.115, -.02, 0, .03, .07, .045))(x, y, z), -ell(0, .0, .14, .088, .058, .09)(x, y, z), -ell(0, -.078, .16, .042, .021, .06)(x, y, z)), V(-.17, -.21, -.09), V(.17, .07, .17), (c, x, y, z) => c.copy(C(K.broda)).lerp(C('#fff'), pas(x, y, z) * .35), .0115));
    if (K.okulary) { const m = flat('#8a5f4d'); for (const s of [1, -1]) { const q = mesh(new THREE.TorusGeometry(.034, .0032, 8, 28), m, s * .054, .002, hz(s * .054, .002) + .011); q.rotation.y = s * .3; h.add(q); h.add(rura([V(s * .086, .006, .118), V(s * .125, .008, .07), V(s * .142, .004, .005)], .0028, m)); } h.add(rura([V(.021, .006, .15), V(0, .012, .156), V(-.021, .006, .15)], .003, m)); }
    if (K.hat === 'slomkowy') { const st = wood('#e3c27c'), P = [[.0, .235], [.06, .233], [.1, .215], [.128, .17], [.146, .1], [.16, .093], [.24, .082], [.268, .088], [.268, .08], [.2, .072], [.15, .078]].map(q => new THREE.Vector2(...q)), q = mesh(new THREE.LatheGeometry(P, 40), new THREE.MeshLambertMaterial({ color: '#e6c884', side: THREE.DoubleSide, map: st.map })), t = mesh(new THREE.TorusGeometry(.148, .0125, 8, 40), flat('#b9564a'), 0, .108, 0); t.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(q, t); g.position.y = -.012; g.rotation.x = -.13; g.scale.setScalar(1.08); h.add(g); }
    if (K.hat === 'kaszkiet') { const [k1, k2] = K.czapka || ['#8a7358', '#6f5b45'], B1 = C(k1), f = join(.02, ell(0, .108, -.012, .172, .068, .165), ell(0, .072, .13, .098, .017, .07)); h.add(smooth(f, V(-.21, .03, -.21), V(.21, .2, .24), (c, x, y) => { c.copy(B1); c.lerp(C(k2), (K.czapka ? 0 : .5) * Math.max(ss(.7, .9, Math.sin(x * 70)), ss(.7, .9, Math.sin((y + .3) * 90)))); }, .0125), ball(.013, flat(k2), 0, .177, -.012, 10)); }
    if (K.hat === 'chustka') { const c1 = C('#c96f63'), f = (x, y, z) => Math.max(ell(0, .03, -.012, .166, .17, .158)(x, y, z), -(y - .068 + z * .35), y - .152 - z * .1); h.add(smooth(f, V(-.2, -.02, -.2), V(.2, .22, .19), (c, x, y, z) => { c.copy(c1); c.lerp(C('#fff3e2'), ss(.45, .7, Math.sin(Math.atan2(x, z) * 16) * Math.sin(y * 120))); }, .0115)); }
    if (zima) { const m = flat(id === 'zuzia' ? '#6f93a5' : id === 'halinka' ? '#7f8f5c' : '#c8685a'), q = mesh(new THREE.TorusGeometry(.076, .033, 12, 28), m, 0, 1.005, .004); q.rotation.x = Math.PI / 2; q.scale.set(1.15, 1, 1.15); const e = box(.06, .2, .026, m, .05, .9, zs(.05, .9) + .014, .011); e.rotation.z = .1; b.add(q, e); }
    this.arms = [1, -1].map(s => { const a = new THREE.Group(); a.position.set(s * .137, .955, 0); a.add(smooth(join(.02, cap(V(0, 0, 0), V(s * .02, -.2, 0), .056, .046), cap(V(s * .02, -.2, 0), V(s * .022, -.33, .03), .046, .042)), V(-.1, -.4, -.08), V(.1, .08, .1), (c, x, y) => { c.copy(sh); krata(c, x, y); }), sm(smooth(join(.015, ell(0, -.035, 0, .033, .044, .026), ell(-s * .025, -.022, .014, .012, .023, .012)), V(-.06, -.1, -.05), V(.06, .03, .05), c => c.copy(sk), .01), s * .023, -.35, .034)); b.add(a); return a; });
    this.legs = [1, -1].map(s => { const a = new THREE.Group(); a.position.set(s * .075, .44, 0); const w = K.dress ? 0 : .012; a.add(smooth(join(.02, cap(V(0, 0, 0), V(0, -.24, 0), .058 + w, .05 + w), cap(V(0, -.24, 0), V(0, -.385, 0), .058, .052), ell(0, -.395, .034, .054, .042, .09)), V(-.09, -.46, -.09), V(.09, .08, .16), (c, x, y) => { c.copy(pn); c.lerp(bt, ss(-.215, -.225, y)); c.lerp(C('#5b5348'), ss(-.418, -.426, y) * .7); })); root.add(a); return a; });
  }
  update(dt, a) { // sp: idzie, talk: mówi, wave: macha
    const T = time.value, D = (k, v, s = 7) => this[k] = damp(this[k] || 0, v ? 1 : 0, s, dt), mv = D('mv', a.sp > .1, 9), tk = D('tk', a.talk), w = D('wv', a.wave); this.ph += dt * (3 + a.sp * 4.2) * (mv > .03 ? 1 : 0); const s = Math.sin(this.ph);
    this.legs.forEach((q, i) => { q.rotation.x = (i ? -s : s) * .5 * mv; q.position.y = .44 + Math.max(0, (i ? 1 : -1) * Math.cos(this.ph)) * .025 * mv; }); this.body.position.y = Math.abs(Math.cos(this.ph)) * .016 * mv + Math.sin(T * 1.9) * .003; this.body.rotation.set(mv * .04, s * .05 * mv, 0);
    this.arms.forEach((q, i) => { const k = i ? -1 : 1; q.rotation.set((i ? s : -s) * .4 * mv - (i ? 0 : tk * (.9 + Math.sin(T * 4) * .16)) - (i ? 0 : w * .25), 0, k * (.12 + Math.sin(T * 1.9 + i) * .015) + (i ? 0 : w * (2.35 + Math.sin(T * 9) * .28) + tk * .12)); });
    this.head.rotation.set(tk * Math.sin(T * 4.4) * .04, damp(this.head.rotation.y, a.look || 0, 6, dt), Math.sin(T * 1.2) * .035 + tk * Math.sin(T * 2.4) * .05 + w * .08); if ((this.blink -= dt) < 0) this.blink = 2 + Math.random() * 3; const c = this.blink < .13 || w > .5; this.eyes.forEach(e => e.visible = !c); this.shut.forEach(e => e.visible = c);
  }
}

/* ---------- gospodarstwa ---------- */
// strona i rząd, gospodarz, zwierzęta, przysmaki do karmienia, praca, prezent za przyjaźń
export const SASIEDZI = {
  antoni: { imie: 'Pan Antoni', dop: 'pana Antoniego', szyld: 'Kozy', dom: 'naturalny', s: -1, r: 0, kind: 'koza', n: 3, imiona: ['Balbina', 'Figiel', 'Kropka'], praca: 'karm', co: ['marchew', 'jablko', 'koniczyna'], ile: 6, prac: 'Nakarm kozy', juz: 'Kozy już najedzone', dar: 'marchew', opis: 'Hoduje kozy od czterdziestu lat',
    teksty: ['Balbina znowu otworzyła furtkę nosem. Mądrala!', 'Koza to nie zwierzę, to charakter.', 'Dobre siano poznasz po zapachu. Powąchaj kiedyś.', 'Wieczorem gram im na harmonijce. Figiel przytupuje.', 'Twoja {k} ma błysk w oku. Będą z niej ludzie!'] },
  zuzia: { imie: 'Zuzia', dop: 'Zuzi', szyld: 'Króliki', dom: 'szalwia', s: -1, r: 1, kind: 'krolik', n: 5, imiona: ['Śnieżka', 'Karmelek', 'Popiołek', 'Biszkopt', 'Kakao'], praca: 'karm', co: ['marchew', 'koniczyna', 'gruszka'], ile: 8, prac: 'Nakarm króliki', juz: 'Króliki już chrupią', dar: 'koniczyna', opis: 'Zna każdego królika po uszach',
    teksty: ['Biszkopt umie stawać słupka! Naprawdę!', 'A wiesz, że króliki skaczą, jak są szczęśliwe?', 'Kakao zjadł mi sznurowadło. Nie gniewam się.', 'Czy {k} może kiedyś przyjść się pobawić?', 'Jak dorosnę, będę miała sto królików. Albo sto dwa.'] },
  halinka: { imie: 'Pani Halinka', dop: 'pani Halinki', szyld: 'Owce', dom: 'czerwony', s: 1, r: 0, kind: 'owca', n: 4, imiona: ['Chmurka', 'Bezik', 'Węgielek', 'Pianka'], praca: 'strzyz', prac: 'Ostrzyż owce', juz: 'Owce już ostrzyżone', dar: 'ziola', opis: 'Robi swetry z własnej wełny',
    teksty: ['Z wełny Chmurki robię najcieplejsze skarpety.', 'Węgielek zawsze pierwszy do głaskania.', 'Herbatki? Mam z dzikiej róży.', 'Twojej {k} dobrze byłoby w szaliku.', 'Bezik zasnął dziś na stojąco. Taki leniuszek.'] },
  staszek: { imie: 'Pan Staszek', dop: 'pana Staszka', szyld: 'Świnki', dom: 'naturalny', s: 1, r: 1, kind: 'swinka', n: 4, imiona: ['Truskawka', 'Łatka', 'Pączek', 'Malina'], praca: 'myj', prac: 'Umyj świnki', juz: 'Świnki już czyste', dar: 'jablko', opis: 'Świnki kąpie częściej niż siebie',
    teksty: ['Umyjesz taką, a ona hyc, znowu do błota!', 'Pączek reaguje na imię. Chyba że udaje.', 'Świnka to czyścioszek, tylko błoto jest silniejsze.', 'Truskawka lubi drapanie za uchem.', 'Pozdrów ode mnie {k}!'] },
};
const HW = FARM.w / 2, HD = FARM.d / 2, DOM = { x: 1.7, z: -1.65, w: 1.27, d: 1.02, H: 2.2 }, PRZOD = 1.3;
function plot(s) { // płot z furtką od strony drogi, z imieniem gospodarza widocznym z daleka
  const g = new THREE.Group(), m = wood('#a8845f'), bok = (x1, z1, x2, z2) => { const L = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(-(z2 - z1), x2 - x1), n = Math.max(1, Math.round(L / 1.28)); for (let i = 0; i <= n; i++) { const t = i / n, p = box(.1, .72, .1, m, lerp(x1, x2, t), .33, lerp(z1, z2, t), .022); p.rotation.y = a; g.add(p); if (i < n) for (const y of [.22, .5]) { const q = box(L / n + .06, .07, .045, m, lerp(x1, x2, t + .5 / n), y, lerp(z1, z2, t + .5 / n), .018); q.rotation.y = a; g.add(q); } } };
  bok(-HW, -HD, HW, -HD); bok(-HW, HD, HW, HD); bok(s * HW, -HD, s * HW, HD); bok(-s * HW, -HD, -s * HW, .1); bok(-s * HW, 1.2, -s * HW, HD);
  const f = wood('#c39a6b'); for (const y of [.22, .5]) g.add(box(.045, .07, .96, f, -s * HW, y, .65, .015)); for (let i = 0; i < 5; i++) g.add(box(.03, .52, .09, f, -s * HW - s * .03, .36, .25 + i * .2, .012)); return pack(g);
}
class Zagroda {
  constructor(id) { this.id = id; this.D = SASIEDZI[id]; this.g = new THREE.Group(); this.zw = []; this.t = 0; this.g.name = id; }
  *buduj(zima) {
    const D = this.D, g = this.g, s = D.s; g.add(plot(s)); yield;
    const o = { w: 2.1, d: 1.45, h: 1.1, pk: .78, szyld: 1 }, h = W.house(D.dom, D.szyld, o); h.position.set(0, 0, 0); if (zima) { const q = houseWinter(o); q.traverse(c => c.keep = 1); h.add(q); } pack(h); h.position.set(s * DOM.x, 0, DOM.z); g.add(h); yield;
    this.kor = V(-s * 1.75, 0, -1.95);
    if (D.kind === 'swinka') { const m = new THREE.MeshPhongMaterial({ color: zima ? '#8d8478' : '#6e5138', shininess: 55, specular: '#8a7a66' }), sh = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, r = 1 + .13 * Math.sin(a * 3 + 1) + .07 * Math.sin(a * 5); sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * .95, Math.sin(a) * r * .6); } const q = new THREE.Mesh(new THREE.ShapeGeometry(sh, 30), m); q.rotation.x = -Math.PI / 2; q.position.set(-s * 1.2, .012, -.25); q.receiveShadow = true; g.add(q); const t = new THREE.Group(), w = wood('#8d6a4c'); t.add(box(1.2, .06, .34, w, 0, .1, 0, .02), box(1.2, .2, .05, w, 0, .17, .18, .02), box(1.2, .2, .05, w, 0, .17, -.18, .02), box(.05, .22, .4, w, .6, .16, 0, .02), box(.05, .22, .4, w, -.6, .16, 0, .02), box(1.1, .05, .3, flat('#c9a35a'), 0, .17, 0, .02)); pack(t); t.position.copy(this.kor); g.add(t); }
    else if (D.kind === 'krolik') { const t = new THREE.Group(); for (let i = 0; i < 5; i++) { const k = W.food(i % 2 ? 'koniczyna' : 'marchew'); k.position.set((i - 2) * .17, .06, (i % 2) * .08 - .04); k.rotation.y = i; t.add(k); } t.add(box(1, .1, .42, wood('#b08a62'), 0, .03, 0, .03)); pack(t); t.position.copy(this.kor); g.add(t); }
    else { const t = W.rack(); t.position.copy(this.kor); g.add(t); }
    yield; for (let i = 0; i < D.n; i++) { this.dodaj(i); yield; }
    const p = this.osoba = { rig: new Gospodarz(this.id, zima), pos: V(-s * 2.45, 0, 1.95), h: 0, sp: 0, wt: 3, a: {}, wave: 0, dom: V(-s * 2.45, 0, 1.95), cel: null }; g.add(p.rig.root); yield;
  }
  dodaj(i) { const D = this.D, rig = new Zwierz(D.kind, i), z = { rig, i, sc: rig.root.scale.x, pos: V(R(-2.4, 2.4), 0, R(-.4, 1)), h: R(0, 6.28), sp: 0, wt: R(.5, 4), a: { sp: 0 }, cel: null, happy: 0 }; if (D.praca === 'karm' || i < 9) this.g.add(rig.root); this.zw.push(z); this.stan(); }
  stan() { for (const z of this.zw) { if (this.D.kind === 'swinka') z.rig.dirt.value = this.zrobione ? 0 : z.p != null ? .85 * (1 - z.p) : .85; if (this.D.kind === 'owca') z.rig.strzyz(this.zrobione ? 1 : z.p || 0); } }
  blok(z) { // nie wchodzi w płot, domek, koryto ani w ścieżkę gospodarza
    const s = this.D.s, sn = Math.sin(z.h), cs = Math.cos(z.h), J = this.job; for (const [o, r0] of z.rig.D.c) { const r = r0 * z.sc, x = z.pos.x + sn * o * z.sc, q = z.pos.z + cs * o * z.sc; let dx = 0, dz = 0; const X = HW - .1 - r; if (x > X) dx = X - x; if (x < -X) dx = -X - x; if (q > PRZOD - r) dz = PRZOD - r - q; if (q < -HD + .1 + r) dz = -HD + .1 + r - q;
      const bx = x + dx - s * DOM.x, bz = q + dz - DOM.z, ox = DOM.w + r - Math.abs(bx), oz = DOM.d + r - Math.abs(bz); if (ox > 0 && oz > 0) { if (oz < ox || true) dz += (bz < 0 && ox < oz ? 0 : oz) * Math.sign(bz || 1); if (bz < 0 && ox < oz) dx += ox * Math.sign(bx || 1); }
      const kx = x + dx - this.kor.x, kz = q + dz - this.kor.z, kX = .62 + r, kZ = .24 + r; if (Math.abs(kx) < kX && Math.abs(kz) < kZ) { if (kX - Math.abs(kx) < kZ - Math.abs(kz)) dx += (kX - Math.abs(kx)) * Math.sign(kx || 1); else dz += (kZ - Math.abs(kz)) * Math.sign(kz || 1); }
      z.pos.x += dx; z.pos.z += dz; }
  }
  rozsun() { const Z = this.zw; for (let k = 0; k < 6; k++) { for (let i = 0; i < Z.length; i++) for (let j = i + 1; j < Z.length; j++) { const a = Z[i], b = Z[j]; for (const [o, q] of a.rig.D.c) for (const [u, w] of b.rig.D.c) { const dx = a.pos.x + Math.sin(a.h) * o * a.sc - b.pos.x - Math.sin(b.h) * u * b.sc, dz = a.pos.z + Math.cos(a.h) * o * a.sc - b.pos.z - Math.cos(b.h) * u * b.sc, d = Math.hypot(dx, dz) || .01, over = q * a.sc + w * b.sc + .02 - d; if (over > 0) { const n = over / d * .5; a.pos.x += dx * n; a.pos.z += dz * n; b.pos.x -= dx * n; b.pos.z -= dz * n; } } } for (const z of Z) this.blok(z); } }
  zachodzi() { let m = 0; const Z = this.zw; for (let i = 0; i < Z.length; i++) for (let j = i + 1; j < Z.length; j++) for (const [o, q] of Z[i].rig.D.c) for (const [u, w] of Z[j].rig.D.c) { const a = Z[i], b = Z[j]; m = Math.max(m, q * a.sc + w * b.sc - Math.hypot(a.pos.x + Math.sin(a.h) * o * a.sc - b.pos.x - Math.sin(b.h) * u * b.sc, a.pos.z + Math.cos(a.h) * o * a.sc - b.pos.z - Math.cos(b.h) * u * b.sc)); } return m; }
  cel(z) { const J = this.job; if (J) return V(R(-1.25, 1.25), 0, R(-.15, .85)); if (Math.random() < .3 && this.D.kind !== 'krolik') return V(this.kor.x + R(-.4, .4), 0, this.kor.z + .62); return V(R(-2.7, 2.7), 0, R(-.7, 1)); }
  obrot(z, a, dt, k) { let q = a - z.h; q -= Math.round(q / 6.2832) * 6.2832; z.h += q * (1 - Math.exp(-k * dt)); return Math.abs(q); }
  rusz(z, dt, noc) {
    const J = this.job, D = z.rig.D, a = z.a; z.happy = Math.max(0, z.happy - dt); let v = 0; a.eat = false; a.look = null; a.lie = noc && !J; a.happy = z.happy;
    if (noc && !J) { z.cel = null; z.wt = R(1, 5); }
    else if (z.trzyma) { z.trzyma -= dt; z.cel = null; z.wt = Math.max(z.wt, .6); if (z.trzyma <= 0) z.trzyma = 0; if (z.zje) a.eat = this.D.kind !== 'krolik' && z.trzyma > 9; }
    else if (z.wola) { const d = Math.hypot(z.wola.x - z.pos.x, z.wola.z - z.pos.z); if (this.obrot(z, Math.atan2(z.wola.x - z.pos.x, z.wola.z - z.pos.z), dt, 7) < 1 && d > .42 + D.c[0][0]) v = D.sp * 1.5; a.look = z.wola; }
    else if (z.wt > 0) { z.wt -= dt; a.eat = z.pas && !J; if (J || Math.random() < 0) this.obrot(z, 0, dt, 3); if (z.wt <= 0) { z.cel = this.cel(z); z.ct = 0; } }
    else if (z.cel) { const dx = z.cel.x - z.pos.x, dz = z.cel.z - z.pos.z, d = Math.hypot(dx, dz); z.ct += dt; const far = J && (Math.abs(z.pos.x) > 1.5 || z.pos.z < -.4); if (d < .16 || z.ct > 7) { const k = Math.abs(z.cel.z - this.kor.z - .62) < .01; z.cel = null; z.wt = J ? R(1.5, 3.5) : R(3, 9); z.pas = k || Math.random() < .55; if (k) z.doKor = 1; } else if (this.obrot(z, Math.atan2(dx, dz), dt, 5) < 1.1) v = D.sp * (far ? 2.4 : 1); }
    else z.wt = .1;
    if (z.doKor) { if (z.wt > 0 && !J) this.obrot(z, Math.PI, dt, 5); else z.doKor = 0; }
    z.sp = damp(z.sp, v, 7, dt); z.pos.x += Math.sin(z.h) * z.sp * dt; z.pos.z += Math.cos(z.h) * z.sp * dt; a.sp = z.sp;
  }
  czlowiek(dt, noc, cam) {
    const p = this.osoba, g = this.g; if (!p) return; p.rig.root.visible = !noc || !!this.job; const gosc = this.gosc; p.sp = damp(p.sp, 0, 9, dt); p.wave = Math.max(0, p.wave - dt); p.mow = Math.max(0, (p.mow || 0) - dt);
    const c = V(cam.position.x - g.position.x - p.pos.x, 0, cam.position.z - g.position.z - p.pos.z), kam = Math.atan2(c.x, c.z);
    if (gosc || this.job) { p.cel = null; const d = Math.hypot(p.dom.x - p.pos.x, p.dom.z - p.pos.z); if (d > .1 && !gosc) this.idz(p, p.dom, dt); else this.obrot(p, gosc ? kam : -this.D.s * -1.2, dt, 5); }
    else if (p.cel) { if (this.idz(p, p.cel, dt)) { p.cel = null; p.wt = R(4, 10); } }
    else { p.wt -= dt; const blisko = c.length() < 9; this.obrot(p, blisko ? kam : p.h0 ?? .3, dt, 3); if (blisko && !p.byl) { p.byl = 1; p.wave = 1.8; } if (c.length() > 13) p.byl = 0; if (p.wt < 0) { p.cel = V(-this.D.s * R(-1.2, 2.45), 0, 1.95); p.h0 = Math.PI + R(-.5, .5); } }
    p.rig.root.position.copy(p.pos); p.rig.root.rotation.y = p.h; p.rig.update(dt, { sp: p.sp, talk: p.mow > 0, wave: p.wave > 0 });
  }
  idz(p, t, dt) { const dx = t.x - p.pos.x, dz = t.z - p.pos.z, d = Math.hypot(dx, dz); if (d < .06) return true; if (this.obrot(p, Math.atan2(dx, dz), dt, 6) < 1) { p.sp = damp(p.sp, .85, 14, dt); const m = Math.min(d, p.sp * dt); p.pos.x += dx / d * m; p.pos.z += dz / d * m; } return false; }
  update(dt, noc, cam) { for (const z of this.zw) this.rusz(z, dt, noc); this.rozsun(); for (const z of this.zw) { z.rig.root.position.copy(z.pos); z.rig.root.rotation.y = z.h; z.rig.update(dt, z.a); } this.czlowiek(dt, noc, cam); }
  glowa(z) { return z.rig.headPos(); }
}
export class Farma {
  constructor(scene, zima) { this.scene = scene; this.zima = zima; this.g = new THREE.Group(); scene.add(this.g); this.pens = Object.keys(SASIEDZI).map(k => new Zagroda(k)); this.pens.forEach(p => this.g.add(p.g)); this.fr = new THREE.Frustum(); this.m = new THREE.Matrix4(); this.ustaw(); this.kol = (function* (q) { for (const p of q) yield* p.buduj(zima); })(this.pens); this.gotowa = false; }
  ustaw() { for (const p of this.pens) p.g.position.set(p.D.s * W.farmX(), 0, FARM.rows[p.D.r]); }
  usun() { this.scene.remove(this.g); const wsp = new Set(Object.values(geos)); this.g.traverse(q => { if (q.geometry && !wsp.has(q.geometry)) q.geometry.dispose(); }); }
  znajdz(id) { return this.pens.find(p => p.id === id); }
  // co widać na ekranie, to żyje; reszta czeka
  update(dt, noc, cam, S) {
    if (!this.gotowa && this.kol.next().done) this.gotowa = true; cam.updateMatrixWorld(); this.fr.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const praca = this.pens.find(p => p.job);
    for (const p of this.pens) { const done = S.sas?.[p.id]?.praca === S.day; if (done !== p.zrobione) { p.zrobione = done; p.stan(); } p.g.visible = praca ? p === praca : this.fr.intersectsSphere(new THREE.Sphere(p.g.position.clone().setY(.6), 4.4)); if (p.g.visible) p.update(dt, noc, cam); }
  }
  // gospodarz albo zwierzę pod palcem
  traf(ray) { let b = null, bd = 1e9; const q = V(0, 0, 0), sp = new THREE.Sphere(); for (const p of this.pens) if (p.g.visible) { const t = (c, r, o) => { sp.set(c.add(p.g.position), r); if (ray.intersectSphere(sp, q)) { const d = q.distanceTo(ray.origin); if (d < bd) { bd = d; b = { p, ...o }; } } }; const o = p.osoba; if (o && o.rig.root.visible) for (const y of [.45, .95, 1.3]) t(o.pos.clone().setY(y * o.rig.K.sc), .34, { osoba: 1 }); for (const z of p.zw) t(z.pos.clone().setY(z.rig.D.y * z.sc), .42 * z.sc, { z }); t(V(p.D.s * DOM.x, .9, DOM.z), 1, { osoba: 1 }); } return b; }
  dach(x, z) { let y = 0; for (const p of this.pens) { const a = Math.abs(x - p.g.position.x - p.D.s * DOM.x), b = Math.abs(z - p.g.position.z - DOM.z), m = Math.max(a - DOM.w, b - DOM.d); y = Math.max(y, (DOM.H + .4) * clamp(1 - m / 1.1)); } return y; }
}

/* ---------- pomaganie: karmienie, strzyżenie i mycie palcem ---------- */
let kolo; const dymek = () => { kolo ||= W.canvasTex(128, 128, x => { x.fillStyle = 'rgba(255,253,244,.96)'; x.beginPath(); x.arc(64, 56, 50, 0, 7); x.fill(); x.beginPath(); x.moveTo(50, 98); x.lineTo(64, 124); x.lineTo(78, 98); x.fill(); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: kolo, transparent: true, depthWrite: false })); s.scale.setScalar(.42); s.position.set(0, .01, -.12); return s; };
const jedzenie = k => k === 'gruszka' ? owoc(k) : W.food(k);
export const NAZWA = { marchew: 'marchewkę', jablko: 'jabłko', koniczyna: 'koniczynę', gruszka: 'gruszkę' };
export class Pomoc {
  constructor(p, K) { this.p = p; this.K = K; this.typ = p.D.praca; this.got = 0; this.ile = this.typ === 'karm' ? p.D.ile : p.zw.length; this.objs = []; p.job = this; const g = p.g;
    for (const z of p.zw) { z.p = 0; z.wt = 0; z.cel = p.cel(z); z.ct = 0; z.trzyma = 0; z.zje = null; }
    if (this.typ === 'karm') { this.kosze = p.D.co.map((k, i) => { const o = new THREE.Group(), w = wood('#b08a62'); o.add(box(.56, .16, .4, w, 0, .08, 0, .025), box(.5, .02, .34, flat('#6b4c33'), 0, .165, 0, .008)); for (let j = 0; j < 3; j++) { const f = jedzenie(k); f.scale.multiplyScalar(1.15); f.position.set((j - 1) * .15, .165, (j % 2) * .08 - .03); f.rotation.y = j * 1.3; o.add(f); } o.position.set((i - 1) * .74, 0, 1.74); g.add(o); this.objs.push(o); return { k, o }; }); p.zw.forEach((z, i) => this.chce(z, i)); }
    p.stan(); }
  chce(z, i = Math.random() * 9 | 0) { const k = this.p.D.co[(i + (z.chc ? 0 : 0)) % 3], b = z.b = new THREE.Group(), f = jedzenie(k); f.scale.multiplyScalar(1.25); f.position.y = -.05; f.rotation.set(.5, .4, 0); b.add(dymek(), f); f.traverse(q => q.castShadow = false); b.scale.setScalar(.01); this.p.g.add(b); this.objs.push(b); z.chc = k; }
  down(x, y) { this.f = { x, y }; if (this.typ !== 'karm') return this.trze(x, y, 0); let b = null, bd = 74; for (const q of this.kosze) { const s = this.K.ekran(q.o.position.clone().add(this.p.g.position).setY(.2)), d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; b = q; } } if (!b || this.w) return; const o = jedzenie(b.k); o.scale.multiplyScalar(1.35); o.position.copy(b.o.position).setY(.3); this.p.g.add(o); this.objs.push(o); this.w = { k: b.k, o, dom: b.o.position.clone().setY(.2) }; this.K.snd('pluck'); }
  move(x, y) { const d = this.f ? Math.hypot(x - this.f.x, y - this.f.y) : 0; this.f = { x, y }; if (this.typ !== 'karm') this.trze(x, y, d); }
  up() { this.f = null; if (this.w && !this.w.je) this.w.wraca = 1; }
  usun(o) { o.removeFromParent(); this.objs = this.objs.filter(q => q !== o); }
  trze(x, y, d) { const h = this.K.farma.traf(this.K.promien(x, y)); if (!h?.z || h.p !== this.p) return; const z = h.z; z.trzyma = .5; if (z.p >= 1) return; z.p = Math.min(1, z.p + Math.min(d, 60) * .0013); z.happy = .25; if (this.typ === 'strzyz' && z.p >= 1) z.happy = 2; this.p.stan(); const c = z.pos.clone().add(this.p.g.position).setY(z.rig.D.y + .1); if ((this.ds = (this.ds || 0) + d) > 42) { this.ds = 0; this.K.snd(this.typ === 'strzyz' ? 'snip' : 'brush'); this.K.parts.emit(this.typ === 'strzyz' ? 'snow' : 'drop', c, this.typ === 'strzyz' ? 2 : 3, { size: this.typ === 'strzyz' ? .15 : .08, g: 2.2, vy: 1, vx: 1.2, spread: .2, life: 1 }); }
    if (z.p >= 1) { this.got++; z.happy = 2.5; this.K.parts.emit(this.typ === 'strzyz' ? 'snow' : 'star', c, 9, { size: .16, spread: .3, vy: .6 }); this.K.parts.emit('heart', c.clone().setY(z.rig.D.top), 2); this.K.snd('level'); this.K.glos(this.p.D.kind); this.K.tekst(); } }
  tick(dt) {
    const p = this.p, K = this.K, w = this.w;
    if (w) { const g = p.g.position; if (w.je) { w.t -= dt; const z = w.je, h = p.glowa(z).sub(g); w.o.position.lerp(h.add(V(Math.sin(z.h) * .16, -.06, Math.cos(z.h) * .16)), 1 - Math.exp(-14 * dt)); w.o.scale.multiplyScalar(1 - dt * .9); if ((w.m = (w.m || 0) - dt) < 0) { w.m = .24; K.snd('munch'); K.parts.emit('leaf', w.o.position.clone().add(g), 1, { size: .035, g: 3, vy: .3, spread: .03 }); } if (w.t <= 0) { this.usun(w.o); this.usun(z.b); z.b = null; z.zje = null; z.trzyma = 1.2; z.happy = 1.4; this.got++; K.parts.emit('heart', p.glowa(z).setY(z.rig.D.top), 3); K.snd('coin'); K.glos(p.D.kind); K.tekst(); if (this.got + p.zw.filter(q => q.b).length < this.ile) z.nowe = 1.4; this.w = null; for (const q of p.zw) q.wola = null; } }
      else if (w.wraca) { w.o.position.lerp(w.dom, 1 - Math.exp(-12 * dt)); for (const q of p.zw) q.wola = null; if (w.o.position.distanceTo(w.dom) < .08) { this.usun(w.o); this.w = null; } }
      else if (this.f) { const r = K.promien(this.f.x, this.f.y - 30), t = (.42 - r.origin.y) / r.direction.y, q = V(r.origin.x + r.direction.x * t - g.x, .42, r.origin.z + r.direction.z * t - g.z); q.x = clamp(q.x, -HW, HW); q.z = clamp(q.z, -HD, 2.2); w.o.position.lerp(q, 1 - Math.exp(-18 * dt)); w.o.rotation.y += dt; for (const z of p.zw) { const h = p.glowa(z).sub(g), d = Math.hypot(h.x - w.o.position.x, h.z - w.o.position.z), ok = z.chc === w.k && z.b; z.wola = ok && d < 1.7 ? w.o.position : null; if (d < .36 && ok) { w.je = z; w.t = .85; z.trzyma = 9; z.zje = 1; break; } if (d < .36 && z.b && (z.nie || 0) < K.t()) { z.nie = K.t() + 1.6; K.snd('chirp'); K.napis(`${p.D.imiona[z.i]} woli ${NAZWA[z.chc]}`); } } } }
    for (const z of p.zw) { if (z.nowe && (z.nowe -= dt) <= 0) { z.nowe = 0; this.chce(z); } if (z.b) { z.b.position.copy(z.pos).setY(z.rig.D.top * (p.D.kind === 'krolik' ? 1 : z.sc) + .16 + Math.sin(time.value * 2 + z.i) * .02); z.b.scale.setScalar(damp(z.b.scale.x, 1, 8, dt)); z.b.quaternion.copy(K.cam.quaternion); } }
    if (this.got >= this.ile && (this.kon = (this.kon || 0) + dt) > 1.5) return true;
  }
  koniec() { for (const o of [...this.objs]) o.removeFromParent(); for (const z of this.p.zw) { z.p = null; z.b = z.wola = z.zje = z.nowe = null; z.trzyma = 0; } this.p.job = null; this.p.stan(); }
}
