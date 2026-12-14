import http from 'k6/http';
import { check, group, sleep } from 'k6';

// Deliberately small: the target is a live community site. At most 5 virtual users and 1 minute, GET only.
export const options = {
  scenarios: {
    smoke: {
      executor: 'ramping-vus',
      startVUs: 1,
      stages: [
        { duration: '10s', target: 5 },
        { duration: '35s', target: 5 },
        { duration: '10s', target: 0 },
      ],
      gracefulRampDown: '5s',
      gracefulStop: '0s',
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<2000'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
  },
  userAgent: 'celiacmap-qa-k6-smoke',
};

const BASE_URL = __ENV.BASE_URL || 'https://celiacmap.org';

// The public API settings are read from the site, as a browser does, so this repo stores no key.
export function setup() {
  const source = http.get(`${BASE_URL}/js/config.js`, { tags: { name: 'config' } }).body;
  const read = (name) => {
    const match = new RegExp(`${name}:\\s*"([^"]+)"`).exec(source);
    if (!match) throw new Error(`${name} is missing from the site config`);
    return match[1];
  };
  return { api: `${read('SUPABASE_URL')}/rest/v1`, key: read('SUPABASE_ANON_KEY') };
}

export default function ({ api, key }) {
  const apiParams = (name) => ({
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    tags: { name },
  });

  group('home page', () => {
    const page = http.get(`${BASE_URL}/`, { tags: { name: 'home' } });
    check(page, {
      'home answers 200': (r) => r.status === 200,
      'home contains the map': (r) => r.body.includes('id="cm-map"'),
    });
  });

  sleep(1);

  group('public data', () => {
    // 50 rows instead of the whole list, to keep the traffic low.
    const places = http.get(
      `${api}/places?select=id,name,lat,lng,city&status=eq.approved&order=name.asc,id.asc&limit=50`,
      apiParams('places'),
    );
    check(places, {
      'places answers 200': (r) => r.status === 200,
      'places returns rows': (r) => r.json('#') > 0,
    });

    const opinions = http.get(
      `${api}/community_opinions?select=id,place_name&order=published_at.desc&limit=6`,
      apiParams('opinions'),
    );
    check(opinions, { 'opinions answers 200': (r) => r.status === 200 });
  });

  sleep(2);
}
