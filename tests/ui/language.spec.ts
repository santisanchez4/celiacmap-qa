import { expect, test } from '../../fixtures/ui.ts';

test('switches to English and remembers the choice', async ({ home, page }) => {
  await home.open();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');

  await home.languageToggle.click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1 })).not.toContainText('Comer afuera');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
