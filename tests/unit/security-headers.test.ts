import { describe, expect, it } from 'vitest';
import { SECURITY_HEADERS } from '../../src/shared/security-headers.ts';

const policy = new Map(
  (SECURITY_HEADERS['Content-Security-Policy'] ?? '').split('; ').map((directive) => {
    const [name = '', ...sources] = directive.split(' ');
    return [name, sources] as const;
  }),
);

describe('politique de contenu', () => {
  it('interdit par défaut tout ce qui n’est pas explicitement permis, scripts compris', () => {
    expect(policy.get('default-src')).toEqual(["'none'"]);
    expect([...policy.keys()].filter((name) => name.startsWith('script-src'))).toEqual([]);
  });

  it('ne rouvre que le strict nécessaire', () => {
    expect([...policy.keys()].sort()).toEqual([
      'base-uri',
      'connect-src',
      'default-src',
      'font-src',
      'form-action',
      'frame-ancestors',
      'img-src',
      'style-src',
    ]);
  });

  it('ne fait confiance à aucun autre site ni à aucun contenu écrit dans la page', () => {
    for (const [name, sources] of policy) {
      expect(["'self'", "'none'"], `directive ${name}`).toEqual(expect.arrayContaining(sources));
    }
  });

  it('empêche le détournement du formulaire, de la base des liens et l’affichage dans un cadre', () => {
    expect(policy.get('form-action')).toEqual(["'self'"]);
    expect(policy.get('base-uri')).toEqual(["'none'"]);
    expect(policy.get('frame-ancestors')).toEqual(["'none'"]);
  });
});

describe('autres en-têtes', () => {
  it('impose HTTPS pendant au moins un an', () => {
    const maxAge = /max-age=(\d+)/.exec(SECURITY_HEADERS['Strict-Transport-Security'] ?? '')?.[1];
    expect(Number(maxAge)).toBeGreaterThanOrEqual(31_536_000);
  });

  it('n’envoie pas l’adresse visitée aux sites externes, mais garde l’origine pour le formulaire', () => {
    expect(SECURITY_HEADERS['Referrer-Policy']).toBe('same-origin');
  });

  it('interdit au navigateur de deviner le type d’un fichier', () => {
    expect(SECURITY_HEADERS['X-Content-Type-Options']).toBe('nosniff');
  });

  it('coupe toutes les fonctions sensibles listées, dont la caméra, le micro et la position', () => {
    const features = (SECURITY_HEADERS['Permissions-Policy'] ?? '').split(', ');
    for (const feature of features) expect(feature).toMatch(/^[a-z-]+=\(\)$/);
    expect(features).toEqual(expect.arrayContaining(['camera=()', 'microphone=()', 'geolocation=()']));
  });

  it('isole le site des autres onglets et interdit son affichage dans un cadre', () => {
    expect(SECURITY_HEADERS).toMatchObject({
      'X-Frame-Options': 'DENY',
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
      'Cross-Origin-Resource-Policy': 'same-origin',
    });
  });
});
