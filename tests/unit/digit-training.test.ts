import { describe, expect, it } from 'vitest';
import { randomSample, type Sample } from '../../scripts/lib/digit-samples.ts';
import { trainNetwork } from '../../scripts/lib/train-network.ts';
import { centered, GRID } from '../../src/experiences/neurons/drawing.ts';
import { think } from '../../src/experiences/neurons/network.ts';
import { seededRandom } from '../../src/shared/seeded-random.ts';

describe('hasard rejouable', () => {
  it('donne toujours la même suite pour la même graine', () => {
    const [first, second, other] = [seededRandom(7), seededRandom(7), seededRandom(8)];
    const draw = (random: () => number) => Array.from({ length: 5 }, random);

    const suite = draw(first);
    expect(draw(second)).toEqual(suite);
    expect(draw(other)).not.toEqual(suite);
  });

  it('se répartit régulièrement entre 0 et 1', () => {
    const random = seededRandom(1977);
    const draws = Array.from({ length: 20_000 }, random);

    expect(Math.min(...draws)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...draws)).toBeLessThan(1);
    for (let tenth = 0; tenth < 10; tenth++) {
      const share = draws.filter((draw) => Math.floor(draw * 10) === tenth).length / draws.length;
      expect(share).toBeCloseTo(0.1, 1.5);
    }
  });
});

describe('chiffres inventés pour l’entraînement', () => {
  const random = seededRandom(42);
  const samples = Array.from({ length: 2000 }, () => randomSample(random));

  it('dessine les dix chiffres, dans la grille et au centre', () => {
    expect(new Set(samples.map(({ digit }) => digit)).size).toBe(10);
    for (const { drawing } of samples) {
      for (const cell of drawing) expect(cell >= 0 && cell < GRID * GRID).toBe(true);
      expect(centered(drawing)).toEqual(drawing);
    }
  });

  it('varie ses dessins : la plupart sont uniques', () => {
    const drawings = samples.map(({ drawing }) => [...drawing].sort((a, b) => a - b).join());
    expect(new Set(drawings).size).toBeGreaterThan(samples.length * 0.7);
  });
});

describe('apprentissage', () => {
  /** Un jeu facile : dire si la case cochée est à gauche ou à droite. */
  const leftOrRight = (random: () => number) => (): Sample => {
    const cell = Math.floor(random() * 4);
    return { digit: cell < 2 ? 0 : 1, drawing: new Set([cell]) };
  };
  const learn = (batches: number) => {
    const random = seededRandom(3);
    const nextSample = leftOrRight(random);
    return trainNetwork({
      inputs: 4,
      neurons: 5,
      answers: 2,
      batches,
      batchSize: 16,
      learningRate: 0.05,
      nextSample,
      random,
    });
  };

  it('apprend une règle que personne ne lui a écrite', () => {
    const network = learn(150);
    const answers = [0, 1, 2, 3].map((cell) => think(network, new Set([cell])).chances[0] ?? NaN);

    expect(Math.min(...answers.slice(0, 2))).toBeGreaterThan(0.95);
    expect(Math.max(...answers.slice(2))).toBeLessThan(0.05);
  });

  it('donne deux fois le même réseau avec la même graine, et des réglages courts', () => {
    const network = learn(20);
    const settings = [...network.hidden, ...network.output].flatMap(({ weights, bias }) => [
      ...weights,
      bias,
    ]);

    expect(learn(20)).toEqual(network);
    expect(settings).toHaveLength(5 * (4 + 1) + 2 * (5 + 1));
    for (const weight of settings) expect(String(Math.abs(weight))).toMatch(/^\d+(\.\d{1,2})?$/);
  });
});
