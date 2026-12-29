// Prawdziwe włosy (realistyczna grafika): cienkie, wygięte kosmyki rosnące ze skóry, układane tak samo jak w wizualizacji.
import * as THREE from 'three';
import { real } from './styl.js';
export const WLOSY = 46000;
const px = { value: .001 };
let szablon;
// korzenie: losowe miejsca na skórze, gęściej na głowie; g.wl trzyma wszystko poza kolorem
function korzenie(g, noise, N) {
  let q = 4242; const R = () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296, { pos: P, nor: M, flow: F, fur: L, idx: I, si, sw, d } = g, nt = I.length / 3, cum = new Float32Array(nt); let s = 0;
  for (let t = 0; t < nt; t++) { const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; const l = (L[a / 3] + L[b / 3] + L[c / 3]) / 3, p = g.part[a / 3];
    s += l < .0022 ? 0 : Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) * (p === 1 ? 3.1 : p === 2 || p === 3 ? 2.2 : p === 4 ? 1.8 : 1); cum[t] = s; }
  const o = { n: N, pos: new Float32Array(N * 3), nor: new Float32Array(N * 3), tan: new Int8Array(N * 4), len: new Float32Array(N * 2), si: new Uint8Array(N * 4), sw: new Uint8Array(N * 4), part: new Uint8Array(N), ao: new Float32Array(N), d };
  for (let i = 0; i < N; i++) {
    const r = R() * s; let lo = 0, hi = nt - 1; while (lo < hi) { const m = lo + hi >> 1; if (cum[m] < r) lo = m + 1; else hi = m; }
    const A = [I[lo * 3], I[lo * 3 + 1], I[lo * 3 + 2]], r1 = Math.sqrt(R()), r2 = R(), w = [1 - r1, r1 * (1 - r2), r1 * r2], v = [0, 0, 0], n = [0, 0, 0], f = [0, 0, 0]; let l = 0, ao = 0;
    for (let k = 0; k < 3; k++) { const a = A[k] * 3; for (let j = 0; j < 3; j++) { v[j] += P[a + j] * w[k]; n[j] += M[a + j] * w[k]; f[j] += F[a + j] * w[k]; } l += L[A[k]] * w[k]; ao += g.ao ? (g.ao[A[k]] ?? 1) * w[k] : w[k]; }
    const nl = Math.hypot(...n) || 1, a = A[w.indexOf(Math.max(...w))], p = g.part[a]; for (let j = 0; j < 3; j++) n[j] /= nl;
    const S = 26 / (d.K.H / 1.27), c = [0, 9, 17].map(k => noise(v[0] * S + k, v[1] * S + k, v[2] * S) - .5), h = p === 1 ? .55 : p === 0 ? .85 : .3; for (let j = 0; j < 3; j++) f[j] += c[j] * h + (R() + R() - 1) * .2;
    const fn = f[0] * n[0] + f[1] * n[1] + f[2] * n[2]; for (let j = 0; j < 3; j++) f[j] -= n[j] * fn; const fl = Math.hypot(...f) || 1;
    for (let j = 0; j < 3; j++) { o.pos[i * 3 + j] = v[j]; o.nor[i * 3 + j] = n[j]; o.tan[i * 4 + j] = f[j] / fl * 127; } o.tan[i * 4 + 3] = R() * 127;
    o.len[i * 2] = l < .0018 ? 0 : l * (.62 + .5 * R()) * (.8 + .45 * noise(v[0] * 19 + 5, v[1] * 19, v[2] * 19)) * 1.25; o.len[i * 2 + 1] = p === 4 ? .8 : p > 1 ? .3 : .42;
    let W = 0; for (let k = 0; k < 4; k++) { o.si[i * 4 + k] = si[a * 4 + k]; const z = Math.round(sw[a * 4 + k] * 255); o.sw[i * 4 + k] = z; W += z; } o.sw[i * 4] += 255 - W; o.part[i] = p; o.ao[i] = ao;
  }
  return o;
}
export function wlosy(g, maluj, noise, sk, u, swiatlo, brud) {
  const w = g.wl ||= korzenie(g, noise, WLOSY), N = w.n; szablon ||= { p: new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, .36, 0, 1, .36, 0, -1, .7, 0, 1, .7, 0, 0, 1, 0], 3), i: new THREE.Uint16BufferAttribute([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6], 1) };
  const G = new THREE.InstancedBufferGeometry(), a = (n, b, s, z) => G.setAttribute(n, new THREE.InstancedBufferAttribute(b, s, z)), col = maluj(w), K = new Uint8Array(N * 3); for (let i = 0; i < K.length; i++) K[i] = Math.sqrt(Math.min(1, Math.max(0, col[i]))) * 255;
  G.setAttribute('position', szablon.p); G.setIndex(szablon.i); a('normal', w.nor, 3); a('aRoot', w.pos, 3); a('aTan', w.tan, 4, true); a('aLen', w.len, 2); a('color', K, 3, true); a('skinIndex', w.si, 4); a('skinWeight', w.sw, 4, true); G.instanceCount = N;
  const W = { value: 1 }, m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, { uPx: px, uW: W, uReal: real });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRoot;attribute vec4 aTan;attribute vec2 aLen;uniform float uPx,uW,uTime;varying vec3 vTan,vRest;varying float vSh,vR;')
      .replace('#include <color_vertex>', 'vColor=color*color;')
      .replace('#include <begin_vertex>', `float t=position.y,L=aLen.x;vec3 T0=normalize(aTan.xyz);vRest=aRoot;vSh=t;vR=aTan.w;
        vec3 transformed=aRoot-normal*.0012+normal*aLen.y*L*(t-.42*t*t)+T0*L*(t*.55+.5*t*t);transformed.y-=L*t*t*.12;transformed.x+=sin(uTime*1.7+aRoot.z*7.+aRoot.x*5.)*L*t*t*.05;
        vec3 dT=normal*aLen.y*(1.-.84*t)+T0*(.55+t);dT.y-=.24*t;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_SKINNING
          dT=(bindMatrixInverse*skinMatrix*bindMatrix*vec4(dT,0.)).xyz;
        #endif
        vec3 Tv=(modelViewMatrix*vec4(dT,0.)).xyz;vTan=Tv;vec2 sd=Tv.xy-mvPosition.xy*(Tv.z/mvPosition.z);sd=vec2(-sd.y,sd.x)/max(length(sd),1e-5);
        float hw=max(.00072*uW*(1.-t*t*.8),uPx*-mvPosition.z*.42*(1.-t*.6))*step(.0001,L);mvPosition.xy+=sd*position.x*hw;gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler3D;uniform sampler3D uNoise;uniform float uDirt,uRim,uReal;varying vec3 vTan,vRest;varying float vSh,vR;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb*=mix(.6,1.12,sqrt(clamp(vSh,0.,1.)))*(.82+.36*vR);float st=vR,cl=texture(uNoise,vRest*.34+.3).r;${brud}`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <opaque_fragment>', swiatlo);
  };
  const q = new THREE.SkinnedMesh(G, m); q.bind(sk, new THREE.Matrix4()); q.frustumCulled = false; q.receiveShadow = true; const v = new THREE.Vector2();
  q.onBeforeRender = (r, sc, cam) => { const t = r.getRenderTarget(), h = t ? t.height : r.getDrawingBufferSize(v).y; px.value = 2 / (cam.projectionMatrix.elements[5] * h); m.uniformsNeedUpdate = true; };
  q.ile = n => { G.instanceCount = Math.min(N, n | 0); W.value = Math.min(2.2, Math.sqrt(N / Math.max(1, n))) * (g.d.K.L > 1 ? 1.3 : 1); };
  q.ile(N); return q;
}
