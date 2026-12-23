/** Copie le code du site dans un dépôt public : un commit par version, sans l'historique de travail. */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

interface Copy {
  /** Le dépôt de travail. */
  readonly cwd: string;
  /** Adresse du dépôt public. */
  readonly remote: string;
  readonly title: string;
}

/** Dependabot propose ses mises à jour au dépôt de travail : la copie n'a pas à les recevoir aussi. */
const PRIVATE_FILES = ['.github/dependabot.yml'];

export function publishCopy({ cwd, remote, title }: Copy): 'published' | 'unchanged' {
  // Un index à part : les fichiers et l'index du dépôt de travail ne bougent pas.
  const scratch = mkdtempSync(join(tmpdir(), 'index-'));
  const env = { ...process.env, GIT_INDEX_FILE: join(scratch, 'index') };
  const git = (args: readonly string[], options = {}) =>
    execFileSync('git', args, { cwd, encoding: 'utf8', ...options }).trim();
  try {
    refuseUnfinishedWork(git);
    git(['read-tree', 'main'], { env });
    git(['rm', '--cached', '--quiet', '--ignore-unmatch', '--', ...PRIVATE_FILES], { env });
    const tree = git(['write-tree'], { env });

    const [previous] = git(['ls-remote', remote, 'refs/heads/main']).split('\t');
    if (previous) git(['fetch', '--quiet', '--no-tags', remote, previous]);
    if (previous && git(['rev-parse', `${previous}^{tree}`]) === tree) return 'unchanged';

    const parent = previous ? ['-p', previous] : [];
    const version = git(['commit-tree', tree, ...parent, '-m', title]);
    git(['push', '--quiet', remote, `${version}:refs/heads/main`]);
    return 'published';
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

function refuseUnfinishedWork(git: (args: readonly string[]) => string) {
  if (git(['status', '--porcelain'])) throw new Error('Des fichiers ne sont pas enregistrés dans git.');
  if (git(['branch', '--show-current']) !== 'main') throw new Error('Seule la branche « main » se publie.');
  if (!git(['config', 'user.email']).endsWith('@users.noreply.github.com')) {
    throw new Error(
      'git doit signer avec l’adresse « noreply » de GitHub, pas avec une adresse personnelle.',
    );
  }
}
