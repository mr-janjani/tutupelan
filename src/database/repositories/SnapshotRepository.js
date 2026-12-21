import { databaseService } from '../DatabaseService.js';
import { DatabaseError } from '../DatabaseError.js';
import { getRecord, getRecordByIndex, getRecordsByIndex } from './RepositorySupport.js';

const STORE = 'questionSnapshots';

function validateSnapshots(snapshots) {
  if (!Array.isArray(snapshots) || snapshots.length === 0) {
    throw new DatabaseError('At least one question snapshot is required.', {
      code: 'invalid-record',
    });
  }

  const snapshotIds = new Set();
  const questionIds = new Set();
  let attemptId;
  for (const snapshot of snapshots) {
    if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) {
      throw new DatabaseError('Question snapshot must be an object.', { code: 'invalid-record' });
    }
    for (const field of [
      'snapshotId',
      'attemptId',
      'questionId',
      'examSection',
      'category',
      'questionType',
      'capturedAt',
    ]) {
      if (typeof snapshot[field] !== 'string' || snapshot[field].trim().length === 0) {
        throw new DatabaseError(`Question snapshot requires a non-empty ${field}.`, {
          code: 'invalid-record',
        });
      }
    }
    if (!Number.isInteger(snapshot.questionVersion) || snapshot.questionVersion < 1) {
      throw new DatabaseError('Question snapshot requires a positive questionVersion.', {
        code: 'invalid-record',
      });
    }
    if (!Number.isInteger(snapshot.schemaVersion) || snapshot.schemaVersion < 1) {
      throw new DatabaseError('Question snapshot requires a positive schemaVersion.', {
        code: 'invalid-record',
      });
    }
    if (
      !snapshot.questionContent ||
      typeof snapshot.questionContent !== 'object' ||
      Array.isArray(snapshot.questionContent)
    ) {
      throw new DatabaseError('Question snapshot requires questionContent as an object.', {
        code: 'invalid-record',
      });
    }
    if (Number.isNaN(Date.parse(snapshot.capturedAt))) {
      throw new DatabaseError('Question snapshot capturedAt must be a valid timestamp.', {
        code: 'invalid-record',
      });
    }
    if (attemptId && attemptId !== snapshot.attemptId) {
      throw new DatabaseError('A snapshot batch must belong to one attempt.', {
        code: 'invalid-record',
      });
    }
    if (snapshotIds.has(snapshot.snapshotId)) {
      throw new DatabaseError(`Duplicate snapshotId ${snapshot.snapshotId} in batch.`, {
        code: 'duplicate-snapshot',
      });
    }
    if (questionIds.has(snapshot.questionId)) {
      throw new DatabaseError(`Duplicate questionId ${snapshot.questionId} in snapshot batch.`, {
        code: 'duplicate-snapshot',
      });
    }
    attemptId = snapshot.attemptId;
    snapshotIds.add(snapshot.snapshotId);
    questionIds.add(snapshot.questionId);
  }
}

function createSnapshots(database, snapshots) {
  validateSnapshots(snapshots);
  const attemptId = snapshots[0].attemptId;

  return database.runTransaction(
    ['attempts', STORE],
    'readwrite',
    async (transaction) => {
      const attempt = await transaction.objectStore('attempts').get(attemptId);
      if (!attempt) {
        throw new DatabaseError(`Attempt ${attemptId} does not exist for question snapshots.`, {
          code: 'record-not-found',
        });
      }
      if (attempt.status !== 'in-progress') {
        throw new DatabaseError(
          `Cannot create question snapshots for ${attempt.status} attempt ${attemptId}.`,
          { code: 'immutable-attempt' },
        );
      }
      if (!Array.isArray(attempt.questionIds)) {
        throw new DatabaseError(`Attempt ${attemptId} has no selected question order.`, {
          code: 'snapshot-order-mismatch',
        });
      }
      if (
        attempt.questionIds.length !== snapshots.length ||
        attempt.questionIds.some((questionId, index) => questionId !== snapshots[index].questionId)
      ) {
        throw new DatabaseError(
          `Question snapshots for attempt ${attemptId} must match its selected question IDs and order.`,
          { code: 'snapshot-order-mismatch' },
        );
      }

      const store = transaction.objectStore(STORE);
      for (const snapshot of snapshots) {
        await store.add(snapshot);
      }
      return snapshots;
    },
    `create ${snapshots.length} question snapshot(s) for attempt ${attemptId}`,
  );
}

export function createSnapshotRepository(database = databaseService) {
  return Object.freeze({
    create(snapshot) {
      return createSnapshots(database, [snapshot]).then(([created]) => created);
    },
    createMany(snapshots) {
      return createSnapshots(database, snapshots);
    },
    getById(snapshotId) {
      return getRecord(database, STORE, snapshotId);
    },
    getByAttemptId(attemptId) {
      return getRecordsByIndex(database, STORE, 'attemptId', attemptId);
    },
    getByAttemptAndQuestion(attemptId, questionId) {
      return getRecordByIndex(database, STORE, 'attemptId_questionId', [attemptId, questionId]);
    },
  });
}

export const snapshotRepository = createSnapshotRepository();
