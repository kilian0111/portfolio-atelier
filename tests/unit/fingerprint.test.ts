import { describe, expect, it } from 'vitest';
import { fingerprint } from '../../scripts/lib/fingerprint.ts';

describe('fingerprint', () => {
  it('ne dépend pas de la mise en forme du code', () => {
    expect(fingerprint('\n  Kilian   Marmilliot\n ')).toBe(fingerprint('Kilian Marmilliot'));
  });

  it('change avec le texte', () => {
    expect(fingerprint('118 tickets')).not.toBe(fingerprint('119 tickets'));
  });

  it('est une empreinte SHA-256', () => {
    expect(fingerprint('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  });
});
