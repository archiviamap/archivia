# archivia

Mapowe archiwum architektury. Strona pobiera wpisy i zdjęcia z Airtable (tabela Buildings, widok Places)
i publikuje się sama co ok. 3 godziny na GitHub Pages.

## Na co dzień

- **Nowy budynek:** dodaj wiersz w Airtable. Wymagane kolumny: `Name`, `Latitude`, `Longitude`.
- **Od razu, bez czekania:** GitHub → Actions → „Publikuj stronę” → Run workflow.
- **Ukrywanie wpisów:** na stronę trafia to, co widać w widoku Places. Dodaj w tabeli pole wyboru,
  np. `Na stronie`, i ustaw w widoku Places filtr „Na stronie jest zaznaczone”.
- **Historia i ciekawostki:** dodaj kolumny `Historia` i `Ciekawostki` (każda ciekawostka w nowej linii).
  Tłumaczenia: `History EN`, `Trivia EN`, `Name EN`, `History DE`, `Trivia DE`, `Name DE`.
- **Coś zniknęło?** Actions → ostatnie uruchomienie → krok „npm run build” wypisuje pominięte wiersze i powód.
  Gdy Airtable nie odpowiada, na stronie zostaje poprzednia wersja.

## Pierwsze uruchomienie

1. **Klucz Airtable:** https://airtable.com/create/tokens → Create token → zakres `data.records:read`,
   dostęp tylko do tej jednej bazy.
2. **Klucz w GitHub:** Settings → Secrets and variables → Actions → New repository secret,
   nazwa `AIRTABLE_TOKEN`. Klucza nie wpisuj nigdzie indziej.
3. **Repozytorium publiczne:** Settings → General → Change visibility. Darmowe GitHub Pages tego wymaga.
   Klucz pozostaje ukryty.
4. **Pages:** Settings → Pages → Source: GitHub Actions.
5. Actions → „Publikuj stronę” → Run workflow.

## Domena archivia.org.pl

Settings → Pages → Custom domain: `archivia.org.pl`. U sprzedawcy domeny ustaw rekordy A:
`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`,
a potem włącz „Enforce HTTPS”.

## Dla osoby technicznej

`config.js`: baza, widok, nazwy kolumn, typy, ograniczenie do wybranych miast. `site/`: strona bez etapu kompilacji.
`scripts/`: pobieranie danych. Lokalnie: `npm ci`, `npm test`, `AIRTABLE_TOKEN=… npm run build`, wynik w `dist/`.
Podkład mapy: OpenFreeMap, bez klucza i opłat.
