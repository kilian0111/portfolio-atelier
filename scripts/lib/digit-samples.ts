/**
 * Fabrique des chiffres dessinés dans une grille, pour entraîner le réseau de neurones.
 * Tout est inventé par ce programme : aucune écriture réelle, donc aucune donnée personnelle.
 */
import { centered, GRID, type Drawing } from '../../src/experiences/neurons/drawing.ts';
import { zip } from '../../src/shared/zip.ts';

type Point = readonly [x: number, y: number];
type Stroke = readonly Point[];

export interface Sample {
  readonly digit: number;
  readonly drawing: Drawing;
}

/** Un arc d'ellipse, en degrés, dans le sens des aiguilles d'une montre à partir de la droite. */
function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number): Stroke {
  const steps = 14;
  return Array.from({ length: steps + 1 }, (_, step) => {
    const angle = ((from + ((to - from) * step) / steps) * Math.PI) / 180;
    return [cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)] as const;
  });
}

const line = (...coordinates: Point[]): Stroke => coordinates;

/** Plusieurs façons d'écrire chaque chiffre, dans un carré de côté 1, l'origine en haut à gauche. */
const WAYS_TO_WRITE: readonly (readonly (readonly Stroke[])[])[] = [
  [[arc(0.5, 0.5, 0.5, 0.5, 0, 360)], [line([0, 0], [1, 0], [1, 1], [0, 1], [0, 0])]],
  [
    [line([0.5, 0], [0.5, 1])],
    [line([0, 0.3], [1, 0], [1, 1])],
    [line([0, 0.15], [1, 0], [1, 1])],
    [line([0, 0.45], [1, 0], [1, 1])],
    [line([0.1, 0.25], [0.5, 0], [0.5, 1]), line([0, 1], [1, 1])],
  ],
  [
    [arc(0.5, 0.28, 0.5, 0.28, 190, 380), line([0.97, 0.38], [0, 1], [1, 1])],
    [line([0, 0], [1, 0], [1, 0.5], [0, 0.5], [0, 1], [1, 1])],
    [line([0, 0], [0.8, 0], [1, 0.25], [0, 1], [1, 1])],
  ],
  [
    [arc(0.45, 0.25, 0.5, 0.25, 200, 450), arc(0.45, 0.75, 0.55, 0.25, -90, 160)],
    [line([0, 0], [1, 0], [1, 1], [0, 1]), line([0.2, 0.5], [1, 0.5])],
    [line([0, 0], [1, 0], [0.45, 0.42]), arc(0.45, 0.72, 0.55, 0.28, -90, 150)],
  ],
  [
    [line([0, 0], [0, 0.55], [1, 0.55]), line([1, 0], [1, 1])],
    [line([0, 0], [0, 0.6], [1, 0.6]), line([0.7, 0.2], [0.7, 1])],
    [line([0.75, 1], [0.75, 0], [0, 0.62], [1, 0.62])],
    [line([0.45, 0], [0, 0.6], [1, 0.6]), line([0.7, 0.35], [0.7, 1])],
  ],
  [
    [line([1, 0], [0, 0], [0, 0.5], [1, 0.5], [1, 1], [0, 1])],
    [line([1, 0], [0, 0], [0, 0.45]), arc(0.45, 0.7, 0.55, 0.3, -145, 150)],
    [line([1, 0], [0, 0], [0, 0.42], [0.7, 0.42], [1, 0.6], [1, 0.85], [0.7, 1], [0, 1])],
  ],
  [
    [line([0.8, 0], [0.2, 0.25], [0, 0.6]), arc(0.5, 0.72, 0.5, 0.28, 0, 360)],
    [line([1, 0], [0, 0], [0, 1], [1, 1], [1, 0.5], [0, 0.5])],
    [line([0, 0], [0, 1], [1, 1], [1, 0.5], [0, 0.5])],
    [line([0.9, 0.05], [0.4, 0], [0, 0.35], [0, 0.8]), arc(0.5, 0.74, 0.5, 0.26, 0, 360)],
  ],
  [
    [line([0, 0], [1, 0], [0.35, 1])],
    [line([0, 0], [1, 0], [1, 1])],
    [line([0, 0], [1, 0], [0.5, 0.5], [0.5, 1])],
    [line([0, 0], [1, 0], [0.6, 1]), line([0.25, 0.5], [1, 0.5])],
    [line([0, 0.25], [0, 0], [1, 0], [1, 1])],
  ],
  [
    [arc(0.5, 0.25, 0.45, 0.25, 0, 360), arc(0.5, 0.75, 0.5, 0.25, 0, 360)],
    [line([0, 0], [1, 0], [1, 1], [0, 1], [0, 0]), line([0, 0.5], [1, 0.5])],
  ],
  [
    [arc(0.5, 0.28, 0.5, 0.28, 0, 360), line([1, 0.28], [1, 0.65], [0.3, 1])],
    [line([1, 0.5], [0, 0.5], [0, 0], [1, 0], [1, 1], [0, 1])],
    [line([1, 0.5], [0, 0.5], [0, 0], [1, 0], [1, 1])],
    [arc(0.5, 0.28, 0.5, 0.28, 0, 360), line([1, 0.28], [1, 0.8], [0.7, 1], [0.1, 1])],
  ],
];

export function randomSample(random: () => number): Sample {
  const [digit, ways] = pick([...WAYS_TO_WRITE.entries()], random);
  const strokes = pick(ways, random);
  const height = 5 + Math.floor(random() * 4);
  const narrowest = digit === 1 ? 2 : 3;
  const width = Math.min(height - 1, narrowest + Math.floor(random() * 4));
  return { digit, drawing: centered(smudge(draw(shake(strokes, random), width, height), random)) };
}

/** Une main qui tremble : le chiffre penche un peu, et chaque point s'écarte de sa place. */
function shake(strokes: readonly Stroke[], random: () => number): Stroke[] {
  const slant = between(-0.22, 0.22, random);
  const clamp = (value: number) => Math.min(1, Math.max(0, value));
  return strokes.map((stroke) =>
    stroke.map(([x, y]) => [
      clamp(x + slant * (0.5 - y) + between(-0.09, 0.09, random)),
      clamp(y + between(-0.07, 0.07, random)),
    ]),
  );
}

/** Coche les cases traversées par les traits, dans un cadre de la taille voulue. */
function draw(strokes: readonly Stroke[], width: number, height: number): Set<number> {
  const steps = 24;
  const cells = strokes.flatMap((stroke) =>
    zip(stroke.slice(1), stroke).flatMap(([[toX, toY], [fromX, fromY]]) =>
      Array.from({ length: steps + 1 }, (_, step) => {
        const x = fromX + ((toX - fromX) * step) / steps;
        const y = fromY + ((toY - fromY) * step) / steps;
        return Math.round(y * (height - 1)) * GRID + Math.round(x * (width - 1));
      }),
    ),
  );
  return new Set(cells);
}

/** Une fois sur trois, une case en trop ou en moins. */
function smudge(drawing: ReadonlySet<number>, random: () => number): Set<number> {
  const cells = [...drawing];
  const accident = random();
  if (accident < 0.17) cells.splice(Math.floor(random() * cells.length), 1);
  else if (accident < 0.34) cells.push(Math.floor(random() * GRID * GRID));
  return new Set(cells);
}

function between(min: number, max: number, random: () => number): number {
  return min + (max - min) * random();
}

function pick<T>(list: readonly T[], random: () => number): T {
  return list[Math.floor(random() * list.length)] as T;
}
