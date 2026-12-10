# Kreator CV

Prosty kreator CV działający w całości w przeglądarce: bez kont, bez serwera, bez wysyłania danych.

## Funkcje

- Formularz z podglądem na żywo (strona A4, z zaznaczonym podziałem stron i licznikiem stron)
- 12 szablonów do wyboru w galerii z podglądem Twoich danych, każdy z własną typografią i kolorem:
  Klasyczny, Nowoczesny, Minimalistyczny, Profesjonalny, Biznesowy, Kreatywny, Elegancki,
  Redakcyjny, Oś czasu, Kompaktowy, Geometryczny i Prosty (ATS, bez zdjęcia i grafik)
- Zakładka „Wygląd”: każdy szablon można dopasować do siebie
  - kolor: 8 gotowych lub własny
  - czcionki nagłówków i tekstu, osobno (18 krojów Google Fonts, bezszeryfowe i szeryfowe)
  - grubość (lekka / normalna / gruba), kursywa i wielkie litery dla imienia i nazwiska,
    tytułu zawodowego, nagłówków sekcji oraz stanowisk
  - układ: kolumna boczna po lewej lub prawej, nagłówek do lewej lub wyśrodkowany,
    zdjęcie po lewej lub prawej, kształt zdjęcia (koło, zaokrąglone, kwadrat)
  - kolejność sekcji i przenoszenie ich między kolumnami
  - jeden przycisk przywraca ustawienia szablonu
- Zdjęcie: automatycznie przycinane do kwadratu i zmniejszane
- Sekcje: dane osobowe, podsumowanie, doświadczenie, wykształcenie, umiejętności (z oceną 1–5),
  języki (A1–C2 lub opisowo), cechy charakteru, kursy i certyfikaty, zainteresowania, klauzula RODO
- Dodawanie, usuwanie i zmiana kolejności wpisów
- Automatyczny zapis w przeglądarce (localStorage)
- Eksport do PDF przez okno drukowania („Zapisz jako PDF”): tekst w PDF jest zaznaczalny i czytelny dla systemów ATS

## Uruchomienie

To zwykła strona statyczna (HTML, CSS i JavaScript, bez kroku budowania).

Lokalnie:

```bash
python3 -m http.server 8000
```

Następnie otwórz http://localhost:8000.

### GitHub Pages

W ustawieniach repozytorium: **Settings → Pages → Build and deployment → Deploy from a branch**,
wybierz gałąź `main` i folder `/ (root)`. Strona będzie dostępna pod adresem
`https://<użytkownik>.github.io/<repozytorium>/`.

## Struktura

```
index.html    – układ strony
css/app.css   – wygląd edytora
css/cv.css    – szablony CV i ustawienia wydruku
js/app.js     – formularz, ustawienia wyglądu, podgląd, zapis, eksport
```
