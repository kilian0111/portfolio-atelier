import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SKILLS } from '../../src/offer/skills.ts';
import { EXTRACTS } from '../../src/site/lib/extracts.ts';
import { DECISIONS, GAPS, skillsAt, SUMMARY } from '../../src/site/lib/lead-tech.ts';

const levelOf = (name: string) => SKILLS.find((skill) => skill.name === name)?.level;

describe('ce que la page dit à un lead tech', () => {
  it('résume chaque niveau par des outils de ce niveau, et d’aucun autre', () => {
    for (const [title, level] of [
      ['Au travail', 'work'],
      ['En projet', 'project'],
      ['Jamais utilisé', 'absent'],
    ] as const) {
      const names = SUMMARY[title].split(', ');
      expect(names.length, title).toBeGreaterThan(2);
      for (const name of names) expect(levelOf(name), name).toBe(level);
    }
  });

  it('avoue ce que les annonces demandent le plus, et que Kilian n’a jamais utilisé', () => {
    expect(GAPS.map(({ level }) => level)).toEqual(GAPS.map(() => 'absent'));
    expect(GAPS.map(({ id }) => id)).toEqual(
      expect.arrayContaining(['spring-boot', 'angular', 'kubernetes', 'cloud', 'microservices']),
    );
  });

  it('refuse un outil annoncé au mauvais niveau', () => {
    expect(() => skillsAt('work', 'docker')).toThrow('Rien de tel au niveau « work » : docker');
    expect(() => skillsAt('work', 'inconnu')).toThrow('inconnu');
  });
});

describe('les choix techniques', () => {
  it('ont chacun une voie écartée, une voie prise, un prix et leur étude de cas', () => {
    expect(DECISIONS).toHaveLength(4);
    for (const { title, need, rejected, chosen, price, href } of DECISIONS) {
      expect(rejected.length, title).toBeGreaterThan(0);
      for (const { name, why } of [...rejected, chosen]) expect(name && why, title).toMatch(/\.$/);
      expect(need, title).toMatch(/\.$/);
      expect(price, title).toMatch(/\.$/);
      const [page = ''] = href.split('#');
      expect(existsSync(`src/site/pages${page}.astro`), href).toBe(true);
    }
  });
});

describe('le défaut raconté', () => {
  it('montre pour correctif la ligne qui tourne vraiment', () => {
    const fix = EXTRACTS.roundTripFix.split('\n').at(-1)?.replace(';', '');

    expect(readFileSync('src/experiences/request/connection.ts', 'utf8')).toContain(
      `const roundTrip = ${fix};`,
    );
  });
});
