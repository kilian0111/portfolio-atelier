import { describe, expect, it } from 'vitest';
import { pagePath } from '../../src/site/lib/page-path.ts';

describe('pagePath', () => {
  it.each([
    ['/', '/'],
    ['/index.html', '/'],
    ['index.html', '/'],
    ['/contact.html', '/contact'],
    ['/contact', '/contact'],
    ['/contact/', '/contact'],
    ['contact/merci.html', '/contact/merci'],
    ['contact\\merci.html', '/contact/merci'],
    ['/projets/hermes/index.html', '/projets/hermes'],
  ])('%s devient %s', (input, expected) => {
    expect(pagePath(input)).toBe(expected);
  });
});
