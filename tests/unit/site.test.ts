import { describe, expect, it } from 'vitest';
import { SITE } from '../../src/shared/site.ts';

describe('SITE', () => {
  it('donne une adresse en HTTPS, sans rien après le nom de domaine', () => {
    expect(SITE.url).toBe(new URL(SITE.url).origin);
    expect(SITE.url).toMatch(/^https:\/\//);
  });

  it('pointe vers des profils publics en HTTPS', () => {
    expect([SITE.github, SITE.linkedin].map((link) => new URL(link).protocol)).toEqual(['https:', 'https:']);
  });

  it('date la relecture juridique d’un jour réel, au format AAAA-MM-JJ', () => {
    expect(new Date(SITE.legalReviewDate).toISOString().slice(0, 10)).toBe(SITE.legalReviewDate);
  });
});
