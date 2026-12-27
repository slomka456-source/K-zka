"""Buduje build/Kozka.apk z ostatnim wydaniem w środku. Potrzebne tylko przy zmianie części androidowej lub ikony.
Wymaga: apt install aapt apksigner dalvik-exchange zipalign libandroid-23-java openssl"""
import shutil
from wspolne import *
A = R / 'android'; T = B / 'apk'; k = klucz(); v = numer(); shutil.rmtree(T, ignore_errors=True); (T / 'cls').mkdir(parents=True); (T / 'assets').mkdir()
if not v: sys.exit('Najpierw zrób wydanie: narzedzia/wydaj.py')
shutil.copy(R / f'wydanie/gra-{v}.html', T / 'assets/gra.html'); (T / 'assets/wersja.txt').write_text(str(v)); shutil.copy(A / 'klucz-publiczny.der', T / 'assets')
JAR = '/usr/lib/android-sdk/platforms/android-23/android.jar'
run('javac', '--release', '8', '-encoding', 'UTF-8', '-cp', JAR, '-d', T / 'cls', *A.glob('src/pl/kozka/gra/*.java'))
run('dalvik-exchange', '--dex', '--min-sdk-version=24', f'--output={T}/classes.dex', T / 'cls')
run('aapt', 'package', '-f', '-M', A / 'AndroidManifest.xml', '-S', A / 'res', '-A', T / 'assets', '-I', JAR, '-F', T / 'a.apk')
run('aapt', 'add', T / 'a.apk', 'classes.dex', cwd=T); run('zipalign', '-f', '4', T / 'a.apk', T / 'b.apk')
run('apksigner', 'sign', '--ks', k, '--ks-pass', 'pass:' + HASLO, '--min-sdk-version', '24', '--out', B / 'Kozka.apk', T / 'b.apk')
run('apksigner', 'verify', '--min-sdk-version', '24', B / 'Kozka.apk'); print('Gotowe:', B / 'Kozka.apk', 'z wydaniem', v)
