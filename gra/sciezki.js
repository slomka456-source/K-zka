// Droga dla kózek: mapa zagrody z odległością do najbliższej przeszkody i szukanie trasy (A*) dookoła budynków.
const K = .2, MIN = .22, WASKO = .35, SWOB = .42, LUZ = .45; // bok pola; najmniejszy odstęp środka kózki od przeszkody; ciasno, tylko gdy nie ma innej drogi; odstęp, przy którym idzie się swobodnie
export class Mapa {
  // przeszkody: { x, z, r } albo { x, z, c, s, hx, hz, cz } (obrócony prostokąt); X, Z0, Z1: granice, po których wolno chodzić
  constructor(P, X, Z0, Z1) {
    this.P = P; this.X = X; this.Z0 = Z0; this.n = Math.floor(2 * X / K) + 1; this.m = Math.floor((Z1 - Z0) / K) + 1; const N = this.n * this.m; this.o = new Float32Array(N); for (let i = 0; i < N; i++) this.o[i] = this.odl(this.x(i), this.z(i));
    // główny teren: największy obszar, po którym da się swobodnie chodzić; zakątki za wąskim przejściem do niego nie należą
    this.t = new Int32Array(N); let nr = 0, naj = 0, nn = 0; for (let s = 0; s < N; s++) { if (this.t[s] || this.o[s] < SWOB) continue; const Q = [s]; this.t[s] = ++nr; let l = 0; while (Q.length) { const i = Q.pop(), a = i % this.n, b = i / this.n | 0; l++; for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = a + p, v = b + q; if (u < 0 || v < 0 || u >= this.n || v >= this.m) continue; const k = v * this.n + u; if (!this.t[k] && this.o[k] >= SWOB) { this.t[k] = nr; Q.push(k); } } } if (l > nn) { nn = l; naj = nr; } } this.gl = naj;
    this.g = new Float32Array(N); this.od = new Int32Array(N); this.st = new Int32Array(N); this.nr = 0;
  }
  x(i) { return (i % this.n) * K - this.X; } z(i) { return (i / this.n | 0) * K + this.Z0; }
  pole(x, z) { const a = Math.min(this.n - 1, Math.max(0, Math.round((x + this.X) / K))), b = Math.min(this.m - 1, Math.max(0, Math.round((z - this.Z0) / K))); return b * this.n + a; }
  odl(x, z) { let d = 2; for (const p of this.P) { const a = x - p.x, b = z - p.z; let q; if (p.hx) { const u = Math.abs(a * p.c - b * p.s) - p.hx, v = Math.abs(a * p.s + b * p.c - p.cz) - p.hz; q = u < 0 && v < 0 ? Math.max(u, v) : Math.hypot(Math.max(0, u), Math.max(0, v)); } else q = Math.hypot(a, b) - p.r; if (q < d) d = q; } return d; }
  // najbliższe pole, na którym można stanąć
  wolne(x, z, min = MIN) { let b = this.pole(x, z); if (this.o[b] >= min) return b; const i0 = b % this.n, j0 = b / this.n | 0; b = -1; let bd = 1e9; for (let r = 1; r < 26 && (b < 0 || r * K < Math.sqrt(bd) + K); r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i += Math.abs(j) === r ? 1 : 2 * r) { const a = i0 + i, c = j0 + j; if (a < 0 || c < 0 || a >= this.n || c >= this.m) continue; const k = c * this.n + a; if (this.o[k] < min) continue; const d = (this.x(k) - x) ** 2 + (this.z(k) - z) ** 2; if (d < bd) { bd = d; b = k; } } return b; }
  // najbliższe pole głównego terenu i to, czy cel leży przy nim
  glowne(x, z) { let b = -1, bd = 1e9; for (let i = 0; i < this.t.length; i++) if (this.t[i] === this.gl) { const d = (this.x(i) - x) ** 2 + (this.z(i) - z) ** 2; if (d < bd) { bd = d; b = i; } } return b; }
  wygodne(x, z) { const b = this.glowne(x, z); return b >= 0 && Math.hypot(this.x(b) - x, this.z(b) - z) < .3; }
  // czy można iść po prostej; ludzie: kózki, które stoją w miejscu
  prosto(x0, z0, x1, z1, ludzie) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / .1), a = Math.max(0, Math.min(LUZ, this.odl(x0, z0) - .02)), b = Math.max(0, Math.min(LUZ, this.odl(x1, z1) - .02)); for (let i = 1; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, od = t * d, dk = d - od, min = Math.min(LUZ, a + od, b + dk); if (this.odl(x, z) < min) return false; if (od > .3 && dk > .45) for (const l of ludzie) if (Math.hypot(l.x - x, l.z - z) < .5) return false; } return true; }
  // punkty do przejścia (bez startu, z celem na końcu)
  trasa(x0, z0, x1, z1, ludzie = []) {
    if (this.prosto(x0, z0, x1, z1, ludzie)) return [[x1, z1]]; const s = this.wolne(x0, z0), c = this.wolne(x1, z1); if (s < 0 || c < 0) return [[x1, z1]];
    const { n, m, o, g, od, st } = this, nr = this.nr += 2, H = [], cx = c % n, cz = c / n | 0, h = i => { const a = Math.abs(i % n - cx), b = Math.abs((i / n | 0) - cz); return Math.max(a, b) + .414 * Math.min(a, b); };
    const wloz = (i, f) => { let k = H.length; H.push([f, i]); while (k) { const p = k - 1 >> 1; if (H[p][0] <= f) break; H[k] = H[p]; k = p; } H[k] = [f, i]; }, zdejmij = () => { const t = H[0], e = H.pop(); if (H.length) { let k = 0; for (;;) { let q = 2 * k + 1; if (q >= H.length) break; if (q + 1 < H.length && H[q + 1][0] < H[q][0]) q++; if (H[q][0] >= e[0]) break; H[k] = H[q]; k = q; } H[k] = e; } return t[1]; };
    const tlok = new Map(); for (const l of ludzie) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const i = this.pole(l.x + a * K, l.z + b * K); if (Math.hypot(this.x(i) - l.x, this.z(i) - l.z) < .5) tlok.set(i, 7); }
    g[s] = 0; st[s] = nr; od[s] = -1; wloz(s, h(s)); let naj = s, nh = h(s);
    while (H.length) { const i = zdejmij(); if (st[i] === nr + 1) continue; st[i] = nr + 1; const hi = h(i); if (hi < nh) { nh = hi; naj = i; } if (i === c) break; const a = i % n, b = i / n | 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { if (!p && !q) continue; const u = a + p, v = b + q; if (u < 0 || v < 0 || u >= n || v >= m) continue; const k = v * n + u; if (o[k] < MIN || st[k] === nr + 1) continue; const w = g[i] + (p && q ? 1.414 : 1) * (1 + (o[k] < .7 ? (.7 - o[k]) * 5 : 0) + (o[k] < WASKO ? 14 : 0)) + (tlok.get(k) || 0); if (st[k] !== nr || w < g[k]) { st[k] = nr; g[k] = w; od[k] = i; wloz(k, w + h(k)); } } }
    // ciasny zakątek bez dojścia: idziemy tak blisko, jak się da
    const L = []; for (let i = naj; i >= 0; i = od[i]) L.push([this.x(i), this.z(i)]); L.reverse(); if (naj === c) L.push([x1, z1]);
    const T = []; let x = x0, z = z0, i = 0; while (i < L.length) { let j = L.length - 1; while (j > i && !this.prosto(x, z, L[j][0], L[j][1], ludzie)) j -= j - i > 12 ? 4 : 1; T.push(L[j]); [x, z] = L[j]; i = j + 1; } return T;
  }
}
