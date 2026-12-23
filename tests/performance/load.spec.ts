import { randomBytes } from 'node:crypto';
import { expect, test } from '@playwright/test';
import autocannon from 'autocannon';
import { EXAMPLE_OFFER } from '../../src/offer/example.ts';
import { OFFER_FORM } from '../../src/shared/offer-form.ts';
import { NEURONS_RESULT, QUBIT_RESULT, REQUEST_RESULT } from '../e2e/support/pages.ts';

const SECONDS = 5;
const VISITORS = 50;

/** Temps de calcul accordé à chaque requête par l'offre gratuite de Cloudflare Workers. */
const FREE_PLAN_CPU_MS = 10;

/** Une saisie refusée : le Worker fait tout son travail et rend la page, sans remplir la base. */
const submission = (baseURL: string | undefined): autocannon.Options => ({
  url: `${baseURL}/api/contact`,
  method: 'POST',
  headers: { Origin: baseURL ?? '', 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({
    name: 'Ada',
    email: 'ada@example',
    message: 'Un message. '.repeat(240),
  }).toString(),
  // Une adresse par envoi, sinon la limite de débit répondrait à la place du formulaire.
  requests: [
    {
      setupRequest: (request: autocannon.Request) => ({
        ...request,
        headers: { ...request.headers, 'CF-Connecting-IP': randomAddress() },
      }),
    },
  ],
});

function randomAddress() {
  return `2001:db8:${randomBytes(2).toString('hex')}:${randomBytes(2).toString('hex')}::1`;
}

/** Un autre programme ne peut que ralentir les réponses : les plus rapides sont les plus justes. */
async function fastestSeries(options: autocannon.Options) {
  const run = () => autocannon({ ...options, connections: 1, amount: 100 });
  const series = [await run(), await run(), await run()];
  return series.reduce((best, one) => (one.latency.p10 < best.latency.p10 ? one : best));
}

/** Temps qu'une réponse ajoute à celui d'une requête vide : il approche son temps de calcul. */
async function measureCost(baseURL: string | undefined, options: autocannon.Options) {
  const reference = await fastestSeries({ url: `${baseURL}/api/inconnu` });
  const result = await fastestSeries(options);
  return { result, cost: result.latency.p10 - reference.latency.p10 };
}

test('un envoi tient dans le temps de calcul de l’offre gratuite', async ({ baseURL }) => {
  const { result, cost } = await measureCost(baseURL, submission(baseURL));
  console.log(`envoi : ${cost} ms de plus qu'une requête vide`);

  expect(result['4xx']).toBe(result.requests.total);
  expect(cost).toBeLessThan(FREE_PLAN_CPU_MS);
});

test('l’analyse de la plus longue offre permise tient dans ce temps', async ({ baseURL }) => {
  const { result, cost } = await measureCost(baseURL, {
    url: `${baseURL}${OFFER_FORM.action}`,
    method: 'POST',
    headers: { Origin: baseURL ?? '', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      [OFFER_FORM.field]: EXAMPLE_OFFER.repeat(100).slice(0, OFFER_FORM.maxLength),
    }).toString(),
  });
  console.log(`analyse d'offre : ${cost} ms de plus qu'une requête vide`);

  expect(result.non2xx).toBe(0);
  expect(cost).toBeLessThan(FREE_PLAN_CPU_MS);
});

for (const path of [QUBIT_RESULT, NEURONS_RESULT, REQUEST_RESULT]) {
  test(`${path} tient dans le temps de calcul de l’offre gratuite`, async ({ baseURL }) => {
    const { result, cost } = await measureCost(baseURL, { url: `${baseURL}${path}` });
    console.log(`${path} : ${cost} ms de plus qu'une requête vide`);

    expect(result.non2xx).toBe(0);
    expect(cost).toBeLessThan(FREE_PLAN_CPU_MS);
  });
}

test(`l’accueil sert ${VISITORS} visiteurs à la fois sans erreur`, async ({ baseURL }) => {
  const result = await autocannon({ url: `${baseURL}/`, connections: VISITORS, duration: SECONDS });
  const { requests, latency, errors, timeouts, non2xx } = result;
  console.log(`accueil : ${requests.average} requêtes/s, médiane ${latency.p50} ms, p99 ${latency.p99} ms`);

  expect({ errors, timeouts, non2xx }).toEqual({ errors: 0, timeouts: 0, non2xx: 0 });
  expect(latency.p99).toBeLessThan(1000);
});

test(`le formulaire répond à ${VISITORS} visiteurs à la fois sans erreur`, async ({ baseURL }) => {
  const result = await autocannon({ ...submission(baseURL), connections: VISITORS, duration: SECONDS });
  const { requests, latency, errors, timeouts } = result;
  console.log(
    `formulaire : ${requests.average} requêtes/s, médiane ${latency.p50} ms, p99 ${latency.p99} ms`,
  );

  expect({ errors, timeouts, serverErrors: result['5xx'] }).toEqual({
    errors: 0,
    timeouts: 0,
    serverErrors: 0,
  });
  expect(result['4xx']).toBe(result.requests.total);
  expect(latency.p99).toBeLessThan(1000);
});
