// Cały dźwięk jest syntezowany na żywo (Web Audio): beczenie, ptaki, muzyka, odgłosy.
let ctx, master, sfx, mus, amb, noiseBuf, night = 0, timers = [];
export const opts = { sound: true, music: true };
const now = () => ctx.currentTime;
export function unlock() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ctx = new A(); master = ctx.createGain(); const cp = ctx.createDynamicsCompressor(); master.connect(cp).connect(ctx.destination);
  sfx = ctx.createGain(); mus = ctx.createGain(); amb = ctx.createGain(); for (const g of [sfx, mus, amb]) g.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  apply(); ambience(); music();
}
export function apply() { if (!ctx) return; sfx.gain.value = opts.sound ? .9 : 0; amb.gain.value = opts.sound ? .5 : 0; mus.gain.value = opts.music ? .32 : 0; }
let winter = false; export const setWinter = w => { winter = w; };
export const setNight = n => { night = n; };
// deszcz: miękki szum i pojedyncze krople; wi: siła wiatru
let desz = null, dV = 0; export function setDeszcz(v, wi = .5) { dV = v; if (!ctx) return; if (!desz) { if (v < .02 && wi < 1.2) return; const mk = (type, f, q) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(amb); s.start(0, Math.random()); return g.gain; }; desz = [mk('bandpass', 2600, .4), mk('lowpass', 700, .3), mk('bandpass', 420, .9)]; } const t = now(), k = Math.min(1.3, v); desz[0].setTargetAtTime(k * .13, t, .4); desz[1].setTargetAtTime(k * .16, t, .4); desz[2].setTargetAtTime(Math.max(0, wi - 1) * .13 * (.7 + .3 * Math.sin(t * .8)), t, .5); }
document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : ctx.resume(); });

// „Me-e-e-e”: impulsy krtani (szorstkie, lekko nierówne) przepuszczone przez formanty małej kozy.
// Po krótkim nosowym „m” głos rwie się 8-10 razy na sekundę, a każdy skurcz lekko opada.
export function bleatSamples(sr, { pitch = 1, len = .85, soft = .3 } = {}) {
  const n = Math.floor(sr * (len + .08)), out = new Float32Array(n), base = 415 * pitch, tract = .8 + .2 * pitch, rate = 8.6 + Math.random() * 1.6;
  // rezonatory szeregowo: F1..F5 dla otwartego, płaskiego „e”
  const F = [[720, 110], [1850, 150], [2950, 230], [4100, 340]].map(([f, bw]) => ({ f: f * tract, bw, a: 0, b: 0 })), nas = { f: 290, bw: 90, a: 0, b: 0 };
  const res = (q, x, f, bw) => { const r = Math.exp(-Math.PI * bw / sr), c = 2 * r * Math.cos(2 * Math.PI * f / sr), y = (1 - c + r * r) * x + c * q.a - r * r * q.b; q.b = q.a; q.a = y; return y; };
  let ph = 0, jit = 0, amp = 1, prev = 0, tr = 0, lp = 0, hp = 0, hx = 0, pk = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, k = t / len, open = Math.min(1, Math.max(0, (t - .045) / .06)), shake = Math.min(1, Math.max(0, (k - .13) / .12));
    tr += (rate - k * 1.6) / sr; const cyc = tr % 1, gate = cyc < .7 ? Math.sin(cyc / .7 * Math.PI) ** .6 : 0, pulse = 1 - shake * .97 * (1 - gate);
    const contour = (k < .16 ? .84 + k * 1.25 : 1.04 - (k - .16) * .2) * (1 - shake * .075 * (cyc - .25)), f0 = base * contour * (1 + jit);
    ph += f0 / sr; if (ph >= 1) { ph -= 1; jit = jit * .6 + (Math.random() - .5) * .028; amp = 1 - Math.random() * .2; }
    const g = ph < .42 ? .5 * (1 - Math.cos(Math.PI * ph / .42)) : ph < .58 ? Math.cos(Math.PI / 2 * (ph - .42) / .16) : 0, d = (g - prev) * sr / f0 * .16 * amp; prev = g;
    let x = (d + (Math.random() - .5) * (.1 + .16 * g) * (.6 + .4 * shake)) * pulse;
    const m = res(nas, x, nas.f, nas.bw) * 1.5; let y = x; for (const q of F) y = res(q, y, q.f * (.72 + .28 * open) * (1 - .05 * shake * (1 - gate)), q.bw); y = y * open + m * (1 - open * .82);
    lp += (y - lp) * (soft > .7 ? .3 : .62); hp = .985 * (hp + lp - hx); hx = lp;
    const env = Math.min(1, t / .022) * (k < 1 ? Math.min(1, (1 - k) / .26) ** .8 : 0) * (.75 + .25 * Math.min(1, k / .2)); out[i] = Math.tanh(hp * 1.1) * env * (.1 + .9 * pulse); pk = Math.max(pk, Math.abs(out[i]));
  }
  for (let i = 0; i < n; i++) out[i] *= .8 / (pk || 1); return out;
}
export function bleatInto(c, out, t, o = {}) { const d = bleatSamples(24000, o), b = c.createBuffer(1, d.length, 24000); b.getChannelData(0).set(d); const s = c.createBufferSource(), v = c.createGain(); v.gain.value = .55 * (o.vol || 1); s.buffer = b; s.connect(v).connect(out); s.start(t); }
export function bleat(o = {}) { if (!ctx) return; const t = now() + .01, p = (o.pitch || 1) * (.97 + Math.random() * .07); bleatInto(ctx, sfx, t, { ...o, pitch: p }); if (o.twice) bleatInto(ctx, sfx, t + (o.len || .85) + .1, { ...o, pitch: p * 1.06, len: (o.len || .85) * .7 }); }

function tone(f, t, len, { type = 'sine', v = .2, to, a = .005, out = sfx } = {}) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); }
function hiss(t, len, f, v, q = 1, type = 'bandpass', out = sfx) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + len * .25); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len + .02); }
export function play(n) {
  if (!ctx) return; const t = now() + .005;
  ({
    grzmot: () => { for (const [d, f, v, l] of [[0, 130, .3, 1.2], [.25, 85, .34, 2.2], [.9, 65, .2, 2.4]]) hiss(t + d, l, f, v, .5, 'lowpass'); tone(52, t + .1, 1.8, { v: .16, to: 34, a: .2 }); },
    plusk: () => { hiss(t, .16, 1300, .2, .6); for (let i = 0; i < 4; i++) tone(420 + Math.random() * 500, t + i * .035, .08, { v: .06, to: 1100 }); },
    liscie: () => { for (let i = 0; i < 5; i++) hiss(t + i * .06, .14, 3400 + Math.random() * 1500, .11, .8); },
    papier: () => { hiss(t, .1, 4200, .1, .8); hiss(t + .09, .14, 3000, .07, .7); },
    list: () => [659, 784, 988, 1319].forEach((f, i) => tone(f, t + i * .11, .55, { v: .08, type: 'triangle' })),
    hammer: () => { tone(1250, t, .06, { v: .12, to: 900, type: 'square' }); tone(210, t, .1, { v: .3, to: 95 }); hiss(t, .05, 2400, .16); },
    sneeze: () => { tone(300, t, .4, { v: .05, to: 520, type: 'triangle' }); hiss(t + .5, .16, 3400, .2, .6); tone(720, t + .5, .13, { v: .1, to: 330, type: 'triangle' }); },
    heart: () => { tone(72, t, .11, { v: .4, to: 48 }); tone(64, t + .17, .13, { v: .3, to: 42 }); },
    pp: () => { tone(150, t, .22, { v: .3, to: 260, type: 'triangle' }); hiss(t, .07, 500, .2, .8); },
    pp2: () => { tone(200, t, .22, { v: .3, to: 345, type: 'triangle' }); hiss(t, .07, 600, .2, .8); },
    start: () => { [392, 494, 587, 784, 659, 784, 988].forEach((f, i) => { const d = [0, .16, .32, .5, .86, 1.02, 1.2][i]; tone(f, t + .5 + d, i === 6 ? 1.1 : .38, { v: .13, type: 'triangle', a: .008 }); tone(f / 2, t + .5 + d, .4, { v: .05 }); }); },
    boing: () => { tone(190, t, .2, { v: .16, to: 430, type: 'triangle' }); tone(95, t, .16, { v: .16, to: 190 }); },
    rustle: () => { for (let i = 0; i < 6; i++) hiss(t + i * .11 + Math.random() * .04, .1, 2200 + Math.random() * 1600, .09, .7); },
    chirp: () => { for (let i = 0; i < 5; i++) tone(620 + i * 45, t + i * .065, .055, { v: .075, to: 900 + i * 40, type: 'triangle' }); },
    snow: () => { hiss(t, .13, 900, .26, .6); hiss(t + .02, .2, 3200, .1, .7); tone(150, t, .09, { v: .16, to: 80 }); },
    snip: () => { for (const d of [0, .1]) { tone(2600, t + d, .035, { v: .05, to: 1700, type: 'triangle' }); hiss(t + d, .05, 5200, .1, 1.4); } },
    oink: () => { for (const [d, f, l] of [[0, 170, .13], [.17, 215, .2]]) { tone(f, t + d, l, { v: .13, to: f * .72, type: 'sawtooth' }); hiss(t + d, l, 620, .26, 2.2); } },
    pisk: () => { tone(1500, t, .06, { v: .035, to: 1950 }); tone(1650, t + .09, .06, { v: .03, to: 2050 }); },
    throw: () => hiss(t, .22, 1500, .07, .9),
    tap: () => tone(520, t, .07, { v: .09, to: 640 }),
    munch: () => { hiss(t, .07, 1500, .16, 1.2); hiss(t + .05, .05, 700, .12, 1); },
    sip: () => tone(330 + Math.random() * 120, t, .09, { v: .07, to: 720 }),
    brush: () => hiss(t, .2, 2600, .09, .7),
    coin: () => { tone(988, t, .16, { v: .09, type: 'triangle' }); tone(1480, t + .06, .28, { v: .08, type: 'triangle' }); },
    drip: () => { tone(380 + Math.random() * 380, t, .09, { v: .05, to: 950 }); hiss(t, .14, 1500, .035, .7); },
    pluck: () => tone(700, t, .08, { v: .12, to: 1100, type: 'triangle' }),
    lull: () => [784, 659, 523].forEach((f, i) => tone(f, t + i * .22, .8, { v: .06 })),
    pour: () => { for (let i = 0; i < 9; i++) tone(300 + Math.random() * 500, t + i * .07, .1, { v: .05, to: 900 }); hiss(t, .8, 1100, .06, .6); },
    hay: () => { for (let i = 0; i < 4; i++) hiss(t + i * .09, .16, 2800 + i * 300, .1, .6); },
    place: () => { tone(170, t, .14, { v: .3, to: 85 }); hiss(t, .09, 700, .12); },
    hop: () => { tone(210, t, .13, { v: .1, to: 380 }); hiss(t, .1, 900, .04); },
    step: () => hiss(t, .06, 480, .06, .8),
    ball: () => tone(240, t, .16, { v: .22, to: 120, type: 'triangle' }),
    bump: () => { tone(130, t, .22, { v: .35, to: 60 }); hiss(t, .15, 400, .2); },
    bell: () => { tone(2093, t, .5, { v: .035 }); tone(3140, t, .35, { v: .02 }); },
    level: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .1, .5, { v: .1, type: 'triangle' })),
  }[n] || (() => {}))();
}
// głos zwierzęcia sąsiada
export function glos(k) { if (k === 'koza') bleat({ pitch: .92 + Math.random() * .2 }); else if (k === 'owca') bleat({ pitch: .72 + Math.random() * .08, len: .95, soft: .8 }); else play(k === 'swinka' ? 'oink' : 'pisk'); }
function ambience() {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = .045; l.frequency.value = .09; lg.gain.value = .025; l.connect(lg).connect(g.gain); s.connect(f).connect(g).connect(amb); s.start(); l.start();
  const loop = () => { setTimeout(loop, night > .5 ? 900 + Math.random() * 900 : 1800 + Math.random() * 4500); if (ctx.state !== 'running' || !opts.sound) return; const t = now() + .02;
    if (night > .5) { for (let i = 0; i < 4; i++) tone(4300, t + i * .06, .045, { v: .02, out: amb }); return; }
    if (dV > .5) return; const b = 2300 + Math.random() * 1500, n = 2 + Math.random() * 4 | 0, k = Math.random(); for (let i = 0; i < n; i++) tone(b * (1 + (k > .5 ? .12 * (i % 2) : i * .04)), t + i * .13, .1, { v: .035, to: b * (k > .5 ? 1.25 : .85), out: amb, a: .02 }); };
  loop();
}
function music() { // spokojna, oszczędna gitarka/kalimba
  const ch = [[48, 55, 64, 67], [45, 52, 60, 64], [41, 48, 57, 60], [43, 50, 59, 62], [48, 55, 64, 67], [40, 52, 59, 64], [41, 53, 57, 60], [43, 55, 59, 65]], sc = [72, 74, 76, 79, 81, 84]; let bar = 0, last = 2, next = now() + 1;
  const f = m => 440 * 2 ** ((m - 69) / 12), pl = (m, t, v) => { tone(f(m), t, 1.7, { v, type: 'triangle', out: mus }); tone(f(m) * 2, t, .5, { v: v * .28, out: mus }); };
  setInterval(() => { if (ctx.state !== 'running') return; if (next < now()) next = now() + .1; while (next < now() + 1.2) { const c = ch[bar % 8], B = .42; [0, 2, 3, 1, 3, 2].forEach((k, i) => pl(c[k] + 12 * (k === 0 ? 0 : 0), next + i * B + Math.random() * .012, i ? .11 : .17));
    if (night < .5 && bar % 4 !== 3) for (let i = 0; i < 6; i++) if (Math.random() < (i % 2 ? .22 : .42)) { last = Math.max(0, Math.min(5, last + (Math.random() * 3 | 0) - 1)); pl(sc[last], next + i * B, .1); }
    if (winter) for (let i = 0; i < 6; i += 2) for (const d of [0, .06]) hiss(next + i * B + d, .09, 7600, .045, 3, 'bandpass', mus); // dzwoneczki sań
    next += B * 6; bar++; } }, 300);
}
