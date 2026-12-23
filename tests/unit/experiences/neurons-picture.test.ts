import { describe, expect, it } from 'vitest';
import { GRID, sketch } from '../../../src/experiences/neurons/drawing.ts';
import { guessDigit } from '../../../src/experiences/neurons/digits.ts';
import { drawNetwork, NETWORK_PICTURE, RESTING_NETWORK } from '../../../src/experiences/neurons/picture.ts';
import { DRAWN_DIGITS } from '../fixtures/drawn-digits.ts';

const seven = guessDigit(sketch('##### ....# ...#. ..#.. .#... .#... .#...'));
const count = (picture: string, element: string) => picture.split(element).length - 1;

describe('dessin du réseau au travail', () => {
  it('montre le dessin tel que le réseau le voit', () => {
    const picture = drawNetwork(seven);

    expect(count(picture, '<rect class="cell"')).toBe(GRID * GRID - seven.seen.size);
    expect(count(picture, '<rect class="cell on"')).toBe(seven.seen.size);
  });

  it('allume les neurones actifs, et eux seuls', () => {
    const picture = drawNetwork(seven);
    const active = seven.neurons.filter((intensity) => intensity > 0).length;

    expect(count(picture, '<circle class="neuron lit"')).toBe(active);
    expect(count(picture, '<circle class="neuron"')).toBe(seven.neurons.length - active);
  });

  it('range les dix réponses dans l’ordre et met en avant la meilleure', () => {
    const picture = drawNetwork(seven);

    expect([...picture.matchAll(/>(\d)<\/text>/g)].map(([, digit]) => Number(digit))).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
    ]);
    expect(picture).toMatch(/<text class="answer best"[^>]*>7<\/text>/);
    expect(count(picture, 'answer best')).toBe(1);
  });

  it('allonge les barres selon la probabilité de chaque réponse', () => {
    const bars = [...drawNetwork(seven).matchAll(/<rect class="chance"[^>]* width="([\d.]+)"/g)].map(
      ([, w]) => Number(w),
    );
    const ordered = [...seven.guesses].sort((a, b) => a.digit - b.digit);

    expect(bars).toHaveLength(10);
    expect(bars.indexOf(Math.max(...bars))).toBe(7);
    expect((bars[7] ?? 0) / (ordered[7]?.chance ?? 1)).toBeCloseTo(
      Math.max(...bars) / seven.guesses[0].chance,
      5,
    );
  });

  it('ne trace de liens que vers les neurones allumés', () => {
    const nothingLit = { ...seven, neurons: seven.neurons.map(() => 0) };

    expect(drawNetwork(seven)).toMatch(/<path class="votes" d="M/);
    expect(drawNetwork(nothingLit)).toContain('<path class="signals" d=""');
    expect(drawNetwork(nothingLit)).toContain('<path class="votes" d=""');
  });

  it('montre au repos tous les neurones éteints, avec leurs liens', () => {
    expect(count(RESTING_NETWORK, '<rect class="cell"')).toBe(GRID * GRID);
    expect(count(RESTING_NETWORK, '<circle class="neuron"')).toBe(24);
    expect(RESTING_NETWORK).toMatch(/<path class="signals" d="M/);
    expect(RESTING_NETWORK).not.toMatch(/lit|best|chance/);
    expect(count(RESTING_NETWORK, '<text class="answer"')).toBe(10);
  });

  it('tient dans son cadre et n’écrit que des nombres, quel que soit le dessin', () => {
    const drawings = [new Set<number>(), new Set(Array.from({ length: GRID * GRID }, (_, cell) => cell))];

    for (const drawing of [...drawings, ...DRAWN_DIGITS.map(([, drawing]) => sketch(drawing))]) {
      const picture = drawNetwork(guessDigit(drawing));
      expect(picture).not.toMatch(/NaN|Infinity|undefined/);
      for (const [, x, y] of picture.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) {
        expect(Number(x)).toBeGreaterThanOrEqual(0);
        expect(Number(x)).toBeLessThanOrEqual(NETWORK_PICTURE.width);
        expect(Number(y)).toBeGreaterThanOrEqual(0);
        expect(Number(y)).toBeLessThanOrEqual(NETWORK_PICTURE.height);
      }
    }
  });
});
