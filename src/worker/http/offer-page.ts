import { analyseOffer } from '../../offer/analysis.ts';
import { renderAnswers, renderOffer } from '../../offer/markup.ts';
import { describeOffer } from '../../offer/verdict.ts';
import { frenchTypography } from '../../shared/french-typography.ts';
import { OFFER_FORM } from '../../shared/offer-form.ts';
import { completePage, insertHtml, prefixTitle, writeText } from './static-page.ts';

/**
 * Seul le navigateur du visiteur peut garder la réponse : sans elle, « Précédent » n'afficherait qu'une erreur
 * après la lecture d'une preuve.
 */
const KEPT_BY_VISITOR_ONLY = { 'Cache-Control': 'private, no-cache' };

/** Remplace l'exemple de la page par l'offre du visiteur. Son texte n'est ni corrigé ni interprété. */
export function renderOfferPage(assets: Fetcher, requestUrl: string, offer: string): Promise<Response> {
  const { pieces, cited } = analyseOffer(offer);
  const rewriter = new HTMLRewriter()
    .on('title', prefixTitle('Votre offre analysée | '))
    .on(`#${OFFER_FORM.field}`, writeText(offer))
    .on('#titre-resultat', writeText('Votre offre'))
    .on('#bilan', writeText(frenchTypography(describeOffer(cited))))
    .on('#texte', insertHtml(renderOffer(pieces)))
    .on('#reponses', insertHtml(frenchTypography(renderAnswers(cited))));
  return completePage(assets, requestUrl, OFFER_FORM.page, rewriter, { headers: KEPT_BY_VISITOR_ONLY });
}
