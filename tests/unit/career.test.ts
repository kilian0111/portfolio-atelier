import { describe, expect, it } from 'vitest';
import { PLACES } from '../../src/offer/places.ts';
import { SKILLS } from '../../src/offer/skills.ts';
import {
  CAREER,
  DEVELOPER,
  INFRASTRUCTURE,
  SKILL_SHEET,
  STUDIES,
  TEACHER,
} from '../../src/site/lib/career.ts';

/** Dernière année d'une étape. Celle qui dure encore passe avant toutes les autres. */
const lastYear = (when: string) =>
  when.startsWith('Depuis') ? Infinity : Math.max(...[...when.matchAll(/\d{4}/g)].map(Number));

describe('le parcours', () => {
  it('va du plus récent au plus ancien', () => {
    for (const steps of [CAREER, STUDIES]) {
      const years = steps.map(({ when }) => lastYear(when));
      expect(years).toEqual(years.toSorted((a, b) => b - a));
    }
  });

  it('réunit tous les emplois et toutes les études du CV', () => {
    expect(new Set(CAREER)).toEqual(new Set([TEACHER, INFRASTRUCTURE, DEVELOPER, ...STUDIES]));
  });

  it('ne dit pas que Kilian gère encore l’infrastructure du lycée', () => {
    expect(INFRASTRUCTURE.when).toBe('2024 – 2026');
    expect(TEACHER.when).toBe('Depuis septembre 2026');
    expect(JSON.stringify(TEACHER)).not.toMatch(/infrastructure|serveur|réseau/i);
  });

  it('ne range pas les cours du CCNA parmi les diplômes : l’examen n’a pas été passé', () => {
    expect(JSON.stringify(CAREER)).not.toMatch(/CCNA|certification|certifié/i);
  });

  it('donne à chaque étape les mêmes dates que la carte des compétences', () => {
    const dated = CAREER.flatMap(({ place, when }) => (place ? [[place, when] as const] : []));

    expect(dated).toHaveLength(5);
    for (const [place, when] of dated) expect(PLACES.find(({ id }) => id === place)?.when, place).toBe(when);
  });

  it('commence chez Com & Company fin 2020, comme sur LinkedIn', () => {
    expect(DEVELOPER.when).toBe('2020 – 2024');
    expect(DEVELOPER.note).toBe('Un stage fin 2020, un CDD à l’été 2021, puis trois ans d’alternance.');
  });

  it('n’ajoute à chaque étape que ce qui y a vraiment été pratiqué', () => {
    const added = CAREER.flatMap(({ place, added = [] }) => added.map((name) => ({ place, name })));

    expect(added.length).toBeGreaterThan(10);
    for (const { place, name } of added) {
      const path = SKILLS.find((skill) => skill.name === name)?.path ?? {};
      expect(['work', 'project'], name).toContain(place && path[place]);
    }
    const names = added.map(({ name }) => name);
    expect(names).toEqual([...new Set(names)]);
  });
});

describe('les compétences du CV', () => {
  it('sont rangées au même niveau que dans l’analyse des offres', () => {
    for (const { level, skills } of SKILL_SHEET) {
      for (const name of skills) {
        expect(SKILLS.find((skill) => skill.name === name)?.level, name).toBe(level);
      }
    }
  });

  it('ne sont citées qu’une fois', () => {
    const names = SKILL_SHEET.flatMap(({ skills }) => skills);

    expect(names.length).toBeGreaterThan(30);
    expect(names).toEqual([...new Set(names)]);
  });
});
