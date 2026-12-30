# Bugs found

Found on 2026-12-14 in production (https://celiacmap.org), with desktop Chromium and a Pixel 7 viewport.

Each bug has a test that asserts the **correct** behaviour. While the bug is open, the test is marked as an expected
failure. When the bug is fixed, that test starts to pass, the build turns red, and the mark has to be removed. The test
stays as a regression check.

BUG-001, BUG-002 and BUG-004 were fixed on 2026-12-30 and checked in production. Their sections below describe the
site as it was when they were found.

| ID                  | Summary                                                           | Severity | Status |
| ------------------- | ----------------------------------------------------------------- | -------- | ------ |
| [BUG-001](#bug-001) | A city without places shows an empty map with no explanation      | Medium   | Fixed  |
| [BUG-002](#bug-002) | The report form does not find places typed without accents        | Medium   | Fixed  |
| [BUG-003](#bug-003) | The suggest form accepts a reference link that is not a URL       | Low      | Open   |
| [BUG-004](#bug-004) | The map stays blank with no message when Leaflet cannot be loaded | Medium   | Fixed  |

## BUG-001

**A city without places shows an empty map with no explanation**

**Steps**

1. Open https://celiacmap.org and go to the map.
2. Open "Filtros" and choose "Durazno" in the city list.

**Expected:** a message says there are no places in that city, as the name search does ("No encontramos lugares con
ese nombre.").

**Actual:** the map moves to the city with no pins and no message. The user cannot tell an empty city from a map that
failed to load. Screen readers get no announcement either.

**Evidence:** the public API returned 0 published places for Durazno, the only empty one of the 32 cities in the list.

![Map of Durazno without pins or message](docs/evidence/bug-001-empty-city.png)

**Likely cause:** the result count is only shown while there is a text search of two or more characters.

**Test:** `explains that a city has no places (BUG-001)` in `tests/ui/filters.spec.ts`. It uses mocked data, so it
keeps working if Durazno gets its first place.

## BUG-002

**The report form does not find places typed without accents**

**Steps**

1. Open https://celiacmap.org and go to the form "¿Ya fuiste a un lugar del mapa?".
2. In "Lugar", type `La Panaderia de Ramona` (without the accent in "Panadería").

**Expected:** the form offers "La Panadería de Ramona", as the map search does for the same text.

**Actual:** the form says the place is not on the map and invites the user to suggest it as a new one. Leaving accents
out is common on phones, so this can produce duplicate suggestions and lost reports.

**Evidence:** same text, same moment. On the same day, typing `panaderia` returned 6 places in the map search and 1 in
the form.

| Map search                                                              | Report form                                                          |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------- |
| ![The map search finds the place](docs/evidence/bug-002-map-search.png) | ![The report form does not](docs/evidence/bug-002-report-lookup.png) |

**Likely cause:** the map search removes accents before comparing. The form sends `name=ilike.*text*` to the database,
which ignores case but not accents.

**Test:** `the report form finds a place typed without accents, like the map does (BUG-002)` in
`tests/ui/report-form.spec.ts`. It uses live read-only data.

## BUG-003

**The suggest form accepts a reference link that is not a URL**

**Steps** (the request was intercepted, so nothing was sent to production)

1. Open https://celiacmap.org and go to the form "¿Conocés un lugar? Agregalo".
2. Fill in the required fields.
3. Type `not a url` in "Link de referencia (opcional)" and send the form.

**Expected:** the form points out that the link is not valid and does not send it.

**Actual:** the form sends the value as it is. With the mocked success answer, it shows the usual confirmation. The
reviewer would receive a suggestion whose only evidence cannot be opened.

**Evidence:** intercepted payload.

```json
{
  "name": "QA Test Bakery",
  "address": "Test Street 123",
  "city": "Montevideo",
  "country": "Uruguay",
  "category": null,
  "evidence_url": "not a url",
  "notes": null,
  "origin": "community"
}
```

**Likely cause:** the field is `type="url"`, and the browser does flag it as invalid, but the form has `novalidate` and
its script does not check the link. Whether the server rejects the value was not tested, because that would be a write
to production.

**Test:** `rejects a reference link that is not a URL (BUG-003)` in `tests/ui/suggest-form.spec.ts`.

## BUG-004

**The map stays blank with no message when Leaflet cannot be loaded**

**Steps**

1. Block `https://unpkg.com/leaflet@1.9.4/dist/leaflet.js` (DevTools, Network, "Block request URL").
2. Open https://celiacmap.org and go to the map.

**Expected:** a message like the one shown when the API fails ("No se pudieron cargar los lugares.").

**Actual:** the map area is blank, with no message. The "Cerca mío" and "Expandir mapa" buttons never appear, and the
search box does nothing. The rest of the page works, so it looks like the map has no places.

**Evidence:** this was found by accident. In the
[first CI run](https://github.com/santisanchez4/celiacmap-qa/actions/runs/49207632787) one test failed and passed on
retry. The page snapshot of the failed attempt shows this same state, with no request for the places. The log does not
say which file failed, but blocking only Leaflet gives the same result.

![The map area is blank and there is no message](docs/evidence/bug-004-blank-map.png)

**Likely cause:** `js/map.js` returns at its first lines if Leaflet is not defined, before it can show any status.
Hosting Leaflet with the site would also remove the dependency on a third-party CDN.

**Test:** `tells the user when the map library cannot be loaded (BUG-004)` in `tests/ui/map.spec.ts`.
