import json,base64,numpy as np
o='// Kózka przygotowana w Blenderze (narzedzia/model): siatka i miękkie cienie. Plik tworzy pakuj.py.\nexport const MODEL = {\n'
for w in('kid','adult'):
    q=json.load(open(f'build/{w}_m.json'));p=np.round(np.array(q['p'])*20000).astype('<i2');a=np.round(np.clip(np.array(q['a']),0,1)*255).astype('u1');i=np.array(q['i'],'<u2')
    o+=f"  {w}: {{ n: {len(a)}, d: '{base64.b64encode(p.tobytes()+i.tobytes()+a.tobytes()).decode()}' }},\n"
o+='''};
export function model(w) {
  const { n, d } = MODEL[w], s = atob(d), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i);
  const t = (b.length - n * 7) / 2, P = new Int16Array(b.buffer, 0, n * 3), I = new Uint16Array(b.buffer, n * 6, t), A = b.subarray(n * 6 + t * 2);
  return { pos: Array.from(P, v => v / 20000), idx: Array.from(I), ao: Array.from(A, v => v / 255) };
}
'''
open('gra/model.js','w').write(o);print(len(o))
