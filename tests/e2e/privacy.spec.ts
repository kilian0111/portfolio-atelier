import { SITE } from '../../src/shared/site.ts';
import { fillForm, send, uniqueEmail, VALID_MESSAGE } from './support/contact.ts';
import { analyse, OFFER } from './support/offer.ts';
import { EVERY_PAGE } from './support/pages.ts';
import { expect, test } from './support/test.ts';

test('visiter tout le site, analyser une offre et écrire un message ne laisse aucune trace', async ({
  page,
  context,
  baseURL,
}) => {
  const thirdParties = new Set<string>();
  const cookieHeaders: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== baseURL) thirdParties.add(request.url());
  });
  page.on('response', async (response) => {
    const { 'set-cookie': cookie } = await response.allHeaders();
    if (cookie) cookieHeaders.push(cookie);
  });

  for (const path of EVERY_PAGE) {
    await page.goto(path, { waitUntil: 'networkidle' });
  }
  await analyse(page, OFFER);
  await page.goto('/contact');
  await fillForm(page, { name: 'Ada Lovelace', email: uniqueEmail(), message: VALID_MESSAGE });
  await send(page);
  await expect(page).toHaveURL('/contact/merci');

  expect([...thirdParties]).toEqual([]);
  expect(cookieHeaders).toEqual([]);
  expect(await context.cookies()).toEqual([]);
  expect(
    await page.evaluate(async () => ({
      local: localStorage.length,
      session: sessionStorage.length,
      databases: (await indexedDB.databases()).length,
      caches: (await caches.keys()).length,
      serviceWorkers: (await navigator.serviceWorker.getRegistrations()).length,
    })),
  ).toEqual({ local: 0, session: 0, databases: 0, caches: 0, serviceWorkers: 0 });
});

for (const path of EVERY_PAGE) {
  test(`${path} ne contient ni script ni contenu extérieur`, async ({ page }) => {
    await page.goto(path);

    await expect(page.locator('script, iframe, object, embed, video, audio')).toHaveCount(0);
    const embedded = await page
      .locator('[src], link[href]:not([rel="canonical"])')
      .evaluateAll((elements) =>
        elements.map((element) => element.getAttribute('src') ?? element.getAttribute('href') ?? ''),
      );
    expect(embedded.filter((url) => !/^\/(?!\/)/.test(url))).toEqual([]);
  });
}

test('le visiteur est informé avant d’envoyer ses données', async ({ page }) => {
  await page.goto('/contact');
  const form = page.locator('form');
  await expect(form).toContainText('Ils sont effacés au bout de 12 mois');
  await form.getByRole('link', { name: 'En savoir plus' }).click();
  await expect(page).toHaveURL('/confidentialite');

  // Les informations exigées par l'article 13 du RGPD.
  const policy = page.getByRole('main');
  for (const information of [
    `${SITE.author} est responsable`,
    'Pour vous répondre',
    'intérêt légitime',
    'mon sous-traitant',
    'clauses contractuelles types',
    '12 mois après l’envoi',
    '7 jours plus tard',
    'un rapport technique',
    'une copie de vos données, leur correction ou leur effacement',
    'vous opposer',
    'la faire limiter',
    'adresser une plainte à la CNIL',
  ]) {
    await expect(policy).toContainText(information);
  }
});

test('le visiteur sait ce que devient l’offre qu’il colle', async ({ page }) => {
  await page.goto('/offre');
  await expect(page.locator('form')).toContainText('puis l’oublie');
  await expect(page.locator('form')).toContainText('Retirez les noms et les numéros de téléphone');

  await page.goto('/confidentialite');
  const policy = page.getByRole('main');
  await expect(policy).toContainText('Ni l’offre ni la réponse ne sont enregistrées ou transmises');
  // La loi californienne demande de dire ce que devient ce signal.
  await expect(policy).toContainText('Do Not Track');
});

test('toutes les pages mènent aux mentions légales et à la confidentialité', async ({ page }) => {
  for (const path of EVERY_PAGE) {
    await page.goto(path);
    const footer = page.getByRole('contentinfo');
    await expect(footer.getByRole('link', { name: 'Mentions légales' })).toBeVisible();
    await expect(footer.getByRole('link', { name: 'Confidentialité' })).toBeVisible();
  }
});
