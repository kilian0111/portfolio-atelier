import { Hono, type Context } from 'hono';
import { OFFER_FORM } from '../../shared/offer-form.ts';
import { renderOfferPage } from './offer-page.ts';
import { ownForm, readFields } from './own-form.ts';

interface AppEnv {
  Bindings: Env;
}

/** Rien n'est gardé : l'offre arrive, sert au calcul, puis disparaît. */
export const offerRoute = new Hono<AppEnv>()
  .get('/analyse', backToForm)
  .post('/analyse', ownForm, analyseVisitorOffer)
  .all('/analyse', (c) => c.json({ error: 'method-not-allowed' }, 405, { Allow: 'GET, HEAD, POST' }));

function backToForm(c: Context<AppEnv>): Response {
  return c.redirect(OFFER_FORM.page, 303);
}

async function analyseVisitorOffer(c: Context<AppEnv>): Promise<Response> {
  const field = await readFields(c.req.raw);
  const offer = field(OFFER_FORM.field)
    .replaceAll('\r\n', '\n')
    // Un Mac sépare parfois l'accent de sa lettre : la même offre doit donner la même réponse.
    .normalize('NFC')
    .slice(0, OFFER_FORM.maxLength);
  return offer.trim() === '' ? backToForm(c) : renderOfferPage(c.env.ASSETS, c.req.url, offer);
}
