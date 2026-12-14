import type { Page } from '@playwright/test';
import { expect, test } from '../../fixtures/ui.ts';
import { expectKnownBug } from '../../utils/known-bug.ts';
import { mockWrite } from '../../utils/mock-write.ts';
import { buildPlace, stripAccents } from '../../utils/places.ts';

const PLACE = buildPlace();
const SUCCESS = /^¡Gracias! Tu aporte se revisará/;

/** The form looks places up by name as the user types. */
async function mockLookup(page: Page, rows: unknown[]): Promise<void> {
  await page.route(
    (url) => url.pathname.endsWith('/places') && !!url.searchParams.get('name')?.startsWith('ilike.'),
    (route) => route.fulfill({ json: rows }),
  );
}

test.describe('Recommend or report a place (mocked network)', () => {
  test.beforeEach(async ({ home, page }) => {
    // The form ignores submissions made in the first 3 seconds. Advancing a fake clock avoids a real wait.
    await page.clock.install();
    await home.mockPlaces([PLACE]);
    await mockLookup(page, [{ id: PLACE.id, name: PLACE.name, city: PLACE.city }]);
    await home.open();
    await page.clock.fastForward('00:05');
  });

  test('sends a recommendation with its optional signature', async ({ home, page }) => {
    const write = await mockWrite(page, 'place_reports');
    const form = home.reportForm;

    await form.pickPlace(PLACE.name);
    await form.description.fill('Great gluten-free menu');
    await form.author.fill('Ana P.');
    await form.submit();

    await expect(form.status).toHaveText(SUCCESS);
    expect(write.payloads).toEqual([
      {
        place_id: PLACE.id,
        report_type: 'positive',
        description: 'Great gluten-free menu',
        author_name: 'Ana P.',
        reporter_token: expect.stringMatching(/^.{8,64}$/),
      },
    ]);
  });

  test('sends a problem report without any name', async ({ home, page }) => {
    const write = await mockWrite(page, 'place_reports');
    const form = home.reportForm;

    await form.pickPlace(PLACE.name);
    await form.author.fill('Ana P.');
    await form.chooseType('Reportar');
    await expect(form.author).toBeHidden();
    await form.description.fill('They also cook with gluten');
    await form.submit();

    await expect(form.status).toHaveText(SUCCESS);
    expect(write.payloads).toHaveLength(1);
    expect(write.payloads[0]).toMatchObject({ place_id: PLACE.id, report_type: 'negative' });
    expect(write.payloads[0]).not.toHaveProperty('author_name');
  });

  test('does not send a description that is too short', async ({ home, page }) => {
    const write = await mockWrite(page, 'place_reports');

    await home.reportForm.pickPlace(PLACE.name);
    await home.reportForm.description.fill('bad');
    await home.reportForm.submit();

    await expect(home.reportForm.status).toContainText('5 a 2000 caracteres');
    expect(write.payloads).toEqual([]);
  });

  test('reports a server error and keeps the text', async ({ home, page }) => {
    const write = await mockWrite(page, 'place_reports', 500);

    await home.reportForm.pickPlace(PLACE.name);
    await home.reportForm.description.fill('Great gluten-free menu');
    await home.reportForm.submit();

    await expect(home.reportForm.status).toHaveText('No se pudo enviar. Probá de nuevo en unos minutos.');
    await expect(home.reportForm.description).toHaveValue('Great gluten-free menu');
    expect(write.payloads).toHaveLength(1);
  });

  test('offers to suggest a place that is not listed', async ({ home, page }) => {
    await mockLookup(page, []);

    await home.reportForm.placeSearch.fill('Unlisted place');

    await expect(home.reportForm.suggestInstead).toBeVisible();
    await expect(home.reportForm.description).toBeHidden();
  });

  test('sends a report with a reason from the place details', async ({ home, page }) => {
    const write = await mockWrite(page, 'place_reports');
    const panel = home.placePanel;

    await home.map.openPlace(PLACE.name);
    await expect(panel.title).toHaveText(PLACE.name);
    await panel.expand();
    await panel.reportToggle.click();
    await panel.reportReason('Cerró o se mudó').check();
    await panel.reportNote.fill('Closed last month');
    await panel.sendReport.click();

    await expect(panel.status).toContainText('Lo vamos a revisar');
    expect(write.payloads).toEqual([
      {
        place_id: PLACE.id,
        report_type: 'negative',
        reason: 'closed_moved',
        description: 'Closed last month',
        reporter_token: expect.stringMatching(/^.{8,64}$/),
      },
    ]);
  });
});

test('the report form finds a place typed without accents, like the map does (BUG-002)', async ({
  home,
  page,
}) => {
  // Live read-only data: the lookup runs in the database, so a mock could not show this bug.
  const places = await home.open();
  const isPlainAccented = (name: string) => /^[\p{L} ]+$/u.test(name) && stripAccents(name) !== name;
  const name = places.find((place) => isPlainAccented(place.name))?.name;
  test.skip(!name, 'No published place has a plain accented name today');
  const typed = stripAccents(name!);
  const reportMatch = home.reportForm.results.filter({ hasText: name! }).first();

  await home.map.search(typed);
  await expect(home.map.suggestions.filter({ hasText: name! }).first()).toBeVisible();
  await home.reportForm.placeSearch.fill(name!);
  await expect(reportMatch).toBeVisible();

  const lookup = page.waitForResponse(
    (response) => new URL(response.url()).searchParams.get('name') === `ilike.*${typed}*`,
  );
  await home.reportForm.placeSearch.fill(typed);
  expect((await lookup).ok()).toBe(true);

  await expectKnownBug('BUG-002');
  await expect(reportMatch).toBeVisible({ timeout: 3_000 });
});
