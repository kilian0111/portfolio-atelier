import { describe, expect, it } from 'vitest';
import { RETENTION_MONTHS } from '../../src/shared/contact-form.ts';
import { retentionThreshold } from '../../src/worker/domain/retention.ts';

describe('retentionThreshold', () => {
  it('conserve les messages douze mois, comme annoncé dans la politique de confidentialité', () => {
    expect(RETENTION_MONTHS).toBe(12);
  });

  it('remonte de douze mois à la même heure', () => {
    const now = new Date('2026-12-22T03:17:00.000Z');
    expect(retentionThreshold(now).toISOString()).toBe('2025-12-22T03:17:00.000Z');
  });

  it('retombe sur le 28 février quand le 29 n’existe pas l’année précédente', () => {
    const leapDay = new Date('2028-02-29T10:00:00.000Z');
    expect(retentionThreshold(leapDay).toISOString()).toBe('2027-02-28T10:00:00.000Z');
  });

  it('ne modifie pas la date reçue', () => {
    const now = new Date('2026-12-22T03:17:00.000Z');
    retentionThreshold(now);
    expect(now.toISOString()).toBe('2026-12-22T03:17:00.000Z');
  });
});
