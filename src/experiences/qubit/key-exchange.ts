/** Méthode par laquelle un navigateur et un serveur se mettent d'accord sur une clé secrète. */
export interface KeyExchange {
  readonly group: string;
  /** Vrai si un ordinateur quantique, même puissant, ne saurait pas retrouver la clé. */
  readonly resists: boolean;
}

/** « ML-KEM » est la norme issue de Kyber : les deux noms circulent encore. */
const POST_QUANTUM = /MLKEM|Kyber/;

/** Lit l'information donnée par Cloudflare, absente sur certaines connexions. */
export function readKeyExchange(group: unknown): KeyExchange | undefined {
  if (typeof group !== 'string' || group === '' || group === 'UNK') return undefined;
  return { group, resists: POST_QUANTUM.test(group) };
}
