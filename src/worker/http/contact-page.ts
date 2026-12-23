import { CONTACT_LIMITS, type ContactField } from '../../shared/contact-form.ts';
import type { ContactDraft, EmailError, FieldErrors, LengthError } from '../domain/contact-message.ts';
import { completePage, prefixTitle } from './static-page.ts';

export interface ContactPageState {
  readonly status: 422 | 429 | 503;
  readonly alert: string;
  readonly values: ContactDraft;
  readonly errors?: FieldErrors;
  readonly retryAfterSeconds?: number;
}

const NAME_ERRORS: Record<LengthError, string> = {
  required: 'Indiquez votre nom.',
  'too-short': `Votre nom doit compter au moins ${CONTACT_LIMITS.name.min} caractères.`,
  'too-long': `Votre nom ne peut pas dépasser ${CONTACT_LIMITS.name.max} caractères.`,
};

const EMAIL_ERRORS: Record<EmailError, string> = {
  required: 'Indiquez votre adresse e-mail pour que je puisse vous répondre.',
  'too-long': `Une adresse e-mail ne peut pas dépasser ${CONTACT_LIMITS.email.max} caractères.`,
  invalid: 'Cette adresse semble incomplète. Exemple : prenom.nom@domaine.fr',
};

const MESSAGE_ERRORS: Record<LengthError, string> = {
  required: 'Écrivez votre message.',
  'too-short': `Ajoutez quelques mots : il faut au moins ${CONTACT_LIMITS.message.min} caractères.`,
  'too-long': `Raccourcissez votre message : ${CONTACT_LIMITS.message.max} caractères au maximum.`,
};

/**
 * Rend la page de contact d'origine, complétée par ce que le visiteur avait saisi.
 * HTMLRewriter échappe les textes et les attributs : aucune saisie n'est interprétée comme du HTML.
 */
export function renderContactPage(
  assets: Fetcher,
  requestUrl: string,
  { status, alert, values, errors = {}, retryAfterSeconds }: ContactPageState,
): Promise<Response> {
  const rewriter = new HTMLRewriter()
    .on('title', prefixTitle('Erreur : '))
    .on('#form-status', {
      element: (element) => {
        reveal(element, alert);
        // Place le lecteur d'écran et la vue sur l'explication dès l'ouverture de la page.
        element.setAttribute('tabindex', '-1');
        element.setAttribute('autofocus', '');
      },
    })
    .on('#name, #email', {
      element: (input) => {
        input.setAttribute('value', values[input.getAttribute('id') as 'name' | 'email']);
      },
    })
    .on('#message', {
      element: (textarea) => {
        textarea.setInnerContent(values.message);
      },
    });

  markInvalid(rewriter, 'name', errors.name && NAME_ERRORS[errors.name]);
  markInvalid(rewriter, 'email', errors.email && EMAIL_ERRORS[errors.email]);
  markInvalid(rewriter, 'message', errors.message && MESSAGE_ERRORS[errors.message]);

  const headers = retryAfterSeconds ? { 'Retry-After': String(retryAfterSeconds) } : {};
  return completePage(assets, requestUrl, '/contact', rewriter, { status, headers });
}

function markInvalid(rewriter: HTMLRewriter, field: ContactField, explanation: string | undefined): void {
  if (!explanation) return;
  rewriter
    .on(`#${field}`, {
      element: (input) => {
        input.setAttribute('aria-invalid', 'true');
      },
    })
    .on(`#${field}-error`, {
      element: (element) => {
        reveal(element, explanation);
      },
    });
}

function reveal(element: Element, text: string): void {
  element.removeAttribute('hidden');
  element.setInnerContent(text);
}
