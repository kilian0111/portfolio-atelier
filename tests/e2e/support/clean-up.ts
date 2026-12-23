import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const wrangler = fileURLToPath(new URL('../../../node_modules/wrangler/bin/wrangler.js', import.meta.url));
const REMOVE_TEST_MESSAGES = "DELETE FROM contact_messages WHERE email LIKE 'visiteur-%@example.org'";

/** Retire de la base locale les messages écrits par les tests. */
export default async function cleanUp(): Promise<void> {
  const args = ['d1', 'execute', 'portfolio', '--local', '--command', REMOVE_TEST_MESSAGES];
  await promisify(execFile)(process.execPath, [wrangler, ...args]);
}
