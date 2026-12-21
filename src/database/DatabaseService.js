import { openDB } from 'idb';
import { DatabaseError, normalizeDatabaseError } from './DatabaseError.js';
import {
  DATABASE_MIGRATIONS,
  DATABASE_NAME,
  DATABASE_VERSION,
  upgradeDatabase,
} from './database-schema.js';

export function createDatabaseService({
  name = DATABASE_NAME,
  version = DATABASE_VERSION,
  migrations = DATABASE_MIGRATIONS,
} = {}) {
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw new DatabaseError('Database name must be a non-empty string.', {
      code: 'invalid-database-options',
    });
  }
  if (!Number.isInteger(version) || version < 1) {
    throw new DatabaseError('Database version must be a positive integer.', {
      code: 'invalid-database-options',
    });
  }

  let connection;
  let connectionPromise;

  async function initialize() {
    if (!globalThis.indexedDB) {
      throw new DatabaseError(
        'IndexedDB is unavailable. Persistent learner data cannot be saved in this browser.',
        { code: 'storage-unavailable' },
      );
    }
    if (connectionPromise) {
      return connectionPromise;
    }

    let rejectBlocked;
    let blockedError;
    let upgradeError;
    const blockedPromise = new Promise((_, reject) => {
      rejectBlocked = reject;
    });
    let openPromise;
    try {
      openPromise = openDB(name, version, {
        upgrade(database, oldVersion, newVersion, transaction) {
          transaction.done.catch(() => undefined);
          try {
            upgradeDatabase(database, oldVersion, newVersion, transaction, migrations);
          } catch (error) {
            upgradeError = normalizeDatabaseError(error, 'upgrade database');
            try {
              transaction.abort();
            } catch (abortError) {
              if (abortError.name !== 'InvalidStateError') {
                upgradeError = normalizeDatabaseError(abortError, 'abort database upgrade');
              }
            }
          }
        },
        blocked(currentVersion, blockedVersion) {
          blockedError = new DatabaseError(
            `Database upgrade from version ${currentVersion} to ${blockedVersion} is blocked by another open tab. Close or refresh that tab and retry.`,
            { code: 'upgrade-blocked' },
          );
          rejectBlocked(blockedError);
        },
        blocking() {
          connection?.close();
          connection = undefined;
          connectionPromise = undefined;
        },
        terminated() {
          connection = undefined;
          connectionPromise = undefined;
        },
      });
    } catch (error) {
      throw normalizeDatabaseError(error, 'initialize database');
    }

    openPromise = openPromise
      .then((database) => {
        if (blockedError) {
          database.close();
          throw blockedError;
        }
        connection = database;
        return database;
      })
      .catch((error) => {
        throw upgradeError ?? error;
      });

    connectionPromise = Promise.race([openPromise, blockedPromise]).catch((error) => {
      connectionPromise = undefined;
      throw normalizeDatabaseError(error, 'initialize database');
    });
    return connectionPromise;
  }

  async function runTransaction(
    storeNames,
    mode,
    action,
    operation = 'complete database operation',
  ) {
    let transaction;
    try {
      const database = await initialize();
      transaction = database.transaction(storeNames, mode);
      const result = await action(transaction);
      await transaction.done;
      return result;
    } catch (error) {
      if (transaction) {
        try {
          transaction.abort();
        } catch (abortError) {
          if (abortError.name !== 'InvalidStateError') {
            error = normalizeDatabaseError(abortError, 'abort failed transaction');
          }
        }
        await transaction.done.catch(() => undefined);
      }
      throw normalizeDatabaseError(error, operation);
    }
  }

  function close() {
    connection?.close();
    connection = undefined;
    connectionPromise = undefined;
  }

  return Object.freeze({ initialize, runTransaction, close });
}

export const databaseService = createDatabaseService();

export function initializeDatabase() {
  return databaseService.initialize();
}
