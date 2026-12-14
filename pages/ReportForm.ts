import type { Locator, Page } from '@playwright/test';

export class ReportForm {
  readonly root: Locator;
  readonly placeSearch: Locator;
  readonly results: Locator;
  readonly description: Locator;
  readonly author: Locator;
  readonly submitButton: Locator;
  readonly status: Locator;
  readonly suggestInstead: Locator;

  constructor(page: Page) {
    this.root = page.locator('#report-form');
    this.placeSearch = this.root.getByRole('combobox', { name: 'Lugar *' });
    this.results = this.root.getByRole('listbox', { name: 'Sugerencias de lugares' }).getByRole('option');
    this.description = this.root.getByLabel('Contanos qué pasó *');
    this.author = this.root.getByLabel('Tu nombre (opcional)');
    this.submitButton = this.root.getByRole('button', { name: 'Enviar', exact: true });
    this.status = this.root.getByRole('status');
    this.suggestInstead = this.root.getByRole('link', { name: 'Sugerirlo como lugar nuevo' });
  }

  async chooseType(type: 'Recomendar' | 'Reportar'): Promise<void> {
    await this.root.getByText(type, { exact: true }).click();
  }

  async pickPlace(name: string): Promise<void> {
    await this.placeSearch.fill(name);
    await this.results.filter({ hasText: name }).click();
  }

  async submit(): Promise<void> {
    await this.submitButton.click();
  }
}
