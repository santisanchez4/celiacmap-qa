import type { APIRequestContext } from '@playwright/test';

export interface SiteConfig {
  apiUrl: string;
  publicKey: string;
}

/** Reads the public API settings the site ships to every visitor, so none of them is stored in this repo. */
export async function readSiteConfig(request: APIRequestContext): Promise<SiteConfig> {
  const response = await request.get('/js/config.js');
  if (!response.ok()) throw new Error(`Could not read the site config: HTTP ${response.status()}`);
  const source = await response.text();
  const read = (name: string) => {
    const value = new RegExp(`${name}:\\s*"([^"]+)"`).exec(source)?.[1];
    if (!value) throw new Error(`${name} is missing from the site config`);
    return value;
  };
  return { apiUrl: read('SUPABASE_URL').replace(/\/+$/, ''), publicKey: read('SUPABASE_ANON_KEY') };
}
