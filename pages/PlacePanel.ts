import type { Locator, Page } from '@playwright/test';

export class PlacePanel {
  readonly root: Locator;
  readonly title: Locator;
  readonly closeButton: Locator;
  readonly directions: Locator;
  readonly expandButton: Locator;
  readonly reportToggle: Locator;
  readonly reportNote: Locator;
  readonly sendReport: Locator;
  readonly status: Locator;

  constructor(page: Page) {
    this.root = page.getByRole('dialog', { name: 'Detalle del lugar' });
    this.title = this.root.getByRole('heading', { level: 3 });
    this.closeButton = this.root.getByRole('button', { name: 'Volver al mapa' });
    this.directions = this.root.getByRole('link', { name: 'Cómo llegar' });
    this.expandButton = this.root.getByRole('button', { name: 'Ver información completa' });
    this.reportToggle = this.root.getByRole('button', { name: 'Reportar un problema' });
    this.reportNote = this.root.getByLabel('Nota (opcional)');
    this.sendReport = this.root.getByRole('button', { name: 'Enviar reporte' });
    this.status = this.root.getByRole('status');
  }

  reportReason(name: string): Locator {
    return this.root.getByRole('radio', { name });
  }

  /** On small screens the panel opens as a short bottom sheet with the rest of the details folded. */
  async expand(): Promise<void> {
    if (await this.expandButton.isVisible()) await this.expandButton.click();
  }
}
