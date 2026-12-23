import { describe, expect, it, vi } from 'vitest';
import { OFFER_FORM } from '../../src/shared/offer-form.ts';
import { SECURITY_HEADERS } from '../../src/shared/security-headers.ts';
import { ORIGIN, send } from './support.ts';

function offerRequest(form: Record<string, string>, headers: Record<string, string> = {}): Request {
  return new Request(`${ORIGIN}${OFFER_FORM.action}`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: ORIGIN, ...headers },
    body: new URLSearchParams(form).toString(),
  });
}

const analyse = async (annonce: string) => (await send(offerRequest({ annonce }))).text();
const plain = (html: string) => html.replace(/[\u00A0\u202F]/g, ' ');

describe('POST /offre/analyse', () => {
  it('remplace l’exemple par l’offre du visiteur, et y répond', async () => {
    const response = await send(offerRequest({ annonce: 'Java, Docker et Kubernetes.\r\nCDI à Lyon.' }));
    const html = plain(await response.text());

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
    expect(html).toContain('<title>Votre offre analysée | Comparez votre offre – Kilian Marmilliot</title>');
    expect(html).toContain('<h2 id="titre-resultat">Votre offre</h2>');
    expect(html).toContain('J’ai reconnu 3 outils ou méthodes : 1 pratiqué au travail, 1 pratiqué en projet');
    expect(html).toContain(
      '<p id="texte"><mark class="work">Java</mark>, <mark class="project">Docker</mark> et ' +
        '<mark class="absent">Kubernetes</mark>.\n<mark class="answer">CDI</mark> à <mark class="answer">Lyon</mark>.</p>',
    );
    expect(html).toContain('<dt><a href="/projets/hermes">Java</a></dt>');
    expect(html).not.toContain('exemple');
  });

  it('garde le texte dans le formulaire, pour le corriger', async () => {
    expect(await analyse('Une offre <b>sans outil</b> connu')).toMatch(
      /<textarea id="annonce"[^>]*>Une offre &lt;b&gt;sans outil&lt;\/b&gt; connu<\/textarea>/,
    );
  });

  it('le dit simplement quand rien n’est reconnu', async () => {
    const html = await analyse('Nous cherchons un boulanger.');

    expect(html).toContain('Je n’ai reconnu aucun outil');
    expect(html).toContain('<div id="reponses"></div>');
  });

  it('reconnaît un texte dont les accents sont décomposés, comme sur un Mac', async () => {
    expect(await analyse('Télétravail'.normalize('NFD'))).toContain(
      '<mark class="answer">Télétravail</mark>',
    );
  });

  it('n’analyse que ce que le formulaire laisse saisir', async () => {
    const html = await analyse(`${'x'.repeat(OFFER_FORM.maxLength)} Java`);

    expect(html).not.toContain('<mark');
    expect(html).toContain('x'.repeat(OFFER_FORM.maxLength));
  });

  it('accepte la plus longue offre que le navigateur laisse saisir, même faite d’apostrophes', async () => {
    expect((await send(offerRequest({ annonce: '’'.repeat(OFFER_FORM.maxLength) }))).status).toBe(200);
  });

  it.each([
    '<script>alert(1)</script>',
    '<img src=x onerror=alert(1)>',
    '</p></div></textarea><svg onload=alert(1)>',
    '"><a href="javascript:alert(1)">Java</a>',
    '<mark class="work">Kubernetes</mark>',
  ])('affiche du code sans jamais l’interpréter : %s', async (attack) => {
    const html = await analyse(attack);
    const tags = [...html.matchAll(/<\/?([a-z][a-z0-9]*)/gi)].map(([, name = '']) => name.toLowerCase());

    expect(tags).not.toContain('script');
    expect(tags).not.toContain('img');
    expect(tags).not.toContain('svg');
    expect(html).not.toMatch(/<[^>]*javascript:/);
    expect(html).toContain('&lt;');
  });

  it.each([{ annonce: '' }, { annonce: ' \r\n\t ' }, { autre: 'Java' }])(
    'renvoie à la page de départ si l’offre est vide : %j',
    async (form) => {
      const response = await send(offerRequest(form));
      expect(response.status).toBe(303);
      expect(response.headers.get('Location')).toBe('/offre');
    },
  );

  it('n’écrit rien, ni dans la base ni dans les journaux', async () => {
    const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((level) =>
      vi.spyOn(console, level),
    );
    const DB = {
      prepare() {
        throw new Error('La base ne doit pas être utilisée ici.');
      },
    } as unknown as D1Database;

    const response = await send(offerRequest({ annonce: 'Java, contact : jean@exemple.fr' }), { DB });

    expect(response.status).toBe(200);
    for (const log of logs) expect(log).not.toHaveBeenCalled();
  });
});

describe('envois refusés', () => {
  it('refuse un formulaire venu d’un autre site', async () => {
    const response = await send(offerRequest({ annonce: 'Java' }, { Origin: 'https://attacker.example' }));
    expect(response.status).toBe(403);
  });

  it('refuse un texte démesuré', async () => {
    const response = await send(offerRequest({ annonce: 'x'.repeat(200_000) }));
    expect(response.status).toBe(413);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    await expect(response.text()).resolves.toBe('Envoi refusé : le texte est trop long.');
  });

  it('refuse un autre format que celui du formulaire', async () => {
    const response = await send(offerRequest({ annonce: 'Java' }, { 'Content-Type': 'application/json' }));
    expect(response.status).toBe(415);
  });

  it('renvoie à la page de départ qui ouvre ou recharge l’adresse du résultat', async () => {
    const response = await send(new Request(`${ORIGIN}${OFFER_FORM.action}`, { redirect: 'manual' }));
    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe('/offre');
  });

  it('n’accepte pas d’autre méthode', async () => {
    const response = await send(new Request(`${ORIGIN}${OFFER_FORM.action}`, { method: 'DELETE' }));
    expect(response.status).toBe(405);
    expect(response.headers.get('Allow')).toBe('GET, HEAD, POST');
  });
});

describe('la réponse', () => {
  it('est protégée, jamais référencée, et ne reste que chez le visiteur', async () => {
    const { headers } = await send(offerRequest({ annonce: 'Java' }));

    for (const [name, value] of Object.entries(SECURITY_HEADERS)) expect(headers.get(name)).toBe(value);
    expect(headers.get('Cache-Control')).toBe('private, no-cache');
    expect(headers.get('X-Robots-Tag')).toBe('noindex');
    expect(headers.get('Set-Cookie')).toBeNull();
  });
});
