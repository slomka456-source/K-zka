// Prawdziwe jedzenie w zagrodzie: koryto na karmę oraz stojak z lizawką i ziołami.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as W from './world.js';
import { pack } from './budynki.js';
import { item } from './zdrowie.js';
const { V, rr, mesh, box, cyl, ball, wood, flat, canvasTex } = W;
// karma: nazwa, cena, opis, kolory, dodatkowa potrzeba
export const FEED = {
  pasza: ['Pasza', 14, 'Granulki na co dzień', ['#b98a50', '#a87a45', '#8f9a52'], 'sleep'],
  owies: ['Płatki owsiane', 11, 'Chrupiące i lekkie', ['#ead9b0', '#dcc795', '#f2e6c8'], 'fun'],
  warzywa: ['Mieszanka warzywna', 16, 'Marchew, jabłka i zielenina', ['#e58a3c', '#d9604a', '#8db65a', '#f3e3b8'], 'water'],
};
export const SEG = 6, LEN = 1.5, segX = i => (i + .5) / SEG * LEN - LEN / 2;
export const bitGeo = k => k === 'pasza' ? new THREE.CapsuleGeometry(.0115, .022, 3, 7) : k === 'owies' ? new THREE.SphereGeometry(.018, 8, 6).scale(1, .28, .72) : k === 'warzywa' ? new RoundedBoxGeometry(.046, .024, .036, 2, .009) : new THREE.SphereGeometry(.011, 8, 6);
const VIT = ['#e0745f', '#efb24a', '#8db65a', '#d98aa0', '#7fa9c4'];
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), O = V(0, 0, 0);
function trough() {
  const g = new THREE.Group(), m = wood('#b98d62'), k = wood('#86623f'), L = LEN + .1;
  g.add(box(L, .03, .2, m, 0, .165, 0, .01)); for (const s of [1, -1]) { const q = box(L, .2, .032, m, 0, .25, s * .142, .012); q.rotation.x = s * .32; g.add(q); g.add(box(L + .06, .032, .05, k, 0, .347, s * .176, .014)); }
  for (const s of [1, -1]) { g.add(box(.036, .2, .33, k, s * (L / 2), .255, 0, .012)); for (const z of [.13, -.13]) { const q = box(.06, .24, .06, k, s * (L / 2 - .15), .1, z, .015); q.rotation.x = z > 0 ? -.2 : .2; g.add(q); } g.add(box(.05, .045, .3, k, s * (L / 2 - .15), .12, 0, .01)); }
  pack(g); const nx = 24, nz = 6, sg = new THREE.PlaneGeometry(LEN, .29, nx, nz).rotateX(-Math.PI / 2), P = sg.attributes.position; sg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.count * 3), 3)); const bed = mesh(sg, new THREE.MeshLambertMaterial({ vertexColors: true })); bed.castShadow = false; g.add(bed);
  const N = 270, pts = Array.from({ length: N }, () => ({ x: rr(-.5, .5) * (LEN - .03), z: rr(-1, 1), a: rr(0, 6.3), b: rr(-.6, .6), c: rr(-.6, .6), y: rr(-.004, .008), s: rr(.85, 1.2) })), I = {}, c = new THREE.Color();
  for (const f of [...Object.keys(FEED), 'wit']) { const n = f === 'wit' ? 60 : N, q = I[f] = new THREE.InstancedMesh(bitGeo(f), new THREE.MeshLambertMaterial(), n), C = f === 'wit' ? VIT : FEED[f][3]; for (let i = 0; i < n; i++) q.setColorAt(i, c.set(C[i % C.length]).multiplyScalar(rr(.94, 1.04))); q.frustumCulled = false; q.receiveShadow = true; g.add(q); }
  const lv = (v, x) => { const u = Math.min(SEG - 1, Math.max(0, (x / LEN + .5) * SEG - .5)), i = Math.floor(u), f = u - i, s = f * f * (3 - 2 * f); return (v[i] * (1 - s) + v[Math.min(SEG - 1, i + 1)] * s) / 100; }, H = v => .184 + v * .14, wd = v => .095 + v * .05, top = (v, x, z) => H(v) + v * .028 * (1 - z * z);
  let sig = ''; g.level = (v, x) => H(lv(v, x));
  g.sync = S => { const K = S.koryto, s = K.v.map(q => q * .8 | 0) + K.k.join() + K.wit; if (s === sig) return; sig = s; const segAt = x => Math.min(SEG - 1, Math.max(0, Math.floor((x / LEN + .5) * SEG)));
    for (let i = 0, j = 0; j <= nz; j++) for (let q = 0; q <= nx; q++, i++) { const x = (q / nx - .5) * LEN, z = j / nz * 2 - 1, v = lv(K.v, x); P.setXYZ(i, x, v < .03 ? .165 : top(v, x, z) - .008, z * wd(v)); c.set(FEED[K.k[segAt(x)]][3][0]).multiplyScalar(.82); sg.attributes.color.setXYZ(i, c.r, c.g, c.b); } P.needsUpdate = sg.attributes.color.needsUpdate = true; sg.computeVertexNormals(); bed.visible = K.v.some(q => q > 3);
    const put = (q, i, p, on, up = 0) => { const v = lv(K.v, p.x); on &&= v > .03 && (v > .25 || i % 4 < v * 16); Q.setFromEuler(E.set(p.b, p.a, p.c)); M.compose(on ? V(p.x, top(v, p.x, p.z) + p.y + up, p.z * wd(v) * .96) : O, Q, on ? V(p.s, p.s, p.s) : O); q.setMatrixAt(i, M); };
    for (const f in FEED) { pts.forEach((p, i) => put(I[f], i, p, K.k[segAt(p.x)] === f)); I[f].instanceMatrix.needsUpdate = true; } for (let i = 0; i < 60; i++) put(I.wit, i, pts[i * 4], i < K.wit * 12, .012); I.wit.instanceMatrix.needsUpdate = true; }; return g;
}
function stand() {
  const g = new THREE.Group(), k = wood('#86623f'), m = wood('#b98d62'); g.add(cyl(.15, .185, .2, wood('#7d5d43'), -.32, .09, 0, 22), cyl(.15, .15, .012, flat('#d8b88a'), -.32, .195, 0, 22), cyl(.012, .014, .19, k, -.32, .27, 0, 8));
  for (const z of [.125, -.125]) for (const y of [.12, .21, .3]) g.add(box(.42, .055, .024, m, .32, y, z, .01)); for (const x of [.12, .52]) { for (const y of [.12, .21, .3]) g.add(box(.024, .055, .25, m, x, y, 0, .01)); for (const z of [.12, -.12]) g.add(box(.045, .36, .045, k, x, .17, z, .012)); } g.add(box(.4, .02, .24, k, .32, .08, 0)); pack(g);
  const s = new THREE.Group(); s.add(item('lizawka')); s.position.set(-.32, .2, 0); s.scale.setScalar(1.35); g.add(s); const h = [-.11, 0, .11].map((x, i) => { const q = item('ziola'); q.position.set(.32 + x, .17, (i % 2 - .5) * .07); q.scale.setScalar(1.45); g.add(q); return q; });
  g.sync = S => { const v = S.liz / 100; s.visible = v > .02; s.scale.set(.75 + v * .6, .5 + v * .85, .75 + v * .6); h.forEach((q, i) => { const u = Math.min(1, Math.max(0, S.ziola / 100 * 3 - i)); q.visible = u > .05; q.scale.setScalar(.85 + u * .6); }); }; return g;
}
// worki, kosz i słoik, z których się sypie
export function sack(k) {
  const g = new THREE.Group();
  if (k === 'witaminy') { const b = new THREE.Group(); b.add(cyl(.06, .06, .13, new THREE.MeshPhongMaterial({ color: '#f3dfc2', transparent: true, opacity: .55, shininess: 90 }), 0, 0, 0, 24), cyl(.05, .05, .02, flat('#6f9a45'), 0, .07, 0, 24)); for (let i = 0; i < 46; i++) { const a = rr(0, 6.3), r = Math.sqrt(rr(0, 1)) * .045; b.add(ball(.0125, flat(VIT[i % 5]), Math.cos(a) * r, rr(-.055, .035), Math.sin(a) * r, 8)); } for (const [a, h] of [[.012, .036], [.036, .012]]) b.add(mesh(new RoundedBoxGeometry(a, h, .006, 2, .002), flat('#fffaf0'), 0, 0, .061)); g.add(b); g.lip = .09; return g; }
  if (k === 'warzywa') { const m = canvasTex(64, 64, x => { x.fillStyle = '#c79a62'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#b5864f' : '#d8b07a'; x.fillRect(i * 8 + 1, j * 8 + 1, 7, 6); } }), b = mesh(new THREE.CylinderGeometry(.15, .11, .17, 26, 1), new THREE.MeshLambertMaterial({ map: m }), 0, 0, 0), r = mesh(new THREE.TorusGeometry(.15, .014, 8, 30), wood('#a9764f'), 0, .085, 0); r.rotation.x = Math.PI / 2; g.add(b, r); const G = bitGeo('warzywa'); for (let i = 0; i < 60; i++) { const a = rr(0, 6.3), R = Math.sqrt(rr(0, 1)) * .125, q = mesh(G, flat(FEED.warzywa[3][i % 4]), Math.cos(a) * R, .095 + (.13 - R) * .3, Math.sin(a) * R); q.rotation.set(rr(-1, 1), rr(0, 6), rr(-1, 1)); q.scale.setScalar(1.25); g.add(q); } g.lip = .12; return g; }
  const c = k === 'owies' ? '#c8685a' : '#6f9a45', p = [[0, -.15], [.09, -.15], [.118, -.12], [.125, -.03], [.116, .05], [.1, .1], [.108, .13], [.118, .145], [.108, .145], [.09, .11], [0, .1]].map(q => new THREE.Vector2(...q)), t = canvasTex(256, 128, x => { x.fillStyle = '#e2cda3'; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 128; i += 3) { x.fillStyle = `rgba(150,115,70,${i % 2 ? .12 : .06})`; x.fillRect(0, i, 256, 1); } x.fillStyle = c; x.fillRect(0, 22, 256, 7); x.fillRect(0, 96, 256, 7); x.beginPath(); x.arc(64, 62, 21, 0, 7); x.fill(); x.fillStyle = '#fffaf0'; x.beginPath(); x.ellipse(64, 62, 6, 13, 0, 0, 7); x.ellipse(54, 66, 4, 9, -.6, 0, 7); x.ellipse(74, 66, 4, 9, .6, 0, 7); x.fill(); }), b = mesh(new THREE.LatheGeometry(p, 30), new THREE.MeshLambertMaterial({ map: t, side: 2 })); b.rotation.y = -Math.PI / 2; b.scale.z = .8; const w = new THREE.Group(); w.add(b); w.rotation.y = 0; g.add(w); const G = bitGeo(k); for (let i = 0; i < 50; i++) { const a = rr(0, 6.3), R = Math.sqrt(rr(0, 1)) * .085, q = mesh(G, flat(FEED[k][3][i % 3]), Math.cos(a) * R, .115, Math.sin(a) * R * .8); q.rotation.set(rr(-1, 1), rr(0, 6), rr(-1, 1)); g.add(q); } g.lip = .15; return g;
}
Object.assign(W.DECOR, {
  koryto: { name: 'Koryto', price: 0, base: 1, r: .85, wall: [.8, .13, 0], make: trough },
  lizawka: { name: 'Lizawka i zioła', price: 0, base: 1, r: .55, wall: [.5, .13, 0], make: stand },
});
