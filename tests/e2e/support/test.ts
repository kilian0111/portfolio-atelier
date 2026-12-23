import { randomBytes } from 'node:crypto';
import { test as base } from '@playwright/test';

/**
 * Chaque test se présente avec sa propre adresse, comme un visiteur différent :
 * la limite d'envois du formulaire ne se partage donc pas entre les tests.
 * En ligne, Cloudflare écrase cet en-tête : un visiteur ne peut pas le falsifier.
 */
export const test = base.extend({
  // eslint-disable-next-line no-empty-pattern -- Playwright exige un objet déstructuré, même vide.
  extraHTTPHeaders: async ({}, use) => {
    const [a, b] = [randomBytes(2).toString('hex'), randomBytes(2).toString('hex')];
    await use({ 'CF-Connecting-IP': `2001:db8:${a}:${b}::1` });
  },
});

export { expect, type Locator, type Page } from '@playwright/test';
