import { DatabaseSync } from 'node:sqlite';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  formatDeletion,
  formatMessages,
  parseCommand,
  sqlText,
  toSql,
  UsageError,
} from '../../scripts/lib/messages-cli.ts';

const ID = '3f2b8c1e-5d4a-4b6f-9c7d-8e1f2a3b4c5d';

describe('parseCommand', () => {
  it('liste les messages en ligne par défaut', () => {
    expect(parseCommand([])).toEqual({ action: 'list', target: 'remote' });
  });

  it('vise la base locale avec --local, où que soit l’option', () => {
    expect(parseCommand(['--local'])).toEqual({ action: 'list', target: 'local' });
    expect(parseCommand(['exporter', '--local', 'ada@example.org'])).toEqual({
      action: 'export',
      email: 'ada@example.org',
      target: 'local',
    });
  });

  it('supprime un message par identifiant, ou tous ceux d’une adresse', () => {
    expect(parseCommand(['supprimer', ID])).toEqual({ action: 'delete', id: ID, target: 'remote' });
    expect(parseCommand(['supprimer', 'ada@example.org'])).toEqual({
      action: 'delete-from',
      email: 'ada@example.org',
      target: 'remote',
    });
  });

  it.each([
    ['une commande inconnue', ['vider']],
    ['une commande inconnue sur une adresse', ['vider', 'ada@example.org']],
    ['une suppression sans cible', ['supprimer']],
    ['une suppression à la cible douteuse', ['supprimer', '*']],
    ['un identifiant tronqué', ['supprimer', ID.slice(0, -1)]],
    ['un export sans adresse', ['exporter']],
    ['un export dont la cible n’est pas une adresse', ['exporter', ID]],
    ['un argument en trop', ['supprimer', ID, ID]],
    ['une option inconnue', ['--remote-tout']],
  ])('refuse %s', (_case, args) => {
    expect(() => parseCommand(args)).toThrow(UsageError);
  });
});

describe('toSql', () => {
  const database = new DatabaseSync(':memory:');
  database.exec(`
    CREATE TABLE contact_messages (id TEXT, name TEXT, email TEXT, body TEXT, received_at TEXT);
    INSERT INTO contact_messages VALUES
      ('${ID}', 'Ada', 'ada@example.org', 'Premier', '2026-01-01T00:00:00.000Z'),
      ('autre', 'Ada', 'ADA@example.org', 'Deuxième', '2026-02-01T00:00:00.000Z'),
      ('bob', 'Bob', 'o''neil@example.org', 'Troisième', '2026-03-01T00:00:00.000Z');
  `);
  const bodies = (sql: string) =>
    database
      .prepare(sql)
      .all()
      .map((row) => row['body']);

  it('liste du plus récent au plus ancien', () => {
    expect(bodies(toSql({ action: 'list', target: 'local' }))).toEqual(['Troisième', 'Deuxième', 'Premier']);
  });

  it('exporte tous les messages d’une personne, sans tenir compte des majuscules', () => {
    const sql = toSql({ action: 'export', email: 'Ada@Example.org', target: 'local' });
    expect(bodies(sql)).toEqual(['Deuxième', 'Premier']);
  });

  it('ne supprime que ce qui est visé, et rend la liste de ce qui a été supprimé', () => {
    const deletedBy = (sql: string) => {
      database.exec('SAVEPOINT essai');
      const deleted = database.prepare(sql).all();
      const remaining = bodies('SELECT body FROM contact_messages').length;
      database.exec('ROLLBACK TO essai');
      return { deleted: deleted.map((row) => row['id']), remaining };
    };

    expect(deletedBy(toSql({ action: 'delete', id: ID, target: 'local' }))).toEqual({
      deleted: [ID],
      remaining: 2,
    });
    expect(deletedBy(toSql({ action: 'delete-from', email: "O'Neil@example.org", target: 'local' }))).toEqual(
      { deleted: ['bob'], remaining: 2 },
    );
    expect(
      deletedBy(toSql({ action: 'delete-from', email: 'inconnu@example.org', target: 'local' })),
    ).toEqual({ deleted: [], remaining: 3 });
  });

  it('transmet n’importe quel texte sans qu’il devienne du SQL', async () => {
    const text = fc
      .string({ unit: 'binary' })
      .filter((value) => !value.includes('\0') && value.isWellFormed());
    await fc.assert(
      fc.property(
        fc.oneof(text, fc.constantFrom("'", "''", "' OR 1=1 --", "\\'; DROP TABLE x;")),
        (value) => {
          expect(database.prepare(`SELECT ${sqlText(value)} AS result`).get()).toEqual({ result: value });
        },
      ),
    );
  });
});

describe('formatDeletion', () => {
  it.each([
    [0, 'Aucun message ne correspond : rien n’a été supprimé.'],
    [1, '1 message supprimé.'],
    [2, '2 messages supprimés.'],
  ])('annonce %i suppression(s) sans ambiguïté', (count, expected) => {
    expect(formatDeletion(count)).toBe(expected);
  });
});

describe('formatMessages', () => {
  it('annonce qu’il n’y a rien à lire', () => {
    expect(formatMessages([])).toBe('Aucun message.');
  });

  it('affiche l’heure de Paris, de quoi répondre, le texte et de quoi supprimer', () => {
    const text = formatMessages([
      {
        id: ID,
        name: 'Ada',
        email: 'ada@example.org',
        body: 'Bonjour,\nà bientôt.',
        received_at: '2026-07-01T10:05:00.000Z',
      },
    ]);
    expect(text).toBe(
      [
        '1 message',
        '',
        '01/07/2026 12:05  Ada <ada@example.org>',
        '  Bonjour,',
        '  à bientôt.',
        `  Supprimer : npm run messages -- supprimer ${ID}`,
      ].join('\n'),
    );
  });

  it('accorde le pluriel et sépare les messages', () => {
    const message = {
      id: ID,
      name: 'Ada',
      email: 'a@example.org',
      body: 'Texte',
      received_at: '2026-01-01T00:00:00.000Z',
    };
    const text = formatMessages([message, message]);
    expect(text.startsWith('2 messages\n\n')).toBe(true);
    expect(text.match(/Supprimer/g)).toHaveLength(2);
  });
});
