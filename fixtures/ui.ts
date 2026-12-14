import { test as base, expect } from '@playwright/test';
import { HomePage } from '../pages/HomePage.ts';

interface Options {
  /** Map tiles are stubbed by default to spare the provider's quota. */
  realTiles: boolean;
}

interface Fixtures {
  home: HomePage;
  productionGuard: void;
}

const READ_METHODS = ['GET', 'HEAD', 'OPTIONS'];
const BLOCKED_READS = /cloudflareinsights\.com|\/functions\/v1\//;
const TILE = /basemaps\.cartocdn\.com/;
const TRANSPARENT_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

export const test = base.extend<Options & Fixtures>({
  realTiles: [false, { option: true }],

  /**
   * Safety net for running against production. Any write that a test did not mock on purpose is aborted before it
   * leaves the browser, and fails the test. Analytics and the (paid) chat function are blocked too.
   */
  productionGuard: [
    async ({ context, realTiles }, use) => {
      const unexpectedWrites: string[] = [];
      await context.route('**/*', async (route) => {
        const request = route.request();
        const url = request.url();
        if (!READ_METHODS.includes(request.method())) {
          unexpectedWrites.push(`${request.method()} ${new URL(url).pathname}`);
          return route.abort();
        }
        if (BLOCKED_READS.test(url)) return route.abort();
        if (!realTiles && TILE.test(url)) {
          return route.fulfill({ contentType: 'image/png', body: TRANSPARENT_PNG });
        }
        return route.continue();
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
