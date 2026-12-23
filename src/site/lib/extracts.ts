import { format } from 'prettier';

/** Les extraits de code montrés sur le site. Ceux qui viennent d'un dépôt privé sont abrégés, et la page le dit. */
export const EXTRACTS = {
  /** Hermès : le principe seulement, le code appartient à l'entreprise. */
  hermesTabs: `// Prévient les autres onglets…
localStorage.setItem('rappels', JSON.stringify(rappels));

// …puis celui-ci, que le navigateur oublie.
window.dispatchEvent(new CustomEvent('rappels-modifies'));`,

  scrollyPipeline: `test:
  needs: build
  steps:
    - run: docker run --rm -i scrolly-back-preprod-test pnpm test

lint:
  needs: test
  steps:
    - run: docker run --rm -i scrolly-back-preprod-test pnpm lint

migration:
  needs: lint

deploy:
  needs: migration`,

  eclairOffline: `services:
  app:
    networks: [isolated]
  mongo:
    networks: [isolated]

networks:
  isolated:
    internal: true`,

  eclairAttack: `const sid = await openPollingSession();

// Un envoi ordinaire est accepté.
expect(await postChunks(sid, ['3'])).toEqual({ status: 200, body: 'ok', reset: false });

// Coupé en 50 000 morceaux, il est refusé…
const attack = await postChunks(sid, Array.from({ length: 50_000 }, () => 'a'));
expect(attack.status).not.toBe(200);

// …et le serveur répond toujours aux autres.
await stillServing();`,

  /** Ce site : le défaut du 23 décembre 2026. La ligne d'après est celle de « connection.ts ». */
  roundTripFix: `// Ce que Cloudflare envoie en HTTP/3.
const known = { clientTcpRtt: 0, clientQuicRtt: 7 };

// Avant : « ?? » garde le zéro, sans regarder plus loin.
readDuration(known['clientTcpRtt'] ?? known['clientQuicRtt']);

// Après : zéro ne compte pas, on lit donc la suivante.
readDuration(known['clientTcpRtt']) ?? readDuration(known['clientQuicRtt']);`,
} as const;

/** Une fonction telle qu'elle est écrite dans son fichier : l'extrait ne peut donc pas vieillir. */
export function cutFunction(source: string, name: string): string {
  const [extract] =
    new RegExp(String.raw`(?:/\*\*[^\n]*\*/\n)?export (?:async )?function ${name}\([\s\S]*?\n}`).exec(
      source,
    ) ?? [];
  if (!extract) throw new Error(`fonction introuvable : ${name}`);
  return extract;
}

/** Ce qui tient sur une ligne d'un cadre de code, sur un ordinateur. */
const FRAME_WIDTH = 66;

/** Le cadre est plus étroit qu'un éditeur : ses longues lignes se coupent là où un développeur les couperait. */
export async function fitToFrame(code: string): Promise<string> {
  const fitted = await format(code, { parser: 'typescript', singleQuote: true, printWidth: FRAME_WIDTH });
  return fitted.trimEnd();
}
