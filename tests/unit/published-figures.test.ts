import { statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lengthOf } from '../../src/shared/timeline.ts';
import { DIGIT_NETWORK, guessDigit } from '../../src/experiences/neurons/digits.ts';
import { sketch } from '../../src/experiences/neurons/drawing.ts';
import { EXAMPLES } from '../../src/experiences/neurons/examples.ts';
import { replayPipeline, SCROLLY_PIPELINE } from '../../src/site/lib/scrolly.ts';
import { FONT_KILOBYTES, PREVIOUS_SITE, THIS_SITE } from '../../src/site/lib/weight.ts';
import { DRAWN_DIGITS } from './fixtures/drawn-digits.ts';

describe('les chiffres publiés', () => {
  it('annoncent 4 min 24 pour la livraison de Scrolly', () => {
    const total = SCROLLY_PIPELINE.reduce((sum, { seconds }) => sum + seconds, 0);

    expect(total).toBe(4 * 60 + 24);
  });

  it('arrêtent la livraison au troisième pas quand un test échoue : rien n’est livré', () => {
    const [passed, failed] = replayPipeline(SCROLLY_PIPELINE);

    expect(lengthOf(passed)).toBe(264);
    expect(lengthOf(failed)).toBe(199);
    expect(failed.filter(({ duration }) => duration === undefined).map(({ name }) => name)).toEqual([
      'lint',
      'migration',
      'deploy',
    ]);
  });

  it('font passer les tests et l’analyse avant la migration de la base', () => {
    const names = SCROLLY_PIPELINE.map(({ name }) => name);

    expect(names.indexOf('migration')).toBeGreaterThan(names.indexOf('test'));
    expect(names.indexOf('migration')).toBeGreaterThan(names.indexOf('lint'));
  });

  it('décrivent le réseau de neurones : 24 neurones, 512 000 exemples, 14 Ko', () => {
    expect(DIGIT_NETWORK.hidden).toHaveLength(24);
    expect(DIGIT_NETWORK.examples).toBe(512_000);
    expect(Math.round(statSync('src/experiences/neurons/network.json').size / 1000)).toBe(14);
  });

  it('annoncent 65 chiffres lus sur 67', () => {
    const read = DRAWN_DIGITS.filter(([digit, drawing]) => {
      return guessDigit(sketch(drawing)).guesses[0].digit === digit;
    });

    expect([read.length, DRAWN_DIGITS.length]).toEqual([65, 67]);
  });

  it('annoncent que le réseau prend un cœur pour un 4, sûr de lui à 99 %', () => {
    const heart = EXAMPLES.find(({ name }) => name === 'un cœur');
    const [best] = guessDigit(heart?.drawing ?? new Set()).guesses;

    expect(best.digit).toBe(4);
    expect(Math.round(best.chance * 100)).toBe(99);
  });

  it('justifient « plus de cinquante fois plus léger »', () => {
    const times = PREVIOUS_SITE.kilobytes / THIS_SITE.kilobytes;

    expect(times).toBeGreaterThan(50);
    expect(times).toBeLessThan(60);
  });

  it('justifient le poids de la police, « plus de la moitié du total »', () => {
    const { size } = statSync('src/site/assets/archivo.woff2');

    expect(Math.round(size / 1000)).toBe(FONT_KILOBYTES);
    expect(FONT_KILOBYTES).toBeGreaterThan(THIS_SITE.kilobytes / 2);
  });
});
