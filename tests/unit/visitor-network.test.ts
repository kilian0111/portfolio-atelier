import { describe, expect, it } from 'vitest';
import { visitorNetwork } from '../../src/worker/http/visitor-network.ts';

describe('visitorNetwork', () => {
  it('garde une adresse IPv4 telle quelle', () => {
    expect(visitorNetwork('203.0.113.7')).toBe('203.0.113.7');
  });

  it('réunit les adresses IPv6 d’un même abonné, qui dispose de tout un bloc /64', () => {
    expect(visitorNetwork('2001:db8:1:2:a:b:c:d')).toBe('2001:db8:1:2::/64');
    expect(visitorNetwork('2001:db8:1:2:ffff::1')).toBe('2001:db8:1:2::/64');
  });

  it.each([
    ['2001:db8::1', '2001:db8:0:0::/64'],
    ['2001::1:2:3:4:5:6', '2001:0:1:2::/64'],
    ['::1', '0:0:0:0::/64'],
    ['2001:db8:1:2::', '2001:db8:1:2::/64'],
  ])('développe l’écriture abrégée %s', (address, network) => {
    expect(visitorNetwork(address)).toBe(network);
  });

  it('distingue deux abonnés voisins', () => {
    expect(visitorNetwork('2001:db8:1:2::1')).not.toBe(visitorNetwork('2001:db8:1:3::1'));
  });

  it('ne lève pas d’exception sur une adresse absurde', () => {
    expect(() => visitorNetwork('1:2:3:4:5:6:7:8:9::a:b')).not.toThrow();
  });
});
