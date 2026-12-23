import { describe, expect, it } from 'vitest';
import { SITE } from '../../src/shared/site.ts';
import {
  isIndexable,
  readSummary,
  renderLlmsTxt,
  renderRobots,
  renderSecurityTxt,
  renderSitemap,
} from '../../src/site/lib/public-files.ts';

describe('renderSitemap', () => {
  it('liste les adresses complètes, dans l’ordre alphabétique', () => {
    const sitemap = renderSitemap(['/projets/hermes', '/', '/contact']);
    const urls = [...sitemap.matchAll(/<loc>(.+?)<\/loc>/g)].map(([, url]) => url);
    expect(urls).toEqual([`${SITE.url}/`, `${SITE.url}/contact`, `${SITE.url}/projets/hermes`]);
    expect(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
  });
});

describe('isIndexable', () => {
  it('écarte les pages marquées « noindex »', () => {
    expect(isIndexable('<head><meta name="robots" content="noindex"></head>')).toBe(false);
    expect(isIndexable('<head><title>Contact</title></head>')).toBe(true);
  });
});

describe('renderRobots', () => {
  it('ouvre les pages, ferme l’API et donne l’adresse du plan du site', () => {
    expect(renderRobots().split('\n')).toEqual([
      'User-agent: *',
      'Disallow: /api/',
      '',
      `Sitemap: ${SITE.url}/sitemap.xml`,
      '',
    ]);
  });
});

describe('readSummary', () => {
  it('relève le titre et la description d’une page, caractères spéciaux compris', () => {
    const html =
      '<title>R&amp;D &lt;3</title><meta name="description" content="Il dit &#34;l&#39;API&#34;, &quot;oui&quot; &gt; non">';

    expect(readSummary(html)).toEqual({ title: 'R&D <3', description: 'Il dit "l\'API", "oui" > non' });
  });

  it('ne décode qu’une fois', () => {
    const html = '<title>&amp;lt;</title><meta name="description" content="x">';

    expect(readSummary(html).title).toBe('&lt;');
  });

  it('refuse une page sans titre ou sans description', () => {
    expect(() => readSummary('<title>Seul</title>')).toThrow('description');
    expect(() => readSummary('<meta name="description" content="Seule">')).toThrow('titre');
  });
});

describe('renderLlmsTxt', () => {
  it('résume le site pour les assistants IA : titre, introduction, puis les pages', () => {
    const text = renderLlmsTxt([
      { path: '/projets/hermes', title: 'Hermès', description: 'Des rappels.' },
      { path: '/', title: 'Accueil', description: 'Du code jusqu’au réseau.' },
    ]);

    expect(text.split('\n')).toEqual([
      `# ${SITE.author}`,
      '',
      '> Du code jusqu’au réseau.',
      '',
      '## Pages',
      '',
      `- [Accueil](${SITE.url}/): Du code jusqu’au réseau.`,
      `- [Hermès](${SITE.url}/projets/hermes): Des rappels.`,
      '',
    ]);
  });

  it('exige la page d’accueil, d’où vient l’introduction', () => {
    expect(() => renderLlmsTxt([])).toThrow('accueil');
  });
});

describe('renderSecurityTxt', () => {
  const lines = renderSecurityTxt(new Date('2026-12-22T15:30:00Z')).split('\n');

  it('indique où signaler une faille, comme le demande la RFC 9116', () => {
    expect(lines).toContain(`Contact: ${SITE.url}/contact`);
    expect(lines).toContain('Preferred-Languages: fr, en');
    expect(lines).toContain(`Canonical: ${SITE.url}/.well-known/security.txt`);
  });

  it('expire moins d’un an après la mise en ligne', () => {
    expect(lines).toContain('Expires: 2027-12-21T00:00:00.000Z');
  });
});
