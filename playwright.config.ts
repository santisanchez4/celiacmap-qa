import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

if (existsSync('.env')) process.loadEnvFile('.env');

const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  // The target is a live site: keep the concurrency low.
  workers: 2,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }], ['allure-playwright', { resultsDir: 'allure-results' }]],
  use: {
    baseURL: process.env.BASE_URL ?? 'https://celiacmap.org',
    locale: 'es-UY',
    timezoneId: 'America/Montevideo',
    // A service worker would answer requests before page.route() can see them.
    serviceWorkers: 'block',
    screenshot: 'only-on-failure',
    // Traces record request headers, so they stay on the developer's machine and out of the public report.
    trace: isCI ? 'off' : 'retain-on-failure',
  },
  projects: [
    { name: 'api', testDir: './tests/api' },
    {
      name: 'chromium',
      testDir: './tests/ui',
      grepInvert: /@mobile/,
      use: { ...devices['Desktop Chrome'] },
    },
    { name: 'mobile', testDir: './tests/ui', use: { ...devices['Pixel 7'] } },
  ],
});
