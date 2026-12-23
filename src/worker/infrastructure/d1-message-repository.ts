import type { MessageRepository } from '../application/ports.ts';

export function d1MessageRepository(database: D1Database): MessageRepository {
  return {
    async save({ id, name, email, message, receivedAt }, { max, since }) {
      // Compter et enregistrer d'un seul trait : des envois simultanés ne peuvent pas dépasser la limite.
      const { meta } = await database
        .prepare(
          `INSERT INTO contact_messages (id, name, email, body, received_at)
           SELECT ?1, ?2, ?3, ?4, ?5
           WHERE (SELECT count(*) FROM contact_messages WHERE received_at > ?6) < ?7`,
        )
        .bind(id, name, email, message, receivedAt.toISOString(), since.toISOString(), max)
        .run();
      return meta.changes === 1;
    },

    async deleteReceivedBefore(threshold) {
      const { meta } = await database
        .prepare('DELETE FROM contact_messages WHERE received_at < ?1')
        .bind(threshold.toISOString())
        .run();
      return meta.changes;
    },
  };
}
