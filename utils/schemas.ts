import { z } from 'zod';

const httpUrl = z.url({ protocol: /^https?$/ });

/** Bounding box that contains Uruguay and Argentina. */
const latitude = z.number().min(-56).max(-21);
const longitude = z.number().min(-74).max(-53);

export const placeSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1),
  lat: latitude,
  lng: longitude,
  category: z.enum(['restaurant', 'cafe', 'shop']),
  country: z.enum(['Uruguay', 'Argentina']),
  city: z.string().min(1),
  safety_level: z.enum([
    'gluten_free_100',
    'celiac_friendly',
    'options_available',
    'cross_contamination_risk',
  ]),
  /** True only when the venue confirmed its label to CeliacMap directly. */
  business_confirmed: z.boolean(),
  address: z.string().nullable(),
  source: z.string(),
  phone: z.string().nullable(),
  website: httpUrl.nullable(),
  opening_hours: z.array(z.string()).nullable(),
  social_url: httpUrl.nullable(),
  community_warning_at: z.string().nullable(),
  vote_count: z.number().int().nonnegative(),
});

export type Place = z.infer<typeof placeSchema>;

export const opinionSchema = z.object({
  id: z.uuid(),
  description: z.string().min(1),
  author_name: z.string().nullable(),
  place_id: z.uuid(),
  place_name: z.string().min(1),
  city: z.string().nullable(),
  country: z.string().nullable(),
});
