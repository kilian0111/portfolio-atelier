import { describe, expect, it } from 'vitest';
import { findLeaks, parseTerms } from '../../scripts/lib/confidentiality.ts';

const rules = (text: string, terms: string[] = []) => findLeaks(text, terms).map(({ rule }) => rule);

describe('findLeaks', () => {
  it.each([
    ['adresse IP privée', 'le serveur 10.1.2.3 répond'],
    ['adresse IP privée', '192.168.7.0/24'],
    ['adresse IP privée', 'passerelle : 172.16.4.1.'],
    ['nom de machine interne', 'https://srv-exemple.local/accueil'],
    ['nom de machine interne', 'annuaire.exemple.lan'],
    ['numéro de VLAN', 'le VLAN 123 des élèves'],
    ['numéro de VLAN', 'vlan-id 45'],
    ['numéro de téléphone', 'au 06 39 98 12 34'],
    ['numéro de téléphone', '+33 6 39 98 12 34'],
    ['numéro de téléphone', '0639981234'],
    ['adresse e-mail', 'écrire à quelqu.un@exemple-reel.fr'],
    ['adresse e-mail', 'kilian.noreply@exemple-reel.fr'],
    ['adresse matérielle', '00:1B:44:11:3a:b7'],
    ['secret', '-----BEGIN RSA PRIVATE KEY-----'],
    ['secret', `jeton ghp_${'a1B2'.repeat(9)}`],
    ['secret', 'https://discord.com/api/webhooks/123456789/abcdef'],
    ['secret', `AKIA${'ABCD1234'.repeat(2)}`],
  ])('repère : %s dans « %s »', (rule, text) => {
    expect(rules(text)).toEqual([rule]);
  });

  it.each([
    ['une machine locale de développement', 'http://localhost:8787 ou 127.0.0.1'],
    ['une adresse publique ou de documentation', '203.0.113.7, 172.32.0.1, 11.0.0.1'],
    ['un numéro de version', 'wrangler 4.10.1.2, hono@5.0.5'],
    ['une adresse d’exemple', 'ada@example.org, a@sub.example.co.uk, prenom.nom@domaine.fr, x@exemple.fr'],
    ['une adresse qui ne reçoit rien', 'noreply@anthropic.com, 1+kilian@users.noreply.github.com'],
    ['un fichier local', 'reglages.local.json, liste.local.txt'],
    ['un VLAN sans numéro', 'VLAN, LACP, DMZ, VPN'],
    ['des chiffres de tracé SVG', 'M0 12.5 34 56 78 90h10'],
    ['le téléphone de l’hébergeur', '+1 650 319 8930'],
  ])('laisse passer %s', (_, text) => {
    expect(rules(text)).toEqual([]);
  });

  it('repère les termes interdits, sans tenir compte des majuscules', () => {
    expect(rules('Le projet zéphyr avance.', ['Zéphyr'])).toEqual(['terme interdit']);
  });

  it('ne confond pas un terme interdit avec un morceau de mot', () => {
    expect(rules('Une petite application', ['petit'])).toEqual([]);
  });

  it('accepte un terme qui se termine par un point ou un tiret', () => {
    expect(rules('SRV-X12 et 9.8.7.6', ['SRV-', '9.8.7.'])).toEqual(['terme interdit', 'terme interdit']);
  });

  it('donne la ligne et un court extrait', () => {
    const text = `première ligne\nle serveur 10.1.2.3 ${'x'.repeat(200)}`;

    const [leak] = findLeaks(text, []);

    expect(leak?.line).toBe(2);
    expect(leak?.excerpt).toBe('10.1.2.3');
  });
});

describe('parseTerms', () => {
  it('lit un terme par ligne, sans les commentaires ni les lignes vides', () => {
    expect(parseTerms('# Machines\r\nSRV-X\r\n\r\n  Zéphyr  \n')).toEqual(['SRV-X', 'Zéphyr']);
  });
});
