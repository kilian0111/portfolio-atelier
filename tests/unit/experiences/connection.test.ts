import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { readConnection } from '../../../src/experiences/request/connection.ts';

describe('ce que la connexion laisse voir', () => {
  it('lit le centre, le protocole, le chiffrement et la durée d’un aller-retour', () => {
    const connection = readConnection({
      colo: 'LYS',
      httpProtocol: 'HTTP/2',
      tlsVersion: 'TLSv1.3',
      clientTcpRtt: 14,
      tlsClientKeyExchangeGroup: 'X25519MLKEM768',
    });

    expect(connection).toEqual({
      center: 'LYS',
      protocol: 'HTTP/2',
      encryption: 'TLS 1.3',
      roundTrip: 14,
      keyExchange: { group: 'X25519MLKEM768', resists: true },
    });
  });

  // Relevé sur le site publié : Cloudflare envoie les deux durées, et laisse à zéro celle qui ne sert pas.
  it.each([
    { httpProtocol: 'HTTP/2', clientTcpRtt: 7, clientQuicRtt: 0 },
    { httpProtocol: 'HTTP/3', clientTcpRtt: 0, clientQuicRtt: 7 },
  ])('lit la durée mesurée, pas celle laissée à zéro : %j', (cf) => {
    expect(readConnection(cf)).toEqual({ protocol: cf.httpProtocol, roundTrip: 7 });
  });

  it('reconnaît aussi les anciennes versions, avec ou sans second chiffre', () => {
    expect(readConnection({ httpProtocol: 'HTTP/1.1', tlsVersion: 'TLSv1' })).toEqual({
      protocol: 'HTTP/1.1',
      encryption: 'TLS 1',
    });
  });

  it('ne garde rien de ce qui désigne le visiteur', () => {
    const connection = readConnection({ colo: 'CDG', city: 'Lille', postalCode: '59000', latitude: '50.6' });

    expect(JSON.stringify(connection)).toBe('{"center":"CDG"}');
  });

  it.each([
    undefined,
    null,
    'texte',
    {},
    { colo: 'Lyon', httpProtocol: 'h2', tlsVersion: '', clientTcpRtt: 0 },
    { colo: 'LYSE', httpProtocol: ' HTTP/2', tlsVersion: 'TLSv1.3 ', clientTcpRtt: -3 },
    { colo: 'ALYS', httpProtocol: 'HTTP/2 ', tlsVersion: ' TLSv1.3', clientTcpRtt: Number.NaN },
    { colo: 12, httpProtocol: null, tlsVersion: {}, clientTcpRtt: '14' },
    { clientTcpRtt: Number.POSITIVE_INFINITY },
    { colo: ['LYS'], httpProtocol: ['HTTP/2'], tlsVersion: ['TLSv1.3'], clientTcpRtt: [14] },
  ])('ignore ce qui manque ou n’a pas la forme attendue : %j', (cf) => {
    expect(readConnection(cf)).toEqual({});
  });

  it('ne laisse jamais passer autre chose que des mots connus', async () => {
    await fc.assert(
      fc.property(
        fc.record({ colo: fc.string(), httpProtocol: fc.string(), tlsVersion: fc.string() }),
        (cf) => {
          expect(Object.values(readConnection(cf)).join(' ')).toMatch(/^[A-Z0-9/. ]*$/);
        },
      ),
    );
  });
});
