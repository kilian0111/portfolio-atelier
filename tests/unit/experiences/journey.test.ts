import { describe, expect, it } from 'vitest';
import {
  describeJourney,
  describeReplay,
  REPLAY_SECONDS,
  timeJourney,
  type Journey,
} from '../../../src/experiences/request/journey.ts';

const journey: Journey = {
  connection: {
    center: 'LYS',
    protocol: 'HTTP/3',
    encryption: 'TLS 1.3',
    roundTrip: 14,
    keyExchange: { group: 'X25519MLKEM768', resists: true },
  },
  release: { id: 'a1b2c3d4-0000', publishedAt: new Date('2026-12-23T23:30:00Z') },
  page: 4,
  database: { clock: '14:03:27', elapsed: 31, computing: 0.184 },
};

describe('le récit du trajet', () => {
  it('raconte chaque étage avec les mesures de cette requête', () => {
    expect(describeJourney(journey)).toEqual({
      network:
        'Votre requête est arrivée à Lyon, dans un centre de Cloudflare, en HTTP/3, chiffrée en TLS 1.3. ' +
        'Un aller-retour entre vous et ce centre prend 14 ms. ' +
        'La clé de chiffrement résisterait même à un ordinateur quantique.',
      release: 'La version a1b2c3d4 du site vous répond. Elle est en ligne depuis le 24 décembre 2026.',
      database:
        "La base a donné l'heure : 14:03:27, en temps universel. Aller et retour, 31 ms. Le calcul SQL, lui, a pris 0,18 ms.",
      page: "La page était prête en 4 ms. Le serveur y a écrit ces mesures avant de vous l'envoyer. Votre navigateur l'affiche sans exécuter un seul script.",
    });
  });

  it('ne dit jamais qu’un calcul n’a rien pris', () => {
    const database = { clock: '14:03:27', elapsed: 3, computing: 0 };

    expect(describeJourney({ ...journey, database }).database).toBe(
      "La base a donné l'heure : 14:03:27, en temps universel. Aller et retour, 3 ms. Le calcul SQL, lui, a pris moins de 0,01 ms.",
    );
  });

  it.each([
    ['2027-01-01T12:00:00Z', '1er janvier 2027'],
    ['2026-12-21T12:00:00Z', '21 décembre 2026'],
  ])('écrit la date comme en français : %s', (time, date) => {
    const release = { id: 'abc', publishedAt: new Date(time) };

    expect(describeJourney({ ...journey, release }).release).toBe(
      `La version abc du site vous répond. Elle est en ligne depuis le ${date}.`,
    );
  });

  it('écrit une durée dès qu’elle atteint la plus petite qui se dise', () => {
    const story = describeJourney({
      ...journey,
      page: 1,
      database: { clock: '14:03:27', elapsed: 1, computing: 0.01 },
    });

    expect(story.page).toMatch(/^La page était prête en 1 ms\./);
    expect(story.database).toMatch(/Aller et retour, 1 ms\. Le calcul SQL, lui, a pris 0,01 ms\.$/);
  });

  it('donne le code d’un centre dont il ne connaît pas la ville', () => {
    expect(describeJourney({ ...journey, connection: { center: 'QQQ' } }).network).toBe(
      'Votre requête est arrivée dans un centre de Cloudflare (QQQ). ' +
        "La durée d'un aller-retour n'est pas connue cette fois-ci.",
    );
  });

  it('ne promet rien d’une clé classique', () => {
    const connection = { keyExchange: { group: 'X25519', resists: false } };

    expect(describeJourney({ ...journey, connection }).network).toBe(
      "Votre requête est arrivée chez Cloudflare. La durée d'un aller-retour n'est pas connue cette fois-ci.",
    );
  });

  it('dit ce qui manque, sans rien inventer', () => {
    const story = describeJourney({ connection: {}, release: undefined, page: 0, database: undefined });

    expect(story.release).toBe('La dernière version publiée du site vous répond.');
    expect(story.database).toBe(
      "La base n'a pas répondu cette fois-ci. La page arrive quand même : une panne ne doit pas tout arrêter.",
    );
    expect(story.page).toMatch(/^La page était prête en moins de 1 ms\./);
  });
});

describe('la frise du trajet', () => {
  it('fait partir les deux demandes en même temps, entre l’aller et le retour', () => {
    expect(timeJourney(journey)).toEqual([
      { name: 'Aller', start: 0, duration: 7, text: '7 ms' },
      { name: 'Heure de la base', start: 7, duration: 31, text: '31 ms' },
      { name: 'Page', start: 7, duration: 4, text: '4 ms' },
      { name: 'Retour', start: 38, duration: 7, text: '7 ms' },
    ]);
  });

  it('partage l’aller-retour en deux moitiés exactes', () => {
    const spans = timeJourney({ ...journey, connection: { roundTrip: 7 }, page: 1 });

    expect(spans.map(({ text }) => text)).toEqual(['3,5 ms', '31 ms', '1 ms', '3,5 ms']);
  });

  it('attend la plus lente des deux demandes avant de repartir', () => {
    const [, , , back] = timeJourney({ ...journey, page: 50 });

    expect(back?.start).toBe(57);
  });

  it('se passe de l’aller et du retour quand leur durée est inconnue, et de la base si elle est muette', () => {
    expect(timeJourney({ ...journey, connection: {}, database: undefined, page: 0 })).toEqual([
      { name: 'Page', start: 0, duration: 0, text: '< 1 ms' },
    ]);
  });
});

describe('la vitesse du ralenti', () => {
  it('dit ce que vaut une seconde de l’animation', () => {
    expect(describeReplay(journey)).toBe(
      `Rejoué au ralenti : ici, une seconde vaut ${Math.round(45 / REPLAY_SECONDS)} ms.`,
    );
  });

  it('reste vrai pour un trajet trop court pour être mesuré', () => {
    expect(describeReplay({ ...journey, connection: {}, database: undefined, page: 1 })).toBe(
      'Rejoué au ralenti : ici, une seconde vaut moins de 1 ms.',
    );
  });
});
