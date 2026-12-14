import type { Place } from './schemas.ts';

/** A made-up place for mocked responses. The id does not exist in production. */
export function buildPlace(overrides: Partial<Place> | Record<string, unknown> = {}): Place {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    name: 'QA Test Bakery',
    lat: -34.9011,
    lng: -56.1645,
    category: 'cafe',
    country: 'Uruguay',
    city: 'Montevideo',
    safety_level: 'options_available',
    address: 'Test Street 123, Montevideo, Uruguay',
    source: 'manual',
    phone: null,
    website: null,
    opening_hours: null,
    social_url: null,
    community_warning_at: null,
    vote_count: 0,
    ...overrides,
  } as Place;
}

export const stripAccents = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '');
