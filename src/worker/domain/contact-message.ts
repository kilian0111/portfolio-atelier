import { CONTACT_LIMITS, type ContactField } from '../../shared/contact-form.ts';

/** Ce que le visiteur a saisi. */
export type ContactDraft = Readonly<Record<ContactField, string>>;

/** Un message accepté, tel qu'il est conservé. */
export interface ContactMessage extends ContactDraft {
  readonly id: string;
  readonly receivedAt: Date;
}

export type LengthError = 'required' | 'too-short' | 'too-long';
export type EmailError = 'required' | 'too-long' | 'invalid';

export interface FieldErrors {
  readonly name?: LengthError;
  readonly email?: EmailError;
  readonly message?: LengthError;
}

export type DraftValidation =
  { readonly ok: true; readonly value: ContactDraft } | { readonly ok: false; readonly errors: FieldErrors };

/** Règle « e-mail » des navigateurs (standard HTML), avec un domaine à point obligatoire. */
const EMAIL_PATTERN =
  /^[\w.!#$%&'*+/=?^`{|}~-]+@[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)+$/i;

/**
 * Caractères de contrôle (sauf tabulation et saut de ligne) et marques de sens d'écriture.
 * Les messages sont lus dans un terminal : une séquence d'échappement pourrait le piloter.
 */
// eslint-disable-next-line no-control-regex -- retirer ces caractères est le but de la règle
const UNSAFE_CHARACTERS = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g;

export function validateContactDraft(draft: ContactDraft): DraftValidation {
  const value: ContactDraft = {
    name: cleanText(draft.name).replace(/\s+/g, ' '),
    email: draft.email.trim(),
    message: cleanText(draft.message),
  };
  const errors = collectErrors(value);
  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, value };
}

function collectErrors(value: ContactDraft): FieldErrors {
  const name = lengthError('name', value.name);
  const email = emailError(value.email);
  const message = lengthError('message', value.message);
  return { ...(name && { name }), ...(email && { email }), ...(message && { message }) };
}

function lengthError(field: 'name' | 'message', text: string): LengthError | undefined {
  const length = countCharacters(text);
  if (length === 0) return 'required';
  if (length < CONTACT_LIMITS[field].min) return 'too-short';
  if (length > CONTACT_LIMITS[field].max) return 'too-long';
  return undefined;
}

function emailError(email: string): EmailError | undefined {
  if (email === '') return 'required';
  if (email.length > CONTACT_LIMITS.email.max) return 'too-long';
  return EMAIL_PATTERN.test(email) ? undefined : 'invalid';
}

/** L'ordre compte : retirer un caractère interdit peut rapprocher deux espaces. */
function cleanText(text: string): string {
  return text.replace(/\r\n?/g, '\n').replace(UNSAFE_CHARACTERS, '').normalize('NFC').trim();
}

/** Compte les points de code Unicode, comme le fait SQLite avec length(). */
function countCharacters(text: string): number {
  return Array.from(text).length;
}
