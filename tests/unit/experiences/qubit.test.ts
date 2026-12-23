import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  chanceOfDark,
  measurePairs,
  measureQubits,
  readAngle,
} from '../../../src/experiences/qubit/qubit.ts';
import { seededRandom } from '../../../src/shared/seeded-random.ts';

const angles = fc.integer({ min: 0, max: 180 });
const seeds = fc.integer();

describe('angle choisi par le visiteur', () => {
  it.each([
    ['0', 0],
    ['95', 95],
    ['180', 180],
  ])('lit %s', (text, angle) => {
    expect(readAngle(text)).toBe(angle);
  });

  it.each([undefined, '', '181', '-5', '1e2', '12.5', 'vador', ' 90', '0x10', '0090'])(
    'revient à l’équateur quand l’adresse contient %s',
    (text) => {
      expect(readAngle(text)).toBe(90);
    },
  );
});

describe('un qubit', () => {
  it('au pôle lumineux, n’est jamais mesuré obscur ; au pôle obscur, toujours', () => {
    const random = seededRandom(1);

    expect(measureQubits(0, 200, random)).toEqual(Array(200).fill('light'));
    expect(measureQubits(180, 200, random)).toEqual(Array(200).fill('dark'));
  });

  it.each([
    [0, 0],
    [60, 0.25],
    [90, 0.5],
    [120, 0.75],
    [180, 1],
  ])('à %s°, a une probabilité d’être obscur égale à %s', (angle, chance) => {
    expect(chanceOfDark(angle)).toBeCloseTo(chance, 12);
  });

  it('suit sa probabilité quand on répète la mesure', async () => {
    await fc.assert(
      fc.property(angles, seeds, (angle, seed) => {
        const count = 4000;
        const dark = measureQubits(angle, count, seededRandom(seed)).filter((side) => side === 'dark').length;
        // Six écarts types : un écart plus grand trahirait une erreur, pas le hasard.
        const chance = chanceOfDark(angle);
        const tolerance = 6 * Math.sqrt((chance * (1 - chance)) / count) + 1e-9;
        expect(Math.abs(dark / count - chance)).toBeLessThanOrEqual(tolerance);
      }),
      { numRuns: 60 },
    );
  });

  it('se décide au tirage : en dessous de la probabilité d’être lumineux, il l’est', () => {
    const draws = [0, 0.7499, 0.7501, 0.9999];
    const random = () => draws.shift() ?? NaN;

    expect(measureQubits(60, 4, random)).toEqual(['light', 'light', 'dark', 'dark']);
  });
});

describe('une paire intriquée', () => {
  it('donne toujours deux fois le même côté', async () => {
    await fc.assert(
      fc.property(seeds, (seed) => {
        for (const [first, second] of measurePairs(50, seededRandom(seed))) expect(first).toBe(second);
      }),
    );
  });

  it('se partage à égalité entre les deux côtés', () => {
    const draws = [0, 0.4999, 0.5001, 0.9999];
    const random = () => draws.shift() ?? NaN;

    expect(measurePairs(4, random).map(([first]) => first)).toEqual(['light', 'light', 'dark', 'dark']);
  });
});

describe('un tirage tout proche de 1', () => {
  it('donne le dernier résultat possible, malgré les arrondis', () => {
    // Le carré des amplitudes ne fait pas toujours exactement 1 : le tirage peut dépasser leur somme.
    const beyondRounding = () => 1;

    expect(measureQubits(60, 1, beyondRounding)).toEqual(['dark']);
    expect(measurePairs(1, beyondRounding)).toEqual([['dark', 'dark']]);
  });
});
