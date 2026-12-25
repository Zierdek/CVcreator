# Kreator CV

Kreator CV działający w przeglądarce: formularz, podgląd stron A4 i zapis do PDF.
Strona: https://zierdek.github.io/CVcreator/

Dane zostają w przeglądarce (localStorage). Aplikacja nie łączy się z żadnym innym serwerem.

## Co potrafi

- **Cztery szablony**: Klasyczny, Nowoczesny, Dwie kolumny i Zwarty. Różnią się układem, nie kolorem.
- **Edycja w podglądzie**: kliknij tekst i pisz. Formularz obok pokazuje to samo.
- **Przestawianie**: sekcje i wpisy przeciąga się za uchwyt na marginesie. W szablonie Dwie kolumny
  także między kolumnami, a szerokość kolumn zmienia linia między nimi.
- **Układ**: marginesy, wielkość tekstu, odstępy, krój pisma, jeden stonowany kolor nagłówków (domyślnie wyłączony).
- **PDF**: prawdziwy tekst z osadzonymi krojami, te same podziały stron co w podglądzie.
- **Przykłady**: puste miejsca pokazują szary tekst przykładowy. Nigdy nie trafia on do PDF.

## Klawiatura

| Klawisze | Działanie |
| --- | --- |
| Tab, Enter | przejście między elementami podglądu, edycja tekstu |
| Esc | wyjście z edycji do zaznaczonego elementu, potem do całej sekcji |
| Strzałki | odstęp powyżej i wcięcie, co 1 mm (z Shift co 5 mm) |
| Alt + ↑ ↓ | zmiana kolejności |
| Alt + ← → | przeniesienie do drugiej kolumny |
| Ctrl + Z, Ctrl + Shift + Z | cofnij, ponów |

## Uruchomienie

Zwykła strona statyczna, bez budowania i bez zależności. Moduły JavaScript wymagają serwera:

```bash
python3 -m http.server 8000
```

## Pliki

| Plik | Zawartość |
| --- | --- |
| `js/model.js` | szablony, sekcje, wartości domyślne, przenoszenie starszych zapisów |
| `js/render.js` | układ stron i podział na strony |
| `js/typo.js` | polska typografia: cudzysłowy, półpauzy, spójniki na końcu wiersza |
| `js/pdf.js`, `js/ttf.js` | zapis PDF i odczyt krojów pisma |
| `js/canvas.js` | edycja, zaznaczanie i przeciąganie w podglądzie |
| `js/form.js`, `js/design.js` | zakładki Treść i Układ |
| `js/store.js` | zapis w przeglądarce, cofanie zmian |
| `js/sample.js` | tekst przykładowy |
| `css/cv.css` | wygląd CV |
| `tools/build-fonts.py` | przygotowanie plików w `fonts/` (potrzebne tylko przy zmianie krojów) |

Zapisy ze starszych wersji są przenoszone automatycznie, a ich kopia zostaje w localStorage
pod kluczem `kreator-cv:przed-zmiana-v…`.

Kroje pisma są na licencji SIL Open Font License, teksty licencji leżą w `fonts/OFL-*.txt`.
