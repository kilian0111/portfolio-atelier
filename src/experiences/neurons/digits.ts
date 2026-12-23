import { centered, type Drawing } from './drawing.ts';
import trained from './network.json' with { type: 'json' };
import { think, type Network } from './network.ts';

/** Le réseau entraîné par scripts/train-digit-network.ts, et le nombre d'exemples qu'il a vus. */
export const DIGIT_NETWORK: Network & { readonly examples: number } = trained;

export interface Guess {
  readonly digit: number;
  readonly chance: number;
}

export interface DigitThought {
  /** Le dessin recentré : c'est lui que le réseau regarde. */
  readonly seen: Drawing;
  readonly neurons: readonly number[];
  /** Les dix réponses, de la plus à la moins probable. */
  readonly guesses: readonly [Guess, Guess, ...Guess[]];
}

export function guessDigit(drawing: Drawing): DigitThought {
  const seen = centered(drawing);
  const { neurons, chances } = think(DIGIT_NETWORK, seen);
  const guesses = chances.map((chance, digit) => ({ digit, chance })).sort((a, b) => b.chance - a.chance) as [
    Guess,
    Guess,
    ...Guess[],
  ];
  return { seen, neurons, guesses };
}
