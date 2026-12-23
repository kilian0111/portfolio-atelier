import { PLACES } from '../../src/offer/places.ts';
import { STAGES, TOOL_COUNT } from '../../src/site/lib/wiring.ts';
import { expect, test, type Page } from './support/test.ts';

const map = (page: Page) => page.getByRole('table', { name: 'Où j’ai appris, puis pratiqué, chaque outil' });

/** Les lignes d'outils : sans l'en-tête, qui n'a pas de nom de ligne, ni les titres des parties, sans case. */
const tools = (page: Page) =>
  map(page)
    .getByRole('row')
    .filter({ has: page.getByRole('rowheader') })
    .filter({ has: page.getByRole('cell') });

/** Ce qu'un lecteur d'écran dit d'une ligne : chaque étape, et le niveau qu'elle porte. */
async function journey(page: Page, tool: string) {
  const row = tools(page).filter({ has: page.getByRole('rowheader', { name: tool, exact: true }) });
  const cells = await row.getByRole('cell').allInnerTexts();
  return Object.fromEntries(PLACES.map(({ name }, index) => [name, cells[index]?.trim()]));
}

/** La largeur de chaque colonne, et si son nom tient dans l'en-tête. */
function headers(page: Page) {
  return map(page)
    .locator('thead tr > *')
    .evaluateAll((cells) =>
      cells.map((cell) => {
        const { top, bottom, width } = cell.getBoundingClientRect();
        const name = document.createRange();
        name.selectNodeContents(cell);
        const text = name.getBoundingClientRect();
        return { width: Math.round(width), nameInside: text.top >= top && text.bottom <= bottom };
      }),
    );
}

test.describe('la carte des compétences', () => {
  test.beforeEach(({ page }) => page.goto('/competences'));

  test('se lit sans la voir : chaque case dit son niveau', async ({ page }) => {
    expect(await journey(page, 'Java')).toEqual({
      'BTS SIO': '',
      'Com & Company': 'au travail',
      'IUT Lyon 1': 'en projet',
      Ynov: '',
      Lycée: '',
      'Mes créations': '',
    });
    expect(await journey(page, 'Docker')).toMatchObject({ 'IUT Lyon 1': 'vu en cours', Ynov: 'en projet' });
  });

  test('ne garde que les outils de l’étape choisie, puis les remontre tous', async ({ page }) => {
    const visible = tools(page).filter({ visible: true });
    await expect(visible).toHaveCount(TOOL_COUNT);

    for (const [index, { name, tools: count }] of STAGES.entries()) {
      await page.getByRole('radio', { name }).check();
      await expect(visible, name).toHaveCount(count);
      const levels = await visible.evaluateAll(
        (rows, column) => rows.map((row) => row.querySelectorAll('td')[column]?.textContent.trim()),
        index,
      );
      expect(levels.every(Boolean), name).toBe(true);
    }

    await page.getByRole('radio', { name: 'Tout le parcours' }).check();
    await expect(visible).toHaveCount(TOOL_COUNT);
  });

  test('cache le titre d’une partie qui n’a plus d’outil', async ({ page }) => {
    const part = (name: string) => map(page).locator('.part').filter({ hasText: name });
    await page.getByRole('radio', { name: 'Lycée' }).check();

    await expect(part('Données')).toBeHidden();
    await expect(part('Réseau')).toBeVisible();
  });

  test('garde les étapes en vue jusqu’en bas', async ({ page }) => {
    await tools(page).last().scrollIntoViewIfNeeded();

    for (const { name } of STAGES) {
      await expect(map(page).getByRole('columnheader', { name })).toBeInViewport();
    }
  });

  for (const width of [320, 390, 768, 844, 1280]) {
    test(`se dessine pareil quand on tourne l’écran, à ${width} pixels`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      const turned = await headers(page);
      await page.reload();
      const [corner, ...stages] = await headers(page);

      expect(turned).toEqual([corner, ...stages]);
      expect(stages.every(({ nameInside }) => nameInside)).toBe(true);
    });
  }

  test('annonce le nombre d’outils qu’elle montre', async ({ page }) => {
    await expect(page.getByRole('radio', { name: new RegExp(`\\D${TOOL_COUNT}\\soutils`) })).toBeChecked();
  });
});

test('chaque choix technique dit ce qui est écarté, puis ce qui est pris', async ({ page }) => {
  await page.goto('/lead-tech');
  const choices = page.getByRole('region', { name: 'Comment je choisis' }).getByRole('article');

  await expect(choices).toHaveCount(4);
  for (const choice of await choices.all()) {
    const ways = await choice.getByRole('listitem').allInnerTexts();
    expect(ways.length).toBeGreaterThan(1);
    expect(ways.at(-1)).toMatch(/^Choisi\s:/);
    for (const way of ways.slice(0, -1)) expect(way).toMatch(/^Écarté\s:/);
  }
});

test('le tracé des voies avance d’un seul trait, jusqu’au choix', async ({ page }) => {
  await page.goto('/lead-tech');
  const isAnimated = await page.evaluate(() => CSS.supports('animation-timeline: view()'));
  test.skip(!isAnimated, 'Ici, le tracé est complet dès l’ouverture.');

  /** À chaque pas du défilement, la part déjà tracée de chaque tronçon, de haut en bas. */
  const steps = await page
    .getByRole('article')
    .filter({ hasText: 'Push API' })
    .last()
    .getByRole('list')
    .evaluate(async (list) => {
      const rejected = [...list.children].slice(0, -1);
      const { top, bottom } = list.getBoundingClientRect();
      const drawn: number[][] = [];
      for (let y = top + scrollY - innerHeight; y < bottom + scrollY; y += 20) {
        scrollTo({ top: y, behavior: 'instant' });
        await new Promise((next) => requestAnimationFrame(() => requestAnimationFrame(next)));
        drawn.push(rejected.map((way) => new DOMMatrix(getComputedStyle(way, '::before').transform).d));
      }
      return drawn;
    });

  expect(steps.at(0)).toEqual([0, 0, 0]);
  expect(steps.at(-1)).toEqual([1, 1, 1]);
  for (const parts of steps) {
    expect(parts.filter((part) => part > 0 && part < 1).length, parts.join(' ')).toBeLessThan(2);
    expect(parts).toEqual(parts.toSorted((a, b) => b - a));
  }
});
