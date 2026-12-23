/** Partie pure de « npm run messages » : comprendre la commande, écrire le SQL, mettre en forme. */

type Action =
  | { readonly action: 'list' }
  | { readonly action: 'export'; readonly email: string }
  | { readonly action: 'delete'; readonly id: string }
  | { readonly action: 'delete-from'; readonly email: string };

export type Command = Action & { readonly target: 'local' | 'remote' };

export interface StoredMessage {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly body: string;
  readonly received_at: string;
}

export class UsageError extends Error {}

export const USAGE = `Lire les messages reçus par le formulaire de contact.

  npm run messages                             Lister les messages
  npm run messages -- exporter <e-mail>        Exporter les messages d'une personne (droit d'accès)
  npm run messages -- supprimer <identifiant>  Supprimer un message
  npm run messages -- supprimer <e-mail>       Supprimer tous les messages d'une personne (droit à l'effacement)

  Ajoutez --local pour viser la base de développement.`;

const UUID = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/;
const LOOKS_LIKE_EMAIL = /^\S+@\S+$/;

export function parseCommand(args: readonly string[]): Command {
  const words = args.filter((arg) => arg !== '--local');
  const action = recognize(words);
  if (!action) throw new UsageError(`Commande non reconnue : ${args.join(' ')}`);
  return { ...action, target: words.length < args.length ? 'local' : 'remote' };
}

function recognize([verb, subject = '', ...extra]: readonly string[]): Action | undefined {
  if (extra.length > 0) return undefined;
  if (verb === undefined) return { action: 'list' };
  if (LOOKS_LIKE_EMAIL.test(subject)) return actionOnPerson(verb, subject);
  if (verb === 'supprimer' && UUID.test(subject)) return { action: 'delete', id: subject };
  return undefined;
}

function actionOnPerson(verb: string, email: string): Action | undefined {
  if (verb === 'exporter') return { action: 'export', email };
  if (verb === 'supprimer') return { action: 'delete-from', email };
  return undefined;
}

export function toSql(command: Command): string {
  switch (command.action) {
    case 'list':
      return 'SELECT * FROM contact_messages ORDER BY received_at DESC';
    case 'export':
      return `SELECT * FROM contact_messages WHERE ${sentBy(command.email)} ORDER BY received_at DESC`;
    case 'delete':
      return `DELETE FROM contact_messages WHERE id = ${sqlText(command.id)} RETURNING id`;
    case 'delete-from':
      return `DELETE FROM contact_messages WHERE ${sentBy(command.email)} RETURNING id`;
  }
}

/** « wrangler d1 execute » n'accepte pas de paramètres liés : le texte est donc échappé ici. */
export function sqlText(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

export function formatMessages(messages: readonly StoredMessage[]): string {
  if (messages.length === 0) return 'Aucun message.';
  const count = `${messages.length} message${messages.length > 1 ? 's' : ''}`;
  return [count, ...messages.map(formatMessage)].join('\n\n');
}

export function formatDeletion(count: number): string {
  if (count === 0) return 'Aucun message ne correspond : rien n’a été supprimé.';
  return count === 1 ? '1 message supprimé.' : `${count} messages supprimés.`;
}

const parisTime = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Europe/Paris',
});

function formatMessage({ id, name, email, body, received_at }: StoredMessage): string {
  return [
    `${parisTime.format(new Date(received_at))}  ${name} <${email}>`,
    ...body.split('\n').map((line) => `  ${line}`),
    `  Supprimer : npm run messages -- supprimer ${id}`,
  ].join('\n');
}

function sentBy(email: string): string {
  return `lower(email) = lower(${sqlText(email)})`;
}
