import { expect, test } from '../../fixtures/api.ts';

test.describe('Public access is limited to public data', () => {
  test('a request without the public key is rejected', async ({ api }) => {
    const response = await api.getWithoutKey('places', { select: 'id', limit: '1' });
    expect(response.status()).toBe(401);
  });

  test('unpublished places are never returned', async ({ api }) => {
    const { response } = await api.get('places', { select: 'id', status: 'neq.approved' });
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual([]);
  });

  test('internal columns of a place are not readable', async ({ api }) => {
    const { response } = await api.get('places', { select: '*', limit: '1' });
    expect(response.status()).toBe(401);
  });

  for (const resource of ['suggestions', 'place_reports', 'place_votes']) {
    test(`what visitors send to "${resource}" cannot be read back`, async ({ api }) => {
      const { response } = await api.get(resource, { select: 'id', limit: '1' });
      expect(response.status()).toBe(401);
    });
  }

  test('the key shipped to the browser has the anonymous role', async ({ siteConfig }) => {
    const payload = siteConfig.publicKey.split('.')[1] ?? '';
    const { role } = JSON.parse(Buffer.from(payload, 'base64url').toString());
    expect(role).toBe('anon');
  });
});
