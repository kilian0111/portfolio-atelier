import { describe, expect, it } from 'vitest';
import { guessDigit } from '../../../src/experiences/neurons/digits.ts';
import { sketch } from '../../../src/experiences/neurons/drawing.ts';
import { DRAWN_DIGITS } from '../fixtures/drawn-digits.ts';

const bestGuess = (drawing: string) => guessDigit(sketch(drawing)).guesses[0].digit;

describe('reconnaissance des chiffres', () => {
  it('reconnaît au moins 95 % des chiffres dessinés à la main, qu’il n’a jamais vus', () => {
    const mistakes = DRAWN_DIGITS.filter(([digit, drawing]) => bestGuess(drawing) !== digit);

    expect(mistakes.length / DRAWN_DIGITS.length, JSON.stringify(mistakes, null, 1)).toBeLessThanOrEqual(
      0.05,
    );
  });

  it('classe ses dix réponses, de la plus à la moins probable', () => {
    const { guesses } = guessDigit(sketch('### #.# ### #.# ###'));

    expect(guesses.map(({ digit }) => digit).sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(guesses.map(({ chance }) => chance)).toEqual(
      guesses.map(({ chance }) => chance).sort((a, b) => b - a),
    );
    expect(guesses.reduce((sum, { chance }) => sum + chance, 0)).toBeCloseTo(1, 10);
  });

  it('donne la même réponse où que le chiffre soit dessiné', () => {
    const drawing = '### ..# ..# ..# ..#';
    expect(guessDigit(sketch(drawing, { left: 5, top: 3 })).guesses).toEqual(
      guessDigit(sketch(drawing)).guesses,
    );
  });
});
