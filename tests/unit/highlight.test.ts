import { describe, expect, it } from 'vitest';
import { highlight } from '../../src/site/lib/highlight.ts';

const textOf = (html: string) =>
  html
    .replace(/<[^>]+>/g, '')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&amp;', '&');

describe('la coloration du code', () => {
  it('distingue les commentaires, les textes et les mots du langage', () => {
    expect(highlight("const nom = 'Ada'; // une personne", 'ts')).toBe(
      '<b>const</b> nom = <span class="string">&#39;Ada&#39;</span>; <span class="comment">// une personne</span>',
    );
  });

  it('ne lit pas de commentaire ni de mot du langage à l’intérieur d’un texte', () => {
    expect(highlight('fetch("https://exemple.fr/return")', 'ts')).toBe(
      'fetch(<span class="string">&quot;https://exemple.fr/return&quot;</span>)',
    );
  });

  it('ne prend pas l’apostrophe d’un commentaire pour le début d’un texte', () => {
    expect(highlight("/** Ce qu'elle\n * a traversé. */ f();", 'ts')).toBe(
      '<span class="comment">/** Ce qu&#39;elle\n * a traversé. */</span> f();',
    );
    expect(highlight("f(); // l'aide", 'ts')).toBe('f(); <span class="comment">// l&#39;aide</span>');
  });

  it('ne coupe pas un nom qui commence comme un mot du langage', () => {
    expect(highlight('constant + asyncTask + isNew', 'ts')).toBe('constant + asyncTask + isNew');
  });

  it('met en avant les clés d’un fichier YAML', () => {
    expect(highlight('test:\n  needs: build # après', 'yaml')).toBe(
      '<b>test</b>:\n  <b>needs</b>: build <span class="comment"># après</span>',
    );
  });

  it('laisse le code intact, quel qu’il soit', () => {
    const code = "if (a < b && c > d) return `${a}`; // l'esperluette &amp; reste";

    expect(textOf(highlight(code, 'ts'))).toBe(code);
    expect(highlight('<script>', 'ts')).toBe('&lt;script&gt;');
  });
});
