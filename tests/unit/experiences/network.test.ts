import { describe, expect, it } from 'vitest';
import { think, type Network } from '../../../src/experiences/neurons/network.ts';

/** Deux cases, deux neurones, deux réponses : assez petit pour être calculé à la main. */
const tiny: Network = {
  hidden: [
    { weights: [1, 2], bias: 0.5 },
    { weights: [-3, 1], bias: 0 },
  ],
  output: [
    { weights: [1, 0], bias: 0 },
    { weights: [0, 1], bias: Math.log(2) },
  ],
};

describe('calcul du réseau de neurones', () => {
  it('additionne les cases cochées, pondérées, et le seuil de chaque neurone', () => {
    expect(think(tiny, new Set([0, 1])).neurons).toEqual([3.5, 0]);
    expect(think(tiny, new Set([1])).neurons).toEqual([2.5, 1]);
  });

  it('laisse éteint un neurone dont la somme est négative', () => {
    expect(think(tiny, new Set([0])).neurons).toEqual([1.5, 0]);
  });

  it('transforme les réponses en probabilités', () => {
    const { chances } = think(tiny, new Set([1]));
    const [first, second] = [Math.exp(2.5), Math.exp(1) * 2];

    expect(chances[0]).toBeCloseTo(first / (first + second), 12);
    expect(chances[1]).toBeCloseTo(second / (first + second), 12);
  });

  it('reste juste avec de très grands nombres', () => {
    const huge: Network = {
      ...tiny,
      output: [
        { weights: [400, 0], bias: 0 },
        { weights: [0, 0], bias: 0 },
      ],
    };

    expect(think(huge, new Set([0, 1])).chances).toEqual([1, 0]);
  });
});
