import { describe, expect, it, vi } from 'vitest';
import { SECURITY_HEADERS } from '../../src/shared/security-headers.ts';
import { contactRequest, ORIGIN, send, validForm } from './support.ts';

describe('GET /api/health', () => {
  it('confirme que la base répond et que ses tables existent', async () => {
    const response = await send(new Request(`${ORIGIN}/api/health`));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: 'ok' });
  });

  it('signale une base indisponible sans détailler la panne', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const DB = {
      prepare() {
        throw new Error('D1_ERROR: no such table: contact_messages');
      },
    } as unknown as D1Database;
    const response = await send(new Request(`${ORIGIN}/api/health`), { DB });
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ error: 'unavailable' });
  });
});

describe('panne imprévue', () => {
  it('répond 500 sans détail technique, et journalise la cause', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const ASSETS = {
      fetch: () => Promise.reject(new Error('fichier introuvable : dist/contact.html')),
    } as unknown as Fetcher;

    const response = await send(contactRequest({}), { ASSETS });
    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({ error: 'internal' });
    expect(JSON.stringify(log.mock.calls)).toContain('fichier introuvable');
  });
});

describe('toutes les réponses de l’API', () => {
  it.each([
    ['une redirection', () => contactRequest(validForm)],
    ['une page d’erreur', () => contactRequest({})],
    ['un refus', () => contactRequest(validForm, { Origin: 'https://attacker.example' })],
    ['une réponse JSON', () => new Request(`${ORIGIN}/api/health`)],
    ['une adresse inconnue', () => new Request(`${ORIGIN}/api/inconnu`)],
  ])('protègent %s et ne déposent aucun cookie', async (_case, request) => {
    const { headers } = await send(request());
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) expect(headers.get(name)).toBe(value);
    expect(headers.get('Cache-Control')).toBe('no-store');
    expect(headers.get('X-Robots-Tag')).toBe('noindex');
    expect(headers.get('Set-Cookie')).toBeNull();
    expect(headers.get('Access-Control-Allow-Origin')).toBeNull();
  });

  it.each(['/api', '/api/', '/api/inconnu', '/api/contact/../secret', '/api/messages'])(
    'répond 404 en JSON pour %s',
    async (path) => {
      const response = await send(new Request(`${ORIGIN}${path}`));
      expect(response.status).toBe(404);
      await expect(response.json()).resolves.toEqual({ error: 'not-found' });
    },
  );
});

describe('adresse inconnue hors de l’API', () => {
  it.each(['/inconnu', '/apiculture', '/wp-login.php'])(
    'affiche la page 404 du site pour %s',
    async (path) => {
      const requested: string[] = [];
      const ASSETS = {
        fetch: (request: Request) => {
          requested.push(new URL(request.url).pathname);
          const headers = { 'Content-Type': 'text/html' };
          return Promise.resolve(new Response('<h1>Page introuvable</h1>', { status: 404, headers }));
        },
      } as unknown as Fetcher;

      const response = await send(new Request(`${ORIGIN}${path}`), { ASSETS });
      expect(response.status).toBe(404);
      expect(requested).toEqual([path]);
      await expect(response.text()).resolves.toContain('Page introuvable');
      for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
        expect(response.headers.get(name)).toBe(value);
      }
    },
  );
});
