import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { analyseOffer } from '../../../src/offer/analysis.ts';
import { EXAMPLE_OFFER } from '../../../src/offer/example.ts';
import { renderAnswers, renderOffer } from '../../../src/offer/markup.ts';

const offer = (text: string) => renderOffer(analyseOffer(text).pieces);
const answers = (text: string) => renderAnswers(analyseOffer(text).cited);
const visibleText = (html: string) =>
  html
    .replace(/<[^>]+>/g, '')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&amp;', '&');

describe('le texte de l’offre', () => {
  it('entoure chaque outil reconnu, avec son niveau', () => {
    expect(offer('Du Java et du Docker.')).toBe(
      'Du <mark class="work">Java</mark> et du <mark class="project">Docker</mark>.',
    );
    expect(offer('Symfony, Kubernetes')).toBe(
      '<mark class="tried">Symfony</mark>, <mark class="absent">Kubernetes</mark>',
    );
  });

  it('entoure aussi les questions sur le poste', () => {
    expect(offer('CDI')).toBe('<mark class="answer">CDI</mark>');
  });

  it('affiche tel quel un texte qui contient du code', () => {
    const html = offer('<script>alert("Java")</script> & <img src=x onerror=alert(1)>');

    expect(html).toContain(
      '&lt;script&gt;alert(&quot;<mark class="work">Java</mark>&quot;)&lt;/script&gt; &amp;',
    );
    expect(html.replace(/<\/?mark[^>]*>/g, '')).not.toMatch(/[<>]/);
  });

  it('ne perd et n’ajoute aucun caractère', async () => {
    const word = fc.constantFrom('Java', 'Vue', '<b>', '&amp;', '"CDI"', "l'API", '\n', ' ', 'é');
    await fc.assert(
      fc.property(fc.array(fc.oneof(word, fc.string()), { maxLength: 30 }), (words) => {
        const text = words.join('');
        expect(visibleText(offer(text))).toBe(text);
      }),
      { numRuns: 2000 },
    );
  });
});

describe('les réponses', () => {
  it('range les outils cités du mieux connu au jamais vu, puis les questions sur le poste', () => {
    const titles = [...answers(EXAMPLE_OFFER).matchAll(/<h3[^>]*>([^<]+)</g)].map(([, title]) => title);

    expect(titles).toEqual(['Pratiqué au travail', 'Pratiqué en projet', 'Absent de mon CV', 'Le poste']);
    expect([...answers('Symfony').matchAll(/<h3[^>]*>([^<]+)</g)].map(([, title]) => title)).toEqual([
      'Essayé',
    ]);
  });

  it('donne la preuve de chaque outil, et la page qui la montre', () => {
    const html = answers('Java');

    expect(html).toContain('<dt><a href="/projets/hermes">Java</a></dt>');
    expect(html).toContain('<dd>Trois ans sur Hermès, le logiciel où un groupe suit ses clients.</dd>');
  });

  it('ne promet pas de page quand il n’y en a pas', () => {
    expect(answers('Kubernetes')).toContain('<dt>Kubernetes</dt>');
  });

  it('ne cite que ce que l’offre demande', () => {
    expect(answers('Java').match(/<dt>/g)).toHaveLength(1);
    expect(answers('Rien de connu ici.')).toBe('');
  });

  it('relie chaque partie à son titre', () => {
    const html = answers(EXAMPLE_OFFER);
    const ids = (pattern: RegExp) => [...html.matchAll(pattern)].map(([, id]) => id);

    expect(ids(/<section class="\w+" aria-labelledby="([\w-]+)">/g)).toEqual(ids(/<h3 id="([\w-]+)">/g));
    expect(new Set(ids(/<h3 id="([\w-]+)">/g)).size).toBe(4);
  });

  it('n’écrit rien entre deux réponses', () => {
    expect(answers('Java, Vue.js, CDI et Lyon').replace(/<div>.*?<\/div>/g, '')).toBe(
      '<section class="work" aria-labelledby="niveau-work"><h3 id="niveau-work">Pratiqué au travail</h3><dl></dl></section>' +
        '<section class="answer" aria-labelledby="niveau-answer"><h3 id="niveau-answer">Le poste</h3><dl></dl></section>',
    );
  });

  it('ne laisse aucun texte ouvrir une balise', () => {
    expect(answers(EXAMPLE_OFFER).replace(/<\/?(?:section|h3|dl|div|dt|dd|a)\b[^<>]*>/g, '')).not.toMatch(
      /[<>]/,
    );
  });
});
