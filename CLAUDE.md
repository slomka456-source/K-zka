# Kózka

Gra 3D na telefon (Three.js, po polsku). Aplikacja na Androida pobiera nowe wydania z katalogu `wydanie/` na gałęzi `main`.

- `gra/`: kod gry. Zmieniaj tylko tutaj.
- `wydanie/`: gotowe, podpisane wydania. Tworzy je `narzedzia/wydaj.py`, nie edytuj ręcznie.
- Gałąź `poczta`: zaszyfrowane listy ze zdjęciami (`lista.json` i `l/<id>.bin`), wysyłane z gry przez GitHub API. Kod: `gra/poczta.js`. Nie zmieniaj formatu ani soli klucza, bo stare listy przestaną się otwierać. Kodu skrzynki, klucza z GitHuba i treści listów nigdy nie zapisuj w repozytorium.
- `android/`: aplikacja. Nowy APK jest potrzebny tylko przy zmianach w tym katalogu (zwiększ wtedy `versionCode`).

## Zasady

- **Wypchnięcie nowego `wydanie/` na `main` pokazuje graczowi pytanie o aktualizację z listą zmian.** Lista ma być po polsku, prosta i konkretna. Najpierw pokaż właścicielowi podgląd, a wydanie zrób dopiero po jego wyraźnej zgodzie.
- Klucz `klucz-podpisu.jks` i jego hasło ma tylko właściciel. Nigdy nie dodawaj ich do repozytorium. Do wydania poproś go o plik. Bez niego telefony odrzucą aktualizację.
- Nie psuj zapisów: zachowaj klucz `kozka-zapis-1`, nazwy pól stanu i nazwy dekoracji oraz ubranek. Nowe pola dodawaj w `fresh()`.
- Zostaw wywołanie `APP?.ready()`. Bez niego aplikacja uzna wydanie za zepsute i cofnie wersję.

## Wydanie

    KOZKA_KLUCZ=/ścieżka/klucz-podpisu.jks KOZKA_HASLO=... python3 narzedzia/wydaj.py "Zmiana 1" "Zmiana 2"
    javac -encoding UTF-8 -d build/test android/src/pl/kozka/gra/Updater.java narzedzia/TestUpdater.java && java -cp build/test TestUpdater
