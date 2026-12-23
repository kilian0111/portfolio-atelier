/**
 * Perspective isométrique, celle des vues éclatées : trois axes de même échelle, sans point de fuite.
 * « x » part vers la droite, « y » vers la gauche, « z » vers le haut.
 */
export type Point = readonly [x: number, y: number, z?: number];

const COS_30 = Math.sqrt(3) / 2;
const SIN_30 = 1 / 2;

export function project([x, y, z = 0]: Point): readonly [number, number] {
  return [round((x - y) * COS_30), round((x + y) * SIN_30 - z)];
}

/** Un tracé SVG qui relie ces points. */
export function line(...points: readonly Point[]): string {
  return `M${points.map((point) => project(point).join(' ')).join('L')}`;
}

export const outline = (...points: readonly Point[]) => `${line(...points)}z`;

/** Les trois faces qu'on voit d'un volume. */
export interface Volume {
  readonly left: string;
  readonly right: string;
  readonly top: string;
}

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly z?: number;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
}

export function box({ x, y, z = 0, width, depth, height }: Box): Volume {
  const [right, front, up] = [x + width, y + depth, z + height];
  return {
    left: outline([x, front, z], [right, front, z], [right, front, up], [x, front, up]),
    right: outline([right, front, z], [right, y, z], [right, y, up], [right, front, up]),
    top: outline([x, y, up], [right, y, up], [right, front, up], [x, front, up]),
  };
}

export interface Drum {
  /** Centre de la base. */
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly height: number;
}

/** Vu ainsi, un cercle posé à plat devient une ellipse. */
export function drum({ x, y, radius, height }: Drum): Volume {
  const [centerX, base] = project([x, y]);
  const [rx, ry] = [round(radius * Math.sqrt(3 / 2)), round(radius * Math.SQRT1_2)];
  const [start, end, up] = [round(centerX - rx), round(centerX + rx), round(base - height)];
  const arc = `A${rx} ${ry} 0 0 0`;
  return {
    left: `M${start} ${up}V${base}${arc} ${centerX} ${round(base + ry)}V${round(up + ry)}z`,
    right: `M${end} ${up}V${base}A${rx} ${ry} 0 0 1 ${centerX} ${round(base + ry)}V${round(up + ry)}z`,
    top: `M${start} ${up}${arc} ${end} ${up}${arc} ${start} ${up}z`,
  };
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}
