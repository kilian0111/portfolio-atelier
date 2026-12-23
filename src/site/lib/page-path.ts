/** Adresse publique d'une page, à partir de son fichier ou de l'adresse vue par Astro pendant la construction. */
export function pagePath(fileOrPath: string): string {
  const path = fileOrPath
    .replaceAll('\\', '/')
    .replace(/\.html$/, '')
    .replace(/(^|\/)index$/, '')
    .replace(/\/$/, '')
    .replace(/^\//, '');
  return `/${path}`;
}
