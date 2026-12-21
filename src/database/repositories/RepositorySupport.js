import { DatabaseError } from '../DatabaseError.js';

function assertRecord(record, keyPath, storeName) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    throw new DatabaseError(`${storeName} record must be an object.`, {
      code: 'invalid-record',
    });
  }
  if (typeof record[keyPath] !== 'string' || record[keyPath].trim().length === 0) {
    throw new DatabaseError(`${storeName} record requires a non-empty ${keyPath}.`, {
      code: 'invalid-record',
    });
  }
}

function getStoreNames(storeName, requiresAttempt) {
  return requiresAttempt ? [storeName, 'attempts'] : [storeName];
}

async function assertAttemptExists(transaction, record, storeName) {
  if (typeof record.attemptId !== 'string' || record.attemptId.trim().length === 0) {
    throw new DatabaseError(`${storeName} record requires a non-empty attemptId.`, {
      code: 'invalid-record',
    });
  }

  const attempt = await transaction.objectStore('attempts').get(record.attemptId);
  if (!attempt) {
    throw new DatabaseError(
      `Cannot save ${storeName} record: attempt ${record.attemptId} does not exist.`,
      { code: 'record-not-found' },
    );
  }
}

export async function createRecord(
  databaseService,
  storeName,
  keyPath,
  record,
  { requiresAttempt = false } = {},
) {
  assertRecord(record, keyPath, storeName);
  return databaseService.runTransaction(
    getStoreNames(storeName, requiresAttempt),
    'readwrite',
    async (transaction) => {
      if (requiresAttempt) {
        await assertAttemptExists(transaction, record, storeName);
      }
      await transaction.objectStore(storeName).add(record);
      return record;
    },
    `create ${storeName} record ${record[keyPath]}`,
  );
}

export function getRecord(databaseService, storeName, key) {
  return databaseService.runTransaction(
    [storeName],
    'readonly',
    async (transaction) => (await transaction.objectStore(storeName).get(key)) ?? null,
    `read ${storeName} record ${key}`,
  );
}

export function getAllRecords(databaseService, storeName) {
  return databaseService.runTransaction(
    [storeName],
    'readonly',
    (transaction) => transaction.objectStore(storeName).getAll(),
    `list ${storeName} records`,
  );
}

export function getRecordsByIndex(databaseService, storeName, indexName, query) {
  return databaseService.runTransaction(
    [storeName],
    'readonly',
    (transaction) => {
      const index = transaction.objectStore(storeName).index(indexName);
      return query === undefined ? index.getAll() : index.getAll(query);
    },
    `list ${storeName} records by ${indexName}`,
  );
}

export function getRecordByIndex(databaseService, storeName, indexName, query) {
  return databaseService
    .runTransaction(
      [storeName],
      'readonly',
      (transaction) => transaction.objectStore(storeName).index(indexName).get(query),
      `read ${storeName} record by ${indexName}`,
    )
    .then((record) => record ?? null);
}

export async function updateRecord(
  databaseService,
  storeName,
  keyPath,
  key,
  updates,
  { requiresAttempt = false } = {},
) {
  if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
    throw new DatabaseError(`${storeName} updates must be an object.`, {
      code: 'invalid-record',
    });
  }
  if (Object.hasOwn(updates, keyPath) && updates[keyPath] !== key) {
    throw new DatabaseError(`${keyPath} cannot be changed when updating a ${storeName} record.`, {
      code: 'immutable-primary-key',
    });
  }

  return databaseService.runTransaction(
    getStoreNames(storeName, requiresAttempt),
    'readwrite',
    async (transaction) => {
      const store = transaction.objectStore(storeName);
      const existing = await store.get(key);
      if (!existing) {
        throw new DatabaseError(`${storeName} record ${key} does not exist.`, {
          code: 'record-not-found',
        });
      }

      const updatedRecord = { ...existing, ...updates, [keyPath]: key };
      assertRecord(updatedRecord, keyPath, storeName);
      if (requiresAttempt) {
        await assertAttemptExists(transaction, updatedRecord, storeName);
      }
      await store.put(updatedRecord);
      return updatedRecord;
    },
    `update ${storeName} record ${key}`,
  );
}

export function deleteRecord(databaseService, storeName, key) {
  return databaseService.runTransaction(
    [storeName],
    'readwrite',
    async (transaction) => {
      const store = transaction.objectStore(storeName);
      if (!(await store.get(key))) {
        return false;
      }
      await store.delete(key);
      return true;
    },
    `delete ${storeName} record ${key}`,
  );
}

export function validateRecord(record, keyPath, storeName) {
  assertRecord(record, keyPath, storeName);
}
