import { nextTry } from '../../experiences/try.ts';
/** Prépare, dans le formulaire de la page, le numéro du prochain essai. */
export function numberNextTry(requestUrl: string): HTMLRewriterElementContentHandlers {
  const current = new URL(requestUrl).searchParams.get('essai');
  return {
    element: (input) => {
      input.setAttribute('value', String(nextTry(current)));
    },
  };
}

interface PageInit {
  readonly status?: number;
  readonly headers?: Record<string, string>;
}

/** Rend une page construite à l'avance, complétée par le serveur. */
export async function completePage(
  assets: Fetcher,
  requestUrl: string,
  path: string,
  rewriter: HTMLRewriter,
  init?: PageInit,
): Promise<Response> {
  return rewritePage(await assets.fetch(new URL(path, requestUrl)), rewriter, init);
}

export function rewritePage(page: Response, rewriter: HTMLRewriter, init: PageInit = {}): Response {
  return new Response(rewriter.transform(page).body, {
    status: init.status ?? 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', ...init.headers },
  });
}

/** Remplace le contenu d'un élément. HTMLRewriter échappe le texte : rien n'y est interprété comme du HTML. */
export function writeText(text: string) {
  return {
    element: (element: Element) => {
      element.setInnerContent(text);
    },
  };
}

/**
 * Remplace le contenu d'un élément par du HTML ou un dessin produits par ce site.
 * Un texte venu d'un visiteur doit d'abord passer par « escapeHtml ».
 */
export function insertHtml(html: string) {
  return {
    element: (element: Element) => {
      element.setInnerContent(html, { html: true });
    },
  };
}

export function prefixTitle(prefix: string) {
  return {
    element: (title: Element) => {
      title.prepend(prefix);
    },
  };
}
