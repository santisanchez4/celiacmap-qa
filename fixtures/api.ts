import { test as base, expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import { readSiteConfig, type SiteConfig } from '../utils/site-config.ts';

/** Exposes GET only: an API test has no way to send a write. */
export class ReadOnlyApi {
  constructor(
    private readonly request: APIRequestContext,
    private readonly config: SiteConfig,
  ) {}

  async get(
    resource: string,
    params: Record<string, string> = {},
    headers: Record<string, string> = {},
  ): Promise<{ response: APIResponse; durationMs: number }> {
    const { publicKey, apiUrl } = this.config;
    const startedAt = performance.now();
    const response = await this.request.get(`${apiUrl}/rest/v1/${resource}`, {
      params,
      headers: { apikey: publicKey, Authorization: `Bearer ${publicKey}`, ...headers },
    });
    return { response, durationMs: performance.now() - startedAt };
  }

  getWithoutKey(resource: string, params: Record<string, string> = {}): Promise<APIResponse> {
    return this.request.get(`${this.config.apiUrl}/rest/v1/${resource}`, { params });
  }
}

export const test = base.extend<{ siteConfig: SiteConfig; api: ReadOnlyApi }>({
  siteConfig: async ({ request }, use) => {
    await use(await readSiteConfig(request));
  },
  api: async ({ request, siteConfig }, use) => {
    await use(new ReadOnlyApi(request, siteConfig));
  },
});

export { expect };
