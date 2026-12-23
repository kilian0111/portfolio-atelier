import { RETENTION_MONTHS } from '../../shared/contact-form.ts';

/** Date avant laquelle un message a dépassé sa durée de conservation. */
export function retentionThreshold(now: Date): Date {
  const threshold = new Date(now);
  threshold.setUTCMonth(threshold.getUTCMonth() - RETENTION_MONTHS);

  // Un 29 février déborde sur le 1er mars l'année précédente : on revient à la fin du mois visé.
  const overflowed = threshold.getUTCDate() !== now.getUTCDate();
  if (overflowed) threshold.setUTCDate(0);
  return threshold;
}
