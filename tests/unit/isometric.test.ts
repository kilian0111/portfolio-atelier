import { describe, expect, it } from 'vitest';
import { box, drum, line, outline, project } from '../../src/site/lib/isometric.ts';

const pointsOf = (path: string) =>
  [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);

describe('project', () => {
  it('envoie x vers la droite, y vers la gauche et z vers le haut', () => {
    expect(project([0, 0])).toEqual([0, 0]);
    expect(project([100, 0])).toEqual([86.6, 50]);
    expect(project([0, 100])).toEqual([-86.6, 50]);
    expect(project([0, 0, 100])).toEqual([0, -100]);
  });

  it('garde la même échelle sur les trois axes', () => {
    const lengths = [
      [100, 0, 0],
      [0, 100, 0],
      [0, 0, 100],
    ].map(([x = 0, y = 0, z = 0]) => Math.hypot(...project([x, y, z])));

    for (const length of lengths) expect(length).toBeCloseTo(100, 0);
  });
});

describe('line et outline', () => {
  it('relient les points, et referment le contour', () => {
    expect(line([0, 0], [100, 0], [100, 0, 10])).toBe('M0 0L86.6 50L86.6 40');
    expect(outline([0, 0], [100, 0])).toBe('M0 0L86.6 50z');
  });
});

describe('box', () => {
  const { left, right, top } = box({ x: 10, y: 20, z: 5, width: 40, depth: 60, height: 30 });

  it('dessine le dessus à la bonne hauteur', () => {
    expect(pointsOf(top)).toEqual([
      project([10, 20, 35]),
      project([50, 20, 35]),
      project([50, 80, 35]),
      project([10, 80, 35]),
    ]);
  });

  it('partage une arête entre les deux faces visibles', () => {
    const shared = [project([50, 80, 5]), project([50, 80, 35])];

    for (const face of [left, right]) expect(pointsOf(face)).toEqual(expect.arrayContaining(shared));
  });

  it('se pose au sol si rien n’est précisé', () => {
    expect(box({ x: 0, y: 0, width: 1, depth: 1, height: 1 })).toEqual(
      box({ x: 0, y: 0, z: 0, width: 1, depth: 1, height: 1 }),
    );
  });
});

describe('drum', () => {
  it('couche le cercle en une ellipse qui touche les bords du carré où il tient', () => {
    const { top } = drum({ x: 50, y: 50, radius: 50, height: 0 });
    const [, rx = 0, ry = 0] = (/A([\d.]+) ([\d.]+)/.exec(top) ?? []).map(Number);

    expect(rx / ry).toBeCloseTo(Math.sqrt(3), 1);
    // Au milieu d'une arête, l'ellipse passe par le point de contact.
    const [x, y] = project([100, 50]);
    const [centerX, centerY] = project([50, 50]);
    expect(((x - centerX) / rx) ** 2 + ((y - centerY) / ry) ** 2).toBeCloseTo(1, 1);
  });

  it('monte le dessus de la hauteur demandée et rejoint la base sur les côtés', () => {
    const { left, right, top } = drum({ x: 0, y: 0, radius: 20, height: 12 });

    expect(top.startsWith('M-24.5 -12')).toBe(true);
    expect(left).toBe('M-24.5 -12V0A24.5 14.1 0 0 0 0 14.1V2.1z');
    expect(right).toBe('M24.5 -12V0A24.5 14.1 0 0 1 0 14.1V2.1z');
  });
});
