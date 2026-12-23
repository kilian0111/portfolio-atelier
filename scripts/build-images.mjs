/**
 * Fabrique les images dérivées du site, à relancer si l'accueil ou l'icône change :
 * npm run build && npm run build:images
 *
 * - apercu.png : montrée quand le site est partagé ;
 * - favicon.ico et apple-touch-icon.png : cherchées d'office par les navigateurs qui ignorent l'icône SVG.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { openBuiltPage, ROOT } from './lib/built-site.mjs';

const browser = await chromium.launch();
try {
  await writeFile(join(ROOT, 'public/apercu.png'), await screenshotHome());
  await writeFile(join(ROOT, 'public/apple-touch-icon.png'), await renderIcon(180));
  await writeFile(join(ROOT, 'public/favicon.ico'), wrapAsIco(await renderIcon(32), 32));
} finally {
  await browser.close();
}

async function screenshotHome() {
  const page = await openBuiltPage(browser, '/', {
    viewport: { width: 1200, height: 630 },
    reducedMotion: 'reduce',
  });
  // À la taille d'une vignette, seuls le nom, le métier, le titre et la machine restent lisibles.
  await page.addStyleTag({
    content: 'header nav, .controls, .hero > :not(.role, h1) { display: none !important }',
  });
  return page.screenshot();
}

async function renderIcon(size) {
  const svg = await readFile(join(ROOT, 'public/favicon.svg'), 'base64');
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(
    `<style>body { margin: 0 } img { display: block }</style>
     <img src="data:image/svg+xml;base64,${svg}" width="${size}" height="${size}" alt="">`,
  );
  return page.screenshot({ omitBackground: true });
}

/** Un fichier .ico est un court en-tête suivi de l'image PNG. */
function wrapAsIco(png, size) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(1, 2); // type : icône
  header.writeUInt16LE(1, 4); // nombre d'images
  header.writeUInt8(size, 6);
  header.writeUInt8(size, 7);
  header.writeUInt16LE(1, 10); // plans de couleur
  header.writeUInt16LE(32, 12); // bits par pixel
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(header.length, 18);
  return Buffer.concat([header, png]);
}
