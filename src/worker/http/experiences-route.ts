import { Hono } from 'hono';
import { readDrawing } from '../../experiences/neurons/drawing.ts';
import { readKeyExchange } from '../../experiences/qubit/key-exchange.ts';
import { readAngle } from '../../experiences/qubit/qubit.ts';
import { secureRandom } from '../infrastructure/secure-random.ts';
import { renderNeuronsPage } from './neurons-page.ts';
import { renderQubitPage } from './qubit-page.ts';
import { renderRequestPage } from './request-page.ts';

/** Rien n'est gardé : le réglage, le dessin ou les mesures servent à écrire la réponse, puis disparaissent. */
export const experiencesRoute = new Hono<{ Bindings: Env }>()
  .get('/qubit/mesure', (c) =>
    renderQubitPage(c.env.ASSETS, c.req.url, {
      angle: readAngle(c.req.query('angle')),
      connection: readKeyExchange(keyExchangeGroup(c.req.raw)),
      random: secureRandom,
    }),
  )
  .get('/neurones/reponse', (c) =>
    renderNeuronsPage(c.env.ASSETS, c.req.url, readDrawing(c.req.queries('p') ?? [])),
  )
  .get('/requete/trace', (c) => renderRequestPage(c.env, c.req.raw));

/** Information récente de Cloudflare, que les types générés ne connaissent pas encore. */
function keyExchangeGroup({ cf }: Request): unknown {
  return cf && 'tlsClientKeyExchangeGroup' in cf ? cf.tlsClientKeyExchangeGroup : undefined;
}
