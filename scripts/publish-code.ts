/**
 * Publie le code du site dans son dépôt public : npm run publish:code
 *
 * La recherche de fuites passe juste avant. Elle a besoin de la liste des termes propres à Kilian,
 * qui ne quitte pas son ordinateur : sans elle, rien ne part.
 */
import { existsSync } from 'node:fs';
import { SITE } from '../src/shared/site.ts';
import { publishCopy } from './lib/public-copy.ts';

const TERMS_FILE = 'confidential-terms.local.txt';
const COAUTHOR = 'Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>';

if (!existsSync(TERMS_FILE))
  throw new Error(`${TERMS_FILE} manque : la recherche de fuites serait incomplète.`);

const date = new Date().toLocaleDateString('fr-FR', { dateStyle: 'long' });
const outcome = publishCopy({
  cwd: process.cwd(),
  remote: `${SITE.code}.git`,
  title: `Version du ${date}\n\n${COAUTHOR}`,
});
console.log(
  outcome === 'published' ? `Code publié : ${SITE.code}` : 'Rien de nouveau depuis la dernière version.',
);
