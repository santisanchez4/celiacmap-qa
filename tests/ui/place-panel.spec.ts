import { expect, test } from '../../fixtures/ui.ts';
import { buildPlace, expectedLabel, LABELS } from '../../utils/places.ts';

test.describe('Place details', () => {
  test('shows the data of the selected place', async ({ home }) => {
    const places = await home.open();
    const hasUniqueName = (name: string) => places.filter((place) => place.name.includes(name)).length === 1;
    const target = places.find((place) => place.address && hasUniqueName(place.name))!;

    await home.map.openPlace(target.name);

    const panel = home.placePanel;
    await expect(panel.title).toHaveText(target.name);
    await expect(panel.root).toContainText(target.city);
    await expect(panel.root).toContainText(target.address!);
    await expect(panel.root).toContainText(expectedLabel(target));
    await expect(panel.root).toContainText(
      target.business_confirmed
        ? 'CeliacMap no inspecciona ni certifica'
        : 'Consultá en el local antes de consumir',
    );
    const directions = new URL((await panel.directions.getAttribute('href'))!);
    expect(directions.searchParams.get('destination')).toBe(`${target.lat},${target.lng}`);
  });

  test('opens from a shared link and cleans the address bar', async ({ home, page }) => {
    const place = buildPlace();
    await home.mockPlaces([place]);
    await home.open(`/?lugar=${place.id}`);

    await expect(home.placePanel.title).toHaveText(place.name);
    await expect(page).toHaveURL((url) => url.search === '');
  });

  test('explains that a shared place is no longer listed', async ({ home }) => {
    await home.mockPlaces([buildPlace()]);
    await home.open('/?lugar=00000000-0000-4000-8000-0000000000ff');

    await expect(home.map.visibleStatus).toHaveText('Este lugar ya no está en el mapa.');
  });

  test('closes with its button and with Escape', async ({ home, page }) => {
    const { name } = buildPlace();
    await home.mockPlaces([buildPlace()]);
    await home.open();

    await home.map.openPlace(name);
    await expect(home.placePanel.title).toHaveText(name);
    await home.placePanel.closeButton.click();
    await expect(home.placePanel.root).toBeHidden();

    await home.map.openPlace(name);
    await expect(home.placePanel.title).toHaveText(name);
    await page.keyboard.press('Escape');
    await expect(home.placePanel.root).toBeHidden();
  });

  test('renders place data as text, never as markup', async ({ home, page }) => {
    const name = '<img src=x onerror="window.__injected = true"> Bakery';
    const place = buildPlace({ name });
    await home.mockPlaces([place]);
    await home.open(`/?lugar=${place.id}`);

    await expect(home.placePanel.title).toHaveText(name);
    expect(await page.evaluate(() => '__injected' in window)).toBe(false);
  });
});

// The label is health information: only an explicit 100% level may ever be shown as 100% gluten-free.
test.describe('Safety label', () => {
  for (const { level, shown, notShown } of [
    { level: 'gluten_free_100', shown: LABELS.dedicated, notShown: LABELS.options },
    { level: 'celiac_friendly', shown: LABELS.options, notShown: LABELS.dedicated },
    { level: 'options_available', shown: LABELS.options, notShown: LABELS.dedicated },
  ]) {
    test(`level "${level}" reads "${shown}"`, async ({ home }) => {
      const place = buildPlace({ safety_level: level });
      await home.mockPlaces([place]);
      await home.open(`/?lugar=${place.id}`);

      await expect(home.placePanel.root.getByText(shown, { exact: true })).toBeVisible();
      await expect(home.placePanel.root.getByText(notShown, { exact: true })).toHaveCount(0);
    });
  }

  test('a 100% level the venue has not confirmed reads "En verificación"', async ({ home }) => {
    const place = buildPlace({ safety_level: 'gluten_free_100', business_confirmed: false });
    await home.mockPlaces([place]);
    await home.open(`/?lugar=${place.id}`);

    await expect(home.placePanel.root.getByText(LABELS.unconfirmed, { exact: true })).toBeVisible();
    await expect(home.placePanel.root).not.toContainText('100%');
  });

  test('an unknown level is never presented as 100% gluten-free', async ({ home }) => {
    const place = buildPlace({ safety_level: 'some_future_level' });
    await home.mockPlaces([place]);
    await home.open(`/?lugar=${place.id}`);

    await expect(home.placePanel.title).toHaveText(place.name);
    await expect(home.placePanel.root).not.toContainText('100%');
  });
});
