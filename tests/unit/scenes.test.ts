import { describe, expect, it } from 'vitest';
import { project, type Point } from '../../src/site/lib/isometric.ts';
import { SCENES, type Scenario, type Scene } from '../../src/site/lib/scenes.ts';

/** Les coordonnées écrites dans un tracé fait de lignes et d'ellipses. */
function cornersOf(d: string): [number, number][] {
  const corners: [number, number][] = [];
  let x = 0;
  for (const [, command, values = ''] of d.matchAll(/([MLVA])([^MLVAz]*)/g)) {
    const numbers = values.trim().split(/[ ,]+/).map(Number);
    if (command !== 'V') x = numbers.at(-2) ?? Number.NaN;
    corners.push([x, numbers.at(-1) ?? Number.NaN]);
  }
  return corners;
}

const isInside = ({ frame }: Scene, [x, y]: readonly [number, number], margin = 0) =>
  x >= frame.x + margin &&
  x <= frame.x + frame.width - margin &&
  y >= frame.y + margin &&
  y <= frame.y + frame.height - margin;

/** Vrai si ce voyage passe exactement par ce lieu, au sol. */
function passesBy({ legs }: Scenario, [x, y]: Point): boolean {
  const between = (value: number, a: number, b: number) => value >= Math.min(a, b) && value <= Math.max(a, b);
  return legs.some(({ stops }) =>
    stops.slice(1).some(([endX, endY], index) => {
      const [startX, startY] = stops[index] ?? [Number.NaN, Number.NaN];
      return between(x, startX, endX) && between(y, startY, endY);
    }),
  );
}

const succeeds = ({ signs }: Scenario) => signs.every(({ good }) => good);

describe.each(Object.entries(SCENES))('la scène « %s »', (_, scene: Scene) => {
  const legs = scene.scenarios.flatMap((scenario) => scenario.legs);

  it('tient tout entière dans son cadre', () => {
    const own = scene.scenarios.flatMap(({ ground = [], objects = [] }: Scenario) => [...ground, ...objects]);
    for (const { d } of [...scene.ground, ...scene.objects, ...own]) {
      for (const corner of cornersOf(d)) expect(isInside(scene, corner, 1), d).toBe(true);
    }
    for (const stop of legs.flatMap(({ stops }) => stops)) {
      expect(isInside(scene, project(stop), 5), String(stop)).toBe(true);
    }
    for (const { at } of scene.scenarios.flatMap(({ signs }) => signs)) {
      expect(isInside(scene, project(at), 10), String(at)).toBe(true);
    }
  });

  it('écrit ses noms sans sortir du cadre, même en lettres larges', () => {
    for (const { text, x, y, anchor } of scene.labels) {
      const width = text.length * 9;
      const left = { start: x, middle: x - width / 2, end: x - width }[anchor];
      expect(isInside(scene, [left, y - 12]), text).toBe(true);
      expect(isInside(scene, [left + width, y + 4]), text).toBe(true);
    }
  });

  it('propose au moins deux voyages, et dit comment chacun finit', () => {
    expect(scene.scenarios.length).toBeGreaterThan(1);
    for (const { name, result, legs: own, signs } of scene.scenarios) {
      expect(name).not.toBe('');
      expect(result).toMatch(/\.$/);
      expect(own.length).toBeGreaterThan(0);
      expect(signs.length).toBeGreaterThan(0);
    }
  });

  it('ne tourne qu’à angle droit : tous ses voyages suivent les axes', () => {
    for (const { stops } of legs) {
      expect(stops.length).toBeGreaterThan(1);
      for (const [index, [x, y]] of stops.slice(1).entries()) {
        const [previousX, previousY] = stops[index] ?? [];
        expect(x === previousX || y === previousY).toBe(true);
      }
    }
  });

  it('enchaîne ses étapes sans trou : la première, puis la deuxième, puis la troisième', () => {
    for (const { legs: own } of scene.scenarios) {
      const ranks = [...new Set(own.map(({ rank }) => rank))];
      expect(ranks.sort()).toEqual([1, 2, 3].slice(0, ranks.length));
    }
  });

  it('ne montre un résultat qu’une fois le paquet arrivé', () => {
    for (const { legs: own, signs } of scene.scenarios) {
      const last = Math.max(...own.map(({ rank }) => rank));
      for (const { after } of signs) expect(after).toBeLessThanOrEqual(last);
      expect(signs.some(({ after }) => after === last)).toBe(true);
    }
  });
});

describe('le réseau du lycée', () => {
  const { scenarios, places } = SCENES.school;
  const [inside, internet, neighbour] = scenarios;

  it('garde dans son réseau un paquet destiné à sa propre machine', () => {
    expect(succeeds(inside)).toBe(true);
    expect(passesBy(inside, places.ownFirewall)).toBe(false);
    expect(passesBy(inside, places.schoolFirewall)).toBe(false);
  });

  it('fait passer par les deux pare-feu un paquet destiné à Internet', () => {
    expect(succeeds(internet)).toBe(true);
    expect(passesBy(internet, places.ownFirewall)).toBe(true);
    expect(passesBy(internet, places.schoolFirewall)).toBe(true);
  });

  it('n’a aucun chemin vers un autre étudiant', () => {
    expect(succeeds(neighbour)).toBe(false);
    expect(passesBy(neighbour, places.ownFirewall)).toBe(false);
  });
});

describe('le trajet d’une requête de Scrolly', () => {
  const { scenarios, places } = SCENES.scrolly;
  const [page, offers, attack] = scenarios;

  it('n’a qu’une porte d’entrée : tout passe par le serveur loué, puis par Traefik', () => {
    for (const scenario of [page, offers]) {
      expect(succeeds(scenario)).toBe(true);
      expect(passesBy(scenario, places.rentedServer)).toBe(true);
      expect(passesBy(scenario, places.traefik)).toBe(true);
    }
  });

  it('ne laisse pas viser la base de l’extérieur', () => {
    expect(succeeds(attack)).toBe(false);
    for (const place of [places.traefik, places.api, places.database]) {
      expect(passesBy(attack, place)).toBe(false);
    }
  });
});

describe('les quatre façons de prévenir un conseiller d’Hermès', () => {
  const [open, closed] = SCENES.reminders.scenarios;

  it('marchent toutes quand l’onglet est ouvert', () => {
    expect(open.signs.map(({ good }) => good)).toEqual([true, true, true, true]);
  });

  it('se taisent toutes sauf une, la quatrième, quand il est fermé', () => {
    expect(closed.signs.map(({ good }) => good)).toEqual([false, false, false, true]);
  });

  it('demandent un aller et un retour quand c’est la page qui interroge le serveur', () => {
    const [polling] = SCENES.reminders.lanes;
    const lane = (scenario: Scenario) => scenario.legs.filter(({ stops }) => stops[0]?.[1] === polling);

    expect(lane(open)).toHaveLength(2);
    // Une page fermée ne demande plus rien : aucun paquet ne part.
    expect(lane(closed)).toHaveLength(0);
  });
});

describe('les onglets d’Hermès', () => {
  const { scenarios, places } = SCENES.tabs;
  const [alone, fixed] = scenarios;

  it('libèrent les deux autres, mais pas celui qui a répondu', () => {
    expect(alone.signs.filter(({ good }) => good)).toHaveLength(2);
    expect(alone.signs.filter(({ good }) => !good)).toHaveLength(1);
    expect(passesBy(alone, places.storage)).toBe(true);
  });

  it('les libèrent tous les trois avec le second événement', () => {
    expect(fixed.signs).toHaveLength(3);
    expect(succeeds(fixed)).toBe(true);
  });
});

describe('la classe d’Éclair', () => {
  const { scenarios, places } = SCENES.classroom;

  it('fait passer chaque réponse par le serveur de la classe, puis à l’écran, jamais par Internet', () => {
    for (const scenario of scenarios) {
      expect(succeeds(scenario)).toBe(true);
      expect(passesBy(scenario, places.server)).toBe(true);
      expect(passesBy(scenario, places.screen)).toBe(true);
      expect(passesBy(scenario, places.internet)).toBe(false);
    }
  });

  it('marche de la même façon quand Internet est coupé', () => {
    const [connected, cut] = scenarios;

    expect(cut.legs).toEqual(connected.legs);
  });
});
