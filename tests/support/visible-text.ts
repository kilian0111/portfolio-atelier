const ORIGINAL = new Map([
  ['&lt;', '<'],
  ['&gt;', '>'],
  ['&quot;', '"'],
  ['&#39;', "'"],
  ['&amp;', '&'],
]);

/** Ce qu'un visiteur lit : le texte entre les balises, avec ses caractères d'origine. */
export const visibleText = (html: string) =>
  html
    .split(/<[^>]+>/)
    .join('')
    .replace(/&[^;]+;/g, (entity) => ORIGINAL.get(entity) ?? entity);
