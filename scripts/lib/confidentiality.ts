/** Recherche, dans un texte destiné à être publié, ce qui ne doit jamais l'être. */

export interface Leak {
  readonly rule: string;
  readonly line: number;
  readonly excerpt: string;
}

const RULES: readonly (readonly [rule: string, pattern: RegExp])[] = [
  ['adresse IP privée', /(?<![\d.])(?:10\.\d+|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+/g],
  ['nom de machine interne', /[\w-]+\.(?:local|lan|intra|internal|corp)\b(?!\.\w)/gi],
  ['numéro de VLAN', /\bvlan(?:[\s-]*id)?[\s-]*\d+/gi],
  ['numéro de téléphone', /(?:\+33[ .]?|(?<![\d.])0)[1-9](?:([ .-]?)\d{2})(?:\1\d{2}){3}(?![\d.])/g],
  // Restent permis : les domaines réservés aux exemples, l'exemple du formulaire, et les adresses qui ne reçoivent rien.
  [
    'adresse e-mail',
    /(?<![\w.+-])(?!noreply@)[\w.+-]+@(?!(?:[\w-]+\.)*-?example\.|(?:domaine|exemple)\.fr\b|users\.noreply\.github\.com\b)[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/gi,
  ],
  ['adresse matérielle', /\b(?:[\da-f]{2}[:-]){5}[\da-f]{2}\b/gi],
  [
    'secret',
    /-----BEGIN [A-Z ]*PRIVATE KEY-----|\bgh[pousr]_\w{30,}|\bAKIA[\dA-Z]{16}\b|discord(?:app)?\.com\/api\/webhooks\/\d+/g,
  ],
];

export function findLeaks(text: string, forbiddenTerms: readonly string[]): Leak[] {
  const rules = [...RULES, ...forbiddenTerms.map((term) => ['terme interdit', termPattern(term)] as const)];
  return rules.flatMap(([rule, pattern]) =>
    [...text.matchAll(pattern)].map(({ index, 0: excerpt }) => ({
      rule,
      line: text.slice(0, index).split('\n').length,
      excerpt,
    })),
  );
}

/** Une liste de termes : un par ligne, « # » pour un commentaire. */
export function parseTerms(list: string): string[] {
  return list
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'));
}

/** Le terme entier, pas un morceau de mot. « SRV- » ou « 9.8. » désignent un début : la suite est libre. */
function termPattern(term: string): RegExp {
  const isPrefix = /[.-]$/.test(term);
  return new RegExp(`(?<![\\p{L}\\d])${RegExp.escape(term)}${isPrefix ? '' : '(?![\\p{L}\\d])'}`, 'giu');
}
