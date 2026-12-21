import { DatabaseError } from './DatabaseError.js';

export const DATABASE_NAME = 'toefl-itp-simulation';
export const DATABASE_VERSION = 1;

function keyPathsMatch(actual, expected) {
  return JSON.stringify(actual) === JSON.stringify(expected);
}

function getOrCreateStore(database, transaction, name, keyPath) {
  if (database.objectStoreNames.contains(name)) {
    const store = transaction.objectStore(name);
    if (!keyPathsMatch(store.keyPath, keyPath)) {
      throw new DatabaseError(
        `Object store ${name} has keyPath ${JSON.stringify(store.keyPath)}; expected ${JSON.stringify(keyPath)}.`,
        { code: 'schema-mismatch' },
      );
    }
    return store;
  }

  return database.createObjectStore(name, { keyPath });
}

function ensureIndex(store, name, keyPath, { unique = false } = {}) {
  if (store.indexNames.contains(name)) {
    const index = store.index(name);
    if (!keyPathsMatch(index.keyPath, keyPath) || index.unique !== unique) {
      throw new DatabaseError(`Index ${store.name}.${name} does not match the required schema.`, {
        code: 'schema-mismatch',
      });
    }
    return;
  }

  store.createIndex(name, keyPath, { unique });
}

function createVersionOneSchema(database, transaction) {
  const attempts = getOrCreateStore(database, transaction, 'attempts', 'attemptId');
  ensureIndex(attempts, 'status', 'status');
  ensureIndex(attempts, 'mode', 'mode');
  ensureIndex(attempts, 'startedAt', 'startedAt');
  ensureIndex(attempts, 'status_startedAt', ['status', 'startedAt']);

  const responses = getOrCreateStore(database, transaction, 'responses', 'responseId');
  ensureIndex(responses, 'attemptId', 'attemptId');
  ensureIndex(responses, 'attemptId_questionId', ['attemptId', 'questionId'], {
    unique: true,
  });
  ensureIndex(responses, 'questionId', 'questionId');

  const results = getOrCreateStore(database, transaction, 'results', 'resultId');
  ensureIndex(results, 'attemptId', 'attemptId', { unique: true });
  ensureIndex(results, 'completedAt', 'completedAt');
  ensureIndex(results, 'mode_completedAt', ['mode', 'completedAt']);

  const snapshots = getOrCreateStore(database, transaction, 'questionSnapshots', 'snapshotId');
  ensureIndex(snapshots, 'attemptId', 'attemptId');
  ensureIndex(snapshots, 'attemptId_questionId', ['attemptId', 'questionId'], {
    unique: true,
  });

  getOrCreateStore(database, transaction, 'settings', 'key');
}

export const DATABASE_MIGRATIONS = Object.freeze([
  Object.freeze({ version: 1, migrate: createVersionOneSchema }),
]);

export function upgradeDatabase(
  database,
  oldVersion,
  newVersion,
  transaction,
  migrations = DATABASE_MIGRATIONS,
) {
  if (!Number.isInteger(oldVersion) || !Number.isInteger(newVersion) || newVersion < 1) {
    throw new DatabaseError('Database upgrade received an invalid version range.', {
      code: 'invalid-migration',
    });
  }

  const migrationsByVersion = new Map(
    migrations.map((migration) => [migration.version, migration]),
  );
  for (let version = oldVersion + 1; version <= newVersion; version += 1) {
    const migration = migrationsByVersion.get(version);
    if (!migration || typeof migration.migrate !== 'function') {
      throw new DatabaseError(`No database migration is defined for version ${version}.`, {
        code: 'missing-migration',
      });
    }
    migration.migrate(database, transaction);
  }
}
