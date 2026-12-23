import { describe, expect, it } from 'vitest';
import { SECURITY_HEADERS } from '../../src/shared/security-headers.ts';
import { renderHeadersFile } from '../../src/site/lib/headers-file.ts';

describe('renderHeadersFile', () => {
  const file = renderHeadersFile();

  it('applique tous les en-têtes de sécurité à toutes les pages', () => {
    const [everyPage] = file.split('\n\n');
    expect(everyPage?.split('\n')).toEqual([
      '/*',
      ...Object.entries(SECURITY_HEADERS).map(([name, value]) => `  ${name}: ${value}`),
    ]);
  });

  it('garde un an en cache les fichiers dont le nom change à chaque version', () => {
    expect(file).toContain('/_astro/*\n  Cache-Control: public, max-age=31536000, immutable\n');
  });

  it('respecte la limite de Cloudflare : 2000 caractères par ligne', () => {
    for (const line of file.split('\n')) expect(line.length).toBeLessThanOrEqual(2000);
  });
});
