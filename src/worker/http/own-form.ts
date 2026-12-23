import { bodyLimit } from 'hono/body-limit';
import { every } from 'hono/combine';
import { csrf } from 'hono/csrf';
import { defineMiddleware } from 'hono/handler';
import { HTTPException } from 'hono/http-exception';

/** Large pour le plus long texte qu'un formulaire laisse saisir (9 octets par « ’ » encodé), étroit pour un abus. */
const MAX_BODY_BYTES = 96 * 1024;

/** Un formulaire n'envoie que ce format ; tout autre vient d'un script. */
const requireFormEncoding = defineMiddleware(async (c, next) => {
  const [type] = (c.req.header('Content-Type') ?? '').split(';');
  if (type?.trim().toLowerCase() !== 'application/x-www-form-urlencoded') throw new HTTPException(415);
  await next();
});

/** N'accepte que les formulaires de ce site, d'une taille raisonnable. */
export const ownForm = every(requireFormEncoding, csrf(), bodyLimit({ maxSize: MAX_BODY_BYTES }));

/** Le contenu d'un champ, ou un texte vide s'il manque ou s'il contient un fichier. */
export async function readFields(request: Request): Promise<(field: string) => string> {
  const form = await request.formData();
  return (field) => {
    const value = form.get(field);
    return typeof value === 'string' ? value : '';
  };
}
