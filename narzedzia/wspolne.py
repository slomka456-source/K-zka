import subprocess, os, re, base64, pathlib, sys
R = pathlib.Path(__file__).resolve().parent.parent; B = R / 'build'; B.mkdir(exist_ok=True)
HASLO = os.environ.get('KOZKA_HASLO', '')
def klucz():
    k = os.environ.get('KOZKA_KLUCZ')
    if not k or not os.path.exists(k) or not HASLO: sys.exit('Podaj plik klucz-podpisu.jks w zmiennej KOZKA_KLUCZ i hasło w KOZKA_HASLO. Klucza nie wolno dodawać do repozytorium.')
    return k
def run(*c, **k):
    r = subprocess.run([str(x) for x in c], capture_output=True, **k)
    if r.returncode: sys.exit(f'Błąd {c[0]}:\n' + (r.stdout + r.stderr).decode(errors='replace')[-3000:])
    return r.stdout
def numer():
    p = R / 'wydanie/wersja.txt'; return int(p.read_text().split()[0]) if p.exists() else 0
def strona():
    """Składa grę do jednego pliku HTML, z czcionką w środku."""
    if not (R / 'node_modules').exists(): run('npm', 'install', '--no-audit', '--no-fund', cwd=R)
    run(R / 'node_modules/.bin/esbuild', R / 'gra/game.js', '--bundle', '--minify', '--format=iife', '--charset=utf8', f'--outfile={B}/gra.js')
    js = (B / 'gra.js').read_text().replace('</script', '<\\/script'); h = (R / 'gra/index.html').read_text()
    C = R / 'narzedzia/czcionki'
    css = re.sub(r'url\((.*?)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode((C / m[1]).read_bytes()).decode() + ')', (C / 'font.css').read_text())
    h = re.sub(r'<link rel="stylesheet" href="[^"]*font.css">', lambda _: '<style>' + css + '</style>', h)
    i, j = h.index('<script type="importmap">'), h.index('</body>')
    return (h[:i] + '<script>' + js + '</script>\n' + h[j:]).encode()
