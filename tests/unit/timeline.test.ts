import { describe, expect, it } from 'vitest';
import { renderTimeline, type Span } from '../../src/shared/timeline.ts';

const barsOf = (html: string) =>
  [...html.matchAll(/<rect x="([^"]+)%" width="([^"]+)%"/g)].map(([, x, width]) => [
    Number(x),
    Number(width),
  ]);

const span = (start: number, duration: number, more: Partial<Span> = {}): Span => ({
  name: 'étape',
  text: 'durée',
  start,
  duration,
  ...more,
});

describe('la frise', () => {
  it('place chaque étape à l’échelle du temps', () => {
    expect(barsOf(renderTimeline([span(0, 10), span(10, 30)]))).toEqual([
      [0, 25],
      [25, 75],
    ]);
  });

  it('s’étend jusqu’à la fin de la dernière étape, même si une autre commence après elle', () => {
    expect(barsOf(renderTimeline([span(0, 100), span(20, 5)]))).toEqual([
      [0, 100],
      [20, 5],
    ]);
  });

  it('garde l’échelle qu’on lui donne : une suite interrompue s’arrête avant le bout', () => {
    expect(barsOf(renderTimeline([span(0, 50)], 200))).toEqual([[0, 25]]);
  });

  it('laisse voir une étape trop courte, sans la faire sortir du cadre', () => {
    expect(barsOf(renderTimeline([span(0, 100), span(100, 0)]))).toEqual([
      [0, 100],
      [99.4, 0.6],
    ]);
  });

  it('se dessine même si rien n’a duré', () => {
    expect(barsOf(renderTimeline([span(0, 0)]))).toEqual([[0, 0.6]]);
  });

  it('écrit le nom et la durée de chaque étape, sans jamais les lire comme du HTML', () => {
    const html = renderTimeline([span(0, 1, { name: 'l’aller <b>', text: '< 1 ms' })]);

    expect(html).toMatch(
      /^<li><span>l’aller &lt;b&gt;<\/span><svg .*<\/svg><span class="time">&lt; 1 ms<\/span><\/li>$/,
    );
  });

  it('laisse vide la ligne d’une étape qui n’a jamais commencé', () => {
    const html = renderTimeline([span(0, 10), { name: 'suite', text: 'non lancée' }]);

    expect(barsOf(html)).toEqual([[0, 100]]);
    expect(html).toMatch(
      /height="12"\/><\/svg><span class="time">durée<\/span><\/li><li><span>suite<\/span><svg [^>]*><line [^>]*\/><\/svg><span class="time">non lancée<\/span><\/li>$/,
    );
  });

  it('pose un signe au bout d’une étape, à sa fin exacte', () => {
    const html = renderTimeline([
      span(0, 10, { end: 'done' }),
      span(10, 20, { end: 'failed' }),
      span(30, 10),
    ]);

    expect(html.match(/<svg class="(done|failed)" x="[^"]+"/g)).toEqual([
      '<svg class="done" x="25%"',
      '<svg class="failed" x="75%"',
    ]);
  });
});
