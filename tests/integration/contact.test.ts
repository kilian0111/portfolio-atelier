import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CONTACT_LIMITS } from '../../src/shared/contact-form.ts';
import { waitForFullWindow } from '../support/rate-limit-window.ts';
import {
  clearMessages,
  contactRequest,
  ORIGIN,
  send,
  storedMessages,
  storeMessages,
  validForm,
} from './support.ts';

/** L'explication est visible et reçoit le focus, pour être vue et lue dès l'ouverture de la page. */
const FOCUSED_ALERT = '<p id="form-status" role="alert" tabindex="-1" autofocus="">Votre message n’est pas';

beforeEach(clearMessages);

describe('POST /api/contact, message valide', () => {
  it('enregistre le message puis redirige vers la page de remerciement', async () => {
    const before = Date.now();
    const response = await send(contactRequest(validForm));

    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe('/contact/merci');

    const [stored, ...others] = await storedMessages();
    expect(others).toEqual([]);
    expect(stored).toMatchObject({
      name: validForm.name,
      email: validForm.email,
      body: validForm.message,
    });
    expect(stored?.['id']).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(Date.parse(String(stored?.['received_at']))).toBeGreaterThanOrEqual(before);
  });

  it('fonctionne en local, sans l’adresse que Cloudflare ajoute en production', async () => {
    const request = contactRequest(validForm);
    request.headers.delete('CF-Connecting-IP');
    expect((await send(request)).status).toBe(303);
  });

  it('accepte le type de contenu avec un jeu de caractères, comme certains navigateurs l’envoient', async () => {
    const contentType = { 'Content-Type': 'Application/X-WWW-Form-Urlencoded; charset=UTF-8' };
    expect((await send(contactRequest(validForm, contentType))).status).toBe(303);
  });

  it('ne conserve que les données annoncées : ni adresse IP, ni navigateur', async () => {
    await send(contactRequest(validForm, { 'User-Agent': 'NavigateurDeTest/1.0' }));
    const [stored] = await storedMessages();
    expect(Object.keys(stored ?? {}).sort()).toEqual(['body', 'email', 'id', 'name', 'received_at']);
  });

  it('accepte le plus long message que le navigateur laisse saisir, même en emoji', async () => {
    const message = '🧪'.repeat(CONTACT_LIMITS.message.max);
    const response = await send(contactRequest({ ...validForm, message }));
    expect(response.status).toBe(303);
  });
});

describe('POST /api/contact, saisie à corriger', () => {
  it('rend la page de contact avec les erreurs et le texte déjà saisi', async () => {
    const response = await send(contactRequest({ ...validForm, email: 'ada', message: 'Trop court' }));
    const html = await response.text();

    expect(response.status).toBe(422);
    expect(response.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
    expect(html).toContain('<title>Erreur : Contact – Kilian Marmilliot</title>');
    expect(html).toContain(FOCUSED_ALERT);
    expect(html).toMatch(/<input id="name"[^>]* value="Ada Lovelace"/);
    expect(html).toMatch(/<input id="email"[^>]* value="ada" aria-invalid="true"/);
    expect(html).toMatch(/<textarea id="message"[^>]* aria-invalid="true">Trop court<\/textarea>/);
    expect(html).toContain('<p id="email-error">');
    expect(html).toContain('<p id="message-error">');
    expect(html).toContain('<p id="name-error" hidden></p>');
    await expect(storedMessages()).resolves.toEqual([]);
  });

  it('signale les champs absents au lieu d’échouer', async () => {
    const response = await send(contactRequest({}));
    const html = await response.text();
    expect(response.status).toBe(422);
    expect(html.match(/aria-invalid="true"/g)).toHaveLength(3);
  });

  it('redonne son texte à un visiteur dont le navigateur a rempli le champ piège, piège vidé', async () => {
    const response = await send(contactRequest({ ...validForm, website: 'https://spam.example' }));
    const html = await response.text();
    expect(response.status).toBe(422);
    expect(html).toContain(validForm.message);
    expect(html).not.toContain('spam.example');
    await expect(storedMessages()).resolves.toEqual([]);
  });
});

describe('POST /api/contact, tentatives d’injection', () => {
  it.each([
    `Robert'); DROP TABLE contact_messages;--`,
    `' OR '1'='1' UNION SELECT name, sql FROM sqlite_master --`,
    `"; ATTACH DATABASE 'x' AS y; --`,
  ])('enregistre le SQL %j comme un simple texte', async (injection) => {
    const message = `${injection} et un peu de texte`;
    const response = await send(contactRequest({ ...validForm, name: injection.slice(0, 80), message }));
    expect(response.status).toBe(303);
    await expect(storedMessages()).resolves.toMatchObject([{ body: message }]);
  });

  it.each([
    '"><script>alert(1)</script>',
    '</textarea><script>alert(1)</script>',
    `" autofocus onfocus="alert(1)`,
    '</title><img src=x onerror=alert(1)>',
    '&lt;script&gt;alert(1)&lt;/script&gt;',
  ])('réaffiche %j sans l’interpréter', async (injection) => {
    const response = await send(
      contactRequest({ name: `${injection}${'x'.repeat(80)}`, email: injection, message: injection }),
    );
    const html = await response.text();
    const page = await parse(html);

    expect(response.status).toBe(422);
    expect(page.scripts).toBe(0);
    expect(page.images).toBe(0);
    expect(page.eventHandlers).toEqual([]);
    expect(html.match(/<textarea/g)).toHaveLength(1);
    expect(html.match(/<input/g)).toHaveLength(3);
  });

  /** Relit la page avec un vrai analyseur HTML, comme le ferait un navigateur. */
  async function parse(html: string) {
    const found = { scripts: 0, images: 0, eventHandlers: [] as string[] };
    await new HTMLRewriter()
      .on('*', {
        element(element) {
          if (element.tagName === 'script') found.scripts += 1;
          if (element.tagName === 'img') found.images += 1;
          for (const [name] of element.attributes) if (name?.startsWith('on')) found.eventHandlers.push(name);
        },
      })
      .transform(new Response(html))
      .text();
    return found;
  }
});

describe('POST /api/contact, requêtes refusées', () => {
  it.each([
    ['un autre site', { Origin: 'https://attacker.example', 'Sec-Fetch-Site': 'cross-site' }],
    ['un sous-domaine voisin', { Origin: 'https://autre.portfolio.example', 'Sec-Fetch-Site': 'same-site' }],
    ['une origine masquée', { Origin: 'null' }],
    ['la même adresse sans chiffrement', { Origin: 'http://portfolio.example' }],
    ['une origine qui commence pareil', { Origin: `${ORIGIN}.attacker.example` }],
  ])('refuse un envoi depuis %s', async (_case, headers) => {
    const response = await send(contactRequest(validForm, headers));
    expect(response.status).toBe(403);
    await expect(storedMessages()).resolves.toEqual([]);
  });

  it('refuse un envoi sans origine connue', async () => {
    const request = contactRequest(validForm);
    request.headers.delete('Origin');
    const response = await send(request);
    expect(response.status).toBe(403);
    await expect(storedMessages()).resolves.toEqual([]);
  });

  it.each(['application/json', 'multipart/form-data; boundary=x', 'text/plain', ''])(
    'refuse le type de contenu %j',
    async (contentType) => {
      const response = await send(contactRequest(validForm, { 'Content-Type': contentType }));
      expect(response.status).toBe(415);
      await expect(storedMessages()).resolves.toEqual([]);
    },
  );

  it('refuse un envoi sans type de contenu', async () => {
    const request = contactRequest(validForm);
    request.headers.delete('Content-Type');
    const response = await send(request);
    expect(response.status).toBe(415);
    await expect(response.text()).resolves.toBe('Envoi refusé : format inattendu.');
  });

  it('refuse un corps démesuré, avec ou sans taille annoncée', async () => {
    const form = { ...validForm, message: 'a'.repeat(100_000) };
    expect((await send(contactRequest(form))).status).toBe(413);

    const chunk = new TextEncoder().encode(`message=${'a'.repeat(20_000)}`);
    const body = new ReadableStream({
      start(controller) {
        for (let sent = 0; sent < 5; sent += 1) controller.enqueue(chunk);
        controller.close();
      },
    });
    const streamed = new Request(contactRequest(validForm), { method: 'POST', body });
    expect((await send(streamed)).status).toBe(413);
  });

  it.each(['PUT', 'PATCH', 'DELETE'])(
    'refuse la méthode %s en annonçant celles qui existent',
    async (method) => {
      const response = await send(
        new Request(`${ORIGIN}/api/contact`, { method, headers: { Origin: ORIGIN } }),
      );
      expect(response.status).toBe(405);
      expect(response.headers.get('Allow')).toBe('GET, HEAD, POST');
    },
  );
});

describe('POST /api/contact, limite de débit', () => {
  beforeEach(() => waitForFullWindow(2_000));

  it('bloque le sixième envoi d’une même adresse, rend le texte saisi, et laisse passer les autres', async () => {
    const visitor = { 'CF-Connecting-IP': '203.0.113.7' };
    for (let sent = 0; sent < 5; sent += 1) {
      expect((await send(contactRequest(validForm, visitor))).status).toBe(303);
    }

    const blocked = await send(contactRequest(validForm, visitor));
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('Retry-After')).toBe('60');
    await expect(blocked.text()).resolves.toContain(validForm.message);

    expect((await send(contactRequest(validForm))).status).toBe(303);
    await expect(storedMessages()).resolves.toHaveLength(6);
  });

  it('ne se laisse pas contourner par un abonné IPv6 qui change d’adresse à chaque envoi', async () => {
    const statuses: number[] = [];
    for (let sent = 1; sent <= 6; sent += 1) {
      const visitor = { 'CF-Connecting-IP': `2001:db8:ffff:1::${sent}` };
      statuses.push((await send(contactRequest(validForm, visitor))).status);
    }
    expect(statuses).toEqual([303, 303, 303, 303, 303, 429]);
  });
});

describe('POST /api/contact, envois en masse', () => {
  const MINUTE = 60_000;

  it('n’enregistre jamais plus de cinquante messages par heure, même envoyés tous à la fois', async () => {
    await storeMessages(48, Date.now() - 59 * MINUTE);
    await storeMessages(10, Date.now() - 61 * MINUTE);

    const responses = await Promise.all(Array.from({ length: 5 }, () => send(contactRequest(validForm))));

    expect(responses.map(({ status }) => status).sort()).toEqual([303, 303, 503, 503, 503]);
    await expect(storedMessages()).resolves.toHaveLength(60);
  });

  it('rend au visiteur son texte et lui dit quand réessayer', async () => {
    await storeMessages(50, Date.now());
    const response = await send(contactRequest(validForm));
    const html = await response.text();

    expect(response.status).toBe(503);
    expect(response.headers.get('Retry-After')).toBe('3600');
    expect(html).toContain(validForm.message);
    expect(html).toContain(FOCUSED_ALERT);
    expect(html).toContain('renvoyez-le dans une heure');
  });
});

describe('POST /api/contact, base indisponible', () => {
  const brokenDatabase = {
    prepare() {
      throw new Error('D1_ERROR: base indisponible');
    },
  } as unknown as D1Database;

  it('rend au visiteur son texte et lui dit que rien n’est parti', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const response = await send(contactRequest(validForm), { DB: brokenDatabase });
    const html = await response.text();
    expect(response.status).toBe(503);
    expect(html).toContain(validForm.message);
    expect(html).toContain(FOCUSED_ALERT);
  });

  it('journalise la panne sans aucune donnée personnelle', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await send(contactRequest(validForm, { 'CF-Connecting-IP': '203.0.113.99' }), { DB: brokenDatabase });

    const written = JSON.stringify(log.mock.calls);
    expect(written).toContain('D1_ERROR');
    for (const secret of [validForm.name, validForm.email, validForm.message, '203.0.113.99']) {
      expect(written).not.toContain(secret);
    }
  });
});

describe('GET /api/contact', () => {
  it('ramène au formulaire un visiteur qui recharge la page après une erreur', async () => {
    const response = await send(new Request(`${ORIGIN}/api/contact`, { redirect: 'manual' }));
    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe('/contact');
  });
});
