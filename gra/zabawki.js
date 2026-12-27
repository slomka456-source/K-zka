// Zabawki do zagrody. Kózki bawią się na nich same albo na zaproszenie.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as W from './world.js';
import { pack } from './budynki.js';
const { V, rr, mesh, box, cyl, ball, wood, flat, canvasTex } = W;
const cloth = (a, b, n) => canvasTex(256, 64, x => { for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(i * 256 / n, 0, 256 / n + 1, 64); } });

function hurdle() {
  const g = new THREE.Group(), p = wood('#f0e6d4'), k = wood('#a9764f'); for (const s of [1, -1]) { g.add(box(.09, .74, .09, p, s * .62, .36, 0, .02), box(.1, .05, .5, k, s * .62, .03, 0, .02)); const b = ball(.062, flat('#c8685a'), s * .62, .76, 0, 16); g.add(b); }
  for (const [y, r] of [[.4, .03], [.2, .026]]) for (let i = 0; i < 6; i++) { const q = cyl(r, r, 1.16 / 6, i % 2 ? flat('#c8685a') : flat('#f7eee0'), -.58 + (i + .5) * 1.16 / 6, y, 0, 14); q.rotation.z = Math.PI / 2; g.add(q); }
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const l = ball(.05, flat(i % 2 ? '#7d9f45' : '#6d8f3e'), s * (.62 + rr(-.09, .09)), .06 + rr(0, .05), rr(-.16, .16), 10); l.scale.set(1.2, .7, .8); g.add(l); } return pack(g);
}
function scratcher() {
  const g = new THREE.Group(), k = wood('#a9764f'); g.add(cyl(.3, .33, .07, k, 0, .035, 0, 28), cyl(.05, .055, 1.1, wood('#8a6243'), 0, .58, 0, 16), ball(.075, flat('#c8685a'), 0, 1.15, 0, 18)); const T = new THREE.Group(); T.keep = true;
  for (const [y0, h, c] of [[.3, .24, '#e9c67e'], [.62, .24, '#8fb0a6']]) { const L = []; for (let i = 0; i < 420; i++) { const a = rr(0, 6.283), q = new THREE.CylinderGeometry(.0035, .005, .075, 4); q.rotateZ(-Math.PI / 2 + rr(-.16, .16)); q.translate(.09, 0, 0); q.rotateY(a); q.translate(0, y0 + rr(0, h), 0); L.push(q); } T.add(mesh(mergeGeometries(L), flat(c)), cyl(.075, .075, h + .03, flat('#b98d62'), 0, y0 + h / 2, 0, 20)); }
  pack(g); g.add(T); g.brush = T; return g;
}
function tunnel() {
  const g = new THREE.Group(), R = .58, L = 1.5, cy = .5, a0 = -.95; // przekrój: łuk oparty o trawę
  const sh = (r, s) => { const q = new THREE.CylinderGeometry(r, r, L, 48, 1, true, a0 + Math.PI / 2, Math.PI - 2 * a0); q.rotateX(Math.PI / 2); const m = mesh(q, new THREE.MeshLambertMaterial({ map: cloth('#f3e8d2', '#88a87c', 14), side: s }), 0, cy, 0); return m; };
  g.add(sh(R, THREE.DoubleSide)); const arc = z => { const pts = []; for (let i = 0; i <= 30; i++) { const a = a0 + (Math.PI - 2 * a0) * i / 30; pts.push(V(Math.cos(a) * R, cy + Math.sin(a) * R, z)); } return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .035, 10), wood('#a9764f')); }; g.add(arc(L / 2), arc(-L / 2), arc(0));
  for (const s of [1, -1]) g.add(box(.09, .07, L + .12, wood('#8a6243'), s * R * Math.cos(a0), .03, 0, .02)); return g;
}
function trampoline() {
  const g = new THREE.Group(), R = .68, st = flat('#8a8f90'); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .3; g.add(cyl(.024, .024, .28, st, Math.cos(a) * R, .14, Math.sin(a) * R, 10)); } const rim = mesh(new THREE.TorusGeometry(R, .062, 14, 56), new THREE.MeshLambertMaterial({ map: cloth('#d9765f', '#f3e8d2', 2) }), 0, .29, 0); rim.geometry.attributes.uv.array.forEach((v, i, A) => { if (i % 2 === 0) A[i] = v * 6; }); rim.material.map.wrapS = THREE.RepeatWrapping; rim.rotation.x = Math.PI / 2; g.add(rim); pack(g);
  const n = 40, bg = new THREE.RingGeometry(.001, R - .03, n, 10); bg.rotateX(-Math.PI / 2); const bed = mesh(bg, new THREE.MeshLambertMaterial({ color: '#4d6470', side: 2 }), 0, .285, 0); bed.castShadow = false; g.add(bed); const P = bg.attributes.position; let was = -9; g.dip = 0; g.tick = () => { if (Math.abs(g.dip - was) < .002) return; was = g.dip; for (let i = 0; i < P.count; i++) { const r = Math.hypot(P.getX(i), P.getZ(i)) / R; P.setY(i, -g.dip * .16 * (1 - r * r) ** 1.5); } P.needsUpdate = true; bg.computeVertexNormals(); }; return g;
}
function seesaw() {
  const g = new THREE.Group(), k = wood('#8a6243'), q = cyl(.17, .17, .62, k, 0, .16, 0, 24); q.rotation.z = Math.PI / 2; g.add(q); for (const s of [1, -1]) { const e = cyl(.15, .15, .01, wood('#dcbd90'), s * .315, .16, 0, 24); e.rotation.z = Math.PI / 2; g.add(e); } pack(g);
  const p = new THREE.Group(); p.add(box(.42, .055, 2.3, wood('#c99a68'), 0, 0, 0, .02)); for (const s of [1, -1]) { p.add(box(.44, .06, .34, wood('#c8685a'), 0, .002, s * .99, .02)); for (const z of [.5, .66, .82]) p.add(box(.4, .018, .03, k, 0, .034, s * z, .006)); } pack(p); p.position.y = .35; g.add(p); g.plank = p; g.tl = g.want = .27; p.rotation.x = g.tl; return g;
}
// wall: prostokąt do kolizji, jak przy budynkach
const toy = (name, price, r, info, th, wall, make) => ({ name, price, r, info, th, wall, make, play: 1 });
Object.assign(W.DECOR, {
  plotek: toy('Płotek do skoków', 50, .85, 'Rozbieg i hop na drugą stronę', [.36, .8], [.68, .1, 0], hurdle),
  drapak: toy('Drapak ze szczotkami', 70, .4, 'Drapie po bokach i czyści futerko', [.58, .78], [.24, .24, 0], scratcher),
  tunel: toy('Tunel', 90, .9, 'Można przebiec albo się schować', [.5, 1.12], [.62, .78, 0], tunnel),
  trampolina: toy('Trampolina', 120, .85, 'Wysokie skoki i piruety', [.2, .95], [.6, .6, 0], trampoline),
  hustawka: toy('Huśtawka', 150, 1.1, 'Najlepsza we dwie kózki', [.25, 1.1], [.26, 1.17, 0], seesaw),
});
