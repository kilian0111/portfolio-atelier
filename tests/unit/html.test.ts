import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { escapeHtml } from '../../src/shared/html.ts';

describe('escapeHtml', () => {
  it('neutralise les caractères qui ont un sens en HTML', () => {
    expect(escapeHtml(`<b title="a" id='b'>&amp;</b>`)).toBe(
      '&lt;b title=&quot;a&quot; id=&#39;b&#39;&gt;&amp;amp;&lt;/b&gt;',
    );
  });

  it('laisse le reste tel quel, accents et emojis compris', () => {
    expect(escapeHtml('Développeur 🚀 à Lyon, 45 k€')).toBe('Développeur 🚀 à Lyon, 45 k€');
  });

  it('ne laisse jamais passer une balise ni une fin d’attribut', async () => {
    await fc.assert(
      fc.property(fc.string({ unit: 'binary' }), (text) => {
        expect(escapeHtml(text)).not.toMatch(/[<>"']/);
      }),
      { numRuns: 2000 },
    );
  });
});
