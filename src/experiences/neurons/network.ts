import { zip } from '../../shared/zip.ts';

/** Un neurone additionne ce qu'il reçoit, chaque entrée comptant selon son poids, puis ajoute son seuil. */
export interface Neuron {
  readonly weights: readonly number[];
  readonly bias: number;
}

export interface Network {
  readonly hidden: readonly Neuron[];
  readonly output: readonly Neuron[];
}

export interface Thought {
  /** Intensité de chaque neurone caché ; zéro s'il reste éteint. */
  readonly neurons: readonly number[];
  /** Probabilité donnée à chaque réponse. */
  readonly chances: readonly number[];
}

/** Fait passer un dessin dans le réseau. Seules les cases cochées comptent : les autres valent zéro. */
export function think({ hidden, output }: Network, checked: ReadonlySet<number>): Thought {
  const neurons = hidden.map(({ weights, bias }) =>
    Math.max(0, bias + sum(weights.filter((_, cell) => checked.has(cell)))),
  );
  const scores = output.map(
    ({ weights, bias }) => bias + sum(zip(weights, neurons).map(([weight, intensity]) => weight * intensity)),
  );
  return { neurons, chances: toChances(scores) };
}

/** Des scores quelconques deviennent des probabilités, dont la somme vaut 1 (« softmax »). */
function toChances(scores: readonly number[]): number[] {
  const best = Math.max(...scores);
  const powers = scores.map((score) => Math.exp(score - best));
  const total = sum(powers);
  return powers.map((power) => power / total);
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
