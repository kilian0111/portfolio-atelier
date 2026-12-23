import { SECURITY_HEADERS } from '../../shared/security-headers.ts';

/** Contenu du fichier « _headers », lu par Cloudflare pour servir les pages statiques. */
export function renderHeadersFile(): string {
  const security = Object.entries(SECURITY_HEADERS).map(([name, value]) => `  ${name}: ${value}`);
  return [
    '/*',
    ...security,
    '',
    '/_astro/*',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
  ].join('\n');
}
