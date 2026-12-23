import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

/** API et base de données : exécutées dans workerd, le vrai moteur de Cloudflare, avec une base D1 locale. */
export default defineConfig({
  plugins: [
    cloudflareTest(async () => ({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        bindings: { TEST_MIGRATIONS: await readD1Migrations('./migrations') },
      },
    })),
  ],
  test: {
    name: 'integration',
    include: ['tests/integration/**/*.test.ts'],
    setupFiles: ['tests/integration/setup.ts'],
    coverage: {
      // workerd ne sait pas mesurer la couverture à la manière de V8.
      provider: 'istanbul',
      include: ['src/worker/index.ts', 'src/worker/http/**', 'src/worker/infrastructure/**'],
      exclude: ['src/worker/http/visitor-network.ts'],
      reportsDirectory: 'coverage/integration',
      reporter: ['text', 'html'],
      thresholds: { statements: 100, branches: 100, functions: 100, lines: 100 },
    },
  },
});
