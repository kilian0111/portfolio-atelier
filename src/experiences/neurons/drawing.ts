/** Le visiteur dessine en cochant des cases, numérotées ligne par ligne à partir de zéro. */
export const GRID = 8;

export type Drawing = ReadonlySet<number>;

/** Un dessin écrit en toutes lettres, rangée par rangée : « # » pour une case cochée, « . » pour une case vide. */
export function sketch(rows: string, { left = 0, top = 0 } = {}): Drawing {
  const cells = rows
    .split(' ')
    .flatMap((row, y) => Array.from(row, (cell, x) => (cell === '#' ? (y + top) * GRID + x + left : -1)));
  return new Set(cells.filter((cell) => cell >= 0));
}

const CELL_NUMBER = /^(?:0|[1-9]\d?)$/;

/** Les cases cochées, telles qu'un formulaire les envoie. Le reste vient d'une adresse modifiée à la main. */
export function readDrawing(values: readonly string[]): Drawing {
  const cells = values.filter((value) => CELL_NUMBER.test(value)).map(Number);
  return new Set(cells.filter((cell) => cell < GRID * GRID));
}

/** Ramène le dessin au milieu de la grille : un chiffre reste le même où qu'on le dessine. */
export function centered(drawing: Drawing): Drawing {
  const cells = [...drawing].map((cell) => ({ x: cell % GRID, y: Math.floor(cell / GRID) }));
  const right = shiftToCenter(cells.map(({ x }) => x));
  const down = shiftToCenter(cells.map(({ y }) => y));
  return new Set(cells.map(({ x, y }) => (y + down) * GRID + x + right));
}

function shiftToCenter(positions: readonly number[]): number {
  return Math.floor((GRID - 1 - Math.min(...positions) - Math.max(...positions)) / 2);
}
