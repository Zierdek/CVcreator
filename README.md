# Kreator CV

Prosty kreator CV działający w całości w przeglądarce: bez kont, bez serwera, bez wysyłania danych.

## Funkcje

- Formularz z podglądem na żywo (strona A4, z zaznaczonym podziałem stron)
- 11 szablonów do wyboru w galerii z podglądem Twoich danych:
  Klasyczny, Nowoczesny, Minimalistyczny, Profesjonalny, Biznesowy, Kreatywny,
  Elegancki, Oś czasu, Kompaktowy, Geometryczny i Prosty (ATS, bez zdjęcia i grafik)
- Wybór koloru akcentu i czcionki (bezszeryfowa / szeryfowa)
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
js/app.js     – formularz, podgląd, zapis, eksport
```
