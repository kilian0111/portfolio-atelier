/** Journalise une panne sans jamais y joindre la requête : elle contient des données personnelles. */
export function logFailure(event: string, error: unknown): void {
  console.error(JSON.stringify({ event, error: String(error) }));
}
