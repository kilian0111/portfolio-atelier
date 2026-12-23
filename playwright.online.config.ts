import { defineConfig, devices } from '@playwright/test';
import { SITE } from './src/shared/site.ts';

/** Contrôle du site publié. Il ne crée aucune donnée : le seul envoi est une saisie refusée. */
export default defineConfig({
  testDir: 'tests/online',
  outputDir: 'test-results',
  fullyParallel: true,
  workers: 4,
  // Avec la pause de online.spec.ts, laisse deux minutes à la nouvelle version pour arriver partout.
  retries: 4,
  timeout: 60_000,
  reporter: 'list',
  use: { ...devices['Desktop Chrome'], baseURL: SITE.url, locale: 'fr-FR' },
});
