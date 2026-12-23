import { constants, zstdCompressSync } from 'node:zlib';
import { THIS_SITE } from '../../src/site/lib/weight.ts';
import { PAGES } from './support/pages.ts';
import { expect, test, type Page } from './support/test.ts';

/** Promesse faite au départ : moins de 100 Ko par page. */
const PAGE_BUDGET_KB = 100;
const MAX_ELEMENTS = 800;

/** Les en-têtes des quatre réponses de l'accueil, mesurés en ligne avec Chrome. */
const HEADERS_KB = 2.7;

/** Le serveur local ne compresse pas comme Cloudflare, qui envoie à Chrome du zstd de niveau 3. */
function sizeOnline(body: Buffer): number {
  const compressed = zstdCompressSync(body, { params: { [constants.ZSTD_c_compressionLevel]: 3 } });
  return Math.min(compressed.length, body.length);
}

async function measure(page: Page, path: string) {
  const bodies: Promise<Buffer>[] = [];
  page.on('response', (response) => bodies.push(response.body()));
  await page.goto(path, { waitUntil: 'networkidle' });
  // Playwright masque la demande de l'icône : on la compte à part.
  bodies.push((await page.request.get('/favicon.svg')).body());
  const sizes = (await Promise.all(bodies)).map(sizeOnline);
  return {
    requests: sizes.length,
    kilobytes: sizes.reduce((sum, size) => sum + size, 0) / 1000 + HEADERS_KB,
  };
}

for (const path of PAGES) {
  test(`${path} pèse moins de ${PAGE_BUDGET_KB} Ko`, async ({ page }) => {
    const { kilobytes, requests } = await measure(page, path);
    test
      .info()
      .annotations.push({ type: 'poids', description: `${kilobytes.toFixed(1)} Ko, ${requests} requêtes` });

    expect(kilobytes).toBeLessThan(PAGE_BUDGET_KB);
    expect(requests).toBeLessThanOrEqual(THIS_SITE.requests);
    if (path !== '/') expect(await page.locator('*').count()).toBeLessThan(MAX_ELEMENTS);
  });
}

test('les chiffres de la page « Ce site » sont exacts, à 1 Ko près', async ({ page }) => {
  const { kilobytes, requests } = await measure(page, '/');

  expect(Math.abs(kilobytes - THIS_SITE.kilobytes), `${kilobytes.toFixed(1)} Ko`).toBeLessThan(1);
  expect(requests).toBe(THIS_SITE.requests);
});
