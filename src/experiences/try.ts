const MOST_TRIES = 999;

/**
 * Un navigateur ne redemande pas une page dont il affiche déjà l'adresse, ancre comprise :
 * renvoyer le même formulaire ne ferait rien. Chaque réponse prépare donc un autre numéro pour le suivant.
 */
export function nextTry(current: string | null): number {
  const count = Number(current);
  return Number.isInteger(count) && count > 0 && count < MOST_TRIES ? count + 1 : 1;
}
