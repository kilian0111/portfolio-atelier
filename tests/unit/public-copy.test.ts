import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { publishCopy } from '../../scripts/lib/public-copy.ts';

let root: string;
let work: string;
let remote: string;

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

function write(path: string, text: string) {
  mkdirSync(dirname(join(work, path)), { recursive: true });
  writeFileSync(join(work, path), text);
}

function commit(message: string) {
  git(work, 'add', '--all');
  git(work, 'commit', '--quiet', '--message', message);
}

const publish = (title = 'Version du 23 décembre 2026') => publishCopy({ cwd: work, remote, title });
const published = (...args: string[]) => git(remote, ...args);

/** De vrais dépôts git, dans un dossier jetable. */
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'copie-'));
  [work, remote] = [join(root, 'travail'), join(root, 'public.git')];
  execFileSync('git', ['init', '--quiet', '--initial-branch=main', work]);
  execFileSync('git', ['init', '--quiet', '--bare', '--initial-branch=main', remote]);
  git(work, 'config', 'user.name', 'Kilian');
  git(work, 'config', 'user.email', '1+kilian@users.noreply.github.com');
  git(work, 'config', 'commit.gpgsign', 'false');
  write('README.md', 'brouillon');
  commit('premier essai');
  write('README.md', 'le site');
  write('.github/dependabot.yml', 'version: 2');
  write('.github/workflows/ci.yml', 'name: ci');
  commit('au propre');
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('la copie publique du code', () => {
  it('ne montre que la dernière version, sans l’historique de travail', () => {
    expect(publish()).toBe('published');

    expect(published('log', '--format=%s')).toBe('Version du 23 décembre 2026');
    expect(published('show', 'main:README.md')).toBe('le site');
  });

  it('laisse de côté ce qui ne sert qu’au dépôt de travail', () => {
    publish();

    expect(published('ls-tree', '-r', '--name-only', 'main').split('\n')).toEqual([
      '.github/workflows/ci.yml',
      'README.md',
    ]);
  });

  it('ajoute une version à la suite de la précédente', () => {
    publish('Version 1');
    write('README.md', 'le site, en mieux');
    commit('mieux');

    expect(publish('Version 2')).toBe('published');
    expect(published('log', '--format=%s').split('\n')).toEqual(['Version 2', 'Version 1']);
  });

  it('ne publie rien quand rien n’a changé', () => {
    publish('Version 1');

    expect(publish('Version 2')).toBe('unchanged');
    expect(published('log', '--format=%s')).toBe('Version 1');
  });

  it('refuse un travail en cours, qui n’a pas été vérifié', () => {
    write('README.md', 'à moitié écrit');

    expect(() => publish()).toThrow('Des fichiers ne sont pas enregistrés dans git.');
    expect(() => published('rev-parse', 'main')).toThrow();
  });

  it('refuse une autre branche que celle du site publié', () => {
    git(work, 'switch', '--quiet', '--create', 'essai');

    expect(() => publish()).toThrow('Seule la branche « main » se publie.');
  });

  it('refuse de signer avec une adresse e-mail personnelle', () => {
    git(work, 'config', 'user.email', 'kilian@exemple.fr');

    expect(() => publish()).toThrow('noreply');
  });

  it('ne touche ni aux fichiers, ni aux branches du dépôt de travail', () => {
    const before = [
      git(work, 'status', '--porcelain'),
      git(work, 'rev-parse', 'HEAD'),
      git(work, 'branch', '--all'),
    ];
    publish();

    expect([
      git(work, 'status', '--porcelain'),
      git(work, 'rev-parse', 'HEAD'),
      git(work, 'branch', '--all'),
    ]).toEqual(before);
  });
});
