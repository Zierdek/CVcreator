# Kreator CV

Kreator CV działający w przeglądarce: formularz, podgląd stron A4 i zapis do PDF.
Strona: https://zierdek.github.io/CVcreator/

Dane zostają w przeglądarce (localStorage). Aplikacja nie łączy się z żadnym innym serwerem.

## Co potrafi

- **14 szablonów** w dwóch grupach, każdy z innym układem strony (lista niżej). Wybiera się je w galerii
  z dużymi miniaturami, filtrami i kolorami do przymierzenia.
- **Edycja w podglądzie**: kliknij tekst i pisz. Formularz obok pokazuje to samo.
- **Przestawianie**: sekcje i wpisy przeciąga się za uchwyt na marginesie. W szablonach z dwiema kolumnami
  także między kolumnami, a szerokość kolumn zmienia linia między nimi (oprócz Symetrycznego, gdzie są równe).
- **Układ**: marginesy, wielkość tekstu, odstępy, krój pisma i kolor: jeden z listy albo własny. Tekst na
  kolorowym tle sam zmienia się na biały lub czarny.
- **PDF**: prawdziwy tekst z osadzonymi krojami, tła, linie i ikony, te same podziały stron co w podglądzie.
  Tak samo wygląda wydruk przez Ctrl+P.
- **Przykłady**: puste miejsca pokazują szary tekst przykładowy, a miniatury bez zdjęcia sylwetkę.
  Nigdy nie trafiają one do PDF.

## Szablony

| Proste | Układ |
| --- | --- |
| Klasyczny | jedna kolumna, krój szeryfowy, nazwisko na środku |
| Nowoczesny | jedna kolumna, daty na lewym marginesie |
| Dwie kolumny | kontakt, umiejętności i języki w wąskiej kolumnie |
| Zwarty | małe odstępy, dla osób z długim doświadczeniem |
| Rubryki | nagłówki sekcji po lewej, treść po prawej, linie między sekcjami |
| Akademicki | linia pod każdym nagłówkiem, we wpisach najpierw uczelnia lub firma |
| Symetryczny | nagłówek na środku, pod nim dwie równe kolumny |
| Monogram | duże inicjały jako jedyna ozdoba |

| Graficzne | Układ |
| --- | --- |
| Pasek | ciemna kolumna na całą wysokość, zdjęcie od krawędzi do krawędzi |
| Karty | każda sekcja na osobnej karcie, lekko barwiona strona |
| Baner | kolorowy pas na górze, zdjęcie zachodzi na jego dolną krawędź |
| Oś czasu | linia przez całą stronę z punktem przy każdym wpisie |
| Ikony | ikona przy każdej sekcji i przy danych kontaktowych |
| Pastelowy | jasna kolumna boczna, okrągłe zdjęcie, nagłówki w kolorowych polach |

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

## Jak dodać szablon

Szablon to jeden wpis w `js/model.js` i kilka reguł w `css/cv.css`. Reszta (galeria, edycja, podział na strony,
PDF, wydruk) działa sama.

1. W `js/model.js` skopiuj w tablicy `TEMPLATES` wpis najbardziej podobnego szablonu. Zmień `id` (małe litery,
   bez spacji), `name` i `desc`. Raz użytego `id` potem nie zmieniaj, bo jest zapisane w CV.
2. Wybierz cechy. Pełna lista z opisem to `TRAITS` nad tablicą; wpisujesz tylko te, które różnią się od domyślnych.
   `d` to wartości początkowe suwaków, a `color` to domyślny kolor szablonu graficznego.
3. W `css/cv.css` dopisz, przed częścią „the user's text styles”, blok `.tpl-<id>` z wyglądem: wielkości
   nagłówków, linie, tła. Nagłówek ze zdjęciem i kontaktem ma już domyślny układ, zmieniasz tylko to, co chcesz.
4. Odśwież stronę. Szablon jest w galerii.

Przykład, który działa po wklejeniu:

```js
{
  id: 'pola', name: 'Pola', desc: 'Nagłówki w jasnych polach, daty pod stanowiskiem',
  group: 'graphic', color: '#1d6b6b', photo: 'right', dates: 'under', fill: { heading: 'tint' },
  font: 'opensans', d: { mx: 18, my: 16, size: 10, lead: 1.3, gap: 5 },
},
```

```css
.tpl-pola h1 { font-size: 2.6em; color: var(--ink); }
.tpl-pola h2 { font-size: 1.15em; padding: 1mm 3mm; }
```

Zasady dla CSS szablonu:

- Kolory bierz ze zmiennych: `--accent` (kolor), `--ink` (ten sam kolor, ale czytelny jako tekst na białym),
  `--on` (tekst na kolorze), `--tint` i `--wash` (jasne tła). Wtedy działa też kolor wybrany przez użytkownika.
- Odstępy w pionie ustawiaj przez `gaps` i `d.gap` albo jako `padding` i `border` na `.sec` i na
  samych tekstach (np. `h2`). Marginesów (`margin`) między nimi podział na strony nie zna i tekst może wyjść
  poza kartkę.
- Do PDF trafiają: jednolite tła, ramki, zaokrąglenia i ikony. Nie trafiają: gradienty, cienie, przezroczystość,
  obroty oraz `::before` i `::after`.
- Ozdoby (klasa `.deco`) dodaje `js/render.js`. Nie przechwytują kliknięć, a w PDF są oznaczone jako ozdoba,
  więc czytniki ekranu je pomijają.

Układ, którego nie ma w `TRAITS`, wymaga nowej cechy: domyślnej wartości w `TRAITS` i obsługi w `js/render.js`.
Nie sprawdzaj tam `id` szablonu, tylko cechę.

## Pliki

| Plik | Zawartość |
| --- | --- |
| `js/model.js` | szablony i ich cechy, sekcje, wartości domyślne, przenoszenie starszych zapisów |
| `js/render.js` | układ stron i podział na strony |
| `js/color.js`, `js/icons.js` | odcienie i kolor tekstu na tle, ikony |
| `js/typo.js` | polska typografia: cudzysłowy, półpauzy, spójniki na końcu wiersza |
| `js/pdf.js`, `js/ttf.js` | zapis PDF i odczyt krojów pisma |
| `js/canvas.js` | edycja, zaznaczanie i przeciąganie w podglądzie |
| `js/form.js`, `js/design.js` | zakładki Treść i Układ |
| `js/gallery.js` | okno wyboru szablonu |
| `js/store.js` | zapis w przeglądarce, cofanie zmian |
| `js/sample.js` | tekst przykładowy i sylwetka do miniatur |
| `css/cv.css` | wygląd CV i szablonów |
| `css/app.css` | wygląd aplikacji |
| `tools/build-fonts.py` | przygotowanie plików w `fonts/` (potrzebne tylko przy zmianie krojów) |

Zapisy ze starszych wersji są przenoszone automatycznie, a ich kopia zostaje w localStorage
pod kluczem `kreator-cv:przed-zmiana-v…`.

Kroje pisma są na licencji SIL Open Font License, teksty licencji leżą w `fonts/OFL-*.txt`.
