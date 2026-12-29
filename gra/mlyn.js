// Stary wiatrak na wzgórzu: wielki cel gry. Odbudowuje się etapami za stokrotki.
import * as THREE from 'three';
import * as W from './world.js';
import { pack } from './budynki.js';
const { V, C, mesh, box, cyl, ball, wood, flat } = W;
export const MIEJSCE = { x: -3.9, z: -9.8 };
export const ETAPY = [
  ['Kamienny fundament', 200, 'Równe kamienie pod całą budowlę', 'W ogródku możesz siać pszenicę'],
  ['Drewniana wieża', 400, 'Belki, deski i okienka', 'Sąsiedzi przynieśli 30 stokrotek na szczęście'],
  ['Dach z gontu', 650, 'Koniec z deszczem w środku', 'Sąsiedzi przynieśli 50 stokrotek na szczęście'],
  ['Skrzydła', 900, 'Cztery ramiona z płótnem', 'Skrzydła się kręcą: co rano 15 stokrotek'],
  ['Żarna i worki', 1300, 'Młyn zaczyna mleć', 'Pszenica jest warta prawie dwa razy więcej, a co rano czeka 30 stokrotek'],
  ['Kwiaty i światełka', 1800, 'Na wielkie otwarcie', 'Złoty wianek dla kózki i co rano 60 stokrotek'],
];
export const RANO = [0, 0, 0, 0, 15, 30, 60];
const kamien = ['#a39c92', '#b0a89b', '#989189', '#aaa297'];
const R = (i => () => { i = i * 16807 % 2147483647; return i / 2147483647; });
export function wiatrak(et) {
  const g = new THREE.Group(), st = new THREE.Group(), r = R(77 + et), rr = (a, b) => a + (b - a) * r();
  // podmurówka: w ruinie wyszczerbiona
  const wall = (y, rad, n, skip) => { for (let i = 0; i < n; i++) { if (skip(i / n)) continue; const a = (i + (y * 4 | 0) % 2 * .5) / n * 6.2832, w = 6.2832 * rad / n, b = box(w * .97, .2, .26, flat(kamien[r() * 4 | 0]), Math.sin(a) * rad, y, Math.cos(a) * rad, .05); b.rotation.y = a + rr(-.04, .04); st.add(b); } };
  for (let k = 0; k < 4; k++) wall(.05 + k * .205, 1.22 - k * .03, 18, u => et ? k < 4 && (u < .07 || u > .93) && k > 0 : k > 1 + Math.sin(u * 9 + 1) * 1.6 || (u < .06 || u > .94) && k);
  st.add(cyl(1.15, 1.2, .1, flat('#8f7f68'), 0, .02, 0, 32));
  if (!et) { for (const [x, z, a, b] of [[.3, .2, .5, .3], [-.5, -.1, -.35, 1.4], [.2, -.5, .25, 2.2]]) { const q = box(.13, 1.5, .13, wood('#84705c'), x, .62, z, .02); q.rotation.set(a, b, a * .6); st.add(q); } }
  if (et < 2) { for (let i = 0; i < 7; i++) st.add(Object.assign(box(1.9, .07, .17, wood(['#c19a6e', '#b58d62'][i % 2]), 2.3, .06 + (i / 3 | 0) * .08, .5 + (i % 3 - 1) * .2, .012), {})); for (let i = 0; i < 5; i++) { const q = ball(rr(.13, .22), flat(kamien[i % 4]), 1.5 + rr(-.2, .5), .08, 1.25 + rr(-.2, .3), 12); q.scale.y = .7; st.add(q); } }
  // wieża z desek
  const H = 2.75, y0 = .8, rb = 1.02, rt = .66, N = 16;
  if (et >= 2) {
    const c = ['#efe6d5', '#e8dcc7', '#f3ebdc'].map(wood); for (let i = 0; i < N; i++) { const a = (i + .5) / N * 6.2832, sh = new THREE.Shape(), wb = Math.tan(Math.PI / N) * rb, wt = Math.tan(Math.PI / N) * rt; sh.moveTo(-wb, 0); sh.lineTo(wb, 0); sh.lineTo(wt, H); sh.lineTo(-wt, H); const q = new THREE.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: true, bevelSize: .004, bevelThickness: .008, bevelSegments: 1 }), m = mesh(q, c[i % 3]); m.rotation.order = 'YXZ'; m.rotation.set(-Math.atan((rb - rt) / H), a, 0); m.position.set(Math.sin(a) * rb, y0, Math.cos(a) * rb); st.add(m); }
    for (const [y, q] of [[y0, .06], [y0 + 1.35, .05], [y0 + H, .06]]) { const rad = rb + (rt - rb) * (y - y0) / H + .06, t = mesh(new THREE.TorusGeometry(rad, q, 8, 40), wood('#8a6243'), 0, y, 0); t.rotation.x = Math.PI / 2; st.add(t); }
    const T = wood('#8a6243'); st.add(box(.62, 1.05, .1, T, 0, .72, 1.12, .03)); for (let i = 0; i < 4; i++) st.add(box(.12, .92, .05, wood('#a9764f'), (i - 1.5) * .127, .7, 1.175, .012)); st.add(ball(.03, flat('#d8a94a'), .17, .7, 1.22, 10), box(.86, .1, .5, flat('#a39c92'), 0, .06, 1.42, .03));
    for (const [a, y] of [[0, 2.15], [1.25, 1.75], [-1.25, 1.95]]) { const rad = rb + (rt - rb) * (y - y0) / H + .04, w = new THREE.Group(), gl = mesh(new THREE.BoxGeometry(.28, .34, .02), W.lanternMat, 0, 0, .03); gl.castShadow = false; w.add(gl, box(.38, .05, .07, T, 0, .2, .05, .01), box(.42, .05, .11, T, 0, -.2, .06, .01), box(.04, .36, .06, T, .17, 0, .05, .01), box(.04, .36, .06, T, -.17, 0, .05, .01), box(.025, .34, .04, T, 0, 0, .05, .005), box(.3, .025, .04, T, 0, 0, .05, .005)); w.position.set(Math.sin(a) * rad, y, Math.cos(a) * rad); w.rotation.set(-.13, a, 0, 'YXZ'); st.add(w); }
  }
  // dach: rzędy gontów
  const top = y0 + H; if (et >= 3) { for (let k = 0; k < 8; k++) { const u = k / 8, rad = .9 * (1 - u) + .05, n = Math.max(6, 26 * (1 - u) | 0); for (let i = 0; i < n; i++) { const a = (i + k % 2 * .5) / n * 6.2832, q = box(6.2832 * rad / n * .96, .035, .26, wood(['#a4573f', '#96503b', '#b0634a'][r() * 3 | 0]), Math.sin(a) * rad, top + .1 + u * 1.02, Math.cos(a) * rad, .01); q.rotation.order = 'YXZ'; q.rotation.set(.86, a, 0); st.add(q); } } st.add(mesh(new THREE.ConeGeometry(.84, 1, 28), flat('#7d4432'), 0, top + .52, 0), cyl(.03, .05, .3, wood('#8a6243'), 0, top + 1.18, 0), ball(.065, flat('#d8a94a'), 0, top + 1.36, 0, 14)); }
  if (et >= 5) { for (const [x, z, s] of [[1.45, .75, 1], [1.75, .5, .9], [1.62, .95, .8]]) { const q = ball(.24 * s, flat('#e6d5b4'), x, .2 * s, z, 18); q.scale.set(.85, 1.05, .8); st.add(q, cyl(.05, .1, .1, flat('#d9c59f'), x, .47 * s, z, 12)); } const k = cyl(.42, .42, .16, flat('#a9a298'), -1.5, .32, .8, 30); k.rotation.set(1.2, 0, .1); st.add(k, cyl(.08, .08, .18, wood('#6b4d38'), -1.5, .32, .8, 14)); }
  if (et >= 6) for (const s of [1, -1]) { st.add(box(.5, .2, .22, wood('#a9764f'), s * .72, .12, 1.36, .02)); for (let i = 0; i < 9; i++) { const f = ball(.055, flat(['#d9695b', '#f6ecd9', '#e6b34a'][i % 3]), s * .72 + rr(-.2, .2), .28 + rr(0, .09), 1.36 + rr(-.08, .08), 10); st.add(f, ball(.06, flat('#6f9146'), f.position.x + .03, .23, f.position.z, 8)); } }
  g.add(pack(st));
  if (et >= 6) for (let i = 0; i < 34; i++) { const a = i / 34 * 6.2832 * 2, u = i / 34, rad = rb + (rt - rb) * u + .13, l = ball(.034, W.lanternMat, Math.sin(a) * rad, y0 + u * H, Math.cos(a) * rad, 8); l.castShadow = false; g.add(l); }
  if (et >= 4) { const s = new THREE.Group(), T = wood('#8a6243'), P = flat('#f7efdf', { side: 2 }); for (let i = 0; i < 4; i++) { const a = new THREE.Group(); a.add(box(.07, 1.95, .06, T, 0, .98, 0, .012)); for (let k = 0; k < 7; k++) a.add(box(.42, .025, .025, T, .2, .52 + k * .22, .01, .005)); a.add(box(.025, 1.38, .025, T, .4, 1.18, .01, .005)); const c = mesh(new THREE.PlaneGeometry(.35, 1.32, 1, 6), P, .2, 1.18, .03); a.add(c); a.rotation.z = i * Math.PI / 2; s.add(a); } pack(s); s.add(ball(.13, T, 0, 0, .06, 18)); const ax = cyl(.07, .07, .5, T, 0, top - .3, .78, 14); ax.rotation.x = Math.PI / 2; g.add(ax); s.position.set(0, top - .3, 1.04); g.add(s); g.tick = t => { s.rotation.z = -t * .42; }; }
  return g;
}
