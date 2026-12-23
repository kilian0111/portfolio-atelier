const WINDOW_MS = 60_000;

/**
 * En local, la limite de débit repart de zéro à chaque minute d'horloge.
 * S'il reste trop peu de temps pour toute la série d'envois, on attend la minute suivante :
 * sinon, la série serait comptée en deux fois et le test échouerait au hasard.
 */
export async function waitForFullWindow(seriesMs: number): Promise<void> {
  const remaining = WINDOW_MS - (Date.now() % WINDOW_MS);
  if (remaining < seriesMs) await new Promise((resolve) => setTimeout(resolve, remaining + 100));
}
