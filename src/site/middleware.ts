import { defineMiddleware } from 'astro:middleware';
import { frenchTypography } from '../shared/french-typography.ts';

/** Passe chaque page à la typographie française, au moment de sa construction. */
export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  if (!response.headers.get('Content-Type')?.startsWith('text/html')) return response;
  return new Response(frenchTypography(await response.text()), response);
});
