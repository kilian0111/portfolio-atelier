import { readFileSync } from 'node:fs';
import { fingerprint } from '../../scripts/lib/fingerprint.ts';
import { SITE } from '../../src/shared/site.ts';
import { expect, test } from './support/test.ts';

const PDF = '/cv-kilian-marmilliot.pdf';

test('le CV mène au PDF, au formulaire et aux profils publics', async ({ page }) => {
  await page.goto('/cv');

  await expect(page.getByRole('link', { name: 'Télécharger en PDF' })).toHaveAttribute('href', PDF);
  const pages = ['/contact', '/lead-tech', '/competences'].map((path) => SITE.url + path);
  for (const url of [...pages, SITE.linkedin, SITE.github]) {
    await expect(page.locator(`.sheet a[href="${url}"]`)).toBeVisible();
  }
});

test('le PDF tient sur une page, se lit avec un lecteur d’écran et reste léger', async ({ request }) => {
  const response = await request.get(PDF);
  const body = await response.body();
  const pdf = body.toString('latin1');

  expect(response.headers()['content-type']).toBe('application/pdf');
  expect(pdf.startsWith('%PDF-')).toBe(true);
  expect(pdf.match(/\/Type\s*\/Page\b(?!s)/g)).toHaveLength(1);
  expect(pdf).toContain('/StructTreeRoot');
  expect(pdf).toContain('/Lang (fr)');
  // Le poids annoncé à côté du bouton.
  // La page annonce « environ 200 Ko ».
  expect(Math.abs(body.length / 1000 - 200)).toBeLessThan(5);
});

test('le PDF correspond au texte de la page', async ({ page }) => {
  await page.goto('/cv');
  const text = (await page.locator('.sheet').textContent()) ?? '';
  const { text: printed } = JSON.parse(readFileSync('scripts/cv.lock.json', 'utf8')) as { text: string };

  expect(fingerprint(text), 'Relancer « npm run build && npm run build:cv ».').toBe(printed);
});

test('le CV ne donne ni e-mail, ni téléphone, ni adresse', async ({ page }) => {
  await page.goto('/cv');
  const text = (await page.locator('.sheet').textContent()) ?? '';

  expect(text).not.toMatch(/@|\+33|\b0\d([ .]?\d\d){4}\b|\b\d{5}\b/);
});
