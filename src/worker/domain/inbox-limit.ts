export interface InboxLimit {
  /** Nombre de messages à ne pas dépasser… */
  readonly max: number;
  /** …parmi ceux reçus après cette date. */
  readonly since: Date;
}

const MESSAGES_PER_HOUR = 50;
const HOUR_MS = 60 * 60 * 1000;

/**
 * Borne exacte, tous visiteurs confondus : un script lancé en boucle ne peut pas remplir la base.
 * La limite par adresse IP n'y suffit pas : chaque machine de Cloudflare la compte de son côté.
 */
export function inboxLimit(now: Date): InboxLimit {
  return { max: MESSAGES_PER_HOUR, since: new Date(now.getTime() - HOUR_MS) };
}
