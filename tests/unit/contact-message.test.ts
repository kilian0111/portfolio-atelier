import { describe, expect, it } from 'vitest';
import { CONTACT_LIMITS } from '../../src/shared/contact-form.ts';
import { validateContactDraft, type ContactDraft } from '../../src/worker/domain/contact-message.ts';

const validDraft: ContactDraft = {
  name: 'Ada Lovelace',
  email: 'ada@example.org',
  message: 'Bonjour, votre plateforme de travaux pratiques m’intéresse beaucoup.',
};

function errorsFor(change: Partial<ContactDraft>) {
  const result = validateContactDraft({ ...validDraft, ...change });
  return result.ok ? {} : result.errors;
}

function acceptedValue(change: Partial<ContactDraft>): ContactDraft {
  const result = validateContactDraft({ ...validDraft, ...change });
  if (!result.ok) throw new Error(`Brouillon refusé : ${JSON.stringify(result.errors)}`);
  return result.value;
}

describe('validateContactDraft', () => {
  it('accepte un message complet sans le modifier', () => {
    expect(validateContactDraft(validDraft)).toEqual({ ok: true, value: validDraft });
  });

  it('signale tous les champs manquants en une seule fois', () => {
    expect(errorsFor({ name: '', email: '   ', message: '\n' })).toEqual({
      name: 'required',
      email: 'required',
      message: 'required',
    });
  });

  it.each([
    ['name', 'A', 'too-short'],
    ['name', 'A'.repeat(CONTACT_LIMITS.name.max + 1), 'too-long'],
    ['message', 'a'.repeat(CONTACT_LIMITS.message.min - 1), 'too-short'],
    ['message', 'a'.repeat(CONTACT_LIMITS.message.max + 1), 'too-long'],
    ['email', `${'a'.repeat(CONTACT_LIMITS.email.max)}@example.org`, 'too-long'],
  ] as const)('refuse le champ %s hors limites', (field, value, expected) => {
    expect(errorsFor({ [field]: value })).toEqual({ [field]: expected });
  });

  it.each([
    ['name', CONTACT_LIMITS.name.min],
    ['name', CONTACT_LIMITS.name.max],
    ['message', CONTACT_LIMITS.message.min],
    ['message', CONTACT_LIMITS.message.max],
  ] as const)('accepte le champ %s à sa limite exacte de %i caractères', (field, length) => {
    expect(errorsFor({ [field]: 'a'.repeat(length) })).toEqual({});
  });

  it.each([
    'ada',
    'ada@',
    '@example.org',
    'ada@example',
    'ada@@example.org',
    'ada lovelace@example.org',
    'ada@example..org',
    'ada@-example.org',
    'ada@example.org, bob@example.org',
    '"><script>@example.org',
    'ada@example.org\nBcc: bob@example.org',
  ])('refuse l’adresse %j', (email) => {
    expect(errorsFor({ email })).toEqual({ email: 'invalid' });
  });

  it.each(['ada@example.org', 'ada.lovelace+portfolio@sub.example.co.uk', "o'neil@example.org"])(
    'accepte l’adresse %j',
    (email) => {
      expect(acceptedValue({ email }).email).toBe(email);
    },
  );

  it('accepte une adresse à sa longueur maximale exacte', () => {
    const domain = '@example.org';
    const email = 'a'.repeat(CONTACT_LIMITS.email.max - domain.length) + domain;
    expect(errorsFor({ email })).toEqual({});
    expect(errorsFor({ email: `a${email}` })).toEqual({ email: 'too-long' });
  });

  it('retire les espaces inutiles autour et à l’intérieur du nom', () => {
    expect(acceptedValue({ name: '  Ada \t  Lovelace ' }).name).toBe('Ada Lovelace');
  });

  it('ne laisse pas deux espaces là où un caractère interdit a été retiré', () => {
    expect(acceptedValue({ name: 'Ada \u0000 Lovelace' }).name).toBe('Ada Lovelace');
  });

  it('conserve les paragraphes du message et uniformise les fins de ligne', () => {
    const message = '  Bonjour Kilian,\r\n\r\nParlons de Proxmox.\rÀ bientôt.  ';
    expect(acceptedValue({ message }).message).toBe('Bonjour Kilian,\n\nParlons de Proxmox.\nÀ bientôt.');
  });

  it('conserve les tabulations du message', () => {
    const message = 'Extrait de code :\n\treturn 42;';
    expect(acceptedValue({ message }).message).toBe(message);
  });

  it('neutralise les séquences qui piloteraient le terminal où le message est lu', () => {
    const escape = '\u001b[2J\u001b[31m';
    const value = acceptedValue({
      name: `Ada${escape}`,
      message: `${escape}Un message assez long pour passer.`,
    });
    expect(value.name).toBe('Ada[2J[31m');
    expect(value.message).toBe('[2J[31mUn message assez long pour passer.');
  });

  it('retire les caractères invisibles qui inversent le sens de lecture', () => {
    expect(acceptedValue({ name: 'Ada\u202Eecalevol\u2069' }).name).toBe('Adaecalevol');
  });

  it('compte les caractères vus par le visiteur, pas leur encodage', () => {
    expect(errorsFor({ name: '𝒜' })).toEqual({ name: 'too-short' });
    expect(errorsFor({ name: '𝒜'.repeat(CONTACT_LIMITS.name.max) })).toEqual({});
  });

  it('réunit les accents décomposés avant de compter', () => {
    expect(acceptedValue({ name: 'Zoe\u0308' }).name).toBe('Zo\u00EB');
  });
});
