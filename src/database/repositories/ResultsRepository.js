import { databaseService } from '../DatabaseService.js';
import { createRecord, getRecord, getRecordByIndex } from './RepositorySupport.js';

const STORE = 'results';
const KEY = 'resultId';

export function createResultsRepository(database = databaseService) {
  return Object.freeze({
    create(result) {
      return createRecord(database, STORE, KEY, result, { requiresAttempt: true });
    },
    getById(resultId) {
      return getRecord(database, STORE, resultId);
    },
    getByAttemptId(attemptId) {
      return getRecordByIndex(database, STORE, 'attemptId', attemptId);
    },
    getByModeAndDateRange(mode, startAt, endAt) {
      const range = globalThis.IDBKeyRange.bound([mode, startAt], [mode, endAt]);
      return database.runTransaction(
        [STORE],
        'readonly',
        (transaction) => transaction.objectStore(STORE).index('mode_completedAt').getAll(range),
        `list results for mode ${mode}`,
      );
    },
  });
}

export const resultsRepository = createResultsRepository();
