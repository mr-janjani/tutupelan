import { attemptRepository, snapshotRepository } from '../database/index.js';
import { questionService } from './contentData.js';
import { validateLicensing, validateQuestionContent } from './QuestionValidationService.js';

export class QuestionSnapshotError extends Error {
  constructor(message, { code = 'snapshot-error', cause } = {}) {
    super(message);
    this.name = 'QuestionSnapshotError';
    this.code = code;
    if (cause !== undefined) {
      this.cause = cause;
    }
  }
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function cloneContent(value) {
  try {
    return globalThis.structuredClone(value);
  } catch (error) {
    throw new QuestionSnapshotError(
      'Question content could not be copied for a historical snapshot.',
      {
        code: 'invalid-content',
        cause: error,
      },
    );
  }
}

function getSnapshotContent(question, questionContentService) {
  const content = cloneContent(question);
  content.sharedContent = {};

  if (question.category === 'listening') {
    const audioGroup = questionContentService.getAudioGroupForQuestion(question.id);
    if (
      !audioGroup ||
      audioGroup.audioGroupId !== question.audioGroupId ||
      !Number.isInteger(audioGroup.version) ||
      audioGroup.version < 1 ||
      !isNonEmptyString(audioGroup.audioFile) ||
      !isNonEmptyString(audioGroup.transcript) ||
      !Array.isArray(audioGroup.questionIds) ||
      !audioGroup.questionIds.includes(question.id)
    ) {
      throw new QuestionSnapshotError(
        `Question ${question.id} has no resolvable audio group for its snapshot.`,
        { code: 'missing-audio-reference' },
      );
    }
    const licensingErrors = [];
    validateLicensing(
      audioGroup.licensing,
      `Audio group ${audioGroup.audioGroupId}`,
      licensingErrors,
    );
    if (licensingErrors.length > 0) {
      throw new QuestionSnapshotError(
        `Audio group ${audioGroup.audioGroupId} has invalid licensing metadata: ${licensingErrors.join('; ')}.`,
        { code: 'invalid-shared-content' },
      );
    }
    content.sharedContent.audioGroup = cloneContent(audioGroup);
  } else if (question.category === 'reading') {
    const passage = questionContentService.getPassageForQuestion(question.id);
    if (
      !passage ||
      passage.passageId !== question.passageId ||
      !Number.isInteger(passage.version) ||
      passage.version < 1 ||
      !isNonEmptyString(passage.content) ||
      !Array.isArray(passage.questionIds) ||
      !passage.questionIds.includes(question.id)
    ) {
      throw new QuestionSnapshotError(
        `Question ${question.id} has no resolvable passage for its snapshot.`,
        { code: 'missing-passage-reference' },
      );
    }
    const licensingErrors = [];
    validateLicensing(passage.licensing, `Passage ${passage.passageId}`, licensingErrors);
    if (licensingErrors.length > 0) {
      throw new QuestionSnapshotError(
        `Passage ${passage.passageId} has invalid licensing metadata: ${licensingErrors.join('; ')}.`,
        { code: 'invalid-shared-content' },
      );
    }
    content.sharedContent.passage = cloneContent(passage);
  }

  return content;
}

export function createQuestionSnapshotService({
  questionContentService = questionService,
  attempts = attemptRepository,
  snapshots = snapshotRepository,
  now = () => new Date().toISOString(),
  createSnapshotId = () => {
    if (typeof globalThis.crypto?.randomUUID !== 'function') {
      throw new QuestionSnapshotError('Secure random IDs are unavailable for question snapshots.', {
        code: 'id-generation-unavailable',
      });
    }
    return `SNP-${globalThis.crypto.randomUUID()}`;
  },
} = {}) {
  if (
    !questionContentService ||
    typeof questionContentService.getQuestionById !== 'function' ||
    typeof questionContentService.getAudioGroupForQuestion !== 'function' ||
    typeof questionContentService.getPassageForQuestion !== 'function'
  ) {
    throw new QuestionSnapshotError('A complete approved question content service is required.', {
      code: 'invalid-service',
    });
  }
  if (
    !attempts ||
    typeof attempts.getById !== 'function' ||
    !snapshots ||
    typeof snapshots.createMany !== 'function' ||
    typeof snapshots.getByAttemptId !== 'function'
  ) {
    throw new QuestionSnapshotError('Attempt and snapshot repositories are required.', {
      code: 'invalid-service',
    });
  }

  async function getAttempt(attemptId) {
    if (!isNonEmptyString(attemptId)) {
      throw new QuestionSnapshotError('A non-empty attemptId is required.', {
        code: 'invalid-attempt',
      });
    }
    const attempt = await attempts.getById(attemptId);
    if (!attempt) {
      throw new QuestionSnapshotError(`Attempt ${attemptId} does not exist.`, {
        code: 'attempt-not-found',
      });
    }
    if (!Array.isArray(attempt.questionIds) || attempt.questionIds.length === 0) {
      throw new QuestionSnapshotError(`Attempt ${attemptId} has no ordered question IDs.`, {
        code: 'invalid-attempt',
      });
    }
    if (
      attempt.questionIds.some((questionId) => !isNonEmptyString(questionId)) ||
      new Set(attempt.questionIds).size !== attempt.questionIds.length
    ) {
      throw new QuestionSnapshotError(
        `Attempt ${attemptId} has invalid or duplicate question IDs.`,
        {
          code: 'invalid-attempt',
        },
      );
    }
    return attempt;
  }

  return Object.freeze({
    async createForAttempt(attemptId) {
      const attempt = await getAttempt(attemptId);
      if (attempt.status !== 'in-progress') {
        throw new QuestionSnapshotError(
          `Snapshots can only be created while attempt ${attemptId} is in progress.`,
          { code: 'immutable-attempt' },
        );
      }

      const capturedAt = now();
      if (!isNonEmptyString(capturedAt) || Number.isNaN(Date.parse(capturedAt))) {
        throw new QuestionSnapshotError('Snapshot creation time must be a valid timestamp.', {
          code: 'invalid-timestamp',
        });
      }

      const snapshotRecords = attempt.questionIds.map((questionId) => {
        const question = questionContentService.getQuestionById(questionId);
        if (!question) {
          throw new QuestionSnapshotError(
            `Question ${questionId} is not available as approved content for attempt ${attemptId}.`,
            { code: 'question-not-approved' },
          );
        }
        const validationErrors = validateQuestionContent(question, {
          location: `attempt ${attemptId}`,
        });
        if (question.id !== questionId || validationErrors.length > 0) {
          throw new QuestionSnapshotError(
            `Question ${questionId} is invalid for a historical snapshot: ${validationErrors.join('; ')}`,
            { code: 'invalid-question', cause: validationErrors },
          );
        }

        return {
          snapshotId: createSnapshotId(),
          attemptId,
          questionId,
          questionVersion: question.version,
          examSection: question.examSection,
          category: question.category,
          questionType: question.questionType,
          questionContent: getSnapshotContent(question, questionContentService),
          capturedAt,
          schemaVersion: 1,
        };
      });

      return snapshots.createMany(snapshotRecords);
    },
    async getByAttemptId(attemptId) {
      const attempt = await getAttempt(attemptId);
      const savedSnapshots = await snapshots.getByAttemptId(attemptId);
      if (savedSnapshots.length !== attempt.questionIds.length) {
        throw new QuestionSnapshotError(
          `Attempt ${attemptId} has ${savedSnapshots.length} of ${attempt.questionIds.length} required question snapshots.`,
          { code: 'incomplete-snapshots' },
        );
      }

      const snapshotsByQuestionId = new Map(
        savedSnapshots.map((snapshot) => [snapshot.questionId, snapshot]),
      );
      return attempt.questionIds.map((questionId) => {
        const snapshot = snapshotsByQuestionId.get(questionId);
        if (!snapshot) {
          throw new QuestionSnapshotError(
            `Attempt ${attemptId} is missing the snapshot for question ${questionId}.`,
            { code: 'incomplete-snapshots' },
          );
        }
        return snapshot;
      });
    },
  });
}

export const questionSnapshotService = createQuestionSnapshotService();
