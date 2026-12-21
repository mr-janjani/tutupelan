import { databaseService } from '../DatabaseService.js';
import { DatabaseError } from '../DatabaseError.js';
import {
  createRecord,
  getAllRecords,
  getRecord,
  getRecordsByIndex,
  validateRecord,
} from './RepositorySupport.js';

const STORE = 'attempts';
const KEY = 'attemptId';
const RELATED_STORES = ['attempts', 'responses', 'results', 'questionSnapshots'];

export function createAttemptRepository(database = databaseService) {
  return Object.freeze({
    create(attempt) {
      if (attempt?.status !== 'in-progress') {
        throw new DatabaseError('New attempts must begin in progress.', {
          code: 'invalid-attempt-status',
        });
      }
      return createRecord(database, STORE, KEY, attempt);
    },
    getById(attemptId) {
      return getRecord(database, STORE, attemptId);
    },
    getAll() {
      return getAllRecords(database, STORE);
    },
    getByMode(mode) {
      return getRecordsByIndex(database, STORE, 'mode', mode);
    },
    getByStatus(status) {
      return getRecordsByIndex(database, STORE, 'status', status);
    },
    async getByModeAndStatus(mode, status) {
      const attempts = await getRecordsByIndex(database, STORE, 'mode', mode);
      return attempts.filter((attempt) => attempt.status === status);
    },
    async getRecent({ limit = 20, status, mode } = {}) {
      if (!Number.isInteger(limit) || limit < 1) {
        throw new RangeError('Recent attempt limit must be a positive integer.');
      }

      const indexName = status ? 'status_startedAt' : 'startedAt';
      const range = status
        ? globalThis.IDBKeyRange.bound([status, ''], [status, '\uffff'])
        : undefined;
      const attempts = await getRecordsByIndex(database, STORE, indexName, range);
      return attempts
        .filter((attempt) => !mode || attempt.mode === mode)
        .reverse()
        .slice(0, limit);
    },
    async update(attemptId, updates) {
      if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
        throw new DatabaseError('Attempt updates must be an object.', { code: 'invalid-record' });
      }
      if (Object.hasOwn(updates, KEY) && updates[KEY] !== attemptId) {
        throw new DatabaseError(`${KEY} cannot be changed when updating an attempt.`, {
          code: 'immutable-primary-key',
        });
      }
      return database.runTransaction(
        [STORE],
        'readwrite',
        async (transaction) => {
          const store = transaction.objectStore(STORE);
          const existing = await store.get(attemptId);
          if (!existing) {
            throw new DatabaseError(`Attempt record ${attemptId} does not exist.`, {
              code: 'record-not-found',
            });
          }
          if (existing.status !== 'in-progress') {
            throw new DatabaseError(
              `Attempt ${attemptId} is ${existing.status} and cannot be modified.`,
              { code: 'immutable-attempt' },
            );
          }
          if (updates.status === 'completed') {
            throw new DatabaseError(
              'Complete an attempt through its transactional result operation.',
              { code: 'completion-requires-result' },
            );
          }
          const updated = { ...existing, ...updates, [KEY]: attemptId };
          validateRecord(updated, KEY, STORE);
          await store.put(updated);
          return updated;
        },
        `update attempt ${attemptId}`,
      );
    },
    delete(attemptId) {
      return database.runTransaction(
        RELATED_STORES,
        'readwrite',
        async (transaction) => {
          const attempts = transaction.objectStore('attempts');
          if (!(await attempts.get(attemptId))) {
            return false;
          }

          const responses = transaction.objectStore('responses');
          const responseKeys = await responses.index('attemptId').getAllKeys(attemptId);
          for (const responseKey of responseKeys) {
            await responses.delete(responseKey);
          }

          const results = transaction.objectStore('results');
          const resultKey = await results.index('attemptId').getKey(attemptId);
          if (resultKey !== undefined) {
            await results.delete(resultKey);
          }

          const snapshots = transaction.objectStore('questionSnapshots');
          const snapshotKeys = await snapshots.index('attemptId').getAllKeys(attemptId);
          for (const snapshotKey of snapshotKeys) {
            await snapshots.delete(snapshotKey);
          }

          await attempts.delete(attemptId);
          return true;
        },
        `delete attempt ${attemptId} and its related records`,
      );
    },
  });
}

export const attemptRepository = createAttemptRepository();
