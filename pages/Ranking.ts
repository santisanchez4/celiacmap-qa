import type { Locator, Page } from '@playwright/test';

export class Ranking {
  readonly root: Locator;
  readonly items: Locator;

  constructor(page: Page) {
    this.root = page.locator('#ranking');
    this.items = this.root.getByRole('listitem');
  }

  country(name: 'Uruguay' | 'Argentina'): Locator {
    return this.root.getByRole('button', { name, exact: true });
  }
}
