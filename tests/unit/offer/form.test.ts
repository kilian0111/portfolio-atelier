import { describe, expect, it } from 'vitest';
import { EXAMPLE_OFFER } from '../../../src/offer/example.ts';
import { OFFER_FORM } from '../../../src/shared/offer-form.ts';

describe('le formulaire d’analyse d’offre', () => {
  it('laisse la place à une annonce bien plus longue que l’exemple', () => {
    expect(OFFER_FORM.maxLength).toBeGreaterThan(10 * EXAMPLE_OFFER.length);
  });

  it('part vers une adresse sous celle de la page, la seule que Cloudflare confie au serveur', () => {
    expect(OFFER_FORM.action.startsWith(`${OFFER_FORM.page}/`)).toBe(true);
  });
});
