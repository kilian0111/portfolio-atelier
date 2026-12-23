import { readConnection } from '../../experiences/request/connection.ts';
import {
  describeJourney,
  describeReplay,
  timeJourney,
  type Journey,
  type Release,
} from '../../experiences/request/journey.ts';
import { frenchTypography } from '../../shared/french-typography.ts';
import { renderTimeline } from '../../shared/timeline.ts';
import { askTheTime } from '../infrastructure/d1-clock.ts';
import { logFailure } from './log.ts';
import { insertHtml, numberNextTry, prefixTitle, rewritePage, writeText } from './static-page.ts';

type Bindings = Pick<Env, 'ASSETS' | 'DB' | 'VERSION'>;

/** Suit la requête, puis écrit son trajet dans la page. */
export async function renderRequestPage(env: Bindings, request: Request): Promise<Response> {
  const elapsed = startClock();
  const [page, database] = await Promise.all([
    env.ASSETS.fetch(new URL('/experiences/requete', request.url)).then((html) => ({
      html,
      elapsed: elapsed(),
    })),
    askTheTime(env.DB).then((answer) => ({ ...answer, elapsed: elapsed() }), reportSilence),
  ]);
  const journey: Journey = {
    connection: readConnection(request.cf),
    release: readRelease(env.VERSION),
    page: page.elapsed,
    database,
  };
  return rewritePage(page.html, inscribe(journey).on('#essai', numberNextTry(request.url)));
}

/** Chez Cloudflare, l'horloge n'avance que pendant les attentes : c'est justement ce qu'on mesure. */
function startClock(): () => number {
  const start = Date.now();
  return () => Date.now() - start;
}

/** Une base en panne n'empêche pas la page d'arriver. */
function reportSilence(error: unknown): undefined {
  logFailure('request-journey.database-failed', error);
}

function inscribe(journey: Journey): HTMLRewriter {
  const rewriter = new HTMLRewriter()
    .on('title', prefixTitle('Voici le trajet de la vôtre | '))
    .on('#replay', writeText(frenchTypography(describeReplay(journey))))
    .on('#timeline', insertHtml(frenchTypography(renderTimeline(timeJourney(journey)))));
  for (const [stage, story] of Object.entries(describeJourney(journey))) {
    rewriter.on(`#${stage}`, writeText(frenchTypography(story)));
  }
  return rewriter;
}

/** En local, l'hébergeur ne donne pas toujours la version. */
function readRelease({ id, timestamp }: WorkerVersionMetadata): Release | undefined {
  const publishedAt = new Date(timestamp);
  return id && !Number.isNaN(publishedAt.getTime()) ? { id, publishedAt } : undefined;
}
