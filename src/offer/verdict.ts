import { SKILLS } from './skills.ts';
import { LEVELS, type Level } from './topic.ts';

const COUNTED: Readonly<Record<Level, readonly [one: string, many: string]>> = {
  work: ['pratiqué au travail', 'pratiqués au travail'],
  project: ['pratiqué en projet', 'pratiqués en projet'],
  tried: ['essayé', 'essayés'],
  absent: ['absent de mon CV', 'absents de mon CV'],
};

const NOTHING =
  'Je n’ai reconnu aucun outil dans ce texte. Collez l’offre entière, ou écrivez-moi : je la lirai moi-même.';

const list = new Intl.ListFormat('fr');

/** Résume une offre par des nombres, sans note : à chacun de juger. */
export function describeOffer(cited: ReadonlySet<string>): string {
  const found = SKILLS.filter(({ id }) => cited.has(id));
  if (found.length === 0) return NOTHING;

  const counts = LEVELS.flatMap((level) => {
    const count = found.filter((skill) => skill.level === level).length;
    const [one, many] = COUNTED[level];
    return count > 0 ? [`${count} ${count > 1 ? many : one}`] : [];
  });
  const total = found.length > 1 ? `${found.length} outils ou méthodes` : '1 outil ou méthode';
  return `J’ai reconnu ${total} : ${list.format(counts)}.`;
}
