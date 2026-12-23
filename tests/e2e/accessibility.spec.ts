import AxeBuilder from '@axe-core/playwright';
import { devices } from '@playwright/test';
import { send } from './support/contact.ts';
import { analyse, OFFER } from './support/offer.ts';
import { EVERY_PAGE, PAGES, THEMES } from './support/pages.ts';
import { expect, test, type Locator, type Page } from './support/test.ts';

const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

async function violations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(RULES).analyze();
  return violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ html }) => html) }));
}

for (const theme of THEMES) {
  for (const [device, viewport] of [
    ['ordinateur', { width: 1280, height: 800 }],
    ['téléphone', devices['iPhone 15'].viewport],
  ] as const) {
    test.describe(`thème ${theme}, ${device}`, () => {
      test.use({ colorScheme: theme, viewport });

      for (const path of EVERY_PAGE) {
        test(`${path} respecte les règles WCAG 2.2 AA`, async ({ page }) => {
          await page.goto(path);

          expect(await violations(page)).toEqual([]);
        });
      }

      test('l’accueil respecte ces règles une fois la machine assemblée', async ({ page }) => {
        await page.goto('/');
        await page.locator('#reseau').scrollIntoViewIfNeeded();

        expect(await violations(page)).toEqual([]);
      });

      test('l’accueil vu en plan respecte ces règles', async ({ page }) => {
        await page.goto('/');
        await page.getByRole('switch', { name: 'Voir la page en plan' }).check();

        expect(await violations(page)).toEqual([]);
      });

      test('les parties techniques dépliées respectent ces règles', async ({ page }) => {
        await page.goto('/');
        for (const part of await page.locator('summary').all()) await part.click();

        expect(await violations(page)).toEqual([]);
      });

      test('une offre analysée respecte ces règles', async ({ page }) => {
        await analyse(page, OFFER);

        expect(await violations(page)).toEqual([]);
      });

      test('le formulaire en erreur respecte les règles WCAG 2.2 AA', async ({ page }) => {
        await page.goto('/contact');
        await page.getByLabel('Votre nom').fill('  ');
        await page.getByLabel('Votre adresse e-mail').fill('ada@example');
        await page.getByLabel('Votre message').fill(' '.repeat(25));
        await send(page);

        await expect(page.getByRole('alert')).toBeVisible();
        expect(await violations(page)).toEqual([]);
      });
    });
  }
}

test('le premier lien permet de sauter le menu au clavier', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skipLink = page.getByRole('link', { name: 'Aller au contenu' });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeInViewport();

  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  const focused = page.locator('main :focus');
  await expect(focused).toHaveCount(1);
});

/** Combien d'arrêts la touche Tab fait dans la page. Des boutons radio liés n'en font qu'un, à eux tous. */
async function countStops(page: Page) {
  const controls = page.locator(
    'a, button, summary, textarea, input:not([tabindex="-1"], [type="radio"], [type="hidden"])',
  );
  const radios = page.getByRole('radio').filter({ visible: true });
  const groups = await radios.evaluateAll(
    (all) => new Set(all.map((radio) => radio.getAttribute('name'))).size,
  );
  return groups + (await controls.filter({ visible: true }).count());
}

test('chaque élément atteint au clavier est visible et entouré', async ({ page }) => {
  for (const path of ['/', '/contact', '/projets/hermes', '/offre', '/experiences/qubit']) {
    await page.goto(path);
    const count = await countStops(page);

    for (let index = 0; index < count; index++) {
      await page.keyboard.press('Tab');
      const focused = page.locator(':focus');
      const label = await focused.evaluate((element) => element.outerHTML.slice(0, 80));
      await expect(focused, label).toBeInViewport();
      const outline = await focused.evaluate((element) => {
        const { outlineStyle, outlineWidth } = getComputedStyle(element);
        return outlineStyle === 'none' ? 0 : Number.parseFloat(outlineWidth);
      });
      expect(outline, label).toBeGreaterThanOrEqual(2);
    }
  }
});

test.describe('en contraste élevé, quand le système impose ses couleurs', () => {
  test.use({ contextOptions: { forcedColors: 'active' } });

  const background = (element: Locator) => element.evaluate((node) => getComputedStyle(node).backgroundColor);
  /** Sur un fond de la couleur de la page, rien ne se distingue. */
  const pageBackground = (page: Page) => background(page.locator('body'));

  test('les carrés pleins se distinguent des carrés vides', async ({ page }) => {
    await page.goto('/projets/ce-site');
    const squares = await page.locator('.route li').evaluateAll((stops) =>
      stops.map((stop) => ({
        full: stop.textContent.includes('carré plein'),
        color: getComputedStyle(stop, '::after').backgroundColor,
      })),
    );
    const colors = (full: boolean) =>
      new Set(squares.filter((square) => square.full === full).map(({ color }) => color));
    expect(colors(true).size).toBe(1);
    expect(colors(false).size).toBe(1);
    expect(colors(true)).not.toEqual(colors(false));
  });

  test('les boutons gardent un contour', async ({ page }) => {
    await page.goto('/contact');
    const button = page.getByRole('button', { name: 'Envoyer le message' });
    const width = await button.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).borderWidth),
    );
    expect(width).toBeGreaterThan(0);
  });

  test('les quatre niveaux gardent chacun leur signe', async ({ page }) => {
    await page.goto('/offre');
    const signs = await page
      .locator('.sign')
      .evaluateAll((items) => items.map((item) => getComputedStyle(item, '::before').backgroundImage));

    expect(signs).toHaveLength(4);
    expect(signs).not.toContain('none');
    expect(new Set(signs).size).toBe(4);
  });

  test('l’interrupteur du plan et les choix d’un schéma se distinguent, cochés ou non', async ({ page }) => {
    await page.goto('/projets/hermes');
    const [chosen, other] = [page.getByRole('radio').nth(0), page.getByRole('radio').nth(1)];
    const border = (radio: Locator) => radio.evaluate((element) => getComputedStyle(element).borderWidth);
    await expect(chosen).toBeChecked();
    expect(await border(chosen)).not.toBe(await border(other));

    await page.goto('/');
    await expect(page.getByRole('switch')).not.toHaveCSS('appearance', 'none');
  });

  test('la barre du qubit reste visible', async ({ page }) => {
    await page.goto('/experiences/qubit');
    await expect(page.getByRole('slider')).not.toHaveCSS('background-image', 'none');
  });

  test('une case cochée du dessin se distingue d’une case vide', async ({ page }) => {
    await page.goto('/experiences/neurones');
    const cell = page.getByRole('checkbox').first();
    await cell.check();
    expect(await background(cell)).not.toBe(await pageBackground(page));
  });
});

test('les cibles tactiles font au moins 24 pixels', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of PAGES) {
    await page.goto(path);
    // Les liens au milieu d'une phrase sont dispensés de cette règle (WCAG 2.5.8).
    const small = await page
      .locator(
        'nav a, footer li a, .button, .controls a, summary, textarea, input:not([tabindex="-1"], [type="hidden"])',
      )
      .evaluateAll((elements) =>
        elements.filter((element) => element.getBoundingClientRect().height < 24).map((e) => e.outerHTML),
      );
    expect(small, path).toEqual([]);
  }
});
