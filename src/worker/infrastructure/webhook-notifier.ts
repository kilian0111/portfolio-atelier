import type { Notifier } from '../application/ports.ts';

const TIMEOUT_MS = 5000;

/** Prévient sans faire attendre le visiteur. Sans adresse configurée, ne fait rien. */
export function webhookNotifier(
  url: string | undefined,
  runInBackground: (task: Promise<void>) => void,
): Notifier {
  return {
    messageReceived() {
      if (url) runInBackground(notify(url));
    },
  };
}

async function notify(url: string): Promise<void> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // Aucune donnée du visiteur : le message se lit depuis la base, pas chez un tiers.
    body: JSON.stringify({ content: 'Nouveau message sur le portfolio. Pour le lire : npm run messages' }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).catch(() => undefined);

  // L'adresse du webhook contient un jeton : elle ne doit pas apparaître dans les journaux.
  if (!response?.ok) {
    console.error(
      JSON.stringify({ event: 'notification.failed', status: response?.status ?? 'unreachable' }),
    );
  }
}
