// Większe ozdoby, na które warto odkładać stokrotki.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as W from './world.js';
import { pack } from './budynki.js';
const { V, C, rr, mesh, box, cyl, ball, wood, flat, canvasTex } = W;
const kwiatki = (n, at, cols, s = .05) => { const P = {}, L = []; for (let i = 0; i < n; i++) { const p = at(i), q = new THREE.SphereGeometry(s * rr(.8, 1.2), 9, 7); q.translate(p.x, p.y, p.z); (P[cols[i % cols.length]] ||= []).push(q); const l = new THREE.SphereGeometry(s * 1.15, 7, 5); l.scale(1, .6, 1); l.translate(p.x + rr(-.06, .06), p.y - .03, p.z + rr(-.06, .06)); L.push(l); } const g = new THREE.Group(); for (const c in P) g.add(mesh(mergeGeometries(P[c]), flat(c))); g.add(mesh(mergeGeometries(L), flat('#6f9146'))); return g; };
function fontanna() {
  const g = new THREE.Group(), s = flat('#b5ada1'), s2 = flat('#a39c92'), st = new THREE.Group(), prof = p => mesh(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 40), s);
  st.add(prof([[.001, .05], [.72, .05], [.72, .3], [.84, .3], [.86, .24], [.82, 0]]), prof([[.12, .05], [.1, .3], [.07, .62], [.14, .7], [.36, .76], [.4, .84], [.35, .84], [.1, .78]]), cyl(.05, .07, .4, s2, 0, .95, 0, 18), ball(.09, s, 0, 1.17, 0, 18)); g.add(pack(st));
  const m = new THREE.MeshPhongMaterial({ color: '#7fb9c6', transparent: true, opacity: .85, shininess: 120, specular: '#cfe9ee' }); for (const [r, y] of [[.72, .24], [.35, .82]]) { const w = new THREE.Mesh(new THREE.CircleGeometry(r, 36).rotateX(-Math.PI / 2), m); w.position.y = y; g.add(w); }
  const D = new THREE.InstancedMesh(new THREE.SphereGeometry(.022, 7, 6), new THREE.MeshPhongMaterial({ color: '#d5eef2', transparent: true, opacity: .9, shininess: 120 }), 72), M = new THREE.Matrix4(); D.frustumCulled = false; g.add(D); g.tick = t => { for (let i = 0; i < 72; i++) { const k = i % 2, u = (t * .9 + i * .381) % 1, a = (i >> 1) / 36 * 6.283 * 3, r = k ? .1 + u * .24 : .34 + u * .3, y = k ? 1.2 + u * .5 - u * u * .86 : .84 + u * .12 - u * u * .7; M.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r); D.setMatrixAt(i, M); } D.instanceMatrix.needsUpdate = true; }; g.tick(0); return g;
}
function pergola() {
  const g = new THREE.Group(), T = wood('#f0e7d6'); for (const x of [-.75, .75]) for (const z of [-.22, .22]) g.add(box(.08, 1.75, .08, T, x, .86, z, .015)); for (const x of [-.75, .75]) for (let i = 0; i < 5; i++) g.add(box(.03, .03, .42, T, x, .3 + i * .3, 0, .006));
  const y = a => 1.7 + Math.sin(a) * .42, X = a => -Math.cos(a) * .78; for (const z of [-.22, .22]) g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => V(X(i / 12 * Math.PI), y(i / 12 * Math.PI), z))), 30, .035, 8), T)); for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * Math.PI; g.add(box(.04, .03, .54, T, X(a), y(a) + .03, 0, .006)); } pack(g);
  g.add(kwiatki(170, i => { const u = i / 170 * 2.9 - .95, z = rr(-.3, .3); if (u < 0) return V(-.78 + rr(-.1, .1), 1.7 + u * 1.65, z); if (u > 1) return V(.78 + rr(-.1, .1), 1.7 - (u - 1) * 1.65, z); const a = u * Math.PI; return V(X(a) + rr(-.05, .05), y(a) + rr(-.02, .12), z); }, ['#d9695b', '#f3c9c0', '#fbf1e6', '#c9524c'], .055)); return g;
}
function altanka() {
  const g = new THREE.Group(), T = wood('#f0e7d6'), R = 1.05; g.add(cyl(R + .12, R + .16, .12, wood('#b98d62'), 0, .06, 0, 6)); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832, x = Math.sin(a) * R, z = Math.cos(a) * R; g.add(box(.09, 1.6, .09, T, x, .9, z, .02)); const b = a + Math.PI / 6, c = Math.cos(Math.PI / 6) * R; const L = box(R * .98, .08, .05, T, Math.sin(b) * c, 1.66, Math.cos(b) * c, .015); L.rotation.y = b; g.add(L); if (i !== 0 && i !== 5) { for (const y of [.36, .62]) { const q = box(R * .96, .05, .04, T, Math.sin(b) * c, y, Math.cos(b) * c, .01); q.rotation.y = b; g.add(q); } for (let k = -2; k < 3; k++) { const q = box(.035, .3, .03, T, Math.sin(b) * c + Math.cos(b) * k * .17, .48, Math.cos(b) * c - Math.sin(b) * k * .17, .006); q.rotation.y = b; g.add(q); } } }
  for (let k = 0; k < 7; k++) { const u = k / 7, r = (R + .24) * (1 - u) + .04, n = 6 * Math.max(1, 5 - k * .7 | 0); for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.2832, q = box(6.2832 * r / n * .99, .035, .3, wood(['#7f9c86', '#8ba892', '#74917c'][(i * 7 + k) % 3]), Math.sin(a) * r, 1.74 + u * .85, Math.cos(a) * r, .01); q.rotation.order = 'YXZ'; q.rotation.set(.62, a, 0); g.add(q); } } g.add(ball(.08, flat('#d8a94a'), 0, 2.68, 0, 14), cyl(.3, .24, .05, wood('#a9764f'), 0, .5, 0, 24), cyl(.05, .07, .4, wood('#8a6243'), 0, .3, 0, 12)); pack(g);
  const v = W.food('jablko'); v.position.set(.1, .52, .05); g.add(v); return g;
}
function balon() { // balon na uwięzi, delikatnie się kołysze
  const g = new THREE.Group(), b = new THREE.Group(), t = canvasTex(512, 16, x => { ['#cf6a58', '#f6ecd9', '#e2ab4c', '#f6ecd9', '#7fa08a', '#f6ecd9', '#6f93a5', '#f6ecd9'].forEach((c, i) => { x.fillStyle = c; x.fillRect(i * 64, 0, 65, 16); }); });
  const pts = []; for (let i = 0; i <= 30; i++) { const u = i / 30, a = u * Math.PI; pts.push(new THREE.Vector2(Math.max(.13 * (1 - u) + .001, Math.sin(a) ** .8 * .95 * (1 - .3 * (1 - u) ** 2)), .1 + u * 2.15)); } const q = mesh(new THREE.LatheGeometry(pts, 48), new THREE.MeshLambertMaterial({ map: t, side: 2 })); b.add(q);
  const K = wood('#b98d62'); b.add(box(.42, .3, .42, K, 0, -.55, 0, .04), box(.48, .05, .48, wood('#8a6243'), 0, -.39, 0, .02)); for (const x of [-.2, .2]) for (const z of [-.2, .2]) { const c = cyl(.008, .008, .62, flat('#6b4d38'), x * .85, -.1, z * .85, 5); b.add(c); } for (let i = 0; i < 4; i++) { const a = i * 1.571 + .4; b.add(ball(.05, flat('#d9c59f'), Math.cos(a) * .25, -.55, Math.sin(a) * .25, 10)); } g.add(b);
  const rope = cyl(.012, .012, 1, flat('#8a7358'), 0, .5, 0, 6), pal = cyl(.05, .06, .26, wood('#8a6243'), 0, .12, 0, 10); g.add(rope, pal); g.kosz = b; g.tick = T => { b.position.set(Math.sin(T * .5) * .13, 2.75 + Math.sin(T * .8) * .08, Math.cos(T * .4) * .1); b.rotation.set(Math.sin(T * .6) * .03, T * .06, Math.cos(T * .5) * .03); const p = b.position, y = p.y - .7; rope.scale.y = Math.hypot(p.x, y - .2, p.z); rope.position.set(p.x / 2, .2 + (y - .2) / 2, p.z / 2); rope.rotation.set(p.z / y, 0, -p.x / y); }; g.tick(0); return g;
}
Object.assign(W.DECOR, {
  pergola: { name: 'Różana pergola', price: 260, r: .85, make: pergola, th: [1.05, 1.3] },
  fontanna: { name: 'Fontanna', price: 420, r: .92, make: fontanna, th: [.6, 1.05] },
  altanka: { name: 'Altanka', price: 680, r: 1.25, make: altanka, th: [1.3, 1.75] },
  balon: { name: 'Balon na uwięzi', price: 950, r: .35, make: balon, th: [2.75, 2.6] },
});
