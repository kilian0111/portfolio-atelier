/** Complète les types générés par « npm run types » avec les secrets facultatifs. */
interface Env {
  /** Webhook Discord prévenu à chaque message, sans aucune donnée du visiteur. */
  NOTIFICATION_WEBHOOK_URL?: string;
}
