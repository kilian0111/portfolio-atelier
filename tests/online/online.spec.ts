import { setTimeout as pause } from 'node:timers/promises';
import { expect, test } from '@playwright/test';
import { SECURITY_HEADERS } from '../../src/shared/security-headers.ts';
import { SITE } from '../../src/shared/site.ts';
import { THIS_SITE } from '../../src/site/lib/weight.ts';
import { analyse } from '../e2e/support/offer.ts';
import { EVERY_PAGE, UNKNOWN_PAGE } from '../e2e/support/pages.ts';

/** Après une publication, certaines machines de Cloudflare servent encore l'ancienne version. */
test.beforeEach(async () => {
  if (test.info().retry > 0) await pause(30_000);
});

for (const path of EVERY_PAGE) {
  test(`${path} est en ligne, protégée et sans trace`, async ({ page, context }) => {
    const problems: string[] = [];
    const thirdParties: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('requestfailed', (request) => problems.push(request.url()));
    page.on('request', (request) => {
      if (new URL(request.url()).origin !== SITE.url) thirdParties.push(request.url());
    });

    const response = await page.goto(path, { waitUntil: 'networkidle' });
    const headers = (await response?.allHeaders()) ?? {};

    expect(response?.status()).toBe(path === UNKNOWN_PAGE ? 404 : 200);
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      expect(headers[name.toLowerCase()], name).toBe(value);
    }
    expect(headers['set-cookie']).toBeUndefined();
    expect(await context.cookies()).toEqual([]);
    expect(thirdParties).toEqual([]);
    expect(problems).toEqual([]);
  });
}

/** Playwright ne montre pas l'icône, que Chrome télécharge aussi. */
const ICON_KB = 1.2;

test('la page d’accueil est compressée et a le poids annoncé, à 1 Ko près', async ({ page }) => {
  const sizes: Promise<number>[] = [];
  page.on('requestfinished', (request) =>
    sizes.push(request.sizes().then(({ responseBodySize }) => responseBodySize)),
  );
  const response = await page.goto('/', { waitUntil: 'networkidle' });
  const received = (await Promise.all(sizes)).reduce((sum, size) => sum + size, 0) / 1000;
  const kilobytes = received + ICON_KB;
  console.log(`accueil : ${kilobytes.toFixed(1)} Ko, icône comprise`);

  expect(await response?.headerValue('content-encoding')).toMatch(/^(?:br|zstd|gzip)$/);
  expect(Math.abs(kilobytes - THIS_SITE.kilobytes)).toBeLessThan(1);
});

test('la connexion de Chrome résiste à un ordinateur quantique', async ({ page }) => {
  await page.goto('/experiences/qubit/mesure');

  await expect(page.locator('#connection')).toContainText('X25519MLKEM768');
});

test('la requête à suivre passe par un vrai centre, la version publiée et la vraie base', async ({
  page,
}) => {
  await page.goto('/experiences/requete/trace');

  await expect(page.locator('#network')).toContainText('Votre requête est arrivée à');
  await expect(page.locator('#release')).toHaveText(/^La version [0-9a-f]{8} du site vous répond/);
  await expect(page.locator('#database')).toHaveText(/^La base a donné l’heure\s: \d\d:\d\d:\d\d/);
  await expect(page.locator('#timeline rect')).toHaveCount(4);
});

test('la durée d’un aller-retour est mesurée aussi en HTTP/3', async ({ page }) => {
  // Chrome découvre HTTP/3 à la première réponse, et s'en sert pour les suivantes.
  await page.goto('/experiences/requete/trace');
  await page.goto('/experiences/requete/trace?essai=1');
  const network = page.locator('#network');
  test.skip(!(await network.innerText()).includes('HTTP/3'), 'Ce réseau ne laisse pas passer HTTP/3.');

  await expect(network).toContainText(
    /Un aller-retour entre vous et ce centre prend (?:moins de 1|[\d,]+)\sms/,
  );
  await expect(page.locator('#timeline rect')).toHaveCount(4);
});

test('une offre collée est analysée', async ({ page }) => {
  await analyse(page, 'Développeur Java et Docker, CDI à Lyon');

  await expect(page.locator('#texte mark')).toHaveText(['Java', 'Docker', 'CDI', 'Lyon']);
});

test('le CV se télécharge en PDF', async ({ request }) => {
  const response = await request.get('/cv-kilian-marmilliot.pdf');

  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toBe('application/pdf');
});

test('une adresse tapée en http mène au site chiffré', async ({ page }) => {
  // Les navigateurs imposent HTTPS à toute adresse en « .dev ». Avec un autre domaine, il faudra une redirection.
  await page.goto(SITE.url.replace('https:', 'http:'));
  expect(new URL(page.url()).protocol).toBe('https:');
});

test('l’API et la base de données répondent', async ({ request }) => {
  const response = await request.get('/api/health');

  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: 'ok' });
});

test('le formulaire refuse une saisie incomplète sans perdre le texte', async ({ page }) => {
  await page.goto('/contact');
  await page.getByLabel('Votre nom').fill('Contrôle automatique');
  await page.getByLabel('Votre adresse e-mail').fill('controle@example');
  await page.getByLabel('Votre message').fill('Cette saisie est volontairement refusée.');
  await page.getByRole('button', { name: 'Envoyer le message' }).click();

  await expect(page.getByRole('alert')).toContainText('Corrigez les champs signalés');
  await expect(page.getByLabel('Votre nom')).toHaveValue('Contrôle automatique');
});

test('un autre site ne peut pas envoyer le formulaire', async ({ request }) => {
  const response = await request.post('/api/contact', {
    headers: { Origin: 'https://attaquant.example' },
    form: { name: 'Ada', email: 'ada@example.org', message: 'Un message jamais écrit par le visiteur.' },
  });

  expect(response.status()).toBe(403);
});

test('la politique de confidentialité décrit les rapports réseau si Cloudflare en demande', async ({
  page,
}) => {
  const response = await page.goto('/confidentialite');
  test.skip(!(await response?.headerValue('nel')), 'Cloudflare n’en demande pas.');

  await expect(page.getByRole('main')).toContainText('un rapport technique à Cloudflare');
});
