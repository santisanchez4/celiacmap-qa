import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { test as base, expect } from '@playwright/test';
import { HomePage } from '../pages/HomePage.ts';

interface Options {
  /**
   * By default map tiles are stubbed, to spare the provider's quota, and Leaflet comes from node_modules instead of its
   * CDN, so an outage of a third party does not break every test.
   */
  realThirdParties: boolean;
}

interface Fixtures {
  home: HomePage;
  productionGuard: void;
}

const READ_METHODS = ['GET', 'HEAD', 'OPTIONS'];
const BLOCKED_READS = /cloudflareinsights\.com|\/functions\/v1\//;
const TILE = /basemaps\.cartocdn\.com/;
const LEAFLET_CDN = /^https:\/\/unpkg\.com\/leaflet@([\d.]+)\/(.+)$/;
const leafletPackage = createRequire(import.meta.url).resolve('leaflet/package.json');
const { version: leafletVersion } = createRequire(import.meta.url)(leafletPackage) as { version: string };
const TRANSPARENT_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

export const test = base.extend<Options & Fixtures>({
  realThirdParties: [false, { option: true }],

  /**
   * Safety net for running against production. Any write that a test did not mock on purpose is aborted before it
   * leaves the browser, and fails the test. Analytics and the (paid) chat function are blocked too.
   */
  productionGuard: [
    async ({ context, realThirdParties }, use) => {
      const unexpectedWrites: string[] = [];
      await context.route('**/*', async (route) => {
        const request = route.request();
        const url = request.url();
        if (!READ_METHODS.includes(request.method())) {
          unexpectedWrites.push(`${request.method()} ${new URL(url).pathname}`);
          return route.abort();
        }
        if (BLOCKED_READS.test(url)) return route.abort();
        if (realThirdParties) return route.continue();
        if (TILE.test(url)) return route.fulfill({ contentType: 'image/png', body: TRANSPARENT_PNG });
        const [, version, file] = LEAFLET_CDN.exec(url) ?? [];
        // If the site moves to another version, test that one from the CDN.
        if (!file || version !== leafletVersion) return route.continue();
        return route.fulfill({
          path: join(dirname(leafletPackage), file),
          headers: { 'access-control-allow-origin': '*' },
        });
      });
      await use();
      expect(unexpectedWrites, 'no unmocked write may target production').toEqual([]);
    },
    { auto: true },
  ],

  home: async ({ page }, use) => {
    await use(new HomePage(page));
  },
});

export { expect };
