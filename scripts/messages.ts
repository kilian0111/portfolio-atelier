import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import {
  formatDeletion,
  formatMessages,
  parseCommand,
  toSql,
  USAGE,
  UsageError,
  type Command,
  type StoredMessage,
} from './lib/messages-cli.ts';

const wrangler = fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url));

/** Lancé sans interpréteur de commandes : le SQL est transmis tel quel, guillemets compris. */
async function run(command: Command): Promise<readonly StoredMessage[]> {
  const args = [wrangler, 'd1', 'execute', 'portfolio', `--${command.target}`, '--json', '--command'];
  const { stdout } = await promisify(execFile)(process.execPath, [...args, toSql(command)], {
    maxBuffer: 64 * 1024 * 1024,
  });
  const [answer] = JSON.parse(stdout) as { results: StoredMessage[] }[];
  if (!answer) throw new Error('Réponse vide de Wrangler.');
  return answer.results;
}

function format(command: Command, rows: readonly StoredMessage[]): string {
  if (command.action === 'list') return formatMessages(rows);
  if (command.action === 'export') return JSON.stringify(rows, null, 2);
  return formatDeletion(rows.length);
}

try {
  const command = parseCommand(process.argv.slice(2));
  console.log(format(command, await run(command)));
} catch (error) {
  console.error(error instanceof UsageError ? `${error.message}\n\n${USAGE}` : error);
  process.exitCode = 1;
}
