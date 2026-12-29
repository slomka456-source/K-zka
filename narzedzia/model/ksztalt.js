// Gęsta siatka kózki dla Blendera.
import * as THREE from 'three'; import { writeFileSync } from 'fs';
import { real } from '../../gra/styl.js'; import { modelowanie as Q } from '../../gra/goat.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), OUT = process.argv[2], kid = process.argv[3] === 'kid'; real.value = 1;
const d = Q.dims(kid), f = Q.sdfParts(d, kid).f;
const w = d.r + .05, m = Q.surfaceNets(f, V(-w, -.03, d.bz - .16), V(w, d.h.y + .16, d.mz.z + .12), kid ? .0042 : .005);
writeFileSync(OUT, JSON.stringify({ p: m.pos.map(v => +v.toFixed(5)), i: m.idx })); console.log(m.pos.length / 3);
