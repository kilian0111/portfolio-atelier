import { describe, expect, it } from 'vitest';
import { countArrivals, drawColumns, drawRows } from '../../src/site/lib/crowd.ts';
import { SCROLLY_LOAD_TEST } from '../../src/site/lib/scrolly.ts';

describe('la foule du test de charge', () => {
  const arrivals = countArrivals(SCROLLY_LOAD_TEST);

  it('compte les 1 050 requêtes annoncées, seconde après seconde', () => {
    expect(arrivals).toHaveLength(60);
    expect(arrivals.reduce((total, count) => total + count, 0)).toBe(SCROLLY_LOAD_TEST.requests);
  });

  it('grossit sans jamais reculer, de 5 à 30 visiteurs par seconde', () => {
    expect(arrivals[0]).toBe(5);
    expect(arrivals.at(-1)).toBe(30);
    // D'une seconde à l'autre, l'arrondi peut avancer ou reculer d'une requête, jamais plus.
    for (const [second, count] of arrivals.entries()) {
      expect(Math.abs(count - (5 + (25 * (second + 0.5)) / 60)), `seconde ${second}`).toBeLessThan(1);
    }
  });

  it('se dessine en colonnes posées au sol, une par seconde', () => {
    expect(drawColumns([1, 3])).toEqual({ d: 'M4 30v-8M14 30v-28', width: 20, height: 30 });
  });
});

describe('un nombre dessiné', () => {
  /** Chaque trait est coupé en carrés de 8, séparés de 2. */
  const squaresOf = (d: string) =>
    [...d.matchAll(/h(\d+)/g)].reduce((total, [, length]) => total + (Number(length) + 2) / 10, 0);

  it('compte exactement un carré par unité', () => {
    for (const count of [1, 15, 50, 51, 700]) expect(squaresOf(drawRows(count, 50).d)).toBe(count);
  });

  it('passe à la ligne quand la rangée est pleine, et garde la même échelle pour tous', () => {
    expect(drawRows(7, 3)).toEqual({ d: 'M0 4h28M0 14h28M0 24h8', width: 30, height: 30 });
    expect(drawRows(1, 50).width).toBe(drawRows(700, 50).width);
  });
});
