/**
 * Refuse la publication si une information confidentielle se trouve dans le site construit
 * ou dans les fichiers que Git suit ou s'apprête à suivre. Les termes propres à Kilian
 * (machines, personnes) sont lus dans confidential-terms.local.txt, un fichier qui ne quitte
 * jamais son ordinateur.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { findLeaks, parseTerms } from './lib/confidentiality.ts';

const TERMS_FILE = 'confidential-terms.local.txt';
const BINARY = new Set(['.png', '.ico', '.woff2']);
/** Ses exemples sont faux, et faits pour être repérés. */
const OWN_TESTS = 'tests/unit/confidentiality.test.ts';

const terms = existsSync(TERMS_FILE) ? parseTerms(readFileSync(TERMS_FILE, 'utf8')) : [];
const leaks = publishedFiles().flatMap((file) =>
  findLeaks(readFileSync(file, 'utf8'), terms).map((leak) => ({ file, ...leak })),
);

for (const { file, line, rule, excerpt } of leaks) console.error(`${file}:${line}  ${rule} : ${excerpt}`);
const scope =
  terms.length > 0 ? `règles générales et ${terms.length} termes locaux` : 'règles générales seulement';
console.log(`${leaks.length} fuite(s) trouvée(s) (${scope}).`);
process.exitCode = leaks.length > 0 ? 1 : 0;

function publishedFiles(): string[] {
  const versioned = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    encoding: 'utf8',
  })
    .split('\0')
    .filter(Boolean);
  const built = readdirSync('dist', { recursive: true, encoding: 'utf8', withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
  return [...versioned, ...built].filter(
    (file) => !BINARY.has(extname(file)) && file !== OWN_TESTS && existsSync(file),
  );
}
