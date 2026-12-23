import { expect, type Page } from '@playwright/test';
import { OFFER_FORM } from '../../../src/shared/offer-form.ts';

/** Une annonce avec un outil de chaque niveau, une question sur le poste, et une adresse sans espace. */
export const OFFER = `Développeur Java / Docker
CDI à Lyon. Python ou Angular apprécié.
https://exemple.fr/offres/developpeur-full-stack-java-docker-python-angular-h-f-lyon-cdi`;

export async function analyse(page: Page, offer: string) {
  await page.goto(OFFER_FORM.page);
  await page.getByLabel('Le texte de l’offre').fill(offer);
  await page.getByRole('button', { name: 'Analyser cette offre' }).click();
  await expect(page).toHaveURL(`${OFFER_FORM.action}#resultat`);
}
