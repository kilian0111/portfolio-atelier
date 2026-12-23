import { env } from 'cloudflare:workers';
import { describe, expect, it, vi } from 'vitest';
import { SECURITY_HEADERS } from '../../src/shared/security-headers.ts';
import { ORIGIN, send } from './support.ts';

type Connection = Readonly<Record<string, string | number>>;

const visit = (path: string, cf: Connection = {}) => send(new Request(`${ORIGIN}${path}`, { cf }));
const read = async (path: string, cf?: Connection) => (await visit(path, cf)).text();

/** Le texte d'un élément de la page, espaces insécables ramenées à des espaces ordinaires. */
const textOf = (html: string, id: string) =>
  (new RegExp(`id="${id}"[^>]*>([^<]*)<`).exec(html)?.[1] ?? '').replace(/[\u00A0\u202F]/g, ' ');

describe('GET /experiences/qubit/mesure', () => {
  it('affiche les cent mesures à la place de l’attente', async () => {
    const response = await visit('/experiences/qubit/mesure?angle=60');
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
    const [, light, dark] =
      /^Côté lumineux : (\d+) fois\. Côté obscur : (\d+) fois\. La théorie en prévoyait 25\.$/.exec(
        textOf(html, 'verdict'),
      ) ?? [];
    expect(Number(light) + Number(dark)).toBe(100);
    expect(html).toContain(`<title>${dark} fois sur 100 du côté obscur | Un qubit, deux côtés`);
    expect(html).toMatch(/<svg id="measures"><path class="waiting" d=""\/><path class="light" d="M/);
    expect(html).toMatch(/<svg id="pairs"><path class="link" d="M/);
  });

  it('garde l’angle choisi et tourne le sabre', async () => {
    const html = await read('/experiences/qubit/mesure?angle=180');

    expect(html).toMatch(/<input id="angle"[^>]* value="180"/);
    expect(html).toMatch(/<svg id="saber"><g class="saber" color="#ff4d4d" transform="rotate\(180 /);
    expect(textOf(html, 'verdict')).toBe(
      'Côté lumineux : 0 fois. Côté obscur : 100 fois. La théorie en prévoyait 100.',
    );
  });

  it('refait vraiment les mesures à chaque visite', async () => {
    const pages = await Promise.all(
      Array.from({ length: 5 }, () => read('/experiences/qubit/mesure?angle=90')),
    );
    expect(new Set(pages).size).toBe(5);
  });

  it.each(['', '?angle=', '?angle=900', '?angle=%3Cscript%3E', '?autre=1'])(
    'revient à mi-chemin si l’adresse est abîmée : %s',
    async (query) => {
      const html = await read(`/experiences/qubit/mesure${query}`);
      expect(html).toMatch(/<input id="angle"[^>]* value="90"/);
      expect(html).not.toContain('<script');
    },
  );

  it('félicite une connexion qui résiste à un ordinateur quantique', async () => {
    const html = await read('/experiences/qubit/mesure', { tlsClientKeyExchangeGroup: 'X25519MLKEM768' });
    expect(textOf(html, 'connection')).toMatch(/^Oui\. .*X25519MLKEM768/);
  });

  it('explique une connexion classique, sans alarmer', async () => {
    const html = await read('/experiences/qubit/mesure', { tlsClientKeyExchangeGroup: 'X25519' });
    expect(textOf(html, 'connection')).toMatch(/^Pas encore\. .*X25519, sûre aujourd’hui/);
  });

  it('le dit quand l’information manque', async () => {
    const html = await read('/experiences/qubit/mesure', { tlsClientKeyExchangeGroup: 'UNK' });
    expect(textOf(html, 'connection')).toMatch(/^Je ne peux pas le dire/);
  });

  it('n’interprète jamais comme du HTML ce qui vient de la connexion', async () => {
    const html = await read('/experiences/qubit/mesure', { tlsClientKeyExchangeGroup: '<img src=x>' });
    expect(html).toContain('&lt;img src=x&gt;');
    expect(html).not.toContain('<img');
  });
});

describe('GET /experiences/neurones/reponse', () => {
  const drawing = (rows: string) =>
    rows
      .split(' ')
      .flatMap((row, y) => Array.from(row).flatMap((cell, x) => (cell === '#' ? [`p=${y * 8 + x}`] : [])))
      .join('&');
  const ask = (rows: string) => read(`/experiences/neurones/reponse?${drawing(rows)}`);

  it('annonce le chiffre reconnu et montre le réseau au travail', async () => {
    const html = await ask('##### ....# ...#. ..#.. .#... .#... .#...');

    expect(textOf(html, 'answer')).toMatch(/^C’est un 7, à \d+ %\.$/);
    expect(html).toContain('<title>C’est un 7 | Dessinez un chiffre – Kilian Marmilliot</title>');
    expect(html).toMatch(/<svg id="network"><path class="signals" d="M/);
    expect(html).not.toContain('exemple');
  });

  it('avoue son hésitation', async () => {
    const html = await ask('#...# .#.#. ..#.. .#.#. #...#');
    expect(textOf(html, 'answer')).toMatch(/^J’hésite : un \d \(\d+ %\) ou un \d \(\d+ %\)\.$/);
    expect(html).toMatch(/<title>J’hésite \| /);
  });

  it('garde le dessin dans la grille, pour le corriger', async () => {
    const html = await read('/experiences/neurones/reponse?p=0&p=9');

    expect(html).toContain('<input type="checkbox" name="p" value="0" checked="" />');
    expect(html).toContain('<input type="checkbox" name="p" value="1" />');
    expect(html).toContain('<input type="checkbox" name="p" value="2" />');
    expect(html).toContain('<input type="checkbox" name="p" value="9" checked="" />');
  });

  it.each(['', '?p=', '?p=64', '?p=%3Cscript%3E', '?q=1'])(
    'demande un dessin quand la grille est vide : %s',
    async (query) => {
      const html = await read(`/experiences/neurones/reponse${query}`);
      expect(textOf(html, 'answer')).toMatch(/^La grille est vide/);
      expect(html).toContain('<circle class="exemple"');
      expect(html).not.toContain('<script');
    },
  );
});

describe('GET /experiences/requete/trace', () => {
  const TRACE = '/experiences/requete/trace';
  const release = {
    id: 'a1b2c3d4-5678-4000-8000-000000000000',
    tag: '',
    timestamp: '2026-12-23T10:00:00.000Z',
  };
  const bars = (html: string) => /<ol id="timeline">(.*?)<\/ol>/s.exec(html)?.[1]?.match(/<rect /g) ?? [];

  it('raconte le trajet avec les mesures de cette requête', async () => {
    const request = new Request(`${ORIGIN}${TRACE}`, {
      cf: {
        colo: 'LYS',
        httpProtocol: 'HTTP/3',
        tlsVersion: 'TLSv1.3',
        clientTcpRtt: 0,
        clientQuicRtt: 14,
      },
    });
    const response = await send(request, { VERSION: release });
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
    expect(html).toContain('<title>Voici le trajet de la vôtre | Suivez une requête');
    expect(textOf(html, 'network')).toBe(
      'Votre requête est arrivée à Lyon, dans un centre de Cloudflare, en HTTP/3, chiffrée en TLS 1.3. ' +
        'Un aller-retour entre vous et ce centre prend 14 ms.',
    );
    expect(textOf(html, 'release')).toBe(
      'La version a1b2c3d4 du site vous répond. Elle est en ligne depuis le 23 décembre 2026.',
    );
    expect(textOf(html, 'database')).toMatch(
      /^La base a donné l’heure : \d\d:\d\d:\d\d, en temps universel\. Aller et retour, (moins de 1|\d+) ms\./,
    );
    expect(textOf(html, 'page')).toMatch(/^La page était prête en /);
    expect(textOf(html, 'replay')).toMatch(/^Rejoué au ralenti : ici, une seconde vaut /);
    expect(bars(html)).toHaveLength(4);
  });

  it('demande vraiment l’heure à la base', async () => {
    const [, hour, minute] = /l’heure : (\d\d):(\d\d)/.exec(textOf(await read(TRACE), 'database')) ?? [];
    const asked = new Date();
    const minutesApart = Math.abs(
      Number(hour) * 60 + Number(minute) - (asked.getUTCHours() * 60 + asked.getUTCMinutes()),
    );

    expect(minutesApart % (24 * 60 - 1)).toBeLessThanOrEqual(1);
  });

  it('demande la page et l’heure en même temps', async () => {
    const steps: string[] = [];
    const DB = {
      prepare: () => ({
        all: async () => {
          steps.push('base demandée');
          await new Promise((resolve) => setTimeout(resolve, 20));
          steps.push('base prête');
          return { results: [{ clock: '10:00:00' }], meta: { duration: 0.2 } };
        },
      }),
    } as unknown as D1Database;
    const ASSETS = {
      fetch: () => {
        steps.push('page demandée');
        return Promise.resolve(new Response('<p id="database"></p>'));
      },
    } as unknown as Fetcher;

    const html = await (await send(new Request(`${ORIGIN}${TRACE}`), { DB, ASSETS })).text();

    expect(steps.indexOf('page demandée')).toBeLessThan(steps.indexOf('base prête'));
    const [, waited] = /Aller et retour, (\d+) ms/.exec(textOf(html, 'database')) ?? [];
    expect(Number(waited)).toBeGreaterThanOrEqual(15);
    expect(textOf(html, 'database')).toContain('Le calcul SQL, lui, a pris 0,2 ms.');
  });

  it('arrive quand même si la base est en panne, et ne journalise que la panne', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const DB = {
      prepare() {
        throw new Error('base arrêtée');
      },
    } as unknown as D1Database;

    const response = await send(new Request(`${ORIGIN}${TRACE}`), { DB });

    expect(response.status).toBe(200);
    expect(textOf(await response.text(), 'database')).toMatch(/^La base n’a pas répondu cette fois-ci\./);
    expect(log.mock.calls).toEqual([
      [JSON.stringify({ event: 'request-journey.database-failed', error: 'Error: base arrêtée' })],
    ]);
    log.mockRestore();
  });

  it('prend une réponse vide pour une panne', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const DB = {
      prepare: () => ({ all: () => Promise.resolve({ results: [], meta: { duration: 0 } }) }),
    } as unknown as D1Database;

    const html = await (await send(new Request(`${ORIGIN}${TRACE}`), { DB })).text();

    expect(textOf(html, 'database')).toMatch(/^La base n’a pas répondu cette fois-ci\./);
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  it('se passe de la version quand l’hébergeur ne la donne pas', async () => {
    const VERSION = { id: '', tag: '', timestamp: '' };
    const html = await (await send(new Request(`${ORIGIN}${TRACE}`), { VERSION })).text();

    expect(textOf(html, 'release')).toBe('La dernière version publiée du site vous répond.');
  });

  it('ne montre ni l’adresse IP ni la ville du visiteur', async () => {
    const request = new Request(`${ORIGIN}${TRACE}`, {
      headers: { 'CF-Connecting-IP': '203.0.113.7', 'User-Agent': 'NavigateurSecret/1.0' },
      cf: {
        colo: 'CDG',
        city: 'Villedelille',
        postalCode: '99123',
        latitude: '12.345',
      },
    });
    const html = await (await send(request)).text();

    for (const secret of ['203.0.113.7', 'NavigateurSecret', 'Villedelille', '99123', '12.345']) {
      expect(html).not.toContain(secret);
    }
  });

  it('n’interprète jamais comme du HTML ce qui vient de la connexion', async () => {
    const html = await read(TRACE, { colo: '<img src=x>', httpProtocol: '<script>', tlsVersion: '"><svg>' });

    expect(html).not.toContain('<img');
    expect(html).not.toContain('<script');
    expect(textOf(html, 'network')).toMatch(/^Votre requête est arrivée chez Cloudflare\./);
  });
});

describe('un second essai', () => {
  it.each(['/experiences/qubit/mesure?angle=90', '/experiences/requete/trace?'])(
    '%s : aura une autre adresse, sans quoi le navigateur ne redemanderait rien',
    async (path) => {
      const numberIn = async (query: string) =>
        /<input type="hidden" id="essai" name="essai" value="(\d+)"/.exec(await read(`${path}${query}`))?.[1];

      expect(await numberIn('')).toBe('1');
      expect(await numberIn('&essai=1')).toBe('2');
      expect(await numberIn('&essai=%22%3E%3Cscript%3E')).toBe('1');
    },
  );
});

describe('toutes les réponses des expériences', () => {
  it.each([
    '/experiences/qubit/mesure?angle=30',
    '/experiences/neurones/reponse?p=1',
    '/experiences/requete/trace',
  ])('%s : protégée, jamais gardée ni référencée', async (path) => {
    const { headers } = await visit(path);
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) expect(headers.get(name)).toBe(value);
    expect(headers.get('Cache-Control')).toBe('no-store');
    expect(headers.get('X-Robots-Tag')).toBe('noindex');
    expect(headers.get('Set-Cookie')).toBeNull();
  });

  it.each(['9" autofocus onfocus="alert(1)', '9"><img src=x onerror=alert(1)>', "9' onclick='alert(1)"])(
    'ne recopient jamais dans la page ce que contient l’adresse : %j',
    async (attack) => {
      const value = encodeURIComponent(attack);

      expect(await read(`/experiences/qubit/mesure?angle=${value}`)).not.toContain('alert(1)');
      expect(await read(`/experiences/neurones/reponse?p=1&p=${value}`)).not.toContain('alert(1)');
    },
  );

  it('ne touchent pas à la base quand elles n’en ont pas besoin', async () => {
    const DB = {
      prepare() {
        throw new Error('La base ne doit pas être utilisée ici.');
      },
    } as unknown as D1Database;

    for (const path of ['/experiences/qubit/mesure?angle=30', '/experiences/neurones/reponse?p=1']) {
      expect((await send(new Request(`${ORIGIN}${path}`), { DB })).status).toBe(200);
    }
  });

  it('ne lisent ni n’écrivent aucun message reçu', async () => {
    const questions: string[] = [];
    const DB = {
      prepare(question: string) {
        questions.push(question);
        return env.DB.prepare(question);
      },
    } as unknown as D1Database;

    await send(new Request(`${ORIGIN}/experiences/requete/trace`), { DB });

    expect(questions).toHaveLength(1);
    expect(questions[0]).toMatch(/^SELECT /);
    expect(questions[0]).not.toMatch(/FROM/i);
  });

  it('une adresse voisine affiche la page 404', async () => {
    expect((await visit('/experiences/qubit/inconnu')).status).toBe(404);
  });
});
