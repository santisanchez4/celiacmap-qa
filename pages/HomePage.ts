import { expect, type Locator, type Page } from '@playwright/test';
import { isShownByDefault } from '../utils/places.ts';
import type { Place } from '../utils/schemas.ts';
import { MapSection } from './MapSection.ts';
import { PlacePanel } from './PlacePanel.ts';
import { Ranking } from './Ranking.ts';
import { ReportForm } from './ReportForm.ts';
import { SuggestForm } from './SuggestForm.ts';

/** The query that feeds the map. The ranking and the report form read the same resource with other filters. */
const isMapQuery = (url: URL) =>
  url.pathname.endsWith('/rest/v1/places') && url.searchParams.get('order') === 'name.asc,id.asc';

export class HomePage {
  readonly map: MapSection;
  readonly placePanel: PlacePanel;
  readonly ranking: Ranking;
  readonly suggestForm: SuggestForm;
  readonly reportForm: ReportForm;
  readonly languageToggle: Locator;
  readonly menuButton: Locator;
  readonly mainNav: Locator;

  constructor(readonly page: Page) {
    this.map = new MapSection(page);
    this.placePanel = new PlacePanel(page);
    this.ranking = new Ranking(page);
    this.suggestForm = new SuggestForm(page);
    this.reportForm = new ReportForm(page);
    this.languageToggle = page.getByRole('button', { name: /Change language/ });
    this.menuButton = page.getByRole('button', { name: /^(Abrir|Cerrar) menú$/ });
    this.mainNav = page.getByRole('navigation', { name: 'Navegación principal' });
  }

  /**
   * Opens the site and returns the places the map received and shows by default, so tests compare the UI with its
   * own data.
   */
  async open(path = '/'): Promise<Place[]> {
    const failedScripts: string[] = [];
    this.page.on('requestfailed', (request) => {
      if (request.resourceType() === 'script') failedScripts.push(request.url());
    });
    const mapResponse = this.page
      .waitForResponse((response) => isMapQuery(new URL(response.url())), { timeout: 15_000 })
      .catch(() => null);
    await this.page.goto(path);
    const response = await mapResponse;
    if (!response) {
      throw new Error(
        `The map never asked for its places. Failed scripts: ${failedScripts.join(', ') || 'none'}`,
      );
    }
    const places = response.ok() ? ((await response.json()) as Place[]).filter(isShownByDefault) : [];
    if (places.length > 0) await expect(this.map.pins).toHaveCount(places.length);
    return places;
  }

  /** Serves the map from fixture data instead of the live API. */
  async mockPlaces(places: Place[], status = 200): Promise<void> {
    await this.page.route(isMapQuery, (route) => route.fulfill({ status, json: places }));
  }
}
