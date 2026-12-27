"""Nowe wydanie gry: buduje, podpisuje i zapisuje w wydanie/. Telefony zapytają gracza o zgodę po wypchnięciu na main.
Użycie: wydaj.py "Pierwsza zmiana" "Druga zmiana" (gracz zobaczy tę listę)"""
import hashlib
from wspolne import *
zm = [z.strip() for z in sys.argv[1:] if z.strip()]
if not zm: sys.exit('Podaj listę zmian, którą zobaczy gracz.')
notes = base64.b64encode('\n'.join(zm).encode()).decode()
k = klucz(); v = numer() + 1; d = strona(); sha = hashlib.sha256(d).hexdigest(); n = f'gra-{v}.html'; W = R / 'wydanie'; W.mkdir(exist_ok=True)
pem = B / 'tajny.pem'
try:
    p12 = run('openssl', 'pkcs12', '-in', k, '-nocerts', '-nodes', '-passin', 'pass:' + HASLO)
    os.close(os.open(pem, os.O_CREAT | os.O_WRONLY | os.O_TRUNC, 0o600)); pem.write_bytes(p12)
    sig = run('openssl', 'dgst', '-sha256', '-sign', pem, input=f'kozka-aktualizacja\n{v}\n{sha}\n{n}\n{notes}\n'.encode())
finally: pem.unlink(missing_ok=True)
(W / n).write_bytes(d); (W / 'wersja.txt').write_text(f'{v}\n{sha}\n{n}\n{notes}\n{sig.hex()}\n')
p = W / 'ZMIANY.md'; old = p.read_text() if p.exists() else ''; p.write_text(f'## Wersja {v}\n\n' + ''.join(f'- {z}\n' for z in zm) + '\n' + old)
for f in W.glob('gra-*.html'):
    if int(f.stem[4:]) < v - 1: f.unlink()
print(f'Wydanie {v}: {len(d) // 1024} KB. Wypchnij na main, żeby trafiło na telefony.')
