import { describe, expect, it } from 'vitest';
import { barWidths } from '../../src/site/lib/bars.ts';

describe('barWidths', () => {
  it('donne à la plus grande valeur toute la largeur, et aux autres leur juste part', () => {
    expect(barWidths([700, 350, 70])).toEqual(['100%', '50%', '10%']);
  });

  it('garde visible une valeur minuscule', () => {
    expect(barWidths([1000, 1])).toEqual(['100%', '0.5%']);
  });
});
