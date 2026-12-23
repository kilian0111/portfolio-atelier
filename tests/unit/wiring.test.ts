import { describe, expect, it } from 'vitest';
import { PLACES } from '../../src/offer/places.ts';
import { SKILLS } from '../../src/offer/skills.ts';
import { layOutWire, STAGES, TOOL_COUNT, WIRING } from '../../src/site/lib/wiring.ts';

const rows = WIRING.flatMap((group) => group.rows);

describe('le fil d’un outil', () => {
  it('part de la première étape, traverse les suivantes et s’arrête à la dernière', () => {
    expect(layOutWire({ bts: 'tried', iut: 'project', ynov: 'work' })).toEqual([
      { level: 'tried', wire: 'start' },
      { wire: 'through' },
      { level: 'project', wire: 'through' },
      { level: 'work', wire: 'end' },
      {},
      {},
    ]);
  });

  it('se réduit à un point quand l’outil n’a servi qu’à une étape', () => {
    expect(layOutWire({ creations: 'project' })).toEqual([{}, {}, {}, {}, {}, { level: 'project' }]);
  });

  it('n’existe pas sans étape', () => {
    expect(layOutWire({})).toEqual(PLACES.map(() => ({})));
  });
});

describe('la carte des compétences', () => {
  it('ne montre chaque outil qu’une fois, avec au moins une étape', () => {
    const names = rows.map(({ name }) => name);

    expect(names.length).toBeGreaterThan(40);
    expect(names).toEqual([...new Set(names)]);
    for (const { name, cells } of rows) {
      expect(cells, name).toHaveLength(PLACES.length);
      expect(cells.filter(({ level }) => level).length, name).toBeGreaterThan(0);
    }
  });

  it('montre ce que dit l’analyse d’offre : mêmes étapes, même preuve', () => {
    for (const { name, page, cells } of rows) {
      const skill = SKILLS.find((candidate) => candidate.name === name);
      expect(cells, name).toEqual(layOutWire(skill?.path ?? {}));
      // Un lien vers la carte, depuis la carte, ne mènerait nulle part.
      expect(page, name).toBe(skill?.page === '/competences' ? undefined : skill?.page);
    }
  });

  it('range chaque partie dans l’ordre d’arrivée des outils', () => {
    for (const { title, rows } of WIRING) {
      const arrivals = rows.map(({ cells }) => cells.findIndex(({ level }) => level));
      expect(arrivals, title).toEqual(arrivals.toSorted((a, b) => a - b));
    }
  });

  it('compte ce qui a servi à chaque étape', () => {
    expect(TOOL_COUNT).toBe(rows.length);
    for (const { id, name, tools } of STAGES) {
      const column = PLACES.findIndex((place) => place.id === id);
      expect(tools, name).toBe(rows.filter(({ cells }) => cells[column]?.level).length);
      expect(tools, name).toBeGreaterThan(2);
    }
  });
});
