import { SITE } from '../../src/shared/site.ts';
import { EVERY_PAGE, PAGES, UNKNOWN_PAGE } from './support/pages.ts';
import { expect, test } from './support/test.ts';

test('aucun lien interne n’est cassé, ancres comprises', async ({ page, request, baseURL }) => {
  const targets = new Set<string>();
  for (const path of EVERY_PAGE) {
    await page.goto(path);
    const links = await page
      .locator('a[href]')
      .evaluateAll((all) => all.map((link) => (link as HTMLAnchorElement).href));
    for (const link of links) if (link.startsWith(baseURL ?? '')) targets.add(link);
  }
  expect(targets.size).toBeGreaterThan(PAGES.length);

  for (const target of targets) {
    const { pathname, hash } = new URL(target);
    const response = await request.get(pathname, { maxRedirects: 0 });
    if (pathname !== UNKNOWN_PAGE) expect(response.status(), target).toBe(200);
    if (hash) expect(await response.text(), target).toContain(`id="${hash.slice(1)}"`);
  }
});

test('les liens extérieurs sont chiffrés et restent dans le même onglet', async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    const links = await page
      .locator('a[href^="http"]')
      .evaluateAll((all) =>
        all.map((link) => ({ href: link.getAttribute('href') ?? '', target: link.getAttribute('target') })),
      );

    for (const { href, target } of links) {
      expect(href, path).toMatch(/^https:/);
      expect(target, href).toBeNull();
    }
  }
});

test('le plan du site liste les pages à indexer, et elles seules', async ({ page, request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const listed = [...sitemap.matchAll(/<loc>(.+?)<\/loc>/g)].map(([, url = '']) => url).sort();

  const indexable: string[] = [];
  for (const path of [...PAGES, UNKNOWN_PAGE]) {
    await page.goto(path);
    const canonical = page.locator('link[rel="canonical"]');
    if ((await canonical.count()) > 0) indexable.push((await canonical.getAttribute('href')) ?? '');
    else await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  }

  expect(listed).toEqual(indexable.sort());
  expect(listed).toContain(`${SITE.url}/`);
});

test('les fichiers annoncés existent', async ({ request }) => {
  for (const file of [
    '/robots.txt',
    '/.well-known/security.txt',
    '/favicon.svg',
    '/favicon.ico',
    '/apercu.png',
  ]) {
    expect((await request.get(file)).status(), file).toBe(200);
  }
});
