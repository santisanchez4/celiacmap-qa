import { expect, test } from '../../fixtures/ui.ts';
import { expectKnownBug } from '../../utils/known-bug.ts';
import { buildPlace } from '../../utils/places.ts';
import type { Place } from '../../utils/schemas.ts';

test.describe('Map filters', () => {
  for (const { country, city } of [
    { country: 'Uruguay', city: 'Montevideo' },
    { country: 'Argentina', city: 'Córdoba' },
  ]) {
    test(`filters by city: ${city}, ${country}`, async ({ home }) => {
      const places = await home.open();
      const expected = places.filter((place) => place.city === city).length;
      expect(expected).toBeGreaterThan(0);

      await home.map.openFilters();
      await home.map.citySelect.selectOption(city);

      await expect(home.map.pins).toHaveCount(expected);
    });
  }

  test('combines city, category and safety label, then resets', async ({ home }) => {
    const places = await home.open();
    const isExpected = (place: Place) =>
      place.city === 'Montevideo' && place.category === 'cafe' && place.safety_level === 'gluten_free_100';

    await home.map.openFilters();
    await home.map.citySelect.selectOption('Montevideo');
    await home.map.filter('Cafés').click();
    await home.map.filter('Espacio 100% sin gluten').click();
    await expect(home.map.pins).toHaveCount(places.filter(isExpected).length);

    await home.map.resetFilters.click();
    await expect(home.map.pins).toHaveCount(places.length);
    await expect(home.map.citySelect).toHaveValue('all');
  });

  test('switches the community ranking between countries', async ({ home }) => {
    const places = await home.open();
    const namesIn = (country: string) =>
      places.filter((place) => place.country === country).map((place) => place.name);

    for (const country of ['Uruguay', 'Argentina'] as const) {
      await home.ranking.country(country).click();
      await expect(home.ranking.country(country)).toHaveAttribute('aria-pressed', 'true');

      await expect(async () => {
        const rows = await home.ranking.items.allInnerTexts();
        expect(rows.length).toBeGreaterThan(0);
        const strangers = rows.filter((row) => !namesIn(country).some((name) => row.includes(name)));
        expect(strangers).toEqual([]);
      }).toPass({ timeout: 10_000 });
    }
  });

  test('explains that a city has no places (BUG-001)', async ({ home }) => {
    await home.mockPlaces([buildPlace({ city: 'Montevideo' })]);
    await home.open();

    await home.map.openFilters();
    await home.map.citySelect.selectOption('Durazno');
    await expect(home.map.pins).toHaveCount(0);

    await expectKnownBug('BUG-001');
    await expect(home.map.visibleStatus).toBeVisible({ timeout: 3_000 });
  });
});
