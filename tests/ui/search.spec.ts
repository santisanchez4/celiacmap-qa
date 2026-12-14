import { expect, test } from '../../fixtures/ui.ts';
import { buildPlace } from '../../utils/places.ts';

test.describe('Place search', () => {
  test('finds a published place by its full name', async ({ home }) => {
    const places = await home.open();
    const target = places[Math.floor(places.length / 2)]!;

    await home.map.search(target.name);

    await expect(home.map.suggestions.filter({ hasText: target.name }).first()).toBeVisible();
    await expect(home.map.visibleStatus).toHaveText(/^\d+ resultados?$/);
    await expect(home.map.pins.first()).toBeVisible();
  });

  for (const { title, query } of [
    { title: 'ignores accents', query: 'panaderia del puerto' },
    { title: 'ignores case', query: 'PANADERÍA DEL PUERTO' },
    { title: 'tolerates a typo', query: 'puetro' },
  ]) {
    test(title, async ({ home }) => {
      await home.mockPlaces([
        buildPlace({ name: 'Panadería del Puerto' }),
        buildPlace({ id: '00000000-0000-4000-8000-000000000002', name: 'Otro Local' }),
      ]);
      await home.open();

      await home.map.search(query);

      await expect(home.map.suggestions).toHaveCount(1);
      await expect(home.map.suggestions).toContainText('Panadería del Puerto');
      await expect(home.map.pins).toHaveCount(1);
    });
  }

  test('explains that nothing matches and restores every pin when cleared', async ({ home }) => {
    const places = await home.open();

    await home.map.search('zzzzqqqq');
    await expect(home.map.visibleStatus).toHaveText('No encontramos lugares con ese nombre.');
    await expect(home.map.pins).toHaveCount(0);

    await home.map.clearSearch.click();
    await expect(home.map.searchBox).toHaveValue('');
    await expect(home.map.pins).toHaveCount(places.length);
  });

  test('can be used with the keyboard only', async ({ home, page }) => {
    await home.mockPlaces([buildPlace({ name: 'Panadería del Puerto' })]);
    await home.open();

    await home.map.search('puerto');
    await expect(home.map.suggestions).toHaveCount(1);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');

    await expect(home.placePanel.title).toHaveText('Panadería del Puerto');
  });
});
