/**
 * Ce que Chrome télécharge pour chaque page d'accueil, en-têtes compris. L'ancien site a été mesuré en ligne
 * le 22 décembre 2026. Celui-ci l'est par deux tests, avant et après sa publication :
 * tests/e2e/weight.spec.ts et tests/online.
 */
export const PREVIOUS_SITE = { kilobytes: 3706, requests: 32 } as const;
export const THIS_SITE = { kilobytes: 71, requests: 4 } as const;
/** La part de la police, le plus gros des quatre fichiers. */
export const FONT_KILOBYTES = 36;
