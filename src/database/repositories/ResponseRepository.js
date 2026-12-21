import { databaseService } from '../DatabaseService.js';
import { DatabaseError } from '../DatabaseError.js';
import {
  getRecord,
  getRecordByIndex,
  getRecordsByIndex,
  validateRecord,
} from './RepositorySupport.js';

const STORE = 'responses';
const KEY = 'responseId';

function validateResponse(response) {
  validateRecord(response, KEY, STORE);
  for (const field of ['attemptId', 'questionId', 'updatedAt']) {
    if (typeof response[field] !== 'string' || response[field].trim().length === 0) {
      throw new DatabaseError(`Response record requires a non-empty ${field}.`, {
        code: 'invalid-record',
      });
    }
  }
  if (!Number.isInteger(response.questionVersion) || response.questionVersion < 1) {
    throw new DatabaseError('Response questionVersion must be a positive integer.', {
      code: 'invalid-record',
    });
  }
  if (
    response.selectedAnswer !== null &&
    (typeof response.selectedAnswer !== 'string' || response.selectedAnswer.trim().length === 0)
  ) {
    throw new DatabaseError('Response selectedAnswer must be a non-empty string or null.', {
      code: 'invalid-record',
    });
  }
  if (response.isCorrect !== null && typeof response.isCorrect !== 'boolean') {
    throw new DatabaseError('Response isCorrect must be a boolean or null.', {
      code: 'invalid-record',
    });
  }
  if (typeof response.isFlagged !== 'boolean') {
    throw new DatabaseError('Response isFlagged must be a boolean.', { code: 'invalid-record' });
  }
  if (response.answeredAt !== null && typeof response.answeredAt !== 'string') {
    throw new DatabaseError('Response answeredAt must be a string or null.', {
      code: 'invalid-record',
    });
  }
  if (!Number.isInteger(response.schemaVersion) || response.schemaVersion < 1) {
    throw new DatabaseError('Response schemaVersion must be a positive integer.', {
      code: 'invalid-record',
    });
  }
}

async function assertAttemptIsEditable(transaction, response) {
  const attempt = await transaction.objectStore('attempts').get(response.attemptId);
  if (!attempt) {
    throw new DatabaseError(`Attempt ${response.attemptId} does not exist for this response.`, {
      code: 'record-not-found',
    });
  }
  if (attempt.status !== 'in-progress') {
    throw new DatabaseError(
      `Responses cannot be changed for ${attempt.status} attempt ${response.attemptId}.`,
      { code: 'immutable-attempt' },
    );
  }
  if (!Array.isArray(attempt.questionIds) || !attempt.questionIds.includes(response.questionId)) {
    throw new DatabaseError(
      `Question ${response.questionId} is not part of attempt ${response.attemptId}.`,
      { code: 'invalid-record' },
    );
  }
}

export function createResponseRepository(database = databaseService) {
  return Object.freeze({
    create(response) {
      validateResponse(response);
      return database.runTransaction(
        [STORE, 'attempts'],
        'readwrite',
        async (transaction) => {
          await assertAttemptIsEditable(transaction, response);
          await transaction.objectStore(STORE).add(response);
          return response;
        },
        `create response ${response[KEY]}`,
      );
    },
    saveForAttempt({ responseId, attemptId, questionId, questionVersion, updatedAt, updates }) {
      if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
        throw new DatabaseError('Response changes must be an object.', { code: 'invalid-record' });
      }
      const identity = { responseId, attemptId, questionId, questionVersion, updatedAt };
      validateRecord(identity, KEY, STORE);
      return database.runTransaction(
        [STORE, 'attempts'],
        'readwrite',
        async (transaction) => {
          const store = transaction.objectStore(STORE);
          const existing = await store.index('attemptId_questionId').get([attemptId, questionId]);
          const response = existing
            ? { ...existing, ...updates, updatedAt }
            : {
                ...identity,
                selectedAnswer: null,
                isCorrect: null,
                isFlagged: false,
                answeredAt: null,
                schemaVersion: 1,
                ...updates,
              };
          if (existing && existing.questionVersion !== questionVersion) {
            throw new DatabaseError(
              `Question version for response ${existing.responseId} cannot be changed.`,
              { code: 'immutable-record' },
            );
          }
          validateResponse(response);
          await assertAttemptIsEditable(transaction, response);
          if (existing) {
            await store.put(response);
          } else {
            await store.add(response);
          }
          return response;
        },
        `save response for ${attemptId}/${questionId}`,
      );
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
    async update(responseId, updates) {
      if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
        throw new DatabaseError('Response updates must be an object.', { code: 'invalid-record' });
      }
      return database.runTransaction(
        [STORE, 'attempts'],
        'readwrite',
        async (transaction) => {
          const store = transaction.objectStore(STORE);
          const existing = await store.get(responseId);
          if (!existing) {
            throw new DatabaseError(`Response record ${responseId} does not exist.`, {
              code: 'record-not-found',
            });
          }
          for (const field of ['responseId', 'attemptId', 'questionId']) {
            if (Object.hasOwn(updates, field) && updates[field] !== existing[field]) {
              throw new DatabaseError(`${field} cannot be changed on an existing response.`, {
                code: 'immutable-primary-key',
              });
            }
          }
          const updated = { ...existing, ...updates, responseId };
          validateResponse(updated);
          await assertAttemptIsEditable(transaction, updated);
          await store.put(updated);
          return updated;
        },
        `update response ${responseId}`,
      );
    },
  });
}

export const responseRepository = createResponseRepository();
