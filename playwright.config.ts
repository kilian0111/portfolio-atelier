import { defineConfig, devices } from '@playwright/test';

const PORT = 8788;
const BASE_URL = `http://localhost:${PORT}`;

/** Leur résultat ne dépend pas du navigateur : un seul suffit. */
const SINGLE_BROWSER = /(?:accessibility|cv|links|privacy|security|terminal|visual|weight)\.spec\.ts/;

const isCI = Boolean(process.env['CI']);

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  globalTeardown: './tests/e2e/support/clean-up.ts',
  snapshotPathTemplate: '{testDir}/snapshots/{arg}-{platform}{ext}',
  fullyParallel: true,
  // Large, pour une machine occupée à autre chose : la vitesse du site a ses propres tests.
  timeout: 60_000,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : '40%',
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'never' }]],
  use: { baseURL: BASE_URL, locale: 'fr-FR', trace: isCI ? 'on-first-retry' : 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'], testIgnore: SINGLE_BROWSER },
    { name: 'webkit', use: devices['Desktop Safari'], testIgnore: SINGLE_BROWSER },
    { name: 'android', use: devices['Pixel 7'], testIgnore: SINGLE_BROWSER },
    { name: 'iphone', use: devices['iPhone 15'], testIgnore: SINGLE_BROWSER },
  ],
  webServer: {
    // Le vrai moteur de Cloudflare, avec une base locale. Le site doit être construit avant.
    command: `npm run db:migrate:local && npx wrangler dev --port ${PORT}`,
    url: `${BASE_URL}/api/health`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
