import { expect, test } from '../../fixtures/ui.ts';
import { expectKnownBug } from '../../utils/known-bug.ts';

test.describe('Map loading', () => {
  test('shows one pin per published place', async ({ home }) => {
    const places = await home.open();

    expect(places.length).toBeGreaterThan(0);
    await expect(home.map.pins).toHaveCount(places.length);
    await expect(home.map.visibleStatus).toHaveCount(0);
  });

  test('tells the user when there are no places', async ({ home }) => {
    await home.mockPlaces([]);
    await home.open();

    await expect(home.map.visibleStatus).toHaveText('Todavía no hay lugares para mostrar.');
  });

  test('tells the user when the places cannot be loaded', async ({ home }) => {
    await home.mockPlaces([], 500);
    await home.open();

    await expect(home.map.visibleStatus).toHaveText('No se pudieron cargar los lugares.');
    await expect(home.map.pins).toHaveCount(0);
  });

  test('tells the user when the map library cannot be loaded (BUG-004)', async ({ home, page }) => {
    await page.route(/unpkg\.com\/leaflet.*\.js$/, (route) => route.abort());
    await page.goto('/');
    await expect(home.map.canvas).toBeVisible();
    await expect(home.map.pins).toHaveCount(0);

    await expectKnownBug('BUG-004');
    await expect(home.map.visibleStatus).toBeVisible({ timeout: 3_000 });
  });
});

test.describe('Third parties', () => {
  test.use({ realThirdParties: true });

  test('loads Leaflet and the map tiles from their CDNs and credits the sources', async ({ home }) => {
    await home.open();
    await home.map.canvas.scrollIntoViewIfNeeded();

    await expect(home.map.loadedTiles.first()).toBeVisible();
    await expect(home.map.canvas.getByRole('link', { name: 'OpenStreetMap' })).toBeVisible();
    await expect(home.map.canvas.getByRole('link', { name: 'CARTO' })).toBeVisible();
  });
});
