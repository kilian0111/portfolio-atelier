import { Hono, type Context } from 'hono';
import { TRAP_FIELD } from '../../shared/contact-form.ts';
import {
  submitContactMessage,
  type ContactSubmission,
  type SubmissionOutcome,
} from '../application/submit-contact-message.ts';
import { d1MessageRepository } from '../infrastructure/d1-message-repository.ts';
import { webhookNotifier } from '../infrastructure/webhook-notifier.ts';
import { renderContactPage, type ContactPageState } from './contact-page.ts';
import { logFailure } from './log.ts';
import { ownForm, readFields } from './own-form.ts';
import { visitorNetwork } from './visitor-network.ts';

interface AppEnv {
  Bindings: Env;
}

const MINUTE_IN_SECONDS = 60;
const HOUR_IN_SECONDS = 60 * MINUTE_IN_SECONDS;

const ALERTS = {
  rejected: 'Votre message n’est pas encore parti. Corrigez les champs signalés, puis renvoyez-le.',
  trapped:
    'Votre message n’est pas parti : votre navigateur a rempli un champ caché, réservé aux robots. Je l’ai vidé, renvoyez simplement le formulaire.',
  tooMany:
    'Votre message n’est pas parti : trop d’envois en une minute. Votre texte est conservé ci-dessous, renvoyez-le dans une minute.',
  full: 'Votre message n’est pas parti : trop de messages sont arrivés en peu de temps. Votre texte est conservé ci-dessous, renvoyez-le dans une heure.',
  unavailable:
    'Votre message n’est pas parti : le service est indisponible. Votre texte est conservé ci-dessous, réessayez dans quelques minutes.',
};

export const contactRoute = new Hono<AppEnv>()
  .get('/', (c) => c.redirect('/contact', 303))
  .post('/', ownForm, receiveMessage)
  .all('/', (c) => c.json({ error: 'method-not-allowed' }, 405, { Allow: 'GET, HEAD, POST' }));

async function receiveMessage(c: Context<AppEnv>): Promise<Response> {
  const submission = await readSubmission(c.req.raw);
  const showForm = (state: Omit<ContactPageState, 'values'>) =>
    renderContactPage(c.env.ASSETS, c.req.url, { ...state, values: submission });

  if (!(await isWithinRateLimit(c))) {
    return showForm({ status: 429, alert: ALERTS.tooMany, retryAfterSeconds: MINUTE_IN_SECONDS });
  }

  const outcome = await submit(c, submission).catch((error: unknown) => {
    logFailure('contact.failed', error);
    return { status: 'unavailable' as const };
  });

  switch (outcome.status) {
    case 'accepted':
      return c.redirect('/contact/merci', 303);
    case 'rejected':
      return showForm({ status: 422, alert: ALERTS.rejected, errors: outcome.errors });
    case 'trapped':
      return showForm({ status: 422, alert: ALERTS.trapped });
    case 'full':
      return showForm({ status: 503, alert: ALERTS.full, retryAfterSeconds: HOUR_IN_SECONDS });
    case 'unavailable':
      return showForm({ status: 503, alert: ALERTS.unavailable });
  }
}

async function isWithinRateLimit(c: Context<AppEnv>): Promise<boolean> {
  const address = c.req.header('CF-Connecting-IP') ?? '';
  const { success } = await c.env.CONTACT_RATE_LIMITER.limit({ key: visitorNetwork(address) });
  return success;
}

function submit(c: Context<AppEnv>, submission: ContactSubmission): Promise<SubmissionOutcome> {
  return submitContactMessage(
    {
      messages: d1MessageRepository(c.env.DB),
      notifier: webhookNotifier(c.env.NOTIFICATION_WEBHOOK_URL, (task) => {
        c.executionCtx.waitUntil(task);
      }),
      now: () => new Date(),
      newId: () => crypto.randomUUID(),
    },
    submission,
  );
}

async function readSubmission(request: Request): Promise<ContactSubmission> {
  const field = await readFields(request);
  return { name: field('name'), email: field('email'), message: field('message'), trap: field(TRAP_FIELD) };
}
