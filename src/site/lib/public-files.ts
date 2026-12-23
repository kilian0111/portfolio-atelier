import { SITE } from '../../shared/site.ts';

/** Fichiers destinés aux moteurs de recherche, aux assistants IA et aux chercheurs en sécurité. */

export interface PageSummary {
  readonly path: string;
  readonly title: string;
  readonly description: string;
}

const address = (path: string) => new URL(path, SITE.url).href;

export function isIndexable(html: string): boolean {
  return !html.includes('<meta name="robots" content="noindex">');
}

export function renderSitemap(paths: readonly string[]): string {
  const urls = [...paths].sort().map((path) => `  <url><loc>${address(path)}</loc></url>`);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

export function renderRobots(): string {
  return ['User-agent: *', 'Disallow: /api/', '', `Sitemap: ${address('/sitemap.xml')}`, ''].join('\n');
}

/** Résumé du site au format llms.txt : https://llmstxt.org */
export function renderLlmsTxt(pages: readonly PageSummary[]): string {
  const sorted = [...pages].sort((a, b) => a.path.localeCompare(b.path));
  const home = sorted.find(({ path }) => path === '/');
  if (!home) throw new Error('La page d’accueil manque.');
  return [
    `# ${SITE.author}`,
    '',
    `> ${home.description}`,
    '',
    '## Pages',
    '',
    ...sorted.map(({ path, title, description }) => `- [${title}](${address(path)}): ${description}`),
    '',
  ].join('\n');
}

export function readSummary(html: string): Omit<PageSummary, 'path'> {
  const title = /<title>([^<]+)<\/title>/.exec(html)?.[1];
  const description = /<meta name="description" content="([^"]+)"/.exec(html)?.[1];
  if (!title) throw new Error('Une page n’a pas de titre.');
  if (!description) throw new Error('Une page n’a pas de description.');
  return { title: decodeEntities(title), description: decodeEntities(description) };
}

/** « &amp; » en dernier : décodé plus tôt, il ferait apparaître de fausses entités. */
const ENTITIES = [
  ['&lt;', '<'],
  ['&gt;', '>'],
  ['&quot;', '"'],
  ['&#34;', '"'],
  ['&#39;', "'"],
  ['&amp;', '&'],
] as const;

function decodeEntities(text: string): string {
  return ENTITIES.reduce((decoded, [entity, character]) => decoded.replaceAll(entity, character), text);
}

const VALIDITY_DAYS = 364;

export function renderSecurityTxt(publishedAt: Date): string {
  const expires = new Date(publishedAt);
  expires.setUTCDate(expires.getUTCDate() + VALIDITY_DAYS);
  expires.setUTCHours(0, 0, 0, 0);
  return [
    `Contact: ${address('/contact')}`,
    `Expires: ${expires.toISOString()}`,
    'Preferred-Languages: fr, en',
    `Canonical: ${address('/.well-known/security.txt')}`,
    '',
  ].join('\n');
}
