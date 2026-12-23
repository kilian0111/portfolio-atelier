import { expect, it } from 'vitest';
import { inboxLimit } from '../../src/worker/domain/inbox-limit.ts';

it('accepte cinquante messages sur la dernière heure, tous visiteurs confondus', () => {
  expect(inboxLimit(new Date('2026-12-22T00:30:00.000Z'))).toEqual({
    max: 50,
    since: new Date('2026-12-21T23:30:00.000Z'),
  });
});
