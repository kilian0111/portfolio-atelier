import type { Page } from '@playwright/test';

/** La machine de l'accueil, dont chaque repère mène à une preuve. */
export const machine = (page: Page) => page.getByRole('navigation', { name: 'Les cinq preuves' });

/** Ouvre l'accueil, et attend que la machine ait fini de s'ouvrir. */
export async function goHome(page: Page) {
  await page.goto('/');
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter(({ timeline }) => timeline === document.timeline)
        .map(({ finished }) => finished),
    ),
  );
}

/** Écart entre la pièce la plus haute et la plus basse, en pixels. */
export const spread = (page: Page) =>
  machine(page)
    .locator('svg')
    .evaluateAll((plates) => {
      const tops = plates.map((plate) => plate.getBoundingClientRect().top);
      return Math.max(...tops) - Math.min(...tops);
    });

export const goToProof = (page: Page, part: string) =>
  page.locator(`#${part}`).evaluate((proof) => {
    proof.scrollIntoView({ block: 'center', behavior: 'instant' });
  });
