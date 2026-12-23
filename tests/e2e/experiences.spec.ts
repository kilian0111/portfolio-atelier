import { expect, test, type Page } from './support/test.ts';

const QUBIT = '/experiences/qubit';
const NEURONS = '/experiences/neurones';
const REQUEST = '/experiences/requete';

/** Angle du sabre à l'écran, en degrés, mesuré depuis le pôle lumineux. */
const saberAngle = (page: Page) =>
  page.locator('.saber').evaluate((saber) => {
    const { a, b } = new DOMMatrix(getComputedStyle(saber).transform);
    return Math.round((Math.atan2(b, a) * 180) / Math.PI);
  });

/** Largeur du bouton du curseur, en pixels : son centre s'arrête avant les bords de la barre. */
const THUMB = 28;

const drawing = [9, 10, 11, 12, 13, 21, 28, 35, 43, 51];

test.describe('le qubit', () => {
  test('se règle, se mesure, et montre ses cent résultats', async ({ page }) => {
    await page.goto(QUBIT);
    await expect(page.locator('#verdict')).toContainText('Cent qubits identiques attendent');

    await page.getByLabel('De quel côté penche le qubit').fill('180');
    await page.getByRole('button', { name: 'Mesurer cent fois' }).click();

    await expect(page).toHaveURL(`${QUBIT}/mesure?angle=180&essai=1#resultat`);
    await expect(page).toHaveTitle(/^100 fois sur 100 du côté obscur/);
    await expect(page.locator('#verdict')).toContainText('Côté obscur : 100 fois.');
    await expect(page.locator('#verdict')).toBeInViewport();
    await expect(page.getByLabel('De quel côté penche le qubit')).toHaveValue('180');
    expect(await saberAngle(page)).toBe(180);
  });

  test('se mesure à nouveau sans rien toucher : les points changent de place', async ({ page }) => {
    await page.goto(QUBIT);
    const measure = page.getByRole('button', { name: 'Mesurer cent fois' });
    const seen = new Set<string>();
    for (const essai of [1, 2, 3]) {
      await measure.click();
      await expect(page).toHaveURL(`${QUBIT}/mesure?angle=90&essai=${essai}#resultat`);
      seen.add(await page.locator('#measures').innerHTML());
    }

    expect(seen.size).toBe(3);
  });

  test('se règle au clavier', async ({ page }) => {
    await page.goto(QUBIT);
    await page.getByLabel('De quel côté penche le qubit').focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    await expect(page.locator('#verdict')).toContainText('Côté lumineux : 100 fois.');
  });

  test('son sabre suit le curseur sans aucun script', async ({ page }) => {
    await page.goto(QUBIT);
    const isSupported = await page.evaluate(
      () => CSS.supports('animation-timeline: view()') && CSS.supports('selector(::-webkit-slider-thumb)'),
    );
    test.skip(!isSupported, 'Ce navigateur ne sait pas encore animer un dessin depuis un curseur.');

    // Le vrai geste : Safari ne redessine pas un curseur réglé hors de l'écran.
    const slider = page.getByLabel('De quel côté penche le qubit');
    const width = await slider.evaluate((input) => input.clientWidth);
    const dragTo = (angle: number) =>
      slider.hover({ position: { x: THUMB / 2 + ((width - THUMB) * angle) / 180, y: THUMB / 2 } });

    await dragTo(90);
    await page.mouse.down();
    for (const angle of [0, 45, 120, 180]) {
      await dragTo(angle);
      await expect(slider).toHaveValue(String(angle));
      await expect.poll(async () => Math.abs((await saberAngle(page)) - angle)).toBeLessThanOrEqual(1);
    }
  });

  test('dit si la connexion du visiteur résisterait à un ordinateur quantique', async ({ page }) => {
    await page.goto(QUBIT);
    await page.getByRole('link', { name: 'Tester ma connexion' }).click();

    await expect(page).toHaveURL(`${QUBIT}/mesure#connexion`);
    await expect(page.locator('#connection')).toHaveText(/^(Oui|Pas encore|Je ne peux pas le dire)/);
    await expect(page.locator('#connection')).toBeInViewport();
  });
});

test.describe('le réseau de neurones', () => {
  test('lit un chiffre dessiné case par case', async ({ page }) => {
    await page.goto(NEURONS);
    for (const cell of drawing) await page.locator(`input[value="${cell}"]`).check();
    await page.getByRole('button', { name: 'Lire mon dessin' }).click();

    await expect(page).toHaveTitle(/^C’est un 7/);
    await expect(page.locator('#answer')).toHaveText(/^C’est un 7, à \d+\s%\.$/);
    await expect(page.locator('#answer')).toBeInViewport();
    for (const cell of drawing) await expect(page.locator(`input[value="${cell}"]`)).toBeChecked();
    await expect(page.locator('input:checked')).toHaveCount(drawing.length);
  });

  test('propose des dessins tout prêts, dont un piège', async ({ page }) => {
    await page.goto(NEURONS);
    await page.getByRole('link', { name: 'un cœur' }).click();

    await expect(page.locator('#answer')).toHaveText(/^C’est un 4, à 99\s%\.$/);
  });

  test('efface le dessin, et demande d’en faire un si la grille est vide', async ({ page }) => {
    await page.goto(`${NEURONS}/reponse?p=1&p=2`);
    await page.getByRole('link', { name: 'Effacer' }).click();
    await expect(page.locator('input:checked')).toHaveCount(0);

    await page.getByRole('button', { name: 'Lire mon dessin' }).click();
    await expect(page.locator('#answer')).toContainText('La grille est vide');
  });
});

test.describe('la requête à suivre', () => {
  const send = (page: Page) => page.getByRole('button', { name: 'Envoyer une requête' }).click();

  test('raconte son trajet, mesures à l’appui', async ({ page }) => {
    await page.goto(REQUEST);
    await expect(page.locator('#replay')).toHaveText('La frise attend votre requête.');
    await expect(page.locator('#timeline rect')).toHaveCount(0);

    await send(page);

    await expect(page).toHaveURL(`${REQUEST}/trace?essai=1#resultat`);
    await expect(page).toHaveTitle(/^Voici le trajet de la vôtre/);
    await expect(page.locator('#timeline')).toBeInViewport();
    await expect(page.getByRole('button', { name: 'Envoyer une requête' })).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#release')).toHaveText(/^La version [0-9a-f]{8} du site vous répond/);
    await expect(page.locator('#database')).toHaveText(/^La base a donné l’heure\s: \d\d:\d\d:\d\d/);
    await expect(page.locator('#page')).toHaveText(/^La page était prête en/);
    // En local, l'hébergeur ne donne pas toujours la durée d'un aller-retour.
    expect(await page.locator('#timeline rect').count()).toBeGreaterThanOrEqual(2);
  });

  for (const [screen, viewport] of [
    ['un ordinateur portable', { width: 1280, height: 720 }],
    ['une tablette couchée', { width: 1024, height: 768 }],
  ] as const) {
    test(`tient sur ${screen} : on voit ses cinq étages s’allumer`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'Sur un téléphone, les étages se suivent de haut en bas.');
      await page.setViewportSize(viewport);
      await page.goto(REQUEST);
      await send(page);

      const stages = page.locator('.stages li');
      await expect(stages).toHaveCount(5);
      for (const stage of await stages.all()) await expect(stage).toBeInViewport({ ratio: 1 });
    });
  }

  test('repart autant de fois qu’on veut', async ({ page }) => {
    await page.goto(REQUEST);
    for (const essai of [1, 2, 3]) {
      await send(page);
      await expect(page).toHaveURL(`${REQUEST}/trace?essai=${essai}#resultat`);
    }
  });

  test('ne montre pas l’adresse IP du visiteur', async ({ page }) => {
    await page.goto(`${REQUEST}/trace`);

    expect(await page.content()).not.toContain('2001:db8');
  });
});
