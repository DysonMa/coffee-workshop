import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function createRegistrationStore(databasePath) {
  mkdirSync(dirname(databasePath), { recursive: true });
  const database = new DatabaseSync(databasePath);

  try {
    const version = database.prepare('PRAGMA user_version').get().user_version;
    if (version !== 0 && version !== 1) {
      throw new Error('Unsupported registration database version');
    }

    if (version === 0) {
      const existing = database.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'registrations'").get();
      if (existing) throw new Error('Unversioned registration table');

      database.exec('BEGIN');
      try {
        database.exec(`
          CREATE TABLE registrations (
            sequence INTEGER PRIMARY KEY AUTOINCREMENT,
            id TEXT NOT NULL UNIQUE,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            session_id TEXT NOT NULL,
            created_at TEXT NOT NULL
          );
          PRAGMA user_version = 1;
        `);
        database.exec('COMMIT');
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    }

    const insert = database.prepare('INSERT INTO registrations (id, name, email, session_id, created_at) VALUES (?, ?, ?, ?, ?)');
    const select = database.prepare('SELECT id, name, email, session_id AS sessionId, created_at AS createdAt FROM registrations ORDER BY sequence ASC');
    const total = database.prepare('SELECT COUNT(*) AS count FROM registrations');

    return {
      add(details) {
        const registration = {
          id: randomUUID(),
          ...details,
          createdAt: new Date().toISOString(),
        };
        insert.run(registration.id, registration.name, registration.email, registration.sessionId, registration.createdAt);
        return registration;
      },
      list() {
        return select.all().map((row) => ({ ...row }));
      },
      count() {
        return total.get().count;
      },
    };
  } catch (error) {
    database.close();
    throw error;
  }
}
