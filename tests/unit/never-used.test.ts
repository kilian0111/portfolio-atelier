import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { analyseOffer } from '../../src/offer/analysis.ts';
import { SKILLS } from '../../src/offer/skills.ts';
import { visibleText } from '../support/visible-text.ts';

const ROOT = 'src/site';
const NEVER = /jamais (?:encore )?(?:utilis|pratiqu)/i;

/** Les listes de `lib/lead-tech.ts` se protègent seules : un outil au mauvais niveau arrête la construction. */
const pages = readdirSync(ROOT, { recursive: true, encoding: 'utf8' }).filter((path) =>
  path.endsWith('.astro'),
);

/** Les phrases d'un fichier qui disent « jamais utilisé », sans leurs balises. */
const denials = (path: string) =>
  visibleText(readFileSync(`${ROOT}/${path}`, 'utf8'))
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?]['"]?,?) /)
    .filter((sentence) => NEVER.test(sentence));

describe('« jamais utilisé »', () => {
  it('ne vise, dans les pages, que des outils absents de l’analyse d’offre', () => {
    const levels = new Map(SKILLS.map(({ id, level }) => [id, level]));
    const denied = pages.flatMap((path) =>
      denials(path).flatMap((sentence) =>
        [...analyseOffer(sentence).cited]
          .filter((id) => levels.has(id))
          .map((id) => ({ path, id, level: levels.get(id) })),
      ),
    );

    expect(denied.length).toBeGreaterThan(3);
    expect(denied.filter(({ level }) => level !== 'absent')).toEqual([]);
  });
});
