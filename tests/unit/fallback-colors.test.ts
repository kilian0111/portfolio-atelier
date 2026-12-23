import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { withFallbackColors } from '../../src/site/lib/fallback-colors.ts';

const CONDITION = '@supports not (color: light-dark(#000, #fff))';

/** Les règles ajoutées, sans espaces ni retours à la ligne superflus. */
const added = (css: string) => withFallbackColors(css).slice(css.length).replace(/\s+/g, ' ').trim();

describe('withFallbackColors', () => {
  it('donne aux anciens navigateurs les couleurs du plan, et les sombres aux parties sous tension', () => {
    expect(added(':root { --ink: light-dark(#111, #eee); }')).toBe(
      `${CONDITION} { :root { color-scheme: light; --ink: #111; } .powered { --ink: #eee; } }`,
    );
  });

  it('garde les parenthèses et les virgules d’une couleur', () => {
    expect(added(':root { --glass: light-dark(rgb(255 255 255 / 45%), rgba(255, 255, 255, 0.07)); }')).toBe(
      `${CONDITION} { :root { color-scheme: light; --glass: rgb(255 255 255 / 45%); } ` +
        `.powered { --glass: rgba(255, 255, 255, 0.07); } }`,
    );
  });

  it('fait passer le sombre d’une partie sous tension avant celui de la page', () => {
    const css = `
      :root { --paper: light-dark(#e3e7e3, #101315); }
      .powered { --paper: light-dark(#fbfaf4, #070a12); }`;

    expect(added(css)).toBe(
      `${CONDITION} { :root { color-scheme: light; --paper: #e3e7e3; } .powered { --paper: #070a12; } }`,
    );
  });

  it('laisse intacte une feuille qui n’a pas de couleur à deux valeurs', () => {
    expect(withFallbackColors('a { color: red }')).toBe('a { color: red }');
  });

  it('n’oublie aucune couleur du site', () => {
    const css = readFileSync('src/site/styles/global.css', 'utf8');
    const names = new Set([...css.matchAll(/(--[\w-]+): light-dark\(/g)].map(([, name]) => name));
    const [plan = '', powered = ''] = added(css).split('.powered {');

    expect(names.size).toBeGreaterThan(20);
    for (const name of names) {
      expect(plan, name).toMatch(new RegExp(`${name}: [^;]+;`));
      expect(powered, name).toMatch(new RegExp(`${name}: [^;]+;`));
    }
  });
});
