import type { Drawing } from '../../experiences/neurons/drawing.ts';
import { guessDigit, type Guess } from '../../experiences/neurons/digits.ts';
import { drawNetwork } from '../../experiences/neurons/picture.ts';
import { frenchTypography } from '../../shared/french-typography.ts';
import { completePage, insertHtml, prefixTitle, writeText } from './static-page.ts';

const PAGE = '/experiences/neurones';

/** En dessous, le réseau hésite : mieux vaut le dire que d'annoncer un seul chiffre. */
const SURE_ENOUGH = 0.6;

const EMPTY_GRID = 'La grille est vide. Cochez quelques cases, ou choisissez un exemple.';

/** Fait passer le dessin dans le réseau, puis inscrit sa réponse dans la page. */
export function renderNeuronsPage(assets: Fetcher, requestUrl: string, drawing: Drawing): Promise<Response> {
  const rewriter = new HTMLRewriter().on('input[name="p"]', {
    element: (cell) => {
      // La page propose un exemple déjà dessiné : le dessin du visiteur le remplace.
      if (drawing.has(Number(cell.getAttribute('value')))) cell.setAttribute('checked', '');
      else cell.removeAttribute('checked');
    },
  });

  if (drawing.size === 0) {
    rewriter.on('#answer', writeText(EMPTY_GRID));
  } else {
    const thought = guessDigit(drawing);
    const { title, text } = describeGuesses(thought.guesses);
    rewriter
      .on('title', prefixTitle(`${title} | `))
      .on('#answer', writeText(frenchTypography(text)))
      .on('#network', insertHtml(drawNetwork(thought)));
  }
  return completePage(assets, requestUrl, PAGE, rewriter);
}

function describeGuesses(guesses: readonly [Guess, Guess, ...Guess[]]): { title: string; text: string } {
  const [best, second] = guesses;
  const percent = ({ chance }: Guess) => `${Math.round(chance * 100)} %`;
  if (best.chance >= SURE_ENOUGH) {
    const title = `C’est un ${best.digit}`;
    return { title, text: `${title}, à ${percent(best)}.` };
  }
  const text = `J’hésite : un ${best.digit} (${percent(best)}) ou un ${second.digit} (${percent(second)}).`;
  return { title: 'J’hésite', text };
}
