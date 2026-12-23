import { chromium, expect, test } from '@playwright/test';
import lighthouse, { desktopConfig } from 'lighthouse';

const DEBUG_PORT = 9333;

/** Notes minimales sur 100. La vitesse varie un peu d'une mesure à l'autre, pas le reste. */
const EXPECTED = { performance: 95, accessibility: 100, 'best-practices': 100, seo: 100 };

const visits = [
  { path: '/', device: 'téléphone' },
  { path: '/', device: 'ordinateur', config: desktopConfig },
  { path: '/projets/hermes', device: 'téléphone' },
  { path: '/contact', device: 'téléphone' },
  { path: '/offre', device: 'téléphone' },
  { path: '/competences', device: 'téléphone' },
  { path: '/experiences/neurones', device: 'téléphone' },
];

for (const { path, device, config } of visits) {
  test(`${path} obtient d’excellentes notes sur ${device}`, async ({ baseURL }) => {
    const browser = await chromium.launch({ args: [`--remote-debugging-port=${DEBUG_PORT}`] });
    try {
      const options = {
        port: DEBUG_PORT,
        logLevel: 'error',
        onlyCategories: Object.keys(EXPECTED),
        disableFullPageScreenshot: true,
      } as const;
      const result = await lighthouse(`${baseURL}${path}`, options, config);
      if (!result) throw new Error('Lighthouse n’a rendu aucun résultat.');

      const { categories, audits } = result.lhr;
      const scores = Object.fromEntries(
        Object.entries(categories).map(([name, { score }]) => [name, Math.round((score ?? 0) * 100)]),
      );
      console.log(device, path, JSON.stringify(scores), audits['largest-contentful-paint']?.displayValue);

      for (const [name, minimum] of Object.entries(EXPECTED)) {
        expect(scores[name], name).toBeGreaterThanOrEqual(minimum);
      }
      expect(audits['cumulative-layout-shift']?.numericValue).toBeLessThan(0.02);
    } finally {
      await browser.close();
    }
  });
}
