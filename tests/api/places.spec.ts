import { z } from 'zod';
import { expect, test } from '../../fixtures/api.ts';
import { placeSchema } from '../../utils/schemas.ts';

const MAX_RESPONSE_MS = 2_000;
const MAP_COLUMNS = Object.keys(placeSchema.shape).join(',');

test.describe('GET places', () => {
  test('returns every place in the shape the map needs', async ({ api }) => {
    const { response, durationMs } = await api.get('places', {
      select: MAP_COLUMNS,
      status: 'eq.approved',
      order: 'name.asc,id.asc',
      limit: '500',
    });

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/json');
    expect(durationMs).toBeLessThan(MAX_RESPONSE_MS);

    const result = z
      .array(placeSchema)
      .nonempty()
      .safeParse(await response.json());
    expect(result.success, result.error && z.prettifyError(result.error)).toBe(true);
    const ids = result.data!.map((place) => place.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const country of ['Uruguay', 'Argentina']) {
    test(`filters by country: ${country}`, async ({ api }) => {
      const { response, durationMs } = await api.get('places', {
        select: 'id,country',
        country: `eq.${country}`,
        limit: '50',
      });

      expect(response.status()).toBe(200);
      expect(durationMs).toBeLessThan(MAX_RESPONSE_MS);
      const places: { country: string }[] = await response.json();
      expect(new Set(places.map((place) => place.country))).toEqual(new Set([country]));
    });
  }

  test('pages do not overlap', async ({ api }) => {
    const readPage = async (offset: number) => {
      const { response } = await api.get('places', {
        select: 'id',
        order: 'name.asc,id.asc',
        limit: '10',
        offset: String(offset),
      });
      expect(response.status()).toBe(200);
      return ((await response.json()) as { id: string }[]).map((place) => place.id);
    };

    const ids = [...(await readPage(0)), ...(await readPage(10))];
    expect(ids).toHaveLength(20);
    expect(new Set(ids).size).toBe(20);
  });

  test('the ranking is ordered by votes', async ({ api }) => {
    const { response, durationMs } = await api.get('places', {
      select: 'id,vote_count',
      country: 'eq.Argentina',
      vote_count: 'gt.0',
      order: 'vote_count.desc,name.asc',
      limit: '12',
    });

    expect(response.status()).toBe(200);
    expect(durationMs).toBeLessThan(MAX_RESPONSE_MS);
    const votes = ((await response.json()) as { vote_count: number }[]).map((place) => place.vote_count);
    expect(votes.length).toBeGreaterThan(0);
    expect(votes).toEqual(votes.toSorted((a, b) => b - a));
  });

  test('a filter without matches returns an empty list', async ({ api }) => {
    const { response } = await api.get('places', { select: 'id', city: 'eq.Atlantis' });

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual([]);
  });
});
