import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fillForm, send, uniqueEmail, VALID_MESSAGE } from './support/contact.ts';
import { expect, test } from './support/test.ts';

/** « npm run messages », tel que le propriétaire du site le lance. */
async function messages(...args: string[]): Promise<string> {
  const { stdout } = await promisify(execFile)(process.execPath, ['scripts/messages.ts', ...args, '--local']);
  return stdout;
}

test('un message envoyé depuis le site se lit, s’exporte et s’efface dans le terminal', async ({ page }) => {
  // Wrangler redémarre à chaque commande.
  test.slow();
  const email = uniqueEmail();
  await page.goto('/contact');
  await fillForm(page, { name: 'Ada Lovelace', email, message: VALID_MESSAGE });
  await send(page);
  await expect(page).toHaveURL('/contact/merci');

  const list = await messages();
  expect(list).toContain(email);
  expect(list).toContain(VALID_MESSAGE);

  expect(JSON.parse(await messages('exporter', email))).toMatchObject([
    { name: 'Ada Lovelace', email, body: VALID_MESSAGE },
  ]);

  expect(await messages('supprimer', email)).toContain('1 message supprimé');
  expect(await messages()).not.toContain(email);
});
