// Szop pracz: mały, puszysty łakomczuch, który podkrada siano z paśnika.
import * as THREE from 'three';
import { surfaceNets, furMaterial, eyeTexture, time, damp } from './goat.js';
import * as W from './world.js';
const { V } = W, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const C = c => new THREE.Color(c), GREY = C('#a39a92'), DARK = C('#5b4d45'), PAW = C('#4a3d37'), CREAM = C('#f6eee2'), BACK = C('#857a72'), PINK = C('#d9a296');
export const ell = (x, y, z, a, b, c) => (X, Y, Z) => { const p = (X - x) / a, q = (Y - y) / b, r = (Z - z) / c, k = Math.hypot(p, q, r), g = Math.hypot(p / a, q / b, r / c); return g < 1e-6 ? -Math.min(a, b, c) : k * (k - 1) / g; };
export const cap = (a, b, r1, r2) => { const D = b.clone().sub(a), L = D.lengthSq(); return (x, y, z) => { const px = x - a.x, py = y - a.y, pz = z - a.z, t = clamp((px * D.x + py * D.y + pz * D.z) / L); return Math.hypot(px - D.x * t, py - D.y * t, pz - D.z * t) - lerp(r1, r2, t); }; };
export const join = (k, ...P) => (x, y, z) => { let v = 9; for (const p of P) { const b = p(x, y, z), q = Math.max(k - Math.abs(v - b), 0) / k; v = Math.min(v, b) - q * q * k * .25; } return v; };
const SH = 14, geos = {}, dirt = { value: 0 }; let mat;
// futrzana część: kształt, kolor i długość włosa w każdym punkcie
export function part(key, f, lo, hi, col, fur) {
  const G = geos[key] ||= (() => { const { pos, idx } = surfaceNets(f, lo, hi, .013), n = pos.length / 3, N = [], K = [], F = [], e = .003, c = new THREE.Color(); for (let i = 0; i < n; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], g = V(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(); N.push(g.x, g.y, g.z); c.copy(GREY); col(c, x, y, z); c.multiplyScalar(lerp(.78, 1, ss(-.9, .2, g.y))); K.push(c.r, c.g, c.b); F.push(typeof fur === 'number' ? fur : fur(x, y, z)); }
    const set = (g, all) => { g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (all) { g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('aFur', new THREE.Float32BufferAttribute(F, 1)); g.setAttribute('aShell', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: SH }, (_, i) => i / (SH - 1))), 1)); g.instanceCount = SH; } return g; };
    return [set(new THREE.InstancedBufferGeometry(), true), set(new THREE.BufferGeometry())]; })();
  const q = new THREE.Group(), m = new THREE.Mesh(G[0], mat ||= furMaterial({ uDirt: dirt })), s = new THREE.Mesh(G[1], new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); m.frustumCulled = s.frustumCulled = false; m.receiveShadow = s.castShadow = true; q.add(m, s); return q;
}
export class Szop {
  constructor() {
    const root = this.root = new THREE.Group(), hip = this.hip = new THREE.Group(); root.scale.setScalar(1.3); hip.position.set(0, .15, -.07); root.add(hip);
    hip.add(part('body', join(.07, ell(0, .035, .0, .115, .112, .125), ell(0, .04, .13, .092, .09, .11), cap(V(0, .05, .16), V(0, .085, .215), .07, .06)), V(-.16, -.12, -.17), V(.16, .2, .32), (c, x, y, z) => { c.lerp(BACK, ss(.05, .0, Math.abs(x)) * ss(.08, .13, y) * .8); c.lerp(CREAM, ss(-.005, -.05, y) * .75); }, .027));
    const head = this.head = new THREE.Group(); head.position.set(0, .125, .23); hip.add(head);
    const hf = join(.05, ell(0, .02, 0, .112, .098, .098), ell(.062, -.008, .02, .062, .055, .06), ell(-.062, -.008, .02, .062, .055, .06), cap(V(0, -.018, .06), V(0, -.028, .128), .05, .03));
    head.add(part('head', hf, V(-.17, -.12, -.14), V(.17, .16, .2), (c, x, y, z) => {
      const ax = Math.abs(x), fr = ss(-.01, .04, z), mask = fr * ss(.012, .03, ax) * ss(.052, .034, y + ax * .3) * ss(-.052, -.03, y + ax * .25), brow = fr * ss(.034, .05, y + ax * .3) * ss(.098, .08, y + ax * .3) * ss(.012, .035, ax);
      c.lerp(CREAM, Math.max(brow, ss(-.012, -.03, y) * fr, ss(.085, .1, z) * ss(-.0, -.012, y)) * .95); c.lerp(DARK, mask * .86); c.lerp(BACK, ss(.02, .006, ax) * ss(.0, .03, y) * fr * .7);
    }, (x, y, z) => .017 * ss(.12, .06, z) * Math.min(...[1, -1].map(s => ss(.025, .05, Math.hypot(x - s * .05, y - .016, z - .085)))) + .003));
    this.ears = [1, -1].map(s => { const e = new THREE.Group(); e.position.set(s * .072, .092, -.012); e.add(part('ear', ell(0, .022, 0, .033, .038, .017), V(-.07, -.04, -.05), V(.07, .09, .05), (c, x, y, z) => { c.lerp(z > .006 ? PINK : DARK, z > .006 ? .55 : .5); c.lerp(CREAM, ss(.024, .032, Math.hypot(x, y - .022)) * .85); }, .006)); e.rotation.z = -s * .35; head.add(e); return e; });
    // duże, łagodne oczy z błyskiem, czarny nosek i uśmiech
    const er = .0265, et = eyeTexture(), wm = new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), dk = new THREE.MeshPhongMaterial({ color: '#2b2220', shininess: 70, specular: '#777' }); this.eyes = [];
    for (const s of [1, -1]) { const e = new THREE.Group(), g = new THREE.SphereGeometry(er, 20, 16), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, .5 + p.getX(i) / er * .5, .5 + p.getY(i) / er * .5); e.add(new THREE.Mesh(g, new THREE.MeshPhongMaterial({ map: et, shininess: 40, specular: '#1c1c1c' }))); for (const [r, x, y] of [[.3, -.22, .4], [.14, .32, -.28]]) { const q = new THREE.Mesh(new THREE.SphereGeometry(er * r, 10, 8), wm); q.position.set(x * er, y * er, Math.sqrt(1 - x * x - y * y) * er * .97); q.scale.z = .4; e.add(q); } let z = .2; for (let i = 0; i < 40; i++) z -= hf(s * .048, .016, z) * .7; e.position.set(s * .048, .016, z - .011); e.rotation.y = s * .42; e.scale.set(.95, 1.12, .8); head.add(e); this.eyes.push(e); }
    const no = new THREE.Mesh(new THREE.SphereGeometry(.0165, 16, 12), dk); no.position.set(0, -.012, .157); no.scale.set(1.15, .8, .75); head.add(no);
    for (const s of [1, -1]) { const pts = Array.from({ length: 9 }, (_, i) => { const t = i / 8, x = s * t * .024, y = -.041 - Math.sin(t * 2.6) * .008; let z = .2; for (let k = 0; k < 40; k++) z -= hf(x, y, z) * .7; return V(x, y, z + .0025); }); head.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, .0021, 6), dk)); }
    // łapki i pasiasty ogon
    const limb = (k, L, r) => part(k, join(.03, cap(V(0, 0, 0), V(0, -L, 0), r * 1.35, r), ell(0, -L - .004, .016, r * 1.1, r * .8, r * 1.5)), V(-.09, -L - .06, -.08), V(.09, .08, .1), (c, x, y) => c.lerp(PAW, ss(-L * .5, -L * .85, y) * .9), (x, y) => .004 + .014 * ss(-L * .9, -L * .3, y));
    this.arms = [1, -1].map(s => { const a = new THREE.Group(); a.position.set(s * .066, .0, .165); a.add(limb('arm', .115, .024)); hip.add(a); return a; });
    this.legs = [1, -1].map(s => { const a = new THREE.Group(); a.position.set(s * .075, .125, -.075); a.add(limb('leg', .095, .03)); root.add(a); return a; });
    const tail = this.tail = new THREE.Group(); tail.position.set(0, .07, -.1); hip.add(tail); tail.add(part('tail', join(.05, cap(V(0, 0, 0), V(0, .04, -.13), .036, .056), cap(V(0, .04, -.13), V(0, .115, -.26), .056, .036)), V(-.12, -.1, -.37), V(.12, .22, .09), (c, x, y, z) => { const d = -z + y * .35, k = (d % .068) / .068; c.lerp(DARK, d > .26 ? .92 : ss(.42, .52, k) * ss(1, .92, k) * .9); }, .03));
    this.hay = W.food('siano'); this.hay.scale.setScalar(.72); this.hay.position.set(0, -.085, .17); this.hay.visible = false; head.add(this.hay);
    this.up = this.vup = this.sad = this.wave = this.ph = this.sp = 0; this.blink = 2;
  }
  // up: stoi na tylnych łapkach, dig: grzebie w sianie, sad: robi smutne oczka, wave: macha
  update(dt, a) {
    const T = time.value, up = this.up = damp(this.up, a.up ? 1 : 0, 8, dt), sad = this.sad = damp(this.sad, a.sad ? 1 : 0, 8, dt), w = this.wave = damp(this.wave, a.wave ? 1 : 0, 9, dt), dig = this.dg = damp(this.dg || 0, a.dig ? 1 : 0, 9, dt), hug = this.hg = damp(this.hg || 0, a.hug ? 1 : 0, 9, dt); this.ph += dt * (4 + a.sp * 9) * (a.sp > .03 ? 1 : 0); const mv = clamp(a.sp / .4), run = clamp((a.sp - .9) / .8), s = Math.sin(this.ph);
    this.hip.position.y = .15 + up * .02 + Math.abs(s) * .02 * mv * (1 + run); this.hip.rotation.set(-up * 1.12 + Math.sin(this.ph * 2) * .05 * mv, 0, s * .07 * mv + Math.sin(T * 2.2) * .03 * up); this.head.rotation.set(up * .98 + dig * .35 + sad * .16 + (1 - up) * .1 - run * .12, a.look * .7 + Math.sin(T * 1.3) * .12 * (1 - dig), Math.sin(T * 1.9) * .07 + sad * .2); this.head.position.y = .125 + up * .02;
    this.arms.forEach((q, i) => { const k = i ? -1 : 1, g = this.ph + (i ? Math.PI : 0); q.rotation.set(lerp(Math.sin(g) * (.6 + run * .3) * mv, .1 - dig * (.75 + Math.sin(T * 16 + i * 3) * .4) - hug * .85, up) - (i ? 0 : w * (1.7 + Math.sin(T * 1) * .1)), 0, lerp(0, k * (.35 - dig * .4 - hug * .75), up) + (i ? 0 : w * (.55 + Math.sin(T * 13) * .35))); });
    this.legs.forEach((q, i) => q.rotation.set(Math.sin(this.ph + (i ? 0 : Math.PI) + run * 1.2) * (.6 + run * .3) * mv, 0, (i ? -1 : 1) * up * .12));
    this.tail.rotation.set(-up * -.75 + Math.sin(T * 2.4) * .08 + mv * .12, Math.sin(T * 3 + this.ph) * (.22 + .2 * mv), 0); this.ears.forEach((e, i) => { const k = i ? -1 : 1; e.rotation.z = -k * (.35 + sad * .75) + Math.sin(T * 1.7 + i) * .04; });
    if ((this.blink -= dt) < 0) this.blink = 1.6 + Math.random() * 3; const cl = this.blink < .13 ? .12 : 1; this.eyes.forEach(e => { e.scale.y = 1.12 * cl * (1 + sad * .14); e.scale.x = .95 * (1 + sad * .12); });
  }
}
