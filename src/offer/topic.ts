import type { PlaceId } from './places.ts';

/** Ce que l'analyse d'une offre sait reconnaître : des outils, des méthodes, et des questions sur le poste. */
export interface Topic {
  readonly id: string;
  readonly name: string;
  /** Ce que j'en ai fait, ou ce que je réponds. */
  readonly text: string;
  /** Façons de l'écrire. Ni les majuscules, ni les accents, ni la ponctuation ne comptent. */
  readonly words: readonly string[];
  /** Mots reconnus à la lettre près, parce qu'en minuscules ils veulent aussi dire autre chose. */
  readonly exact?: readonly string[];
}

/** Du mieux connu au jamais vu. */
export const LEVELS = ['work', 'project', 'tried', 'absent'] as const;
export type Level = (typeof LEVELS)[number];

export interface Skill extends Topic {
  readonly level: Level;
  /** Où je l'ai appris, puis pratiqué, et à quel niveau à chaque étape. */
  readonly path?: Readonly<Partial<Record<PlaceId, Level>>>;
  /** Page de ce site qui le montre. */
  readonly page?: string;
}
