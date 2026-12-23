import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearMessages, contactRequest, send, storedMessages, validForm } from './support.ts';

const NOTIFICATION_WEBHOOK_URL = 'https://discord.example/api/webhooks/1/jeton';

describe('notification d’un nouveau message', () => {
  beforeEach(clearMessages);
  afterEach(() => vi.restoreAllMocks());

  it('prévient par webhook sans transmettre aucune donnée du visiteur', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));
    await send(contactRequest(validForm), { NOTIFICATION_WEBHOOK_URL });

    expect(fetch).toHaveBeenCalledOnce();
    const [url, init] = fetch.mock.calls[0] ?? [];
    expect(url).toBe(NOTIFICATION_WEBHOOK_URL);
    for (const value of [validForm.name, validForm.email, validForm.message]) {
      expect(JSON.stringify(init)).not.toContain(value);
    }
  });

  it('n’appelle personne quand aucun webhook n’est configuré', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    await send(contactRequest(validForm));
    expect(fetch).not.toHaveBeenCalled();
  });

  it('confirme l’envoi au visiteur même si la notification échoue', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('réseau coupé'));

    const response = await send(contactRequest(validForm), { NOTIFICATION_WEBHOOK_URL });
    expect(response.status).toBe(303);
    await expect(storedMessages()).resolves.toHaveLength(1);
    expect(JSON.stringify(log.mock.calls)).not.toContain('jeton');
  });
});
