import { describe, expect, it } from 'vitest';
import { readKeyExchange } from '../../../src/experiences/qubit/key-exchange.ts';

describe('échange de clés de la connexion du visiteur', () => {
  it.each(['X25519MLKEM768', 'SecP256r1MLKEM768', 'X25519Kyber768Draft00'])(
    'reconnaît un échange qui résiste à un ordinateur quantique : %s',
    (group) => {
      expect(readKeyExchange(group)).toEqual({ group, resists: true });
    },
  );

  it.each(['X25519', 'P-256', 'P-384'])('reconnaît un échange classique : %s', (group) => {
    expect(readKeyExchange(group)).toEqual({ group, resists: false });
  });

  it.each([undefined, null, '', 'UNK', 42])('ne conclut rien sans information : %s', (group) => {
    expect(readKeyExchange(group)).toBeUndefined();
  });
});
