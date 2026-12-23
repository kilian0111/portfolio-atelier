/** De quoi dessiner une scène en perspective : des volumes, des lignes gravées, un voyant. */
import { box, drum, line, type Box, type Drum, type Point, type Volume } from './isometric.ts';

/** Un tracé, et ce qu'il représente : une face, une ligne gravée, un voyant. */
export interface Stroke {
  readonly kind: 'left' | 'right' | 'top' | 'trace' | 'dashed' | 'light';
  readonly d: string;
  /** Vrai pour la partie qui porte la couleur. */
  readonly main?: boolean;
}

/** Le cadre d'un dessin, dans les coordonnées de l'écran. */
export interface Frame {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export const block = (shape: Box, main?: boolean) => faces(box(shape), main);
export const stack = (shape: Drum, main?: boolean) => faces(drum(shape), main);
const drawn =
  (kind: Stroke['kind']) =>
  (...lines: readonly (readonly Point[])[]): Stroke => ({
    kind,
    d: lines.map((points) => line(...points)).join(''),
  });

export const trace = drawn('trace');
export const dashed = drawn('dashed');
export const range = (count: number) => Array.from({ length: count }, (_, index) => index);

function faces({ left, right, top }: Volume, main = false): Stroke[] {
  return [
    { kind: 'left', d: left, main },
    { kind: 'right', d: right, main },
    { kind: 'top', d: top, main },
  ];
}
