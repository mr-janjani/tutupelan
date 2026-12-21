import { databaseService } from '../DatabaseService.js';
import {
  createRecord,
  getRecord,
  getRecordByIndex,
  getRecordsByIndex,
  updateRecord,
} from './RepositorySupport.js';

const STORE = 'responses';
const KEY = 'responseId';

export function createResponseRepository(database = databaseService) {
  return Object.freeze({
    create(response) {
      return createRecord(database, STORE, KEY, response, { requiresAttempt: true });
    },
    getById(responseId) {
      return getRecord(database, STORE, responseId);
    },
    getByAttemptId(attemptId) {
      return getRecordsByIndex(database, STORE, 'attemptId', attemptId);
    },
    getByAttemptAndQuestion(attemptId, questionId) {
      return getRecordByIndex(database, STORE, 'attemptId_questionId', [attemptId, questionId]);
    },
    getByQuestionId(questionId) {
      return getRecordsByIndex(database, STORE, 'questionId', questionId);
    },
    async getFlaggedByAttemptId(attemptId) {
      const responses = await getRecordsByIndex(database, STORE, 'attemptId', attemptId);
      return responses.filter((response) => response.isFlagged);
    },
    update(responseId, updates) {
      return updateRecord(database, STORE, KEY, responseId, updates, {
        requiresAttempt: true,
      });
    },
  });
}

export const responseRepository = createResponseRepository();
