import { describe, expect, it } from 'vitest';
import { CASE_STUDIES } from '../../src/site/lib/case-studies.ts';
import {
  drawPart,
  FRAME,
  PART_NAMES,
  PARTS,
  TELEVISION,
  TELEVISION_FRAME,
} from '../../src/site/lib/machine.ts';
import type { Stroke } from '../../src/site/lib/strokes.ts';

/** Tous les points d'un tracé, arcs compris : leurs extrémités suffisent à en connaître l'étendue. */
function extent(strokes: readonly Stroke[]) {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const { d } of strokes) {
    for (const [, command, values = ''] of d.matchAll(/([MLVA])([^MLVAz]*)/g)) {
      const numbers = values.trim().split(/[ ,]+/).map(Number);
      if (command === 'V') ys.push(numbers[0] ?? NaN);
      else {
        xs.push(numbers.at(-2) ?? NaN);
        ys.push(numbers.at(-1) ?? NaN);
      }
    }
  }
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

describe('la machine', () => {
  it('nomme ses cinq pièces, de l’interface au réseau', () => {
    expect(PARTS).toHaveLength(5);
    expect(PARTS[0]).toBe('interface');
    expect(PARTS.at(-1)).toBe('reseau');
    expect(Object.keys(PART_NAMES)).toEqual([...PARTS]);
  });

  it.each([
    ...PARTS.map((part) => ({ name: PART_NAMES[part], strokes: drawPart(part), frame: FRAME })),
    { name: 'La télévision', strokes: TELEVISION, frame: TELEVISION_FRAME },
  ])('dessine « $name » sans rien laisser dépasser de son cadre', ({ strokes, frame }) => {
    const { left, right, top, bottom } = extent(strokes);

    expect(left).toBeGreaterThan(frame.x);
    expect(right).toBeLessThan(frame.x + frame.width);
    expect(top).toBeGreaterThan(frame.y);
    expect(bottom).toBeLessThan(frame.y + frame.height);
  });

  it('pose les cinq pièces sur le même plateau, chacune avec un seul volume en couleur', () => {
    const plates = PARTS.map((part) => JSON.stringify(drawPart(part).slice(0, 4)));

    expect(new Set(plates).size).toBe(1);
    for (const part of PARTS) {
      expect(
        drawPart(part)
          .filter(({ main }) => main)
          .map(({ kind }) => kind),
      ).toEqual(['left', 'right', 'top']);
    }
  });

  it('allume les pièces dont parle chaque étude de cas', () => {
    for (const [id, { parts }] of Object.entries(CASE_STUDIES)) {
      expect(new Set(parts).size, id).toBe(parts.length);
      for (const part of parts) expect(PARTS, id).toContain(part);
    }
    expect(CASE_STUDIES['infrastructure-lycee'].parts).toEqual(['reseau']);
  });
});
