/**
 * Simulation d'un petit ordinateur quantique. Un état est une liste d'amplitudes, une par résultat possible ;
 * le carré d'une amplitude donne la probabilité d'obtenir ce résultat.
 */
export type Side = 'light' | 'dark';

/** Tire un nombre entre 0 inclus et 1 exclu. */
export type Random = () => number;

export const ANGLE = { min: 0, max: 180, default: 90 } as const;

const WHOLE_NUMBER = /^(?:0|[1-9]\d{0,2})$/;

/** L'angle envoyé par le formulaire. Une adresse modifiée à la main ramène à mi-chemin. */
export function readAngle(value: string | undefined): number {
  const angle = value && WHOLE_NUMBER.test(value) ? Number(value) : ANGLE.default;
  return angle <= ANGLE.max ? angle : ANGLE.default;
}

/** Mesure autant de qubits identiques, tous préparés avec le même angle. */
export function measureQubits(angle: number, count: number, random: Random): Side[] {
  const qubit = prepareQubit(angle);
  return Array.from({ length: count }, () => (measure(qubit, random) === 0 ? 'light' : 'dark'));
}

export function chanceOfDark(angle: number): number {
  return prepareQubit(angle)[1] ** 2;
}

/** Deux qubits intriqués : seuls « tous deux lumineux » et « tous deux obscurs » ont une amplitude. */
const ENTANGLED_PAIR = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];

export function measurePairs(count: number, random: Random): (readonly [Side, Side])[] {
  return Array.from({ length: count }, () => {
    const outcome = measure(ENTANGLED_PAIR, random);
    return [outcome < 2 ? 'light' : 'dark', outcome % 2 === 0 ? 'light' : 'dark'] as const;
  });
}

/** À 0° le qubit est au pôle lumineux, à 180° au pôle obscur, entre les deux il est un peu des deux. */
function prepareQubit(angle: number): readonly [light: number, dark: number] {
  const half = (angle * Math.PI) / 360;
  return [Math.cos(half), Math.sin(half)];
}

/** Mesurer, c'est tirer au sort : l'état ne laisse voir qu'un seul de ses résultats possibles. */
function measure(amplitudes: readonly number[], random: Random): number {
  let remaining = random();
  const outcome = amplitudes.slice(0, -1).findIndex((amplitude) => (remaining -= amplitude ** 2) < 0);
  // Le dernier résultat prend tout ce qui reste, arrondis compris.
  return outcome === -1 ? amplitudes.length - 1 : outcome;
}
