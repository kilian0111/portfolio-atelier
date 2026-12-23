import { defineConfig } from '@playwright/test';
import base from './playwright.config.ts';

/** Une mesure à la fois : des tests en parallèle se ralentiraient entre eux. */
export default defineConfig({
  ...base,
  testDir: 'tests/performance',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  projects: [{ name: 'performance' }],
});
