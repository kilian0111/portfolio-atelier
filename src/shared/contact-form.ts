/**
 * Règles du formulaire de contact, partagées par la page (attributs HTML)
 * et par l'API (validation), pour qu'elles ne puissent pas diverger.
 */
export type ContactField = 'name' | 'email' | 'message';

export const CONTACT_LIMITS = {
  name: { min: 2, max: 80 },
  email: { max: 254 },
  message: { min: 20, max: 3000 },
} as const satisfies Record<ContactField, { min?: number; max: number }>;

/** Champ invisible : un humain ne le remplit pas, un robot si. */
export const TRAP_FIELD = 'website';

/** Durée de conservation des messages, annoncée dans la politique de confidentialité. */
export const RETENTION_MONTHS = 12;

/** Durée pendant laquelle Cloudflare peut restaurer la base (« Time Travel », offre gratuite). */
export const BACKUP_DAYS = 7;
