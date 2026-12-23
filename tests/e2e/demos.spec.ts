import { expect, test, type Locator, type Page } from './support/test.ts';

/** Les pages où des schémas se manipulent, et combien chacune en a. */
const DEMOS = {
  '/': 4,
  '/projets/hermes': 2,
  '/projets/scrolly': 2,
  '/projets/infrastructure-lycee': 1,
  '/projets/eclair': 1,
  '/projets/tele-association': 1,
} as const;

/** Les schémas de la page, avec leurs choix. Sur l'accueil, il faut d'abord déplier la partie technique. */
async function openDemos(page: Page, path: string): Promise<Locator> {
  await page.goto(path);
  for (const part of await page.locator('summary').all()) await part.click();
  return page.locator('.demo').filter({ has: page.getByRole('radio') });
}

/** Les états que le schéma montre : un seul à la fois, normalement. */
const shownStates = (demo: Locator) =>
  demo
    .locator('.state')
    .evaluateAll((states) => [
      ...new Set(
        states
          .filter((state) => getComputedStyle(state).display !== 'none')
          .map((state) => /state-\d/.exec(state.getAttribute('class') ?? '')?.[0]),
      ),
    ]);

for (const [path, count] of Object.entries(DEMOS)) {
  test(`les schémas de ${path} montrent l’état choisi, et lui seul`, async ({ page }) => {
    const demos = await openDemos(page, path);
    await expect(demos).toHaveCount(count);

    for (const demo of await demos.all()) {
      const choices = await demo.getByRole('radio').all();
      expect(choices.length).toBeGreaterThan(1);
      for (const [index, choice] of choices.entries()) {
        await choice.check();
        expect(await shownStates(demo)).toEqual([`state-${index + 1}`]);
      }
    }
  });
}

test('les flèches du clavier passent d’un état à l’autre', async ({ page }) => {
  const demos = await openDemos(page, '/projets/hermes');
  const demo = demos.first();
  await demo.getByRole('radio').first().focus();

  await page.keyboard.press('ArrowDown');
  expect(await shownStates(demo)).toEqual(['state-2']);
  await page.keyboard.press('ArrowUp');
  expect(await shownStates(demo)).toEqual(['state-1']);
});

test('chaque choix dit son résultat en toutes lettres', async ({ page }) => {
  for (const path of Object.keys(DEMOS)) {
    const demos = await openDemos(page, path);
    const choices = await demos.locator('label').evaluateAll((labels) =>
      labels.map((label) => ({
        name: label.querySelector('strong')?.textContent.trim(),
        result: label.querySelector('.soft')?.textContent.trim(),
      })),
    );
    expect(choices.length, path).toBeGreaterThan(1);
    for (const { name, result } of choices) {
      expect(name).toMatch(/\S/);
      expect(result).toMatch(/\S.*\.$/s);
    }
  }
});

test('sur un ordinateur, chaque ligne de code tient dans son cadre', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Sur un téléphone, une longue ligne passe à la suivante.');
  for (const path of ['/projets/hermes', '/projets/scrolly', '/projets/eclair', '/projets/ce-site']) {
    await page.goto(path);
    const frames = page.locator('figure pre');
    expect(await frames.count(), path).toBeGreaterThan(0);
    const cut = await frames.evaluateAll((all) =>
      all.filter((frame) => {
        (frame as HTMLElement).style.whiteSpace = 'pre';
        return frame.scrollWidth > frame.clientWidth;
      }),
    );
    expect(cut, path).toEqual([]);
  }
});

test.describe('la partie technique d’une preuve', () => {
  const technique = (page: Page) => page.locator('#donnees details');
  const title = (page: Page) => page.getByRole('heading', { name: 'Données' });
  const playing = (page: Page) =>
    technique(page).evaluate((part) => part.getAnimations({ subtree: true }).length);

  test('attend d’être dépliée pour jouer', async ({ page }) => {
    await page.goto('/');
    expect(await playing(page)).toBe(0);

    await technique(page).locator('summary').click();
    await expect.poll(() => playing(page)).toBeGreaterThan(0);
  });

  test('se déplie sans déplacer le texte qu’on lit', async ({ page }) => {
    await page.goto('/');
    await technique(page).locator('summary').scrollIntoViewIfNeeded();
    const top = async () => (await title(page).boundingBox())?.y ?? Number.NaN;
    const before = await top();

    await technique(page).locator('summary').click();
    await expect(technique(page).getByRole('radio').first()).toBeVisible();
    expect(Math.abs((await top()) - before)).toBeLessThan(1);
  });
});
