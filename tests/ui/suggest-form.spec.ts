import { expect, test } from '../../fixtures/ui.ts';
import type { Suggestion } from '../../pages/SuggestForm.ts';
import { expectKnownBug } from '../../utils/known-bug.ts';
import { mockWrite } from '../../utils/mock-write.ts';

const SUGGESTION: Suggestion = {
  name: 'QA Test Bakery',
  address: 'Test Street 123',
  city: 'Montevideo',
  country: 'Uruguay',
};
const SUCCESS = /^¡Gracias! Revisamos las sugerencias/;

test.describe('Suggest a place (mocked network)', () => {
  test.beforeEach(async ({ home, page }) => {
    // The form ignores submissions made in the first 3 seconds. Advancing a fake clock avoids a real wait.
    await page.clock.install();
    await home.mockPlaces([]);
    await home.open();
    await page.clock.fastForward('00:05');
  });

  test('sends the whole payload and confirms it', async ({ home, page }) => {
    const write = await mockWrite(page, 'suggestions');
    const form = home.suggestForm;

    await form.fill({
      ...SUGGESTION,
      category: 'Café / Panadería',
      url: 'https://example.com/menu',
      notes: 'Separate menu',
    });
    await form.answerKitchen(/^No: también se cocina con gluten/);
    await form.answerKitchen(/^Cocina separada/);
    await form.submit();

    await expect(form.status).toHaveText(SUCCESS);
    expect(write.payloads).toEqual([
      {
        name: 'QA Test Bakery',
        address: 'Test Street 123',
        city: 'Montevideo',
        country: 'Uruguay',
        category: 'cafe',
        evidence_url: 'https://example.com/menu',
        notes: 'Separate menu',
        origin: 'community',
        kitchen_exclusive: false,
        celiac_prep: 'separate_kitchen',
      },
    ]);
    await expect(form.name).toHaveValue('');
  });

  test('asks how food is prepared only when the kitchen is shared', async ({ home }) => {
    const form = home.suggestForm;
    await expect(form.preparationQuestion).toBeHidden();

    await form.answerKitchen(/^No: también se cocina con gluten/);
    await expect(form.preparationQuestion).toBeVisible();

    await form.answerKitchen(/^Sí: solo se cocinan/);
    await expect(form.preparationQuestion).toBeHidden();
  });

  test('does not send when a required field is blank', async ({ home, page }) => {
    const write = await mockWrite(page, 'suggestions');

    await home.suggestForm.fill({ ...SUGGESTION, address: '   ' });
    await home.suggestForm.submit();

    await expect(home.suggestForm.status).toHaveText('Completá nombre, dirección, ciudad y país.');
    expect(write.payloads).toEqual([]);
  });

  for (const { title, status, message } of [
    { title: 'a server error', status: 500, message: 'No se pudo enviar. Probá de nuevo en unos minutos.' },
    { title: 'a dropped connection', status: 'network-error', message: /^No pudimos confirmar el envío/ },
  ] as const) {
    test(`reports ${title} and keeps what the user typed`, async ({ home, page }) => {
      const write = await mockWrite(page, 'suggestions', status);

      await home.suggestForm.fill(SUGGESTION);
      await home.suggestForm.submit();

      await expect(home.suggestForm.status).toHaveText(message);
      await expect(home.suggestForm.name).toHaveValue(SUGGESTION.name);
      await expect(home.suggestForm.submitButton).toBeEnabled();
      expect(write.payloads).toHaveLength(1);
    });
  }

  test('limits a browser to one suggestion per minute', async ({ home, page }) => {
    const write = await mockWrite(page, 'suggestions');
    const form = home.suggestForm;

    await form.fill(SUGGESTION);
    await form.submit();
    await expect(form.status).toHaveText(SUCCESS);

    await form.fill(SUGGESTION);
    await page.clock.fastForward('00:05');
    await form.submit();
    await expect(form.status).toHaveText('Esperá un momento antes de enviar otra sugerencia.');
    expect(write.payloads).toHaveLength(1);

    await page.clock.fastForward('01:00');
    await form.submit();
    await expect(form.status).toHaveText(SUCCESS);
    expect(write.payloads).toHaveLength(2);
  });

  test('drops a submission that fills the honeypot', async ({ home, page }) => {
    const write = await mockWrite(page, 'suggestions');

    await home.suggestForm.fill(SUGGESTION);
    await home.suggestForm.honeypot.fill('https://spam.example');
    await home.suggestForm.submit();

    await expect(home.suggestForm.status).toHaveText(SUCCESS);
    expect(write.payloads).toEqual([]);
  });

  test('rejects a reference link that is not a URL (BUG-003)', async ({ home, page }) => {
    const write = await mockWrite(page, 'suggestions');

    await home.suggestForm.fill({ ...SUGGESTION, url: 'not a url' });
    await home.suggestForm.submit();
    await expect(home.suggestForm.status).toBeVisible();
    await expect(home.suggestForm.submitButton).toBeEnabled();

    await expectKnownBug('BUG-003');
    expect(write.payloads).toEqual([]);
  });
});
