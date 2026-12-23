/** Dessine en SVG l'état d'un qubit et le résultat de ses mesures. */
import { zip } from '../../shared/zip.ts';
import type { Side } from './qubit.ts';

/** La planète sur laquelle se lit l'état : le pôle nord est lumineux, le pôle sud est obscur. */
export const PLANET = { center: 130, radius: 92, reach: 112 } as const;

/**
 * Le sabre du qubit part du centre de la planète et montre son état. Il est dessiné droit, puis tourné :
 * la page peut ainsi le faire suivre le curseur, sans script.
 */
export function drawSaber(angle: number): string {
  const { center, reach } = PLANET;
  const blade = `x1="${center}" y1="${center - 26}" x2="${center}" y2="${center - reach}"`;
  return (
    `<g class="saber" color="${bladeColor(angle)}" transform="rotate(${angle} ${center} ${center})">` +
    `<line class="halo" ${blade}/><line class="blade" ${blade}/><line class="core" ${blade}/>` +
    `<line class="hilt" x1="${center}" y1="${center + 14}" x2="${center}" y2="${center - 26}"/></g>`
  );
}

type Color = readonly [red: number, green: number, blue: number];
const LIGHT_BLADE: Color = [0x6e, 0x9c, 0xf5];
const VIOLET_BLADE: Color = [0xb0, 0x70, 0xff];
const DARK_BLADE: Color = [0xff, 0x4d, 0x4d];

export function bladeColor(angle: number): string {
  const progress = angle / 90;
  const [from, to, ratio] =
    progress < 1 ? [LIGHT_BLADE, VIOLET_BLADE, progress] : [VIOLET_BLADE, DARK_BLADE, progress - 1];
  const mix = zip(from, to).map(([start, end]) => Math.round(start + (end - start) * ratio));
  return `#${mix.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

const MARK = { pitch: 20, radius: 6 } as const;

/** Un qubit pas encore mesuré n'est d'aucun côté. */
interface Mark {
  readonly side: Side | 'waiting';
  readonly column: number;
  readonly row: number;
}

export const MEASURES = { columns: 20, rows: 5 } as const;

/** Un anneau par mesure lumineuse, un disque par mesure obscure : la couleur n'est pas seule à les distinguer. */
export function drawMeasures(sides: readonly Mark['side'][]): string {
  return drawMarks(
    sides.map((side, index) => ({
      side,
      column: index % MEASURES.columns,
      row: Math.floor(index / MEASURES.columns),
    })),
  );
}

/** Écart entre les deux rangées, une par qubit ; un trait relie les deux moitiés de chaque paire. */
const PAIR_ROW_GAP = 3;
export const PAIRS = { columns: 20, rows: PAIR_ROW_GAP + 1 } as const;

export function drawPairs(pairs: readonly (readonly [Mark['side'], Mark['side']])[]): string {
  const top = MARK.pitch / 2 + MARK.radius;
  const length = PAIR_ROW_GAP * MARK.pitch - 2 * MARK.radius;
  const links = pairs.map((_, column) => `M${(column + 0.5) * MARK.pitch} ${top}v${length}`);
  const marks = pairs.flatMap(([first, second], column) => [
    { side: first, column, row: 0 },
    { side: second, column, row: PAIR_ROW_GAP },
  ]);
  return `<path class="link" d="${links.join('')}"/>${drawMarks(marks)}`;
}

/** Ce que montre la page avant toute mesure. */
export const WAITING_MEASURES = drawMeasures(
  Array.from({ length: MEASURES.columns * MEASURES.rows }, () => 'waiting'),
);
export const WAITING_PAIRS = drawPairs(Array.from({ length: PAIRS.columns }, () => ['waiting', 'waiting']));

/** Largeur et hauteur d'un tableau de points. */
export function boardSize({ columns, rows }: { columns: number; rows: number }) {
  return { width: columns * MARK.pitch, height: rows * MARK.pitch };
}

function drawMarks(marks: readonly Mark[]): string {
  return (['waiting', 'light', 'dark'] as const)
    .map((wanted) => {
      const circles = marks
        .filter(({ side }) => side === wanted)
        .map(({ column, row }) => circle((column + 0.5) * MARK.pitch, (row + 0.5) * MARK.pitch));
      return `<path class="${wanted}" d="${circles.join('')}"/>`;
    })
    .join('');
}

function circle(x: number, y: number): string {
  const { radius } = MARK;
  return `M${x - radius} ${y}a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0 ${-2 * radius} 0z`;
}
