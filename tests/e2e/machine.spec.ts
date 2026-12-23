import { goHome, goToProof, machine, spread } from './support/machine.ts';
import { EVERY_PAGE } from './support/pages.ts';
import { expect, test, type Page } from './support/test.ts';

/** Les pièces ne bougent que sur un grand écran, dans un navigateur qui sait lier une animation au défilement. */
const isAnimated = (page: Page) =>
  page.evaluate(
    () =>
      matchMedia('(min-width: 62rem)').matches &&
      CSS.supports('animation-timeline: view()') &&
      CSS.supports('timeline-scope: --proof'),
  );

test('chaque repère de la machine mène à sa preuve', async ({ page }) => {
  for (const part of ['Interface', 'API', 'Données', 'Livraison', 'Réseau']) {
    await page.goto('/');
    await machine(page).getByRole('link', { name: part }).click();
    await expect(page.getByRole('heading', { name: part, level: 2 })).toBeInViewport();
  }
});

test('la machine s’assemble à mesure qu’on descend, et se rouvre quand on remonte', async ({ page }) => {
  await goHome(page);
  test.skip(!(await isAnimated(page)), 'Ici, la machine reste en vue éclatée.');
  const open = await spread(page);

  let previous = open;
  for (const part of ['api', 'donnees', 'livraison', 'reseau']) {
    await goToProof(page, part);
    await expect.poll(() => spread(page), part).toBeLessThan(previous - 10);
    await expect(machine(page)).toBeInViewport({ ratio: 0.9 });
    previous = await spread(page);
  }
  expect(previous).toBeLessThan(open / 2);

  await page.evaluate(() => {
    scrollTo({ top: 0, behavior: 'instant' });
  });
  await expect.poll(async () => Math.abs((await spread(page)) - open)).toBeLessThan(2);
});

test('à l’arrivée, la machine s’ouvre, puis s’arrête', async ({ page }) => {
  await page.goto('/');
  test.skip(!(await isAnimated(page)), 'Sur un petit écran, c’est la descente de la page qui l’ouvre.');
  // Cachée puis montrée, la machine rejoue son ouverture : elle a pu finir la première avant le test.
  const opening = (time: number) =>
    machine(page).evaluate((element, currentTime) => {
      element.style.display = 'none';
      element.getBoundingClientRect();
      element.style.display = '';
      const moves = element.getAnimations({ subtree: true });
      for (const move of moves.filter(({ timeline }) => timeline === document.timeline)) {
        move.pause();
        move.currentTime = currentTime;
      }
    }, time);
  await opening(0);
  const closed = await spread(page);
  await opening(5000);

  expect(closed).toBeLessThan((await spread(page)) / 2);
});

test('sans mouvement, la machine reste entière et lisible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const open = await spread(page);
  await goToProof(page, 'reseau');

  expect(Math.abs((await spread(page)) - open)).toBeLessThan(2);
  for (const link of await machine(page).getByRole('link').all()) await expect(link).toBeVisible();
});

/**
 * Tous les mouvements de la page, schémas dépliés compris : combien de fois chacun se joue.
 * Le sabre du qubit n'en est pas un : il suit le curseur que le visiteur tient.
 */
const iterations = (page: Page) =>
  page.evaluate(() => {
    for (const part of document.querySelectorAll('details')) part.open = true;
    return document
      .getAnimations()
      .filter(({ effect }) => !(effect as KeyframeEffect).target?.matches('.saber, .saber *'))
      .map((animation) => animation.effect?.getComputedTiming().iterations);
  });

for (const path of EVERY_PAGE) {
  test(`les mouvements de ${path} ne tournent jamais en boucle, et s’arrêtent si on le demande`, async ({
    page,
  }) => {
    await page.goto(path);
    expect((await iterations(page)).every((count) => count === 1)).toBe(true);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    expect(await iterations(page)).toEqual([]);
  });
}

test('d’une page à l’autre, la machine de l’accueil devient celle de l’étude de cas', async ({ page }) => {
  await page.addInitScript(() => {
    addEventListener('pagereveal', ({ viewTransition }) => {
      void viewTransition?.ready.then(() => {
        const moving = document.getAnimations().map(({ effect }) => (effect as KeyframeEffect).pseudoElement);
        document.documentElement.dataset['moving'] = moving.join(' ');
      });
    });
  });
  await page.goto('/');
  const isSupported = await page.evaluate(
    () =>
      'onpagereveal' in window &&
      matchMedia('(min-width: 62rem)').matches &&
      !CSS.supports('background: -webkit-named-image(i)'),
  );
  test.skip(!isSupported, 'Ici, une page remplace simplement l’autre.');
  const openCaseStudy = () => page.getByRole('link', { name: 'Lire l’étude de cas Hermès' }).click();

  await openCaseStudy();
  await expect(page.locator('html')).toHaveAttribute('data-moving', /::view-transition-group\(machine\)/);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await openCaseStudy();
  await expect(page.getByRole('heading', { name: 'Hermès' })).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-moving');
});
