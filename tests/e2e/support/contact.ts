import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';

export const VALID_MESSAGE = 'Bonjour, votre étude de cas sur Scrolly m’a donné une idée. En parler ?';

/** Une adresse unique par test, sur un domaine réservé aux exemples. */
export const uniqueEmail = () => `visiteur-${randomUUID()}@example.org`;

export async function fillForm(page: Page, values: { name: string; email: string; message: string }) {
  await page.getByLabel('Votre nom').fill(values.name);
  await page.getByLabel('Votre adresse e-mail').fill(values.email);
  await page.getByLabel('Votre message').fill(values.message);
}

export const send = (page: Page) => page.getByRole('button', { name: 'Envoyer le message' }).click();
