/** Dessine en SVG le réseau au travail : ce qu'il voit, les neurones qui s'allument, ses dix réponses. */
import { round } from '../../shared/svg.ts';
import { zip } from '../../shared/zip.ts';
import { DIGIT_NETWORK, type DigitThought } from './digits.ts';
import { GRID, type Drawing } from './drawing.ts';

export const NETWORK_PICTURE = { width: 560, height: 400 } as const;

const CELL = { size: 17, pitch: 19, left: 4 } as const;
const GRID_TOP = (NETWORK_PICTURE.height - GRID * CELL.pitch) / 2;
const NEURONS = { x: 292, top: 12, pitch: 16.35, radius: 5.5 } as const;
const ANSWERS = { x: 430, top: 24, pitch: 39, barLeft: 456, barWidth: 100 } as const;

const ALL_CELLS = Array.from({ length: GRID * GRID }, (_, cell) => cell);

/** Au-delà, les liens ne formeraient plus qu'une tache. */
const SIGNALS_PER_NEURON = 4;

type Point = readonly [x: number, y: number];

const cellAt = (cell: number): Point => [
  CELL.left + (cell % GRID) * CELL.pitch,
  GRID_TOP + Math.floor(cell / GRID) * CELL.pitch,
];
const neuronAt = (neuron: number): Point => [NEURONS.x, round(NEURONS.top + neuron * NEURONS.pitch)];
const answerAt = (digit: number): Point => [ANSWERS.x, ANSWERS.top + digit * ANSWERS.pitch];

export function drawNetwork({ seen, neurons, guesses }: DigitThought): string {
  const best = guesses[0].digit;
  const strongest = Math.max(...neurons);
  const answers = [...guesses].sort((a, b) => a.digit - b.digit);
  return [
    `<path class="signals" d="${signals(neurons, seen)}"/>`,
    `<path class="votes" d="${votes(neurons, best)}"/>`,
    ...ALL_CELLS.map((cell) => drawCell(cell, seen.has(cell))),
    ...neurons.map((intensity, neuron) => drawNeuron(neuron, intensity, strongest)),
    ...answers.map(({ digit, chance }) => drawAnswer(digit, chance, digit === best)),
  ].join('');
}

/** Le réseau au repos : ses liens les plus forts, aucun neurone allumé, aucune réponse. */
export const RESTING_NETWORK = [
  `<path class="signals" d="${favorites()}"/>`,
  `<path class="signals" d="${signals(
    DIGIT_NETWORK.hidden.map(() => 1),
    new Set(ALL_CELLS),
  )}"/>`,
  ...ALL_CELLS.map((cell) => drawCell(cell, false)),
  ...DIGIT_NETWORK.hidden.map((_, neuron) => drawNeuron(neuron, 0, 1)),
  ...DIGIT_NETWORK.output.map((_, digit) => drawDigit(digit, false)),
].join('');

/** Relie chaque neurone allumé aux cases cochées qui comptent le plus pour lui. */
function signals(neurons: readonly number[], seen: Drawing): string {
  return zip(neurons, DIGIT_NETWORK.hidden)
    .flatMap(([intensity, { weights }], neuron) => {
      if (intensity === 0) return [];
      const checked = [...weights.entries()].filter(([cell]) => seen.has(cell));
      const main = checked.sort(([, a], [, b]) => b - a).slice(0, SIGNALS_PER_NEURON);
      return main.map(([cell]) => {
        const [x, y] = cellAt(cell);
        return link([x + CELL.size, y + CELL.size / 2], neuronAt(neuron));
      });
    })
    .join('');
}

/** Relie à la réponse choisie les neurones allumés qui ont voté pour elle. */
function votes(neurons: readonly number[], best: number): string {
  return DIGIT_NETWORK.output
    .filter((_, digit) => digit === best)
    .flatMap(({ weights }) => zip(neurons, weights))
    .map(([intensity, weight], neuron) => (intensity * weight > 0 ? vote(neuron, best) : ''))
    .join('');
}

/** Relie chaque neurone à la réponse pour laquelle il pèse le plus. */
function favorites(): string {
  return DIGIT_NETWORK.hidden
    .map((_, neuron) => {
      const weights = DIGIT_NETWORK.output.map((answer) => Number(answer.weights[neuron]));
      return vote(neuron, weights.indexOf(Math.max(...weights)));
    })
    .join('');
}

function vote(neuron: number, digit: number): string {
  const [x, y] = answerAt(digit);
  return link(neuronAt(neuron), [x - 12, y]);
}

function link([fromX, fromY]: Point, [toX, toY]: Point): string {
  return `M${round(fromX)} ${round(fromY)}L${round(toX)} ${round(toY)}`;
}

function drawCell(cell: number, checked: boolean): string {
  const [x, y] = cellAt(cell);
  return `<rect class="cell${checked ? ' on' : ''}" x="${x}" y="${y}" width="${CELL.size}" height="${CELL.size}"/>`;
}

function drawNeuron(neuron: number, intensity: number, strongest: number): string {
  const [x, y] = neuronAt(neuron);
  if (intensity === 0) return `<circle class="neuron" cx="${x}" cy="${y}" r="${NEURONS.radius}"/>`;
  const glow = round(0.35 + 0.65 * (intensity / strongest));
  return `<circle class="neuron lit" cx="${x}" cy="${y}" r="${NEURONS.radius}" fill-opacity="${glow}"/>`;
}

function drawAnswer(digit: number, chance: number, isBest: boolean): string {
  const [, y] = answerAt(digit);
  const width = round(Math.max(1, chance * ANSWERS.barWidth));
  const bar = `<rect class="chance" x="${ANSWERS.barLeft}" y="${y - 6}" height="12" width="${width}"/>`;
  return drawDigit(digit, isBest) + bar;
}

function drawDigit(digit: number, isBest: boolean): string {
  const [x, y] = answerAt(digit);
  return `<text class="answer${isBest ? ' best' : ''}" x="${x}" y="${y + 7}">${digit}</text>`;
}
