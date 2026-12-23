import { describe, expect, it } from 'vitest';
import { centered, GRID, readDrawing, sketch } from '../../../src/experiences/neurons/drawing.ts';

const params = (query: string) => new URLSearchParams(query).getAll('p');

describe('lecture du dessin envoyé par le visiteur', () => {
  it('garde les cases cochées', () => {
    expect(readDrawing(params('p=0&p=9&p=63'))).toEqual(new Set([0, 9, 63]));
  });

  it.each(['p=64', 'p=-1', 'p=1.5', 'p=abc', 'p=', 'p=1e1', 'p=0x10', 'p=%201', 'p=007'])(
    'ignore une case qui n’existe pas : %s',
    (query) => {
      expect(readDrawing(params(query))).toEqual(new Set());
    },
  );

  it('ne compte qu’une fois une case envoyée deux fois', () => {
    expect(readDrawing(params('p=5&p=5'))).toEqual(new Set([5]));
  });
});

describe('dessin écrit en toutes lettres', () => {
  it('numérote les cases ligne par ligne', () => {
    expect(sketch('#.# .#. ..#')).toEqual(new Set([0, 2, 9, 18]));
  });

  it('peut se poser ailleurs dans la grille', () => {
    expect(sketch('##', { left: 6, top: 7 })).toEqual(new Set([62, 63]));
  });
});

describe('recentrage du dessin', () => {
  it('ne dépend plus de l’endroit où le visiteur a dessiné', () => {
    const drawing = '### #.# ### #.# ###';
    const places = [0, 5].flatMap((left) => [0, 3].map((top) => centered(sketch(drawing, { left, top }))));

    for (const place of places) expect(place).toEqual(places[0]);
    expect(places[0]).toEqual(sketch(drawing, { left: 2, top: 1 }));
  });

  it('laisse en place un dessin qui remplit la grille', () => {
    const corners = new Set([0, GRID - 1, GRID * (GRID - 1), GRID * GRID - 1]);
    expect(centered(corners)).toEqual(corners);
  });

  it('accepte un dessin vide', () => {
    expect(centered(new Set())).toEqual(new Set());
  });
});
