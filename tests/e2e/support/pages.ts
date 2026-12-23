import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pagePath } from '../../../src/site/lib/page-path.ts';

const dist = fileURLToPath(new URL('../../../dist', import.meta.url));

const built = readdirSync(dist, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.html'))
  .map(pagePath)
  .sort();

/** Toutes les pages construites : une page ajoutée est testée d'office. */
export const PAGES = built.filter((path) => path !== '/404');

/** N'importe quelle adresse inconnue affiche la page 404. */
export const UNKNOWN_PAGE = '/cette-page-n-existe-pas';

/** Les réponses des expériences, que le serveur complète à la demande. */
export const QUBIT_RESULT = '/experiences/qubit/mesure?angle=120';
export const NEURONS_RESULT =
  '/experiences/neurones/reponse?p=9&p=10&p=11&p=12&p=13&p=21&p=28&p=35&p=43&p=51';
export const REQUEST_RESULT = '/experiences/requete/trace';

/** Tout ce qu'un visiteur peut voir. */
export const EVERY_PAGE = [...PAGES, QUBIT_RESULT, NEURONS_RESULT, REQUEST_RESULT, UNKNOWN_PAGE];

export const THEMES = ['light', 'dark'] as const;
