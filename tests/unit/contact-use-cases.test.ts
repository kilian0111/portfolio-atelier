import { beforeEach, describe, expect, it } from 'vitest';
import { purgeExpiredMessages } from '../../src/worker/application/purge-expired-messages.ts';
import { submitContactMessage } from '../../src/worker/application/submit-contact-message.ts';
import type { MessageRepository, Notifier } from '../../src/worker/application/ports.ts';
import type { ContactMessage } from '../../src/worker/domain/contact-message.ts';
import { inboxLimit, type InboxLimit } from '../../src/worker/domain/inbox-limit.ts';

const NOW = new Date('2026-12-22T09:30:00.000Z');
const submission = {
  name: 'Ada Lovelace',
  email: 'ada@example.org',
  message: 'Bonjour, votre plateforme de travaux pratiques m’intéresse.',
  trap: '',
};

class InMemoryMessages implements MessageRepository {
  readonly saved: ContactMessage[] = [];

  save(message: ContactMessage, { max, since }: InboxLimit): Promise<boolean> {
    const accepted = this.saved.filter(({ receivedAt }) => receivedAt > since).length < max;
    if (accepted) this.saved.push(message);
    return Promise.resolve(accepted);
  }

  deleteReceivedBefore(threshold: Date): Promise<number> {
    const kept = this.saved.filter((message) => message.receivedAt >= threshold);
    const deleted = this.saved.length - kept.length;
    this.saved.splice(0, this.saved.length, ...kept);
    return Promise.resolve(deleted);
  }
}

class CountingNotifier implements Notifier {
  calls = 0;

  messageReceived(): void {
    this.calls += 1;
  }
}

describe('envoyer un message', () => {
  let messages: InMemoryMessages;
  let notifier: CountingNotifier;

  beforeEach(() => {
    messages = new InMemoryMessages();
    notifier = new CountingNotifier();
  });

  const submit = (change: Partial<typeof submission> = {}) =>
    submitContactMessage(
      { messages, notifier, now: () => NOW, newId: () => 'id-1' },
      { ...submission, ...change },
    );

  it('enregistre le message avec un identifiant et sa date de réception', async () => {
    await expect(submit()).resolves.toEqual({ status: 'accepted' });
    expect(messages.saved).toEqual([
      {
        id: 'id-1',
        name: submission.name,
        email: submission.email,
        message: submission.message,
        receivedAt: NOW,
      },
    ]);
  });

  it('prévient Kilian une seule fois', async () => {
    await submit();
    expect(notifier.calls).toBe(1);
  });

  it('rend les erreurs sans rien enregistrer ni prévenir', async () => {
    await expect(submit({ email: 'ada' })).resolves.toEqual({
      status: 'rejected',
      errors: { email: 'invalid' },
    });
    expect(messages.saved).toEqual([]);
    expect(notifier.calls).toBe(0);
  });

  it('n’enregistre pas un envoi tombé dans le piège, et le dit pour qu’un humain puisse recommencer', async () => {
    await expect(submit({ trap: 'https://spam.example' })).resolves.toEqual({ status: 'trapped' });
    expect(messages.saved).toEqual([]);
    expect(notifier.calls).toBe(0);
  });

  it('refuse le cinquante et unième message de l’heure sans prévenir, puis accepte à nouveau', async () => {
    const fillInbox = async (receivedAt: Date) => {
      messages.saved.length = 0;
      for (let id = 1; id <= 50; id += 1) {
        await messages.save({ ...submission, id: String(id), receivedAt }, inboxLimit(receivedAt));
      }
    };

    await fillInbox(new Date('2026-12-22T08:30:00.001Z'));
    await expect(submit()).resolves.toEqual({ status: 'full' });
    expect(messages.saved).toHaveLength(50);
    expect(notifier.calls).toBe(0);

    await fillInbox(new Date('2026-12-22T08:30:00.000Z'));
    await expect(submit()).resolves.toEqual({ status: 'accepted' });
    expect(notifier.calls).toBe(1);
  });

  it('ne prévient pas quand l’enregistrement échoue, et laisse remonter l’erreur', async () => {
    messages.save = () => Promise.reject(new Error('base indisponible'));
    await expect(submit()).rejects.toThrow('base indisponible');
    expect(notifier.calls).toBe(0);
  });
});

describe('purger les messages expirés', () => {
  it('supprime les messages de plus de douze mois et garde les autres', async () => {
    const messages = new InMemoryMessages();
    const receivedOn = (id: string, date: string) =>
      messages.save({ ...submission, id, receivedAt: new Date(date) }, inboxLimit(NOW));
    await receivedOn('trop-vieux', '2025-12-22T09:29:59.999Z');
    await receivedOn('pile-douze-mois', '2025-12-22T09:30:00.000Z');
    await receivedOn('recent', '2026-12-01T00:00:00.000Z');

    await expect(purgeExpiredMessages({ messages, now: () => NOW })).resolves.toBe(1);
    expect(messages.saved.map(({ id }) => id)).toEqual(['pile-douze-mois', 'recent']);
  });
});
