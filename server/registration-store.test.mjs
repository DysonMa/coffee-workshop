import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createRegistrationStore } from './registration-store.mjs';

test('SQLite store initializes, persists and preserves registration order', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'registration-store-'));
  const databasePath = join(directory, 'nested', 'registrations.sqlite');
  try {
    const store = createRegistrationStore(databasePath);
    assert.deepEqual(store.list(), []);

    const first = store.add({ name: "O'Neil'); DROP TABLE registrations; --", email: 'first@example.com', sessionId: 'session-01' });
    const second = store.add({ name: '第二位', email: 'second@example.com', sessionId: 'session-02' });
    assert.equal(store.count(), 2);
    assert.deepEqual(Object.keys(first), ['id', 'name', 'email', 'sessionId', 'createdAt']);

    const reopened = createRegistrationStore(databasePath);
    assert.deepEqual(reopened.list(), [first, second]);
    assert.equal(reopened.count(), 2);

    const database = new DatabaseSync(databasePath);
    assert.equal(database.prepare('PRAGMA user_version').get().user_version, 1);
    database.close();
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('SQLite store rejects incompatible versions and failed writes', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'registration-store-invalid-'));
  try {
    const databasePath = join(directory, 'registrations.sqlite');
    const store = createRegistrationStore(databasePath);
    const database = new DatabaseSync(databasePath);
    database.exec("CREATE TRIGGER reject_registration BEFORE INSERT ON registrations BEGIN SELECT RAISE(ABORT, 'write failed'); END;");
    assert.throws(() => store.add({ name: '測試', email: 'test@example.com', sessionId: 'session-01' }));
    assert.equal(store.count(), 0);
    database.exec('DROP TRIGGER reject_registration; PRAGMA user_version = 2;');
    database.close();

    assert.throws(() => createRegistrationStore(databasePath), /Unsupported registration database version/);
    const reopened = new DatabaseSync(databasePath);
    assert.equal(reopened.prepare('PRAGMA user_version').get().user_version, 2);
    reopened.close();
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
