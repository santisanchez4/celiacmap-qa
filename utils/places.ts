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
    business_confirmed: true,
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

export const LABELS = {
  dedicated: 'Espacio 100% sin gluten',
  options: 'Tiene opciones sin gluten',
  risk: 'Opciones sin gluten · riesgo de contaminación',
  unconfirmed: 'En verificación',
} as const;

/** The label a place must show. Without a direct confirmation from the venue, no level may be claimed. */
export function expectedLabel(place: Place): string {
  if (!place.business_confirmed) return LABELS.unconfirmed;
  if (place.safety_level === 'gluten_free_100') return LABELS.dedicated;
  return place.safety_level === 'cross_contamination_risk' ? LABELS.risk : LABELS.options;
}

/** Places with a confirmed contamination risk stay off the map until their filter is turned on. */
export const isShownByDefault = (place: Place) => expectedLabel(place) !== LABELS.risk;

export const stripAccents = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '');
