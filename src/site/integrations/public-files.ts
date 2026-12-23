import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { renderHeadersFile } from '../lib/headers-file.ts';
import { pagePath } from '../lib/page-path.ts';
import {
  isIndexable,
  readSummary,
  renderLlmsTxt,
  renderRobots,
  renderSecurityTxt,
  renderSitemap,
  type PageSummary,
} from '../lib/public-files.ts';

/** Ajoute aux pages construites les fichiers attendus par Cloudflare, les moteurs et les chercheurs en sécurité. */
export const publicFiles: AstroIntegration = {
  name: 'public-files',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const pages = await indexablePages(dir);
      await mkdir(new URL('.well-known/', dir), { recursive: true });
      await Promise.all([
        writeFile(new URL('_headers', dir), renderHeadersFile()),
        writeFile(new URL('robots.txt', dir), renderRobots()),
        writeFile(new URL('sitemap.xml', dir), renderSitemap(pages.map(({ path }) => path))),
        writeFile(new URL('llms.txt', dir), renderLlmsTxt(pages)),
        writeFile(new URL('.well-known/security.txt', dir), renderSecurityTxt(new Date())),
      ]);
    },
  },
};

async function indexablePages(dir: URL): Promise<PageSummary[]> {
  const files = await readdir(fileURLToPath(dir), { recursive: true });
  const pages = await Promise.all(
    files
      .filter((file) => file.endsWith('.html'))
      .map(async (file) => ({
        path: pagePath(file),
        html: await readFile(new URL(file.replaceAll('\\', '/'), dir), 'utf8'),
      })),
  );
  return pages
    .filter(({ html }) => isIndexable(html))
    .map(({ path, html }) => ({ path, ...readSummary(html) }));
}
