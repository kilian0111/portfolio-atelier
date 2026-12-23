import { retentionThreshold } from '../domain/retention.ts';
import type { MessageRepository } from './ports.ts';

interface Dependencies {
  readonly messages: MessageRepository;
  readonly now: () => Date;
}

/** Applique la durée de conservation annoncée aux visiteurs. Rend le nombre de messages supprimés. */
export function purgeExpiredMessages({ messages, now }: Dependencies): Promise<number> {
  return messages.deleteReceivedBefore(retentionThreshold(now()));
}
