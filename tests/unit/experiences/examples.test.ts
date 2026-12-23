import { describe, expect, it } from 'vitest';
import { guessDigit } from '../../../src/experiences/neurons/digits.ts';
import { EXAMPLES } from '../../../src/experiences/neurons/examples.ts';

describe('exemples proposés sur la page', () => {
  const answers = EXAMPLES.map(({ name, drawing }) => {
    const [{ digit, chance }] = guessDigit(drawing).guesses;
    return { name, digit, percent: Math.round(chance * 100) };
  });

  it('sont bien lus quand ce sont des chiffres', () => {
    for (const { name, digit, percent } of answers.filter(({ name }) => name !== 'un cœur')) {
      expect(name).toBe(`un ${digit}`);
      expect(percent, name).toBeGreaterThanOrEqual(80);
    }
  });

  it('montrent une erreur commise avec assurance : le cœur pris pour un 4', () => {
    expect(answers.at(-1)).toEqual({ name: 'un cœur', digit: 4, percent: 99 });
  });
});
