/** Une cote de dessin technique : la règle graduée, et la partie mesurée. */
export interface Measure {
  /** Bout de la règle. */
  readonly max: number;
  /** Fin de la partie mesurée ; par défaut, toute la règle. */
  readonly to?: number;
  /** La partie mesurée, découpée en étapes à l'échelle. */
  readonly segments?: readonly number[];
  /** Écart entre deux graduations. */
  readonly step: number;
}

export interface Ruler {
  readonly end: string;
  readonly middle: string;
  /** Vrai si la valeur tient au-dessus de la partie mesurée ; sinon, elle s'écrit à côté. */
  readonly fits: boolean;
  readonly segments: readonly { readonly x: string; readonly width: string }[];
  /** Nombre de graduations. */
  readonly length: number;
  /** Une graduation est un tiret : sa longueur, puis l'espace jusqu'à la suivante. */
  readonly dashes: string;
}

/** En dessous de cette part de la règle, la valeur dépasserait sur un téléphone. */
const ENOUGH_ROOM = 0.35;

/** Épaisseur d'une graduation, en part de la règle entière : un peu plus d'un pixel sur un grand écran. */
const THICKNESS = 0.002;

export function layOutRuler({ max, step, to = max, segments = [to] }: Measure): Ruler {
  const percent = (value: number) => `${Number(((value / max) * 100).toFixed(2))}%`;
  const length = max / step;
  const dash = Number((length * THICKNESS).toFixed(3));
  let start = 0;
  return {
    end: percent(to),
    middle: percent(to / 2),
    fits: to / max >= ENOUGH_ROOM,
    segments: segments.map((length) => {
      const x = percent(start);
      start += length;
      return { x, width: percent(length) };
    }),
    length,
    dashes: `${dash} ${1 - dash}`,
  };
}
