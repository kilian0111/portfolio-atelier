/** Demande l'heure à la base : une vraie question SQL, qui ne lit aucune donnée enregistrée. */
export async function askTheTime(
  database: D1Database,
): Promise<{ readonly clock: string; readonly computing: number }> {
  const { results, meta } = await database
    .prepare("SELECT strftime('%H:%M:%S', 'now') AS clock")
    .all<{ clock: string }>();
  const [answer] = results;
  if (!answer) throw new Error('la base a répondu à vide');
  return { clock: answer.clock, computing: meta.duration };
}
