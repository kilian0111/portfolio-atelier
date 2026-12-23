import type { ContactMessage } from '../domain/contact-message.ts';
import type { InboxLimit } from '../domain/inbox-limit.ts';

export interface MessageRepository {
  /** Enregistre le message et rend vrai, ou ne fait rien et rend faux si la limite est atteinte. */
  save(message: ContactMessage, limit: InboxLimit): Promise<boolean>;
  /** Supprime les messages reçus avant cette date et rend leur nombre. */
  deleteReceivedBefore(threshold: Date): Promise<number>;
}

export interface Notifier {
  /** Prévient qu'un message est arrivé. Un échec ne doit jamais remonter au visiteur. */
  messageReceived(): void;
}
