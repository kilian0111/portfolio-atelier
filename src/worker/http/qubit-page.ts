import type { KeyExchange } from '../../experiences/qubit/key-exchange.ts';
import { drawMeasures, drawPairs, drawSaber } from '../../experiences/qubit/picture.ts';
import { chanceOfDark, measurePairs, measureQubits, type Random } from '../../experiences/qubit/qubit.ts';
import { frenchTypography } from '../../shared/french-typography.ts';
import { completePage, insertHtml, numberNextTry, prefixTitle, writeText } from './static-page.ts';

const QUBITS = 100;
const PAIRS = 20;

export interface QubitExperiment {
  readonly angle: number;
  readonly connection: KeyExchange | undefined;
  readonly random: Random;
}

/** Mesure les qubits, puis inscrit les résultats dans la page. */
export function renderQubitPage(
  assets: Fetcher,
  requestUrl: string,
  { angle, connection, random }: QubitExperiment,
): Promise<Response> {
  const sides = measureQubits(angle, QUBITS, random);
  const dark = sides.filter((side) => side === 'dark').length;
  const expected = Math.round(chanceOfDark(angle) * QUBITS);
  const verdict = `Côté lumineux : ${QUBITS - dark} fois. Côté obscur : ${dark} fois. La théorie en prévoyait ${expected}.`;

  const rewriter = new HTMLRewriter()
    .on('title', prefixTitle(`${dark} fois sur ${QUBITS} du côté obscur | `))
    .on('#angle', {
      element: (input) => {
        input.setAttribute('value', String(angle));
      },
    })
    .on('#essai', numberNextTry(requestUrl))
    .on('#saber', insertHtml(drawSaber(angle)))
    .on('#verdict', writeText(frenchTypography(verdict)))
    .on('#measures', insertHtml(drawMeasures(sides)))
    .on('#pairs', insertHtml(drawPairs(measurePairs(PAIRS, random))))
    .on('#connection', writeText(frenchTypography(describeConnection(connection))));

  return completePage(assets, requestUrl, '/experiences/qubit', rewriter);
}

function describeConnection(connection: KeyExchange | undefined): string {
  if (!connection)
    return "Je ne peux pas le dire : l'hébergeur n'a pas transmis l'information cette fois-ci.";
  return connection.resists
    ? `Oui. Votre navigateur et ce site ont choisi leur clé avec ${connection.group} : aucune attaque connue, même quantique, ne permet de la retrouver.`
    : `Pas encore. Votre navigateur et ce site ont choisi leur clé avec la méthode ${connection.group}, sûre aujourd'hui, mais pas face à un ordinateur quantique puissant. Un navigateur plus récent ou un autre réseau changerait sans doute la réponse.`;
}
