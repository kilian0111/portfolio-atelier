import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CONTACT_LIMITS } from '../../src/shared/contact-form.ts';
import { validateContactDraft } from '../../src/worker/domain/contact-message.ts';

const anyText = fc.string({ unit: 'binary', maxLength: 400 });
const anyDraft = fc.record({ name: anyText, email: anyText, message: anyText });

const label = fc.stringMatching(/^[a-z0-9]{1,12}$/);
const validDraft = fc.record({
  name: fc.stringMatching(/^[A-Za-zÀ-ÖØ-öø-ÿ'-]{2,80}$/),
  email: fc.tuple(label, label, label).map(([user, host, tld]) => `${user}@${host}.${tld}`),
  message: fc.stringMatching(/^[A-Za-z0-9,.!?]{20,300}$/),
});

/** Saisie valide, dans laquelle on glisse des espaces, des contrôles et des marques de sens de lecture. */
const noise = fc.string({
  unit: fc.constantFrom(' ', '\t', '\n', '\r', '\u0000', '\u001b', '\u202e', '\u0301', '\ufeff'),
  maxLength: 6,
});
const surroundWithNoise = (text: string) =>
  fc
    .tuple(noise, noise, noise, fc.nat({ max: text.length }))
    .map(([before, inside, after, at]) => before + text.slice(0, at) + inside + text.slice(at) + after);
const noisyDraft = validDraft.chain((draft) =>
  fc.record({
    name: surroundWithNoise(draft.name),
    email: fc.constant(draft.email),
    message: surroundWithNoise(draft.message),
  }),
);

/** Caractères de contrôle, hors tabulation et saut de ligne. */
// eslint-disable-next-line no-control-regex -- c'est précisément ce que le test cherche
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/;

describe('validateContactDraft, pour n’importe quelle saisie', () => {
  it('ne lève jamais d’exception et signale au moins une erreur quand elle refuse', async () => {
    await fc.assert(
      fc.property(anyDraft, (draft) => {
        const result = validateContactDraft(draft);
        expect(result.ok || Object.keys(result.errors).length > 0).toBe(true);
      }),
    );
  });

  it('accepte toute saisie qui respecte les règles', async () => {
    await fc.assert(
      fc.property(validDraft, (draft) => {
        expect(validateContactDraft(draft).ok).toBe(true);
      }),
    );
  });

  it('ne laisse passer aucun caractère de contrôle ni dépassement de longueur', async () => {
    await fc.assert(
      fc.property(noisyDraft, (draft) => {
        const result = validateContactDraft(draft);
        if (!result.ok) return;
        expect(result.value.name + result.value.message).not.toMatch(CONTROL_CHARACTERS);
        expect(Array.from(result.value.name).length).toBeLessThanOrEqual(CONTACT_LIMITS.name.max);
        expect(Array.from(result.value.message).length).toBeLessThanOrEqual(CONTACT_LIMITS.message.max);
      }),
    );
  });

  it('est stable : revalider une valeur acceptée la laisse identique', async () => {
    await fc.assert(
      fc.property(noisyDraft, (draft) => {
        const first = validateContactDraft(draft);
        if (!first.ok) return;
        expect(validateContactDraft(first.value)).toEqual(first);
      }),
      { numRuns: 2000 },
    );
  });
});
