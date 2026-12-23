/**
 * Pose les espaces insécables et les apostrophes typographiques dans le texte d'une page,
 * pour qu'aucune ligne ne commence par « : » ou « ? ». Les textes s'écrivent ainsi au clavier normal.
 */
const TAGS_AND_VERBATIM = /(<(pre|code|textarea|style|script)\b[^>]*>[\s\S]*?<\/\2>|<[^>]+>)/;

const NBSP = '\u00A0';
const THIN_NBSP = '\u202F';

const RULES: readonly (readonly [RegExp, string])[] = [
  // « $ » : le mot suivant peut se trouver dans un lien.
  [/(\p{L})(?:'|&#39;)(?=\p{L}|$)/gu, '$1’'],
  // « \s+ » : dans le code, un retour à la ligne peut se trouver à la place de l'espace.
  [/(\d)\s+(?=\d{3}(?!\d))/g, `$1${THIN_NBSP}`],
  [/(\d)\s+(?=(?:%|€|Ko|Mo|Go|ms|min|s|h|heures|jours|mois)(?!\p{L}))/gu, `$1${NBSP}`],
  [/(\d\u00A0min)\s+(?=\d)/g, `$1${NBSP}`],
  [/(\d)\s+–\s+(?=\d)/g, `$1${NBSP}–${NBSP}`],
  [/\s+(?=[;!?])/g, THIN_NBSP],
  [/\s+(?=[:»])/g, NBSP],
  [/«\s+/g, `«${NBSP}`],
];

export function frenchTypography(html: string): string {
  let result = '';
  let rest = html;
  for (let match = TAGS_AND_VERBATIM.exec(rest); match; match = TAGS_AND_VERBATIM.exec(rest)) {
    result += correctText(rest.slice(0, match.index)) + match[0];
    rest = rest.slice(match.index + match[0].length);
  }
  return result + correctText(rest);
}

function correctText(text: string): string {
  return RULES.reduce((corrected, [pattern, replacement]) => corrected.replace(pattern, replacement), text);
}
