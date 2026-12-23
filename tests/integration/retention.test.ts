import { createScheduledController } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import worker from '../../src/worker/index.ts';
import { clearMessages, storedMessages } from './support.ts';

const insert = (id: string, receivedAt: string) =>
  env.DB.prepare(
    'INSERT INTO contact_messages (id, name, email, body, received_at) VALUES (?1, ?2, ?3, ?4, ?5)',
  )
    .bind(id, 'Ada', 'ada@example.org', 'Un message assez long pour être conservé.', receivedAt)
    .run();

describe('purge planifiée', () => {
  beforeEach(clearMessages);

  it('supprime les messages de plus de douze mois, garde les autres et note le nombre supprimé', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    await insert('ancien-1', '2024-01-01T00:00:00.000Z');
    await insert('ancien-2', '2025-12-22T03:16:59.999Z');
    await insert('recent', '2025-12-22T03:17:00.000Z');

    const controller = createScheduledController({ scheduledTime: new Date('2026-12-22T03:17:00.000Z') });
    await worker.scheduled(controller, env);

    expect((await storedMessages()).map((row) => row['id'])).toEqual(['recent']);
    expect(log).toHaveBeenCalledWith(JSON.stringify({ event: 'messages.purged', deleted: 2 }));
  });
});

describe('table contact_messages', () => {
  beforeEach(clearMessages);

  it.each([
    ['un nom trop long', ['a'.repeat(81), 'ada@example.org', 'a'.repeat(20), '2026-12-22T03:17:00.000Z']],
    ['un message trop long', ['Ada', 'ada@example.org', 'a'.repeat(3001), '2026-12-22T03:17:00.000Z']],
    ['une date illisible par la purge', ['Ada', 'ada@example.org', 'a'.repeat(20), '22/12/2026']],
    ['une date qui n’existe pas', ['Ada', 'ada@example.org', 'a'.repeat(20), '2026-02-30T03:17:00.000Z']],
    ['une date sans fuseau', ['Ada', 'ada@example.org', 'a'.repeat(20), '2026-12-22 03:17:00']],
  ])('refuse %s, même si l’API laissait passer', async (_case, values) => {
    const statement = env.DB.prepare(
      'INSERT INTO contact_messages (id, name, email, body, received_at) VALUES (?1, ?2, ?3, ?4, ?5)',
    );
    await expect(statement.bind('id', ...values).run()).rejects.toThrow(/CHECK constraint failed/);
  });

  it('retrouve les messages expirés par l’index, sans lire toute la table', async () => {
    const { results } = await env.DB.prepare(
      'EXPLAIN QUERY PLAN DELETE FROM contact_messages WHERE received_at < ?1',
    )
      .bind('2026-01-01T00:00:00.000Z')
      .all<{ detail: string }>();
    expect(results.map(({ detail }) => detail).join()).toContain('USING INDEX contact_messages_received_at');
  });
});
