import { expect, test } from '../../fixtures/ui.ts';
import { buildPlace } from '../../utils/places.ts';

test.describe('Small screens', { tag: '@mobile' }, () => {
  test('the page never scrolls sideways, even on the narrowest phones', async ({ home, page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await home.open();
    // The ranking arrives after the map, and its buttons once widened the page.
    await expect(home.ranking.items.first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('the menu opens, navigates and closes', async ({ home, page }) => {
    const mapLink = home.mainNav.getByRole('link', { name: 'Mapa' });
    await home.open();
    await expect(mapLink).toBeHidden();

    await home.menuButton.click();
    await mapLink.click();

    await expect(page).toHaveURL(/#map$/);
    await expect(home.map.root).toBeInViewport();
    await expect(mapLink).toBeHidden();
  });

  test('the place sheet opens folded and shows the rest on demand', async ({ home }) => {
    const place = buildPlace({ phone: '099 000 000' });
    const callLink = home.placePanel.root.getByRole('link', { name: /^Llamar al/ });
    await home.mockPlaces([place]);
    await home.open();

    await home.map.openPlace(place.name);
    await expect(home.placePanel.title).toHaveText(place.name);
    await expect(callLink).toBeHidden();

    await home.placePanel.expandButton.click();
    await expect(callLink).toHaveAttribute('href', 'tel:099000000');
  });
});
