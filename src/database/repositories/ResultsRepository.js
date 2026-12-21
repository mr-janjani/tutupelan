import { databaseService } from '../DatabaseService.js';
import { DatabaseError } from '../DatabaseError.js';
import { getRecord, getRecordByIndex } from './RepositorySupport.js';

const STORE = 'results';
const KEY = 'resultId';

function makeResultId() {
  if (typeof globalThis.crypto?.randomUUID !== 'function') {
    throw new DatabaseError('Secure random IDs are unavailable for a practice result.', {
      code: 'id-generation-unavailable',
    });
  }
  return `RES-${globalThis.crypto.randomUUID()}`;
}

function validateResult(result) {
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new DatabaseError('Result record must be an object.', { code: 'invalid-record' });
  }
  for (const field of ['resultId', 'attemptId', 'mode', 'completedAt', 'scoreType']) {
    if (typeof result[field] !== 'string' || result[field].trim().length === 0) {
      throw new DatabaseError(`Result record requires a non-empty ${field}.`, {
        code: 'invalid-record',
      });
    }
  }
  if (Number.isNaN(Date.parse(result.completedAt))) {
    throw new DatabaseError('Result completedAt must be a valid timestamp.', {
      code: 'invalid-record',
    });
  }
  if (result.section !== null && typeof result.section !== 'string') {
    throw new DatabaseError('Result section must be a string or null.', { code: 'invalid-record' });
  }
  if (
    !Number.isInteger(result.totalQuestions) ||
    result.totalQuestions < 1 ||
    !Number.isInteger(result.answeredCount) ||
    !Number.isInteger(result.unansweredCount) ||
    result.answeredCount < 0 ||
    result.unansweredCount < 0 ||
    result.answeredCount + result.unansweredCount !== result.totalQuestions
  ) {
    throw new DatabaseError('Result question counts are invalid.', { code: 'invalid-record' });
  }
  if (!Number.isFinite(result.durationSeconds) || result.durationSeconds < 0) {
    throw new DatabaseError('Result durationSeconds must be a non-negative number.', {
      code: 'invalid-record',
    });
  }
  if (!['pending', 'scored'].includes(result.scoringStatus)) {
    throw new DatabaseError('Result scoringStatus must be pending or scored.', {
      code: 'invalid-record',
    });
  }
  if (result.schemaVersion !== 2) {
    throw new DatabaseError('New result records must use schemaVersion 2.', {
      code: 'invalid-record',
    });
  }
  if (!Array.isArray(result.sectionResults) || !Array.isArray(result.topicResults)) {
    throw new DatabaseError('Result sectionResults and topicResults must be arrays.', {
      code: 'invalid-record',
    });
  }

  if (result.scoringStatus === 'pending') {
    for (const field of [
      'correctCount',
      'incorrectCount',
      'rawScore',
      'accuracy',
      'attemptedAccuracy',
    ]) {
      if (result[field] !== null) {
        throw new DatabaseError(`Pending result ${field} must be null.`, {
          code: 'invalid-record',
        });
      }
    }
    if (
      result.sectionResults.length !== 0 ||
      result.topicResults.length !== 0 ||
      result.scoreType !== 'raw'
    ) {
      throw new DatabaseError('Pending results cannot contain scored analytics.', {
        code: 'invalid-record',
      });
    }
    return;
  }

  for (const field of ['correctCount', 'incorrectCount', 'rawScore']) {
    if (!Number.isInteger(result[field])) {
      throw new DatabaseError(`Scored result ${field} must be an integer.`, {
        code: 'invalid-record',
      });
    }
  }
  if (!Number.isFinite(result.accuracy) || result.accuracy < 0 || result.accuracy > 100) {
    throw new DatabaseError('Scored result accuracy must be between 0 and 100.', {
      code: 'invalid-record',
    });
  }
  if (
    result.attemptedAccuracy !== null &&
    (!Number.isFinite(result.attemptedAccuracy) ||
      result.attemptedAccuracy < 0 ||
      result.attemptedAccuracy > 100)
  ) {
    throw new DatabaseError('Scored result attemptedAccuracy must be null or between 0 and 100.', {
      code: 'invalid-record',
    });
  }
  if (
    result.correctCount < 0 ||
    result.incorrectCount < 0 ||
    result.correctCount + result.incorrectCount !== result.answeredCount ||
    result.rawScore !== result.correctCount ||
    result.unansweredCount + result.correctCount + result.incorrectCount !== result.totalQuestions
  ) {
    throw new DatabaseError('Scored result counts are inconsistent.', { code: 'invalid-record' });
  }
  const expectedAccuracy = (result.correctCount / result.totalQuestions) * 100;
  const expectedAttemptedAccuracy =
    result.answeredCount === 0 ? null : (result.correctCount / result.answeredCount) * 100;
  if (
    result.accuracy !== expectedAccuracy ||
    result.attemptedAccuracy !== expectedAttemptedAccuracy ||
    result.scoreType !== 'raw'
  ) {
    throw new DatabaseError('Scored result accuracy or scoreType is inconsistent.', {
      code: 'invalid-record',
    });
  }
}

export function createResultsRepository(
  database = databaseService,
  { now = () => new Date().toISOString(), createResultId = makeResultId } = {},
) {
  return Object.freeze({
    create(result) {
      validateResult(result);
      return database.runTransaction(
        ['attempts', STORE],
        'readwrite',
        async (transaction) => {
          const attempt = await transaction.objectStore('attempts').get(result.attemptId);
          if (!attempt) {
            throw new DatabaseError(`Attempt ${result.attemptId} does not exist.`, {
              code: 'record-not-found',
            });
          }
          if (attempt.status !== 'completed') {
            throw new DatabaseError(
              `A final result can only be added to completed attempt ${result.attemptId}.`,
              { code: 'immutable-attempt' },
            );
          }
          await transaction.objectStore(STORE).add(result);
          return result;
        },
        `create result ${result[KEY]}`,
      );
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
    async completePracticeAttempt(attemptId) {
      const completedAt = now();
      if (typeof completedAt !== 'string' || Number.isNaN(Date.parse(completedAt))) {
        throw new DatabaseError('Practice completion time must be a valid timestamp.', {
          code: 'invalid-timestamp',
        });
      }
      return database.runTransaction(
        ['attempts', 'responses', 'questionSnapshots', STORE],
        'readwrite',
        async (transaction) => {
          const attempts = transaction.objectStore('attempts');
          const attempt = await attempts.get(attemptId);
          if (!attempt) {
            throw new DatabaseError(`Attempt ${attemptId} does not exist.`, {
              code: 'record-not-found',
            });
          }
          const results = transaction.objectStore(STORE);
          const existingResult = await results.index('attemptId').get(attemptId);
          if (attempt.status === 'completed') {
            if (!existingResult) {
              throw new DatabaseError(
                `Completed attempt ${attemptId} is missing its final result.`,
                { code: 'result-integrity-error' },
              );
            }
            return existingResult;
          }
          if (attempt.status !== 'in-progress' || attempt.mode !== 'practice') {
            throw new DatabaseError(
              `Only an in-progress practice attempt can be completed (${attemptId}).`,
              { code: 'immutable-attempt' },
            );
          }
          if (existingResult) {
            throw new DatabaseError(`Attempt ${attemptId} already has a final result.`, {
              code: 'duplicate-result',
            });
          }
          if (
            !Array.isArray(attempt.questionIds) ||
            attempt.questionIds.length === 0 ||
            new Set(attempt.questionIds).size !== attempt.questionIds.length
          ) {
            throw new DatabaseError(`Attempt ${attemptId} has invalid question IDs.`, {
              code: 'invalid-record',
            });
          }

          const questionIds = new Set(attempt.questionIds);
          const savedSnapshots = await transaction
            .objectStore('questionSnapshots')
            .index('attemptId')
            .getAll(attemptId);
          const snapshotsByQuestionId = new Map(
            savedSnapshots.map((snapshot) => [snapshot.questionId, snapshot]),
          );
          if (
            snapshotsByQuestionId.size !== questionIds.size ||
            attempt.questionIds.some((questionId) => !snapshotsByQuestionId.has(questionId))
          ) {
            throw new DatabaseError(
              `Attempt ${attemptId} does not have a complete set of question snapshots.`,
              { code: 'incomplete-snapshots' },
            );
          }
          const responses = await transaction
            .objectStore('responses')
            .index('attemptId')
            .getAll(attemptId);
          const seenQuestionIds = new Set();
          let answeredCount = 0;
          for (const response of responses) {
            if (
              !questionIds.has(response.questionId) ||
              seenQuestionIds.has(response.questionId) ||
              (response.selectedAnswer !== null &&
                (typeof response.selectedAnswer !== 'string' ||
                  response.selectedAnswer.trim().length === 0)) ||
              snapshotsByQuestionId.get(response.questionId)?.questionVersion !==
                response.questionVersion
            ) {
              throw new DatabaseError(
                `Attempt ${attemptId} has an invalid or duplicate final response.`,
                { code: 'invalid-record' },
              );
            }
            seenQuestionIds.add(response.questionId);
            if (response.selectedAnswer !== null) {
              answeredCount += 1;
            }
          }

          const startedAt = Date.parse(attempt.startedAt);
          const finishedAt = Date.parse(completedAt);
          if (Number.isNaN(startedAt)) {
            throw new DatabaseError(`Attempt ${attemptId} has an invalid startedAt timestamp.`, {
              code: 'invalid-record',
            });
          }
          const totalQuestions = attempt.questionIds.length;
          const result = {
            resultId: createResultId(),
            attemptId,
            mode: 'practice',
            section: attempt.section ?? null,
            completedAt,
            durationSeconds: Math.max(0, Math.floor((finishedAt - startedAt) / 1000)),
            answeredCount,
            unansweredCount: totalQuestions - answeredCount,
            totalQuestions,
            scoringStatus: 'pending',
            correctCount: null,
            incorrectCount: null,
            rawScore: null,
            accuracy: null,
            attemptedAccuracy: null,
            sectionResults: [],
            topicResults: [],
            scoreType: 'raw',
            schemaVersion: 2,
          };
          validateResult(result);
          await results.add(result);
          await attempts.put({
            ...attempt,
            status: 'completed',
            completedAt,
            durationSeconds: result.durationSeconds,
            updatedAt: completedAt,
          });
          return result;
        },
        `complete practice attempt ${attemptId}`,
      );
    },
    async updateScoring(attemptId, scoring) {
      const allowedFields = new Set([
        'correctCount',
        'incorrectCount',
        'rawScore',
        'accuracy',
        'attemptedAccuracy',
        'sectionResults',
        'topicResults',
      ]);
      if (
        !scoring ||
        typeof scoring !== 'object' ||
        Array.isArray(scoring) ||
        Object.keys(scoring).some((field) => !allowedFields.has(field))
      ) {
        throw new DatabaseError('Scoring updates contain unsupported result fields.', {
          code: 'invalid-record',
        });
      }
      return database.runTransaction(
        ['attempts', STORE],
        'readwrite',
        async (transaction) => {
          const attempt = await transaction.objectStore('attempts').get(attemptId);
          if (!attempt || attempt.status !== 'completed') {
            throw new DatabaseError(
              `Scoring can only be added to a completed attempt (${attemptId}).`,
              { code: 'immutable-attempt' },
            );
          }
          const store = transaction.objectStore(STORE);
          const result = await store.index('attemptId').get(attemptId);
          if (!result) {
            throw new DatabaseError(`Attempt ${attemptId} has no result to score.`, {
              code: 'record-not-found',
            });
          }
          if (result.scoringStatus !== 'pending') {
            throw new DatabaseError(`Result for attempt ${attemptId} has already been scored.`, {
              code: 'result-already-scored',
            });
          }
          const updatedResult = { ...result, ...scoring, scoringStatus: 'scored' };
          validateResult(updatedResult);
          await store.put(updatedResult);
          return updatedResult;
        },
        `update scoring for attempt ${attemptId}`,
      );
    },
  });
}

export const resultsRepository = createResultsRepository();
