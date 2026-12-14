import type { Page } from '@playwright/test';

interface MockedWrite {
  payloads: Record<string, unknown>[];
}

/**
 * Answers the POSTs to one resource inside the browser and records their payloads. Nothing reaches production.
 * `status: 'network-error'` drops the connection instead of answering.
 */
export async function mockWrite(
  page: Page,
  resource: 'suggestions' | 'place_reports',
  status: number | 'network-error' = 201,
): Promise<MockedWrite> {
  const recorded: MockedWrite = { payloads: [] };
  await page.route(`**/rest/v1/${resource}`, async (route) => {
    recorded.payloads.push(route.request().postDataJSON());
    if (status === 'network-error') return route.abort('connectionreset');
    return route.fulfill({ status, body: '' });
  });
  return recorded;
}
