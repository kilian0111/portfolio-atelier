import { describe, expect, it } from 'vitest';
import { nextTry } from '../../../src/experiences/try.ts';

describe('le numéro de l’essai suivant', () => {
  it('change à chaque fois, pour que l’adresse change aussi', () => {
    expect(nextTry('1')).toBe(2);
    expect(nextTry('41')).toBe(42);
  });

  it('repart de un après mille essais', () => {
    expect(nextTry('998')).toBe(999);
    expect(nextTry('999')).toBe(1);
  });

  it.each([null, '', '0', '-3', '1.5', '1000', 'abc', '<script>'])(
    'vaut un si l’adresse dit « %s »',
    (value) => {
      expect(nextTry(value)).toBe(1);
    },
  );
});
