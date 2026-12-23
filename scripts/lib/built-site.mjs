/** Ouvre une page du dossier « dist » dans un navigateur, sans serveur. */
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

export const ROOT = join(import.meta.dirname, '../..');
const ORIGIN = 'http://dist.test';
const TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

/** Fichier servi pour une adresse : « /cv » donne « cv.html », comme en ligne. */
function fileFor(pathname) {
  if (pathname === '/') return 'index.html';
  return extname(pathname) === '' ? `${pathname}.html` : pathname;
}

export async function openBuiltPage(browser, pathname, options) {
  const page = await browser.newPage(options);
  await page.route(`${ORIGIN}/**`, async (route) => {
    const file = fileFor(new URL(route.request().url()).pathname);
    await route.fulfill({
      body: await readFile(join(ROOT, 'dist', file)),
      contentType: TYPES[extname(file)],
    });
  });
  await page.goto(ORIGIN + pathname);
  await page.evaluate('document.fonts.ready');
  return page;
}
