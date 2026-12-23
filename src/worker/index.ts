import { purgeExpiredMessages } from './application/purge-expired-messages.ts';
import { app } from './http/app.ts';
import { d1MessageRepository } from './infrastructure/d1-message-repository.ts';

export default {
  fetch: app.fetch,

  /** Déclenché chaque nuit (voir « triggers » dans wrangler.jsonc). */
  async scheduled(controller, env) {
    const deleted = await purgeExpiredMessages({
      messages: d1MessageRepository(env.DB),
      now: () => new Date(controller.scheduledTime),
    });
    console.log(JSON.stringify({ event: 'messages.purged', deleted }));
  },
} satisfies ExportedHandler<Env>;
