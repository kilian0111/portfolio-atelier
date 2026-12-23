/**
 * Imprime la page « /cv » en PDF, à relancer quand son texte change :
 * npm run build && npm run build:cv
 *
 * L'empreinte du texte imprimé est gardée à côté : un test s'en sert pour signaler un PDF périmé.
 */
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { openBuiltPage, ROOT } from './lib/built-site.mjs';
import { fingerprint } from './lib/fingerprint.ts';

const browser = await chromium.launch();
try {
  const page = await openBuiltPage(browser, '/cv');
  const text = await page.locator('.sheet').textContent();
  const lock = JSON.stringify({ text: fingerprint(text) }, null, 2);
  await writeFile(join(ROOT, 'scripts/cv.lock.json'), `${lock}\n`);
  await page.pdf({
    path: join(ROOT, 'public/cv-kilian-marmilliot.pdf'),
    preferCSSPageSize: true,
    printBackground: true,
    // Un PDF balisé se lit avec un lecteur d'écran.
    tagged: true,
  });
} finally {
  await browser.close();
}
