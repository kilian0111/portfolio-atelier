import { Hono } from 'hono';
import { defineMiddleware } from 'hono/handler';
import { HTTPException } from 'hono/http-exception';
import { SECURITY_HEADERS } from '../../shared/security-headers.ts';
import { contactRoute } from './contact-route.ts';
import { experiencesRoute } from './experiences-route.ts';
import { logFailure } from './log.ts';
import { offerRoute } from './offer-route.ts';

const REFUSALS: Partial<Record<number, string>> = {
  403: 'Envoi refusé : il ne vient pas du formulaire de ce site.',
  413: 'Envoi refusé : le texte est trop long.',
  415: 'Envoi refusé : format inattendu.',
};

const protectResponses = defineMiddleware(async (c, next) => {
  await next();
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) c.header(name, value);
  if (!c.res.headers.has('Cache-Control')) c.header('Cache-Control', 'no-store');
  c.header('X-Robots-Tag', 'noindex');
});

export const app = new Hono<{ Bindings: Env }>()
  .use(protectResponses)
  .route('/api/contact', contactRoute)
  .route('/experiences', experiencesRoute)
  .route('/offre', offerRoute)
  .get('/api/health', async (c) => {
    try {
      await c.env.DB.prepare('SELECT 1 FROM contact_messages LIMIT 1').run();
      return c.json({ status: 'ok' });
    } catch (error) {
      logFailure('health.failed', error);
      return c.json({ error: 'unavailable' }, 503);
    }
  });

app.notFound((c) => {
  const isApi = /^\/api(\/|$)/.test(c.req.path);
  // Cloudflare réveille aussi le Worker quand aucun fichier ne correspond : on affiche la page 404 du site.
  return isApi ? c.json({ error: 'not-found' }, 404) : c.env.ASSETS.fetch(c.req.raw);
});

app.onError((error, c) => {
  const refusal = error instanceof HTTPException && REFUSALS[error.status];
  if (refusal) return c.text(refusal, error.status);
  logFailure('request.failed', error);
  return c.json({ error: 'internal' }, 500);
});
