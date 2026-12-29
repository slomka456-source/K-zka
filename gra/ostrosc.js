// Obraz jak z aparatu (tylko realistyczna grafika): delikatna kolorystyka i przyciemnione rogi. Rozmycie tła (moc > 0) jest wyłączone na życzenie właściciela.
import * as THREE from 'three';
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const COC = `uniform sampler2D tD;uniform float near,far,F,moc;
float coc(vec2 u){float z=texture2D(tD,u).r;float d=near*far/(far-z*(far-near));return clamp((d-F*1.22-.35)/(d+.6)*moc,0.,1.);}`;
export class Ostrosc {
  constructor() {
    this.sc = new THREE.Scene(); this.cam = new THREE.Camera(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.sc.add(this.q);
    const w = this.w = { near: { value: .1 }, far: { value: 100 }, F: { value: 3 }, moc: { value: 1.25 }, tD: { value: null } }, mat = (u, f) => new THREE.ShaderMaterial({ uniforms: { ...w, ...u }, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false });
    // pierwsze przejście: mniejszy obraz, a w alfie siła rozmycia; ostre rzeczy nie rozlewają się na tło
    this.m1 = mat({ tC: { value: null }, px: { value: new THREE.Vector2() } }, `varying vec2 vUv;uniform sampler2D tC;${COC} uniform vec2 px;void main(){vec4 s=vec4(0.);for(int i=0;i<4;i++){vec2 u=vUv+(vec2(i&1,i>>1)-.5)*px;vec3 t=texture2D(tC,u).rgb;if(!(t.r+t.g+t.b<1e4))continue;float c=coc(u);s+=vec4(min(t,vec3(4.))*c,c);}gl_FragColor=s*.25;}`);
    this.m2 = mat({ tB: { value: null }, px: { value: new THREE.Vector2() } }, `varying vec2 vUv;uniform sampler2D tB;uniform vec2 px;void main(){vec4 s=vec4(0.);float r=max(texture2D(tB,vUv).a,.25);for(int i=0;i<30;i++){float a=float(i)*2.39996,q=sqrt((float(i)+.5)/30.)*r;s+=texture2D(tB,vUv+vec2(cos(a),sin(a))*q*px);}gl_FragColor=s/30.;}`);
    this.m3 = mat({ tC: { value: null }, tB: { value: null }, px: { value: new THREE.Vector2() } }, `varying vec2 vUv;uniform sampler2D tC,tB;uniform vec2 px;${COC} void main(){vec3 c=texture2D(tC,vUv).rgb;vec4 b=vec4(0.);for(int i=0;i<9;i++)b+=texture2D(tB,vUv+(vec2(i%3,i/3)-1.)*px);float k=smoothstep(.04,.3,coc(vUv));if(b.a>.002)c=mix(c,b.rgb/b.a,k);
      vec2 e=vUv-.5;c*=1.-dot(e,e)*.42;gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`);
  }
  size(W, H) {
    if (this.a && this.a.width === W && this.a.height === H) return; this.usun(); const o = { type: THREE.HalfFloatType, depthBuffer: false }, D = new THREE.DepthTexture(W, H); D.type = THREE.UnsignedIntType; const k = 3, w = Math.max(1, W / k | 0), h = Math.max(1, H / k | 0);
    this.a = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture: D }); this.b = new THREE.WebGLRenderTarget(w, h, o); this.c = new THREE.WebGLRenderTarget(w, h, o);
  }
  usun() { this.a?.depthTexture.dispose(); this.a?.dispose(); this.b?.dispose(); this.c?.dispose(); this.a = null; }
  render(r, scene, cam, F, moc = 0) {
    this.w.moc.value = 1.25 * moc;
    const s = r.getDrawingBufferSize(new THREE.Vector2()); this.size(s.x, s.y); const w = this.w, { a, b, c } = this, go = (m, t) => { this.q.material = m; r.setRenderTarget(t); r.render(this.sc, this.cam); };
    w.near.value = cam.near; w.far.value = cam.far; w.F.value = F; w.tD.value = a.depthTexture; r.setRenderTarget(a); r.render(scene, cam); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    this.m1.uniforms.px.value.set(1.5 / s.x, 1.5 / s.y); this.m3.uniforms.px.value.set(1.3 / b.width, 1.3 / b.height); this.m1.uniforms.tC.value = a.texture; if (moc > 0) go(this.m1, b); const R = s.y * .0125; this.m2.uniforms.px.value.set(R / s.x, R / s.y); this.m2.uniforms.tB.value = b.texture; if (moc > 0) go(this.m2, c);
    this.m3.uniforms.tC.value = a.texture; this.m3.uniforms.tB.value = c.texture; go(this.m3, null); r.shadowMap.autoUpdate = sh;
  }
}
