import { expect, test } from './support/test.ts';

test('le menu mène aux preuves, à l’analyse d’offre, aux choix techniques, au CV et au formulaire', async ({
  page,
}) => {
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: 'Navigation principale' });

  for (const [name, path] of [
    ['Votre offre', '/offre'],
    ['Lead tech', '/lead-tech'],
    ['CV', '/cv'],
    ['Contact', '/contact'],
  ] as const) {
    await menu.getByRole('link', { name }).click();
    await expect(page).toHaveURL(path);
    await expect(menu.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
  }

  await menu.getByRole('link', { name: 'Preuves' }).click();
  await expect(page).toHaveURL('/#preuves');
  await expect(page.locator('#interface')).toBeInViewport();
});

test('l’accueil dit d’abord l’essentiel : le métier, le contrat, le lieu et la date', async ({ page }) => {
  await page.goto('/');
  const hero = page.locator('.hero');

  for (const fact of [
    'Développeur full-stack',
    'Un CDI',
    'Région lyonnaise',
    'Sous un à trois mois',
    'Java, Spring, Vue.js',
  ]) {
    await expect(hero).toContainText(fact);
  }
  await hero.getByRole('link', { name: 'Voir mon CV' }).click();
  await expect(page).toHaveURL('/cv');
});

test.describe('sur l’accueil, chaque preuve et chaque création mènent à leur page', () => {
  const links = {
    'Lire l’étude de cas Hermès': '/projets/hermes',
    'Lire l’étude de cas Scrolly': '/projets/scrolly',
    'Voir comment j’ai fait': '/projets/hermes#requete',
    'Voir les six étapes': '/projets/scrolly#livraison',
    'Voir comment la plateforme est construite': '/projets/infrastructure-lycee',
    'Voir ce que j’y réponds': '/offre#resultat',
    'Voyez comment je choisis': '/lead-tech',
    'Voir où j’ai appris chaque outil': '/competences',
    'Un réseau de neurones': '/experiences/neurones',
    'Une télé qui s’éteint seule': '/projets/tele-association',
    'Lire l’étude de cas Éclair': '/projets/eclair',
    'Une requête à suivre': '/experiences/requete',
    'Envoyer une vraie requête': '/experiences/requete/trace#resultat',
    'Un qubit à mesurer': '/experiences/qubit',
    'Ce site': '/projets/ce-site',
  };
  for (const [name, path] of Object.entries(links)) {
    test(name, async ({ page }) => {
      await page.goto('/');
      await page.locator('main').getByRole('link', { name, exact: true }).click();
      await expect(page).toHaveURL(path);
    });
  }
});

test('les études de cas s’enchaînent en boucle', async ({ page }) => {
  await page.goto('/projets/hermes');
  const visited: string[] = [];

  for (let step = 0; step < 6; step++) {
    await page.getByRole('navigation', { name: 'Étude de cas suivante' }).getByRole('link').click();
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
    visited.push(new URL(page.url()).pathname);
  }

  expect(visited).toEqual([
    '/projets/scrolly',
    '/projets/infrastructure-lycee',
    '/projets/eclair',
    '/projets/ce-site',
    '/projets/tele-association',
    '/projets/hermes',
  ]);
});

for (const [old, current] of [
  ['/projets', '/#preuves'],
  ['/generique', '/#parcours'],
  ['/projets/plateforme-de-cours', '/projets/eclair'],
] as const) {
  test(`l’ancienne adresse ${old} mène toujours quelque part`, async ({ page }) => {
    await page.goto(old);

    await expect(page).toHaveURL(current);
    const [, anchor = 'contenu'] = current.split('#');
    await expect(page.locator(`#${anchor}`)).toBeInViewport();
  });
}
