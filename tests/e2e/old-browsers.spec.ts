import { goHome, goToProof, spread } from './support/machine.ts';
import { expect, test, type Page } from './support/test.ts';

/**
 * Un navigateur ancien ignore ce qu'il ne connaît pas. Pour l'imiter, on remplace dans la feuille de style
 * une nouveauté par un nom inventé, qu'aucun navigateur ne connaît.
 */
async function forget(page: Page, novelty: string, unknown: string) {
  await page.route('**/*.css', async (route) => {
    const response = await route.fetch();
    const css = await response.text();
    expect(css).toContain(novelty);
    await route.fulfill({ response, body: css.replaceAll(novelty, unknown) });
  });
}

const styleOf = (page: Page, selector: string, property: 'backgroundColor' | 'color' | 'fill' | 'stroke') =>
  page
    .locator(selector)
    .first()
    .evaluate((element, name) => getComputedStyle(element)[name], property);

test('sans « light-dark() », le plan reste clair, et les parties sous tension sombres', async ({ page }) => {
  await forget(page, 'light-dark(', 'clair-sombre(');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');

  expect({
    paper: await styleOf(page, 'body', 'backgroundColor'),
    ink: await styleOf(page, 'body', 'color'),
    machine: await styleOf(page, '.machine .main.top', 'fill'),
    powered: await styleOf(page, 'main > .powered', 'backgroundColor'),
    poweredInk: await styleOf(page, 'main > .powered', 'color'),
    poweredField: await styleOf(page, 'main > .powered textarea', 'backgroundColor'),
  }).toEqual({
    paper: 'rgb(227, 231, 227)',
    ink: 'rgb(20, 24, 26)',
    machine: 'rgb(240, 118, 27)',
    powered: 'rgb(7, 10, 18)',
    poweredInk: 'rgb(237, 240, 237)',
    poweredField: 'rgb(14, 21, 32)',
  });
});

test('sans « animation-timeline », la machine reste en vue éclatée et la page se lit entière', async ({
  page,
}) => {
  await forget(page, 'animation-timeline', 'chronologie');
  await goHome(page);
  // L'ouverture de la machine est finie, et rien d'autre n'a joué à contretemps.
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);

  const open = await spread(page);
  await goToProof(page, 'reseau');
  expect(Math.abs((await spread(page)) - open)).toBeLessThan(2);
});

test('sans « :has() », chaque schéma montre son premier état, et la page ne propose pas son plan', async ({
  page,
}) => {
  await forget(page, ':has(', ':avec(');
  await page.goto('/');
  await expect(page.getByRole('switch', { includeHidden: true })).toBeHidden();

  await page.goto('/projets/hermes');
  await page.getByRole('radio').nth(1).check();
  const shown = await page
    .locator('.state')
    .evaluateAll((states) =>
      states
        .filter((state) => getComputedStyle(state).display !== 'none')
        .map((state) => state.getAttribute('class')),
    );
  expect(shown.length).toBeGreaterThan(0);
  expect(shown.every((name) => name?.includes('state-1'))).toBe(true);
});
