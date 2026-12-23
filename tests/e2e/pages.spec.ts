import { EVERY_PAGE, UNKNOWN_PAGE, PAGES } from './support/pages.ts';
import { expect, test, type Page } from './support/test.ts';

for (const path of EVERY_PAGE.filter((path) => path !== UNKNOWN_PAGE)) {
  test(`${path} s'affiche sans erreur`, async ({ page }) => {
    const problems: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') problems.push(message.text());
    });
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('requestfailed', (request) => problems.push(`Échec : ${request.url()}`));

    const response = await page.goto(path);

    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toBeInViewport();
    // Le décodage de la police peut finir juste après le chargement de la page.
    await expect.poll(() => page.evaluate("document.fonts.check('1em Archivo')")).toBe(true);
    expect(problems).toEqual([]);
  });
}

test('une adresse inconnue affiche la page 404 du site', async ({ page }) => {
  const response = await page.goto(UNKNOWN_PAGE);

  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Il manque une pièce');
  await page.getByRole('link', { name: 'Revenir à l’accueil' }).click();
  await expect(page).toHaveURL('/');
});

for (const [name, pattern] of [
  ['titre', /<title>([^<]+)</],
  ['description', /<meta name="description" content="([^"]+)"/],
] as const) {
  test(`chaque page a son propre texte : ${name}`, async ({ request }) => {
    const sources = await Promise.all(PAGES.map(async (path) => (await request.get(path)).text()));
    const texts = sources.map((source) => pattern.exec(source)?.[1]);

    expect(texts).not.toContain(undefined);
    expect(new Set(texts).size).toBe(PAGES.length);
  });
}

/** Des réglages qu'un visiteur malvoyant ou dyslexique peut imposer à la page (WCAG 1.4.4, 1.4.10 et 1.4.12). */
const LAYOUTS = {
  'à 320 pixels de large': { width: 320, css: 'html { font-size: 100% }' },
  'avec un texte espacé': {
    width: 320,
    css: '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important }',
  },
  'avec un texte doublé, sur un ordinateur': { width: 1280, css: 'html { font-size: 200% }' },
};

test.describe('mise en page', () => {
  test.use({ bypassCSP: true });

  for (const path of EVERY_PAGE) {
    test(`${path} ne déborde jamais de l'écran, et ne coupe aucun mot de ses titres`, async ({ page }) => {
      await page.goto(path);
      await page.evaluate('document.fonts.ready');
      for (const width of [320, 360, 390]) {
        await page.setViewportSize({ width, height: 700 });
        expect.soft(await brokenWords(page), `à ${width} pixels`).toEqual([]);
      }
      for (const [name, { width, css }] of Object.entries(LAYOUTS)) {
        await page.setViewportSize({ width, height: 800 });
        const style = await page.addStyleTag({ content: css });
        expect.soft(await overflowingTexts(page), name).toEqual([]);
        await style.evaluate((element) => element.parentNode?.removeChild(element));
      }
    });
  }
});

/** Les mots des titres affichés sur plusieurs lignes sans trait d'union. */
function brokenWords(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const isBroken = (text: Text, start: number, end: number) => {
      const range = document.createRange();
      range.setStart(text, start);
      range.setEnd(text, end);
      return (
        new Set([...range.getClientRects()].filter(({ width }) => width > 1).map(({ top }) => top)).size > 1
      );
    };
    return [...document.querySelectorAll('h1, h2, h3, nav a')]
      .flatMap((title) => [...title.childNodes].filter((node) => node instanceof Text))
      .flatMap((text) =>
        [...text.data.matchAll(/[^\s-]+/g)]
          .filter(({ index, 0: word }) => isBroken(text, index, index + word.length))
          .map(([word]) => word),
      );
  });
}

/** Les textes qui sortent de l'écran, ou un message si la page défile de côté. */
function overflowingTexts(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const leaves = [...document.querySelectorAll('main *, header *, footer *')].filter(
      (element) =>
        !element.closest('svg, .visually-hidden') &&
        [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()),
    );
    const outside = leaves.filter((element) => {
      const { left, right } = element.getBoundingClientRect();
      return left < -1 || right > width + 1;
    });
    const scrolls = document.documentElement.scrollWidth > width + 1;
    return [...outside.map((element) => element.textContent), ...(scrolls ? ['défilement horizontal'] : [])];
  });
}
