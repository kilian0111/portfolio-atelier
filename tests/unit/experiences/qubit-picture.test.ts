import { describe, expect, it } from 'vitest';
import {
  bladeColor,
  boardSize,
  drawMeasures,
  drawPairs,
  drawSaber,
  MEASURES,
  PAIRS,
  PLANET,
  WAITING_MEASURES,
  WAITING_PAIRS,
} from '../../../src/experiences/qubit/picture.ts';

describe('sabre qui montre l’état du qubit', () => {
  it('tourne autour du centre de la planète, du pôle lumineux au pôle obscur', () => {
    const { center, reach } = PLANET;

    for (const angle of [0, 60, 180]) {
      expect(drawSaber(angle)).toContain(`transform="rotate(${angle} ${center} ${center})"`);
    }
    // Avant de tourner, la lame monte tout droit vers le pôle lumineux.
    expect(drawSaber(0)).toMatch(new RegExp(`x1="${center}" [^>]* x2="${center}" y2="${center - reach}"`));
  });

  it('est bleu côté lumineux, violet à mi-chemin, rouge côté obscur', () => {
    expect(bladeColor(0)).toBe('#6e9cf5');
    expect(bladeColor(45)).toBe('#8f86fa');
    expect(bladeColor(90)).toBe('#b070ff');
    expect(bladeColor(135)).toBe('#d85fa6');
    expect(bladeColor(180)).toBe('#ff4d4d');
    expect(drawSaber(180)).toContain('color="#ff4d4d"');
  });
});

describe('résultats des mesures', () => {
  const marks = (picture: string, side: string) => {
    const path = new RegExp(`<path class="${side}" d="([^"]*)"`).exec(picture)?.[1] ?? 'absent';
    return [...path.matchAll(/M([\d.]+) ([\d.]+)/g)].map(([, x, y]) => `${x},${y}`);
  };

  it('place un point par mesure, rangé du bon côté', () => {
    const sides = Array.from({ length: 100 }, (_, index) => (index % 3 === 0 ? 'dark' : 'light'));
    const picture = drawMeasures(sides);

    expect(marks(picture, 'dark')).toHaveLength(34);
    expect(marks(picture, 'light')).toHaveLength(66);
    expect(new Set([...marks(picture, 'dark'), ...marks(picture, 'light')]).size).toBe(100);
  });

  it('aligne les deux qubits de chaque paire, l’un au-dessus de l’autre', () => {
    const picture = drawPairs([
      ['light', 'light'],
      ['dark', 'dark'],
    ]);
    const columns = (side: string) => marks(picture, side).map((mark) => mark.split(',')[0]);

    expect(columns('light')).toHaveLength(2);
    expect(new Set(columns('light')).size).toBe(1);
    expect(new Set(columns('dark')).size).toBe(1);
    expect(columns('dark')[0]).not.toBe(columns('light')[0]);
    expect(picture).toMatch(/<path class="link" d="M[^"]*M[^"]*"/);
  });

  it('montre, avant la mesure, des qubits qui n’ont encore choisi aucun côté', () => {
    for (const picture of [WAITING_MEASURES, WAITING_PAIRS]) {
      expect(marks(picture, 'light')).toEqual([]);
      expect(marks(picture, 'dark')).toEqual([]);
    }
    expect(marks(WAITING_MEASURES, 'waiting')).toHaveLength(100);
    expect(marks(WAITING_PAIRS, 'waiting')).toHaveLength(40);
  });

  it('tient dans le cadre annoncé', () => {
    for (const [picture, board] of [
      [WAITING_MEASURES, MEASURES],
      [WAITING_PAIRS, PAIRS],
    ] as const) {
      const { width, height } = boardSize(board);
      for (const mark of marks(picture, 'waiting')) {
        const [x = NaN, y = NaN] = mark.split(',').map(Number);
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x + 12).toBeLessThanOrEqual(width);
        expect(y - 6).toBeGreaterThanOrEqual(0);
        expect(y + 6).toBeLessThanOrEqual(height);
      }
    }
  });
});
