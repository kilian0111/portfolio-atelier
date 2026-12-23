import { describe, expect, it } from 'vitest';
import { frenchTypography } from '../../src/shared/french-typography.ts';

const NBSP = '\u00A0';
const THIN = '\u202F';

describe('frenchTypography', () => {
  it.each([
    ['Le choix : simple', `Le choix${NBSP}: simple`],
    ['Vraiment ? Oui ! Bon ; bref', `Vraiment${THIN}? Oui${THIN}! Bon${THIN}; bref`],
    ['un « réseau » isolé', `un «${NBSP}réseau${NBSP}» isolé`],
    ['1 800 réseaux', `1${THIN}800 réseaux`],
    ['moins de 5 % en 40 ms, soit 3 413 Ko', `moins de 5${NBSP}% en 40${NBSP}ms, soit 3${THIN}413${NBSP}Ko`],
    ['après 12 mois, puis 7 jours', `après 12${NBSP}mois, puis 7${NBSP}jours`],
    ['en 4 min 24 ce jour-là', `en 4${NBSP}min${NBSP}24 ce jour-là`],
    ['éteinte à 23 heures', `éteinte à 23${NBSP}heures`],
    ['de 2019 – 2021 à 2026', `de 2019${NBSP}–${NBSP}2021 à 2026`],
    ["j'ai appris l'essentiel", 'j’ai appris l’essentiel'],
    ['aujourd&#39;hui', 'aujourd’hui'],
  ])('empêche les coupures dans « %s »', (text, expected) => {
    expect(frenchTypography(`<p>${text}</p>`)).toBe(`<p>${expected}</p>`);
  });

  it('recolle ce que la mise en forme du code a coupé', () => {
    expect(frenchTypography('<p>une étape\n    : la fin\n  ? Oui, «\n    là\n  », à 5\n  %</p>')).toBe(
      `<p>une étape${NBSP}: la fin${THIN}? Oui, «${NBSP}là${NBSP}», à 5${NBSP}%</p>`,
    );
  });

  it('corrige aussi l’apostrophe placée juste avant un lien', () => {
    expect(frenchTypography(`<p>l'<a href="/offre">analyse</a></p>`)).toBe(
      '<p>l’<a href="/offre">analyse</a></p>',
    );
  });

  it('ne touche ni aux balises ni à leurs attributs', () => {
    const html = `<a href="/?q=a : b" title="l'aide ?">ici</a>`;
    expect(frenchTypography(html)).toBe(html);
  });

  it.each(['pre', 'code', 'textarea', 'style', 'script'])('laisse intact le contenu de <%s>', (tag) => {
    const html = `<${tag} class="x">a : b ? 'c' 1 800</${tag}>`;
    expect(frenchTypography(html)).toBe(html);
  });

  it('reprend après un bloc de code', () => {
    expect(frenchTypography('<p><code>a : b</code> puis : fin</p>')).toBe(
      `<p><code>a : b</code> puis${NBSP}: fin</p>`,
    );
  });

  it('ne modifie pas un texte déjà correct', () => {
    const html = `<p>Déjà fait${NBSP}: rien à changer${THIN}!</p>`;
    expect(frenchTypography(html)).toBe(html);
  });
});
