/** Ce que le formulaire d'analyse d'offre et le serveur doivent savoir l'un de l'autre. */
export const OFFER_FORM = {
  /** Page construite d'avance, que le serveur complète. */
  page: '/offre',
  action: '/offre/analyse',
  /** Nom et identifiant du champ : « offre » désigne déjà la partie de l'accueil qui le contient. */
  field: 'annonce',
  /** Bien plus long qu'une annonce, et analysé en une milliseconde. */
  maxLength: 10_000,
} as const;
