import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = 'src/site';

const styles = readdirSync(ROOT, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.(?:css|astro)$/.test(file))
  .map((file) => readFileSync(join(ROOT, file), 'utf8'))
  .join('\n');

const defined = [...styles.matchAll(/@keyframes ([\w-]+)/g)].map(([, name = '']) => name);

const used = [...styles.matchAll(/animation-name: ([^;!]+)/g)]
  .flatMap(([, names = '']) => names.split(','))
  .map((name) => name.trim())
  .filter((name) => name !== 'none');

/** Toutes les feuilles de style du site sont réunies en une seule. */
describe('les animations', () => {
  it('ont chacune leur nom : la dernière du même nom remplacerait les autres', () => {
    const repeated = defined.filter((name, index) => defined.indexOf(name) !== index);

    expect(defined.length).toBeGreaterThan(10);
    expect(repeated).toEqual([]);
  });

  it('existent toutes, et servent toutes', () => {
    expect([...new Set(used)].sort()).toEqual([...defined].sort());
  });
});
