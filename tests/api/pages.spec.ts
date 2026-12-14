import { expect, test } from '../../fixtures/api.ts';

for (const { path, type } of [
  { path: '/', type: 'text/html' },
  { path: '/privacidad.html', type: 'text/html' },
  { path: '/terminos.html', type: 'text/html' },
  { path: '/manifest.webmanifest', type: 'application/manifest+json' },
]) {
  test(`GET ${path} is served`, async ({ request }) => {
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain(type);
  });
}

test('an unknown page answers 404', async ({ request }) => {
  const response = await request.get('/does-not-exist.html');
  expect(response.status()).toBe(404);
});
