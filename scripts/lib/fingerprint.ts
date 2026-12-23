import { createHash } from 'node:crypto';

/** Empreinte d'un texte, espaces et retours à la ligne mis à part. */
export function fingerprint(text: string): string {
  return createHash('sha256').update(text.replace(/\s+/g, ' ').trim()).digest('hex');
}
