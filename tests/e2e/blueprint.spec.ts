import { expect, test, type Page } from './support/test.ts';

const blueprint = (page: Page) => page.getByRole('switch', { name: 'Voir la page en plan' });
const notes = (page: Page) => page.locator('.note').filter({ visible: true });
const paper = (page: Page) => page.locator('body').evaluate((body) => getComputedStyle(body).backgroundColor);

/** La cote écrite sur chaque partie, et sa largeur réelle, en pixels. */
const measures = (page: Page) =>
  page.locator('.dimension').evaluateAll((dimensions) =>
    dimensions.map((dimension) => ({
      name: dimension.textContent,
      written: Number(getComputedStyle(dimension).getPropertyValue('--pixels')),
      real: dimension.parentElement?.getBoundingClientRect().width ?? Number.NaN,
    })),
  );

test('en plan, chaque partie de l’accueil porte sa vraie largeur, même après un changement de taille', async ({
  page,
}) => {
  await page.goto('/');
  await blueprint(page).check();

  for (const width of [page.viewportSize()?.width ?? 0, 700]) {
    await page.setViewportSize({ width, height: 800 });
    const parts = await measures(page);
    expect(parts).toHaveLength(11);
    for (const { name, written, real } of parts) {
      expect(Math.abs(written - real), `${name} : ${written} au lieu de ${real}`).toBeLessThanOrEqual(1);
    }
  }
});

test('le plan change les couleurs et montre ses notes, puis s’efface', async ({ page }) => {
  await page.goto('/');
  const before = await paper(page);
  await expect(notes(page)).toHaveCount(0);

  await blueprint(page).check();
  expect(await paper(page)).not.toBe(before);
  await expect(notes(page)).toHaveCount(10);

  await blueprint(page).uncheck();
  expect(await paper(page)).toBe(before);
  await expect(notes(page)).toHaveCount(0);
});

test('le plan se commande au clavier', async ({ page }) => {
  await page.goto('/');
  await blueprint(page).focus();
  await page.keyboard.press('Space');
  await expect(blueprint(page)).toBeChecked();
});

test('le plan ne s’imprime pas : le papier reste blanc', async ({ page }) => {
  await page.goto('/');
  await blueprint(page).check();
  await page.emulateMedia({ media: 'print' });

  expect(await paper(page)).toBe('rgb(255, 255, 255)');
  await expect(notes(page)).toHaveCount(0);
});
