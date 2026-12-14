import type { Locator, Page } from '@playwright/test';

export class MapSection {
  readonly root: Locator;
  readonly canvas: Locator;
  /** Every pin is a button labelled "Name · Category · Safety label". */
  readonly pins: Locator;
  readonly loadedTiles: Locator;
  readonly searchBox: Locator;
  readonly clearSearch: Locator;
  readonly suggestions: Locator;
  readonly visibleStatus: Locator;
  readonly citySelect: Locator;
  readonly resetFilters: Locator;

  constructor(page: Page) {
    this.root = page.locator('#map');
    this.canvas = this.root.getByRole('application', { name: 'Mapa de lugares sin gluten' });
    this.pins = this.canvas.getByRole('button', { name: / · / });
    this.loadedTiles = this.canvas.locator('img.leaflet-tile-loaded');
    this.searchBox = this.root.getByRole('combobox', { name: 'Buscar lugar por nombre' });
    this.clearSearch = this.root.getByRole('button', { name: 'Limpiar búsqueda' });
    this.suggestions = this.root.getByRole('listbox', { name: 'Sugerencias de lugares' }).getByRole('option');
    this.visibleStatus = this.root.getByRole('status').filter({ visible: true, hasText: /\S/ });
    this.citySelect = this.root.getByRole('combobox', { name: 'Elegir ciudad' });
    this.resetFilters = this.root.getByRole('button', { name: 'Restablecer' });
  }

  async search(text: string): Promise<void> {
    await this.searchBox.fill(text);
  }

  async openPlace(name: string): Promise<void> {
    await this.search(name);
    await this.suggestions.filter({ hasText: name }).first().click();
  }

  async openFilters(): Promise<void> {
    await this.root.getByText('Filtros', { exact: true }).click();
  }

  filter(name: string): Locator {
    return this.root.getByRole('button', { name, exact: true });
  }
}
