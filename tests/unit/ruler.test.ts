import { describe, expect, it } from 'vitest';
import { layOutRuler } from '../../src/site/lib/ruler.ts';

describe('la cote', () => {
  it('mesure toute la règle si rien n’est précisé', () => {
    expect(layOutRuler({ max: 100, step: 5 })).toEqual({
      end: '100%',
      middle: '50%',
      fits: true,
      segments: [{ x: '0%', width: '100%' }],
      length: 20,
      dashes: '0.04 0.96',
    });
  });

  it('mesure une partie de la règle, à l’échelle', () => {
    const { end, middle, segments } = layOutRuler({ max: 100, to: 39.3, step: 5 });

    expect([end, middle]).toEqual(['39.3%', '19.65%']);
    expect(segments).toEqual([{ x: '0%', width: '39.3%' }]);
  });

  it('écrit la valeur à côté quand la partie mesurée est trop courte', () => {
    expect(layOutRuler({ max: 15, to: 1, step: 1 }).fits).toBe(false);
    expect(layOutRuler({ max: 100, to: 35, step: 5 }).fits).toBe(true);
  });

  it('trace des graduations aussi fines quel que soit leur nombre', () => {
    const thickness = (step: number) => {
      const { length, dashes } = layOutRuler({ max: 120, step });
      return Number(dashes.split(' ')[0]) / length;
    };

    expect(thickness(1)).toBeCloseTo(thickness(10), 4);
  });

  it('met les étapes bout à bout', () => {
    expect(layOutRuler({ max: 200, segments: [50, 100, 50], step: 10 }).segments).toEqual([
      { x: '0%', width: '25%' },
      { x: '25%', width: '50%' },
      { x: '75%', width: '25%' },
    ]);
  });
});
