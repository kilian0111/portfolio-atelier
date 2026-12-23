/** Une foule qui grossit régulièrement, et de quoi dessiner un carré par requête. */
export interface LoadTest {
  readonly from: number;
  readonly to: number;
  readonly seconds: number;
}

export interface Squares {
  /** Un trait par file de carrés, à découper avec « DASHES ». */
  readonly d: string;
  readonly width: number;
  readonly height: number;
}

const SQUARE = 8;
const GAP = 2;
const CELL = SQUARE + GAP;
/** Des tirets aussi longs que le trait est épais : ce sont des carrés. */
export const DASHES = { width: SQUARE, pattern: `${SQUARE} ${GAP}` } as const;

/** Les requêtes parties pendant chaque seconde. L'arrondi se reporte de l'une à l'autre : le total reste exact. */
export function countArrivals({ from, to, seconds }: LoadTest): number[] {
  const sentBefore = (second: number) =>
    Math.round(from * second + ((to - from) * second ** 2) / (2 * seconds));
  return Array.from({ length: seconds }, (_, second) => sentBefore(second + 1) - sentBefore(second));
}

/** Une colonne par nombre, posée au sol. */
export function drawColumns(counts: readonly number[]): Squares {
  const height = Math.max(...counts) * CELL;
  return {
    d: counts.map((count, column) => `M${middle(column)} ${height}v-${lengthOf(count)}`).join(''),
    width: counts.length * CELL,
    height,
  };
}

/** Un seul nombre, en rangées de même longueur. */
export function drawRows(count: number, perRow: number): Squares {
  const rows = Math.ceil(count / perRow);
  const inRow = (row: number) => Math.min(perRow, count - row * perRow);
  return {
    d: Array.from({ length: rows }, (_, row) => `M0 ${middle(row)}h${lengthOf(inRow(row))}`).join(''),
    width: perRow * CELL,
    height: rows * CELL,
  };
}

const middle = (index: number) => index * CELL + SQUARE / 2;
const lengthOf = (squares: number) => squares * CELL - GAP;
