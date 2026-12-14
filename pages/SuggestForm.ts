import type { Locator, Page } from '@playwright/test';

export interface Suggestion {
  name: string;
  address: string;
  city: string;
  country: 'Uruguay' | 'Argentina';
  category?: string;
  url?: string;
  notes?: string;
}

export class SuggestForm {
  readonly root: Locator;
  readonly name: Locator;
  readonly url: Locator;
  readonly honeypot: Locator;
  readonly submitButton: Locator;
  readonly status: Locator;
  readonly preparationQuestion: Locator;

  constructor(page: Page) {
    this.root = page.locator('#suggest-form');
    this.name = this.root.getByLabel('Nombre del lugar *');
    this.url = this.root.getByLabel('Link de referencia (opcional)');
    this.honeypot = this.root.getByLabel('No completar este campo');
    this.submitButton = this.root.getByRole('button', { name: 'Enviar sugerencia' });
    this.status = this.root.getByRole('status');
    this.preparationQuestion = this.root.getByRole('radiogroup', {
      name: '¿Cómo preparan lo apto para celíacos?',
    });
  }

  async fill(suggestion: Suggestion): Promise<void> {
    await this.name.fill(suggestion.name);
    await this.root.getByLabel('Dirección *').fill(suggestion.address);
    await this.root.getByLabel('Ciudad *').fill(suggestion.city);
    await this.root.getByLabel('País *').selectOption(suggestion.country);
    if (suggestion.category) {
      await this.root.getByLabel('Tipo (opcional)').selectOption({ label: suggestion.category });
    }
    if (suggestion.url) await this.url.fill(suggestion.url);
    if (suggestion.notes) await this.root.getByLabel('Notas (opcional)').fill(suggestion.notes);
  }

  async answerKitchen(answer: RegExp): Promise<void> {
    await this.root.getByRole('radio', { name: answer }).check();
  }

  async submit(): Promise<void> {
    await this.submitButton.click();
  }
}
