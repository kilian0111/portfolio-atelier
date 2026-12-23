import { devices } from '@playwright/test';
import { fillForm, send } from './support/contact.ts';
import { goHome, goToProof } from './support/machine.ts';
import { analyse, OFFER } from './support/offer.ts';
import { NEURONS_RESULT, UNKNOWN_PAGE } from './support/pages.ts';
import { expect, test, type Page } from './support/test.ts';

/**
 * Comparaison avec des captures de référence, à renouveler après un changement voulu :
 * npm run build, puis npm run test:e2e:run -- visual --update-snapshots
 */
test.skip(process.platform !== 'win32', 'Les captures de référence ont été prises sous Windows.');

const computer = { viewport: { width: 1280, height: 800 } };
const { viewport, deviceScaleFactor } = devices['iPhone 15'];
const phone = { viewport, deviceScaleFactor };

/** Le dessin est identique d'une fois à l'autre : quelques pixels suffisent à trahir un changement. */
const TOLERANCE = { scale: 'css', maxDiffPixels: 20, threshold: 0.02 } as const;

const views = [
  { name: 'accueil-ordinateur', path: '/', device: computer, theme: 'light' },
  { name: 'accueil-telephone', path: '/', device: phone, theme: 'dark' },
  { name: 'offre-ordinateur', path: '/offre', device: computer, theme: 'light' },
  { name: 'lead-tech-ordinateur', path: '/lead-tech', device: computer, theme: 'light' },
  { name: 'competences-telephone', path: '/competences', device: phone, theme: 'dark' },
  { name: 'etude-ordinateur', path: '/projets/scrolly', device: computer, theme: 'dark' },
  { name: 'etude-telephone', path: '/projets/hermes', device: phone, theme: 'light' },
  { name: 'tele-ordinateur', path: '/projets/tele-association', device: computer, theme: 'light' },
  { name: 'contact-ordinateur', path: '/contact', device: computer, theme: 'light' },
  { name: 'introuvable-telephone', path: UNKNOWN_PAGE, device: phone, theme: 'light' },
  { name: 'cv-ordinateur', path: '/cv', device: computer, theme: 'light' },
  { name: 'qubit-ordinateur', path: '/experiences/qubit', device: computer, theme: 'light' },
  { name: 'neurones-telephone', path: NEURONS_RESULT, device: phone, theme: 'light' },
  { name: 'eclair-ordinateur', path: '/projets/eclair', device: computer, theme: 'light' },
  { name: 'requete-ordinateur', path: '/experiences/requete', device: computer, theme: 'light' },
] as const;

for (const { name, path, device, theme } of views) {
  test.describe(name, () => {
    test.use({ ...device, colorScheme: theme });

    test('a gardé son apparence', async ({ page }) => {
      await page.goto(path);
      await compare(page, name);
    });
  });
}

test.describe('machine assemblée', () => {
  test.use({ ...computer, colorScheme: 'light' });

  test('a gardé son apparence', async ({ page }) => {
    await goHome(page);
    await page.evaluate('document.fonts.ready');
    await goToProof(page, 'reseau');
    // « allow » : terminer une animation liée au défilement la montrerait ailleurs qu'à sa place.
    await expect(page).toHaveScreenshot('machine-assemblee.png', { ...TOLERANCE, animations: 'allow' });
  });
});

test.describe('accueil en plan', () => {
  test.use({ ...computer, colorScheme: 'light', reducedMotion: 'reduce' });

  test('a gardé son apparence', async ({ page }) => {
    await page.goto('/');
    await page.evaluate('document.fonts.ready');
    await page.getByRole('switch', { name: 'Voir la page en plan' }).check();
    await goToProof(page, 'donnees');
    await expect(page).toHaveScreenshot('plan-ordinateur.png', TOLERANCE);
  });
});

test.describe('offre analysée', () => {
  test.use({ ...phone, colorScheme: 'dark' });

  test('a gardé son apparence', async ({ page }) => {
    await analyse(page, OFFER);
    await compare(page, 'offre-analysee-telephone');
  });
});

test.describe('formulaire en erreur', () => {
  test.use({ ...phone, colorScheme: 'dark' });

  test('a gardé son apparence', async ({ page }) => {
    await page.goto('/contact');
    await fillForm(page, { name: '  ', email: 'ada@example', message: ' '.repeat(25) });
    await send(page);
    await expect(page.getByRole('alert')).toBeVisible();
    await compare(page, 'contact-erreur-telephone');
  });
});

async function compare(page: Page, name: string) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate('document.fonts.ready');
  await expect(page).toHaveScreenshot(`${name}.png`, { ...TOLERANCE, fullPage: true });
}
