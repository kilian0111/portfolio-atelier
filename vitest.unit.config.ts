import { defineConfig } from 'vitest/config';

/** Règles métier et scripts : du TypeScript pur, exécuté dans Node. */
export default defineConfig({
  test: {
    name: 'unit',
    include: ['tests/unit/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: [
        'src/worker/domain/**',
        'src/worker/application/**',
        'src/worker/http/visitor-network.ts',
        'src/shared/**',
        'src/offer/**',
        'src/experiences/**/*.ts',
        'src/site/lib/**',
        'scripts/lib/**',
      ],
      // Pilote un navigateur : « npm run build:cv » et « npm run build:images » l'exercent en vrai.
      exclude: ['scripts/lib/built-site.mjs'],
      reportsDirectory: 'coverage/unit',
      reporter: ['text', 'html'],
      thresholds: { statements: 100, branches: 100, functions: 100, lines: 100 },
    },
  },
});
