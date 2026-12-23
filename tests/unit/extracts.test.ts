import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cutFunction, EXTRACTS, fitToFrame } from '../../src/site/lib/extracts.ts';

describe('les extraits de code', () => {
  it('prennent une fonction entière dans son fichier, commentaire compris', () => {
    const source =
      'const a = 1;\n\n/** Double. */\nexport function double(x) {\n  return 2 * x;\n}\n\nconst b = 2;\n';

    expect(cutFunction(source, 'double')).toBe(
      '/** Double. */\nexport function double(x) {\n  return 2 * x;\n}',
    );
  });

  it('prennent aussi une fonction sans commentaire, ou asynchrone', () => {
    expect(cutFunction('const a = 1;\nexport function f() {\n  return a;\n}\n', 'f')).toBe(
      'export function f() {\n  return a;\n}',
    );
    expect(cutFunction('export async function g() {\n  await a;\n}\n', 'g')).toBe(
      'export async function g() {\n  await a;\n}',
    );
  });

  it('coupent une longue ligne là où un développeur la couperait, sans rien changer d’autre', async () => {
    const code = 'export const place = (first: Point, second: Point): Point => middle(first, second);';

    expect(await fitToFrame(code)).toBe(
      'export const place = (first: Point, second: Point): Point =>\n  middle(first, second);',
    );
    expect(await fitToFrame("const a = 'court';")).toBe("const a = 'court';");
  });

  it('refusent de montrer une fonction qui n’existe plus', () => {
    expect(() => cutFunction('const a = 1;', 'double')).toThrow('double');
  });

  it.each([
    ['src/site/lib/isometric.ts', 'project'],
    ['src/worker/http/request-page.ts', 'renderRequestPage'],
  ])('trouvent encore dans %s la fonction que montre le site', (file, name) => {
    expect(cutFunction(readFileSync(file, 'utf8'), name)).toContain('return ');
  });

  it.each(Object.entries(EXTRACTS))(
    '« %s » ne dévoile ni secret, ni nom de machine, ni adresse',
    (_, code) => {
      expect(code).not.toMatch(/secret|password|token|\.fr\b|https?:|\b\d{1,3}(\.\d{1,3}){3}\b/i);
    },
  );
});
