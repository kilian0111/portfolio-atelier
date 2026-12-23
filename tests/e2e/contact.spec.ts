import { waitForFullWindow } from '../support/rate-limit-window.ts';
import { fillForm, send, uniqueEmail, VALID_MESSAGE } from './support/contact.ts';
import { expect, test } from './support/test.ts';

/** Accepté par le contrôle du navigateur, refusé par le serveur. */
const REFUSED = { name: '  ', email: 'ada@example', message: ' '.repeat(25) };

test.beforeEach(({ page }) => page.goto('/contact'));

test('un message valide mène à la page de remerciement', async ({ page }) => {
  await fillForm(page, { name: 'Ada Lovelace', email: uniqueEmail(), message: VALID_MESSAGE });
  await send(page);

  await expect(page).toHaveURL('/contact/merci');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Message envoyé');

  // Actualiser la page ne renvoie pas le message : le navigateur ne pose même pas la question.
  const [request] = await Promise.all([page.waitForRequest('**/contact/merci'), page.reload()]);
  expect(request.method()).toBe('GET');
});

test('le navigateur arrête un formulaire incomplet avant l’envoi', async ({ page }) => {
  await page.getByLabel('Votre nom').fill('Ada');
  await send(page);

  await expect(page).toHaveURL('/contact');
  await expect(page.getByLabel('Votre adresse e-mail')).toBeFocused();
});

test('un refus explique chaque erreur, puis laisse corriger', async ({ page }) => {
  await fillForm(page, REFUSED);
  await send(page);

  await expect(page).toHaveTitle(/^Erreur : /);
  await expect(page.getByRole('alert')).toBeFocused();
  await expect(page.getByRole('alert')).toContainText('Corrigez les champs signalés');
  for (const label of ['Votre nom', 'Votre adresse e-mail', 'Votre message']) {
    await expect(page.getByLabel(label)).toHaveAttribute('aria-invalid', 'true');
  }
  await expect(page.getByLabel('Votre nom')).toHaveAccessibleDescription('Indiquez votre nom.');
  await expect(page.getByLabel('Votre adresse e-mail')).toHaveValue(REFUSED.email);

  await fillForm(page, { name: 'Ada Lovelace', email: uniqueEmail(), message: VALID_MESSAGE });
  await send(page);
  await expect(page).toHaveURL('/contact/merci');
});

test('trop d’envois : le visiteur garde son texte et sait quand réessayer', async ({ page }) => {
  await fillForm(page, { ...REFUSED, name: 'Ada Lovelace', message: VALID_MESSAGE });
  await waitForFullWindow(10_000);
  for (let attempt = 1; attempt <= 6; attempt++) {
    await Promise.all([page.waitForEvent('framenavigated'), send(page)]);
  }

  await expect(page.getByRole('alert')).toContainText('renvoyez-le dans une minute');
  await expect(page.getByLabel('Votre message')).toHaveValue(VALID_MESSAGE);
});

test('du code saisi dans le formulaire reste du texte', async ({ page }) => {
  const attack = '"><script>document.title = "piraté"</script>';
  await fillForm(page, {
    name: attack,
    email: 'ada@example',
    message: `</textarea>${attack} ${VALID_MESSAGE}`,
  });
  await send(page);

  await expect(page.getByLabel('Votre nom')).toHaveValue(attack);
  await expect(page.getByLabel('Votre message')).toHaveValue(`</textarea>${attack} ${VALID_MESSAGE}`);
  await expect(page.locator('script')).toHaveCount(0);
  await expect(page).toHaveTitle(/^Erreur : /);
});

test('le champ piège n’existe ni pour l’œil ni pour le clavier', async ({ page, browserName }) => {
  const trap = page.locator('#website');
  expect((await trap.locator('..').boundingBox())?.width).toBeLessThanOrEqual(1);
  await expect(page.getByRole('textbox')).toHaveCount(3);

  test.skip(browserName === 'webkit', 'Safari ne place pas les liens dans le parcours de la touche Tab.');
  await page.getByLabel('Votre message').focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'En savoir plus' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Envoyer le message' })).toBeFocused();
});

test.describe('sans JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('tout le parcours fonctionne', async ({ page }) => {
    await fillForm(page, { name: 'Ada Lovelace', email: uniqueEmail(), message: VALID_MESSAGE });
    await send(page);

    await expect(page).toHaveURL('/contact/merci');
  });
});
