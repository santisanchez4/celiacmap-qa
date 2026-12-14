import { z } from 'zod';
import { expect, test } from '../../fixtures/api.ts';
import { opinionSchema } from '../../utils/schemas.ts';

test('GET community_opinions returns the published opinions', async ({ api }) => {
  const { response, durationMs } = await api.get('community_opinions', {
    select: Object.keys(opinionSchema.shape).join(','),
    order: 'published_at.desc',
    limit: '6',
  });

  expect(response.status()).toBe(200);
  expect(durationMs).toBeLessThan(2_000);
  const result = z
    .array(opinionSchema)
    .max(6)
    .safeParse(await response.json());
  expect(result.success, result.error && z.prettifyError(result.error)).toBe(true);
});
