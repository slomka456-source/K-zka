// Pory roku i pogoda: deszcz, kałuże, burza, mgła, tęcza, spadające liście i płatki.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { time, damp } from './goat.js';
import * as W from './world.js';
import * as Snd from './sound.js';
import { px, obora } from './zima.js';
const { V, C, rr, mesh, box, cyl, ball, wood, flat, snowK, poraK, pogodaK, nightK } = W, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), pick = a => a[Math.random() * a.length | 0], R = (a, b) => a + Math.random() * (b - a);

export const PORY = { wiosna: 'Wiosna', lato: 'Lato', jesien: 'Jesień', zima: 'Zima' };
// wybór gracza albo kolejna pora w cyklu gry (S.por: k co teraz, od którego dnia); kalendarz tylko na sam początek
export const DNI = 3, nastepna = k => ({ wiosna: 'lato', lato: 'jesien', jesien: 'zima', zima: 'wiosna' })[k];
const wiatr = { value: 0 }, spad = { value: 0 }; // droga liści i kropel z wiatrem oraz w dół
export function pora(o, por) { if (PORY[o?.pora]) return o.pora; if (o?.pora !== 'auto') { if (o?.zima === true) return 'zima'; if (o?.zima === false) return 'lato'; } if (PORY[por?.k]) return por.k; return ['zima', 'wiosna', 'lato', 'jesien'][(new Date().getMonth() + 1) % 12 / 3 | 0]; }
export function ustawPore(p) { poraK.value.x = p === 'wiosna' ? 1 : 0; poraK.value.y = p === 'jesien' ? 1 : 0; }

/* ---------- pogoda ---------- */
// [najkrócej, najdłużej] w sekundach oraz: zachmurzenie, deszcz, mgła, śnieg, wiatr
export const POGODA = {
  slonce: ['Słonecznie', 150, 280, 0, 0, 0, .07, .5], chmury: ['Pochmurno', 40, 80, .55, 0, 0, .5, 1], deszcz: ['Deszcz', 80, 140, .8, 1, .12, .8, 1], burza: ['Burza', 60, 90, 1, 1.35, .2, 1, 2.2],
  mgla: ['Mgła', 60, 100, .5, 0, 1, .3, .4], snieg: ['Pada śnieg', 120, 220, .25, 0, 0, .25, 1], zamiec: ['Śnieżyca', 45, 75, .75, 0, .35, 1.35, 3],
};
export const SZANSE = { wiosna: { slonce: 5, chmury: 2, deszcz: 4, burza: 1, mgla: 1 }, lato: { slonce: 7, chmury: 1, deszcz: 2, burza: 2 }, jesien: { slonce: 4, chmury: 2, deszcz: 4, burza: 1, mgla: 3 }, zima: { slonce: 3, chmury: 1, snieg: 5, zamiec: 1.5 } };
const los = (p, bez) => { const L = Object.entries(SZANSE[p]).filter(q => q[0] !== bez); let x = Math.random() * L.reduce((a, q) => a + q[1], 0); for (const [k, w] of L) if ((x -= w) <= 0) return k; return L[0][0]; };

const DOMEK = 'if(abs(w.x)<1.95&&w.z<-2.3&&w.z>-4.8&&w.y<2.7)discard;{vec2 q=w.xz-uOb.xy;if(abs(q.x*uOb.z-q.y*uOb.w)<2.2&&abs(q.x*uOb.w+q.y*uOb.z)<2.15)discard;}'; // pod dachem nie pada
export function deszczG(scene, n = 1700) {
  const p = [], c = [], ix = []; for (let i = 0; i < n; i++) { const a = [Math.random() * 10, Math.random() * 6, Math.random() * 10], r = Math.random(); for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(...a); c.push(x, y, r); } const v = i * 4; ix.push(v, v + 1, v + 2, v, v + 2, v + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: time, uN: nightK, uI: { value: 0 }, uW: { value: 1 }, uX: wiatr, uOb: obora }, vertexShader: 'attribute vec3 q;uniform float uT,uI,uW,uX;varying float vA;varying vec3 w;void main(){vec3 b=vec3(10.,6.,10.),p=position;p.y-=uT*(6.5+q.z*2.);p.x-=uX;p=mod(p-cameraPosition+b*.5,b)-b*.5+cameraPosition;w=p;vec3 e=cameraPosition-p;vec3 s=normalize(cross(vec3(0.,1.,0.),e));p+=s*q.x*(.0035+.0012*length(e))+vec3(.03*uW,.22,0.)*q.y*(.7+q.z*.6);float d=length(e);vA=step(q.z*1.35,uI)*smoothstep(.9,2.2,d)*smoothstep(5.,3.6,d)*(1.-q.y*.75)*step(.0,w.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: `uniform vec4 uOb;uniform float uN;varying float vA;varying vec3 w;void main(){if(vA<.01)discard;${DOMEK}gl_FragColor=vec4(mix(vec3(.86,.92,.97),vec3(.5,.62,.8),uN),vA*.5);}` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; o.visible = false; scene.add(o); return o;
}
// liście jesienią, płatki kwiatów wiosną
function platki(scene, n = 130) {
  const p = [], c = [], ix = []; for (let i = 0; i < n; i++) { const a = [Math.random() * 14, Math.random() * 6, Math.random() * 14], r = Math.random(), s = Math.random(); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(...a); c.push(x, y, r, s); } const v = i * 4; ix.push(v, v + 1, v + 2, v, v + 2, v + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { uT: time, uN: nightK, uP: poraK, uI: { value: .5 }, uX: wiatr, uY: spad, uOb: obora }, vertexShader: `attribute vec4 q;uniform float uT,uI,uX,uY;uniform vec3 uP;varying vec2 vU;varying vec3 vC,w;varying float vA,vL;void main(){vec3 b=vec3(14.,6.,14.),p=position;float r=q.z*6.28;p.y-=uY*(1.+q.w*.9);p.x-=uX*.4+sin(uT*1.1+r)*.35;p.z+=cos(uT*.9+r*3.)*.35;p=mod(p-cameraPosition+b*.5,b)-b*.5+cameraPosition;w=p;
    float a=uT*(1.2+q.w*1.6)+r,s=mix(.032,.052,uP.y)*(.75+q.w*.5);vec3 u=vec3(cos(a),sin(a)*.6,sin(a*.7)),v=normalize(cross(u,vec3(sin(a*.6+1.),.5,cos(a*.8))));p+=(normalize(u)*q.x*mix(.7,.62,uP.y)+v*q.y)*s;vU=q.xy;vL=.8+.25*sin(a);
    vC=uP.y>.5?mix(q.z<.4?vec3(.86,.5,.1):vec3(.78,.26,.09),vec3(.9,.7,.2),step(.7,q.z)):mix(vec3(1.,.8,.85),vec3(1.,.95,.96),q.z);float d=distance(cameraPosition,p);vA=step(q.w,uI)*smoothstep(1.,1.8,d)*smoothstep(7.,5.5,d)*step(.02,w.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `uniform vec4 uOb;uniform float uN;varying vec2 vU;varying vec3 vC,w;varying float vA,vL;void main(){float y=vU.y,k=abs(vU.x)-(1.-y*y)*(.95-.25*y);if(k>0.||vA<.02)discard;${DOMEK}gl_FragColor=vec4(vC*vL*(1.-.65*uN)*(1.-.22*smoothstep(.12,.0,abs(vU.x))),vA);\n#include <colorspace_fragment>\n}` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; scene.add(o); return o;
}
// kałuża: nieregularny kształt, odbicie nieba i kręgi od kropel
const kalM = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: time, uN: nightK, uI: { value: 0 }, uK: { value: 0 }, uS: { value: 0 }, uH: { value: 0 } }, vertexShader: 'varying vec2 u;varying vec3 e;void main(){u=uv*2.-1.;vec4 w=modelMatrix*vec4(position,1.);e=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying vec2 u;varying vec3 e;uniform float uT,uN,uI,uK,uS,uH;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  void main(){float a=atan(u.y,u.x),r=length(u)/(.8+.1*sin(a*2.+uS)+.06*sin(a*3.+uS*2.3)+.03*sin(a*5.+uS*4.));float m=smoothstep(uK,uK-.1,r);if(m<.01)discard;float g=0.;for(int i=0;i<5;i++){float f=float(i),t=uT*1.25+f*.37+uS,n=floor(t),q=fract(t);vec2 c=(vec2(h(vec2(n,f)),h(vec2(f,n+3.)))-.5)*1.25;float d=length(u-c);g+=sin(clamp((d-q*.34)*34.,-3.14,3.14))*smoothstep(1.,.2,q)*step(h(vec2(n,f+9.)),uI);}
  g+=sin(clamp((length(u)-(1.-uH)*1.1)*16.,-3.14,3.14))*uH*1.6;vec3 v=normalize(e);float fr=pow(1.-clamp(v.y,0.,1.),2.);vec3 c=mix(vec3(.2,.2,.15),vec3(.62,.74,.82),.3+.6*fr);c+=g*.09;c*=1.-.72*uN;c=mix(vec3(.17,.14,.08),c,smoothstep(uK,uK-.22,r));gl_FragColor=vec4(c,m*.8);\n#include <colorspace_fragment>\n}` });
function tecza(scene) {
  const g = new THREE.RingGeometry(23, 27.5, 80, 1, 0, Math.PI), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 0 } }, vertexShader: 'varying float r;varying float y;void main(){r=(length(position.xy)-23.)/4.5;y=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float r,y;uniform float uA;void main(){float t=(1.-r)*.8;vec3 c=clamp(abs(fract(t+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);c=mix(vec3(1.),c,.62);gl_FragColor=vec4(c,uA*.5*smoothstep(0.,.25,r)*smoothstep(1.,.75,r)*smoothstep(4.,13.,y));}' });
  const o = new THREE.Mesh(g, m); o.scale.setScalar(.42); o.position.set(0, -2, -44); o.frustumCulled = false; o.renderOrder = -9; o.visible = false; scene.add(o); return o;
}

export class Pogoda {
  constructor(scene, o) { // o: miejsce() wolne miejsce na kałużę, kaluze() gdy się pojawią lub znikną, niebo(), zmiana(k), grzmot()
    Object.assign(this, o); this.scene = scene; this.k = 'slonce'; this.t = 60; this.pora = 'lato'; this.v = { ch: 0, de: 0, mg: 0, sn: 0, wi: .5 }; this.mok = 0; this.bl = 0; this.nb = 9; this.tcz = 0; this.stale = false;
    this.deszcz = deszczG(scene); this.lis = platki(scene); this.tecza = tecza(scene); this.kal = Array.from({ length: 5 }, (_, i) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), kalM()); q.material.uniforms.uS.value = i * 1.7; q.visible = false; q.renderOrder = 1; q.r = 0; scene.add(q); return q; });
  }
  get pada() { return this.v.de > .3; } get burza() { return this.k === 'burza'; } get kaluze() { return this.kal.filter(q => q.r && this.mok > .35); }
  ustaw(k, t, od) { // od: natychmiast, bez płynnego przejścia
    const p = POGODA[k] || POGODA.slonce, by = this.k; this.k = POGODA[k] ? k : 'slonce'; this.t = t ?? R(p[1], p[2]); this.nb = R(4, 7);
    if (p[4] && !this.kal[0].r) { this.kal.forEach((q, i) => { const r = R(.42, .7), m = this.miejsce(r); q.r = 0; if (!m) return; q.r = r; q.position.set(m[0], .014 + i * .001, m[1]); q.scale.set(r, 1, r * R(.7, .95)); q.rotation.y = R(0, 6); }); this.zalane = false; }
    if (POGODA[by]?.[4] && !p[4] && nightK.value < .3) { this.tcz = 55; const a = this.kier?.() || 0; this.tecza.position.set(-Math.sin(a) * 44, -2, -Math.cos(a) * 44); this.tecza.rotation.y = a; } if (od) this.krok(0, true);
  }
  dalej() { const po = this.k, D = POGODA[po][4]; this.ustaw(D && Math.random() < .75 ? 'slonce' : po === 'chmury' && this.pora !== 'zima' && Math.random() < .7 ? pick(['deszcz', 'deszcz', this.pora === 'wiosna' ? 'deszcz' : 'burza']) : los(this.pora, po)); this.zmiana?.(this.k, po); }
  krok(dt, od) {
    const p = POGODA[this.k], v = this.v, s = (a, b, k = .5) => od ? b : damp(a, b, k, dt); const ch0 = v.ch, mg0 = v.mg; v.ch = s(v.ch, p[3]); v.de = s(v.de, p[4], p[4] > v.de ? .35 : .6); if (!p[4] && v.de < .02) v.de = 0; v.mg = s(v.mg, p[5], .3); v.sn = s(v.sn, p[6]); v.wi = s(v.wi, p[7]);
    this.mok = od ? (p[4] ? 1 : 0) : clamp(this.mok + dt * (v.de > .3 ? 1 / 14 : -1 / 75)); poraK.value.z = this.mok; if (this.mok > .3 !== !!this.zalane) { this.zalane = this.mok > .3; this.kaluza?.(this.zalane); }
    if (!this.mok && !p[4]) this.kal.forEach(q => { q.r = 0; }); for (const q of this.kal) { const u = q.material.uniforms; q.visible = !!q.r && this.mok > .06; u.uK.value = clamp(this.mok * 1.15); u.uI.value = v.de; u.uH.value = Math.max(0, u.uH.value - dt * 1.4); }
    this.deszcz.visible = v.de > .02; this.deszcz.material.uniforms.uI.value = v.de; this.deszcz.material.uniforms.uW.value = v.wi; const L = this.lis.material.uniforms; this.lis.visible = poraK.value.x + poraK.value.y > .5 && v.de < .6; L.uI.value = clamp(.25 + v.wi * .3); wiatr.value += dt * (.12 + v.wi * .8); spad.value += dt * .28 * (.8 + v.wi * .2);
    // błysk narasta i gaśnie łagodnie, a grzmot przychodzi z daleka
    if (this.burza && v.de > .8 && dt) { if ((this.nb -= dt) < 0) { this.nb = R(9, 16); this.bl = .7; this.gr = R(1.1, 2.4); } if (this.gr > 0 && (this.gr -= dt) <= 0) { Snd.play('grzmot'); this.grzmot?.(); } } const b0 = this.bl; this.bl = Math.max(0, this.bl - dt); const bk = Math.sin(clamp(this.bl / .7) * Math.PI) ** 2;
    this.tcz = Math.max(0, this.tcz - dt); const tu = this.tecza.material.uniforms.uA; tu.value = s(tu.value, this.tcz > 0 && v.de < .4 ? 1 - nightK.value : 0, .5); this.tecza.visible = tu.value > .02;
    pogodaK.value.set(v.ch, v.mg, bk); Snd.setDeszcz(v.de, v.wi); if (od || b0 > 0 || Math.abs(ch0 - v.ch) + Math.abs(mg0 - v.mg) > 1e-5) this.niebo();
  }
  update(dt, noc) { if (!this.stale && !noc && (this.t -= dt) < 0) this.dalej(); this.krok(dt); }
}

/* ---------- ozdoby na pory roku ---------- */
const lisc = () => { const s = new THREE.Shape(); s.moveTo(0, -.05); s.quadraticCurveTo(.045, -.01, 0, .06); s.quadraticCurveTo(-.045, -.01, 0, -.05); return new THREE.ShapeGeometry(s, 5); }, LK = ['#d98a26', '#c9562a', '#e6b03a', '#b5422a', '#a8752f'];
function kopa() { const g = new THREE.Group(), n = 620, m = new THREE.InstancedMesh(lisc(), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), b = mesh(new THREE.SphereGeometry(.5, 24, 12, 0, 6.3, 0, 1.57), flat('#a35f27'), 0, -.02, 0); b.scale.set(1, .56, .88); g.add(b);
  for (let i = 0; i < n; i++) { const o = i > n * .8, a = rr(0, 6.283), y = o ? 0 : rr(0, 1), q = o ? rr(1, 1.35) : Math.sqrt(1 - y * y); E.set(rr(-.7, .7) - (o ? 1.57 : .9), rr(0, 6.3), rr(-.6, .6), 'YXZ'); M.compose(V(Math.cos(a) * q * .52, y * .3 + .015 + rr(0, .02), Math.sin(a) * q * .46), Q.setFromEuler(E), V(1, 1, 1).multiplyScalar(rr(.9, 1.5))); m.setMatrixAt(i, M); m.setColorAt(i, C(LK[i % 5]).multiplyScalar(rr(.8, 1.12))); } m.castShadow = m.receiveShadow = true; g.add(m); g.kopa = b; return g; }
function dynia(r, x, z, c = '#dc7a24') { const g = new THREE.Group(), P = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, q = new THREE.SphereGeometry(r * .56, 14, 12); q.scale(.78, 1, .9); q.rotateY(-a); q.translate(Math.cos(a) * r * .46, r * .54, Math.sin(a) * r * .46); P.push(q); } g.add(mesh(mergeGeometries(P), flat(c))); const k = cyl(r * .09, r * .14, r * .4, flat('#6f7a3a'), 0, r * 1.18, 0, 8); k.rotation.z = .25; g.add(k); g.position.set(x, 0, z); return g; }
function dynie() { const g = new THREE.Group(); g.add(dynia(.27, -.14, 0), dynia(.18, .3, .1, '#e6a03a'), dynia(.12, .06, .33, '#c9562a')); return g; }
function tulipany() { const g = new THREE.Group(), K = ['#d8463f', '#f0b93a', '#e88aa0', '#f6ede0', '#a565b0'], T = new THREE.LatheGeometry([[.001, 0], [.03, .008], [.042, .04], [.036, .078], [.026, .096]].map(p => new THREE.Vector2(...p)), 12); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .1 + Math.sqrt(i / 26) * .4, x = Math.cos(a) * r, z = Math.sin(a) * r * .75, h = rr(.26, .4), m = flat(K[i % 5], { side: THREE.DoubleSide }); const s = cyl(.008, .011, h, flat('#6b943f'), x, h / 2, z, 6), t = mesh(T, m, x, h - .01, z); t.scale.setScalar(rr(1, 1.3)); g.add(s, t); for (const k of [0, 1]) { const l = mesh(new THREE.SphereGeometry(.1, 8, 6), flat('#7ba54b'), x + Math.cos(a + k * 3) * .03, h * .33, z + Math.sin(a + k * 3) * .03); l.scale.set(.2, h * 1.7 * 2, .07); l.rotation.set(rr(-.2, .2), a + k * 3, .25); g.add(l); } } for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = ball(.075, wood('#9a7450'), Math.cos(a) * .56, .02, Math.sin(a) * .44, 10); b.scale.y = .8; g.add(b); } return g; }
function parasol() { const g = new THREE.Group(), K = ['#e2604e', '#fbf3e2'], S = 10; g.add(cyl(.024, .028, 1.75, wood('#c69a68'), 0, .87, 0, 12), cyl(.17, .2, .09, flat('#a9a297'), 0, .04, 0, 22)); for (let i = 0; i < S; i++) { const q = new THREE.ConeGeometry(.86, .36, 4, 5, true, i / S * 6.2832, 6.2832 / S), p = q.attributes.position; for (let j = 0; j < p.count; j++) { const r = Math.hypot(p.getX(j), p.getZ(j)) / .86; p.setY(j, p.getY(j) + Math.sin(r * Math.PI) * .07); } q.computeVertexNormals(); g.add(mesh(q, flat(K[i % 2], { side: THREE.DoubleSide }), 0, 1.72, 0)); } g.add(ball(.04, flat('#e6b03a'), 0, 1.92, 0, 14)); return g; }
Object.assign(W.DECOR, {
  liscie: { name: 'Kopa liści', price: 45, r: .62, play: 1, pora: 'jesien', info: 'Hop w sam środek', th: [.16, .72], make: kopa },
  dynie: { name: 'Dynie', price: 30, r: .46, pora: 'jesien', th: [.2, .56], make: dynie },
  tulipany: { name: 'Grządka tulipanów', price: 35, r: .56, pora: 'wiosna', th: [.2, .66], make: tulipany },
  parasol: { name: 'Parasol od słońca', price: 50, r: .36, pora: 'lato', th: [.98, 1.15], make: parasol },
});
export const DAR = { wiosna: 'tulipany', lato: 'parasol', jesien: 'liscie' };
