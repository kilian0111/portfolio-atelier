import { OFFER_FORM } from '../../src/shared/offer-form.ts';
import { analyse, OFFER } from './support/offer.ts';
import { expect, test } from './support/test.ts';

test('de l’accueil à la réponse : l’offre collée est analysée, preuves à l’appui', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Comparez-la à mon parcours' }).click();
  await page.getByLabel('Le texte de l’offre').fill(OFFER);
  await page.getByRole('button', { name: 'Analyser cette offre' }).click();

  await expect(page).toHaveURL(`${OFFER_FORM.action}#resultat`);
  await expect(page).toHaveTitle(/^Votre offre analysée/);
  await expect(page.getByRole('heading', { name: 'Votre offre', exact: true })).toBeInViewport();
  await expect(page.locator('#bilan')).toHaveText(
    /^J’ai reconnu 4 outils ou méthodes\s: 1 pratiqué au travail, 1 pratiqué en projet, 1 essayé et 1 absent de mon CV\.$/,
  );
  await expect(page.locator('#texte mark')).toHaveText([
    'Java',
    'Docker',
    'CDI',
    'Lyon',
    'Python',
    'Angular',
  ]);

  await page.locator('#reponses').getByRole('link', { name: 'Java' }).click();
  await expect(page).toHaveURL('/projets/hermes');
});

test('le bouton « Précédent » ramène de la preuve à l’offre analysée', async ({
  page,
  context,
  browserName,
}) => {
  await analyse(page, OFFER);
  await page.locator('#reponses').getByRole('link', { name: 'Java' }).click();
  await expect(page).toHaveURL('/projets/hermes');

  // Le réseau coupé, seule la page gardée par le navigateur peut revenir.
  // Ici, le moteur de Safari ne la garde pas : il redemande le même calcul.
  await context.setOffline(browserName !== 'webkit');
  await page.goBack();
  await expect(page.locator('#texte mark')).toHaveText([
    'Java',
    'Docker',
    'CDI',
    'Lyon',
    'Python',
    'Angular',
  ]);
});

test('le texte reste dans le formulaire, pour le corriger et recommencer', async ({ page }) => {
  await analyse(page, OFFER);
  const field = page.getByLabel('Le texte de l’offre');
  await expect(field).toHaveValue(OFFER);

  await field.fill('Symfony');
  await page.getByRole('button', { name: 'Analyser cette offre' }).click();
  await expect(page.locator('#texte mark')).toHaveText(['Symfony']);
});

test('un formulaire vide ne part pas, et la page de résultat rouverte ramène au formulaire', async ({
  page,
}) => {
  await page.goto('/offre');
  await page.getByRole('button', { name: 'Analyser cette offre' }).click();
  await expect(page).toHaveURL('/offre');
  await expect(page.getByLabel('Le texte de l’offre')).toBeFocused();

  await page.goto(OFFER_FORM.action);
  await expect(page).toHaveURL('/offre');
});

test('du code collé dans l’offre reste du texte', async ({ page }) => {
  const attack = `</textarea><script>document.title = 'piraté'</script><img src=x onerror="document.title='piraté'"> Java`;
  await analyse(page, attack);

  await expect(page.locator('#texte')).toHaveText(attack);
  await expect(page.getByLabel('Le texte de l’offre')).toHaveValue(attack);
  await expect(page.locator('script, main img')).toHaveCount(0);
  await expect(page).toHaveTitle(/^Votre offre analysée/);
});

test('une longue offre ne déborde pas d’un petit écran, et aucun signe ne passe seul à la ligne', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await analyse(page, `${OFFER}\n${'Développement piloté par les tests, intégration continue. '.repeat(20)}`);

  const { overflow, orphans } = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    // Un repère coupé en deux lignes garde un mot à côté de son signe : sa dernière partie est plus large.
    orphans: [...document.querySelectorAll('#texte mark:not(.answer)')].filter((mark) => {
      const last = [...mark.getClientRects()].at(-1);
      return last !== undefined && last.width < 1.6 * parseFloat(getComputedStyle(mark).fontSize);
    }).length,
  }));
  expect(overflow).toBeLessThanOrEqual(0);
  expect(orphans).toBe(0);
});

test.describe('sans JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('l’analyse fonctionne', async ({ page }) => {
    await analyse(page, 'Vue.js');

    await expect(page.locator('#texte mark')).toHaveText(['Vue.js']);
  });
});
