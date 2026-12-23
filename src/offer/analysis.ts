/**
 * Cherche dans le texte d'une offre d'emploi ce que j'ai pratiqué, ou pas. Ce n'est pas une IA :
 * le texte est comparé à une liste de mots, la même pour tout le monde.
 */
import { ANSWERS } from './answers.ts';
import { SKILLS } from './skills.ts';

export interface Piece {
  readonly text: string;
  /** Le sujet que ce morceau de texte cite. */
  readonly topic?: string;
}

export interface Analysis {
  /** Le texte de l'offre, entier et dans l'ordre. */
  readonly pieces: readonly Piece[];
  readonly cited: ReadonlySet<string>;
}

/** « Vue d'ensemble du poste » ne parle pas de Vue.js : ces mots-là sont lus, puis laissés de côté. */
const ORDINARY = ['Vue d’', 'Vue de', 'Vue des', 'Vue du', 'Vue sur', 'Vue globale', 'Vue générale'];

const SEPARATORS = String.raw`[\s./'’\u2010-\u2015-]`;
const ANY_SEPARATOR = new RegExp(SEPARATORS, 'g');

/** Sans accents ni majuscules, mais de même longueur : une position vaut aussi dans le texte d'origine. */
const fold = (text: string) =>
  text.replace(/[\u0080-\uFFFF]/g, (character) => character.normalize('NFD').charAt(0)).toLowerCase();

/** « Node.js », « NodeJS » et « node js » sont le même nom. */
const keyOf = (name: string) => fold(name).replace(ANY_SEPARATOR, '');

const topics = [...SKILLS, ...ANSWERS];
const words = topics.flatMap(({ id, words }) => words.map((word) => [word, id] as const));
const exactWords = topics.flatMap(({ id, exact = [] }) => exact.map((word) => [word, id] as const));

const topicOf = new Map(words.map(([word, id]) => [keyOf(word), id]));
const exactTopicOf = new Map(exactWords);

/** Accepte entre les parties d'un nom quelques espaces ou signes, en nombre limité : aucun texte ne le ralentit. */
function toPattern(name: string): string {
  const parts = [...fold(name).matchAll(/^\.[a-z]+|[a-z0-9]+|[#+]/g)];
  return parts.map(([part]) => part.replace(/[.+]/, String.raw`\$&`)).join(`${SEPARATORS}{0,3}`);
}

/** Le nom le plus long passe en premier : « Spring Boot » avant « Spring ». */
const names = [...ORDINARY, ...[...words, ...exactWords].map(([word]) => word)]
  .toSorted((a, b) => keyOf(b).length - keyOf(a).length)
  .map(toPattern)
  .join('|');

/** Une adresse contient souvent « java » ou « lyon » : elle est lue, puis laissée de côté. */
const ADDRESS = String.raw`(?:https?://|www\.|@)\S+`;
const LETTER = String.raw`[\p{L}\p{N}]`;
/** Un numéro de version peut être collé au nom : « Java21 », « HTML5 ». */
const VERSION = String.raw`(?:(?<=[a-z])\d+(?:\.\d+)*)?`;
const KNOWN_NAME = new RegExp(`${ADDRESS}|(?<!${LETTER})(${names})${VERSION}(?!${LETTER})`, 'gu');

export function analyseOffer(text: string): Analysis {
  const pieces: Piece[] = [];
  const cited = new Set<string>();
  let end = 0;
  for (const { index, 1: { length } = '' } of fold(text).matchAll(KNOWN_NAME)) {
    const name = text.slice(index, index + length);
    const topic = topicOf.get(keyOf(name)) ?? exactTopicOf.get(name);
    if (!topic) continue;
    if (index > end) pieces.push({ text: text.slice(end, index) });
    pieces.push({ text: name, topic });
    cited.add(topic);
    end = index + length;
  }
  if (end < text.length) pieces.push({ text: text.slice(end) });
  return { pieces, cited };
}
