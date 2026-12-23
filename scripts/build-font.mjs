/**
 * Fabrique la police du site : Archivo, réduite aux caractères du français, aux graisses et aux réglages utilisés.
 * À relancer seulement si un caractère manque : node scripts/build-font.mjs
 */
import { readFile, writeFile } from 'node:fs/promises';
import subsetFont from 'subset-font';

const SOURCE = 'node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2';
const TARGET = 'src/site/assets/archivo.woff2';

const ASCII = Array.from({ length: 95 }, (_, index) => String.fromCharCode(32 + index)).join('');
const FRENCH = 'àâäæçéèêëîïôöœùûüÿÀÂÄÆÇÉÈÊËÎÏÔÖŒÙÛÜŸ';
const TYPOGRAPHY = '\u00A0\u202F’‘“”«»–—…·•×°€²';

const font = await subsetFont(await readFile(SOURCE), ASCII + FRENCH + TYPOGRAPHY, {
  targetFormat: 'woff2',
  // Approches entre lettres, ligature « fi », chiffres de même largeur. Les autres variantes ne servent pas.
  keepFeatures: ['kern', 'liga', 'tnum'],
  variationAxes: { wght: { min: 400, max: 800 }, wdth: { min: 100, max: 125 } },
});
await writeFile(TARGET, font);
console.log(`${TARGET} : ${(font.length / 1024).toFixed(1)} Ko`);
