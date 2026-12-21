import {
  attemptRepository,
  responseRepository,
  resultsRepository,
  snapshotRepository,
} from '../database/index.js';
import { questionService } from './contentData.js';
import { createQuestionSnapshotService, QuestionSnapshotError } from './QuestionSnapshotService.js';
import { findWeaknessTopics, selectPracticeQuestions } from '../domain/PracticeEngine.js';

export class PracticeSessionError extends Error {
  constructor(message, { code = 'practice-session-error', cause } = {}) {
    super(message);
    this.name = 'PracticeSessionError';
    this.code = code;
    if (cause !== undefined) {
      this.cause = cause;
    }
  }
}

function createSecureId(prefix, description) {
  if (typeof globalThis.crypto?.randomUUID !== 'function') {
    throw new PracticeSessionError(`Secure random IDs are unavailable for ${description}.`, {
      code: 'id-generation-unavailable',
    });
  }
  return `${prefix}-${globalThis.crypto.randomUUID()}`;
}

function getAnswerIds(question) {
  if (question.questionType === 'error-identification') {
    return question.sentenceParts.map((part) => part.id);
  }
  return Object.keys(question.options);
}

export function createPracticeSessionService({
  questionContentService = questionService,
  attempts = attemptRepository,
  responses = responseRepository,
  results = resultsRepository,
  snapshots = snapshotRepository,
  now = () => new Date().toISOString(),
  createAttemptId = () => createSecureId('ATT', 'practice attempts'),
  createResponseId = () => createSecureId('RES', 'practice responses'),
  createSnapshotId,
} = {}) {
  const snapshotServiceOptions = {
    questionContentService,
    attempts,
    snapshots,
    now,
  };
  if (createSnapshotId) {
    snapshotServiceOptions.createSnapshotId = createSnapshotId;
  }
  const questionSnapshotService = createQuestionSnapshotService(snapshotServiceOptions);

  function getCurrentTime() {
    const timestamp = now();
    if (typeof timestamp !== 'string' || Number.isNaN(Date.parse(timestamp))) {
      throw new PracticeSessionError('Practice session time must be a valid timestamp.', {
        code: 'invalid-timestamp',
      });
    }
    return timestamp;
  }

  async function getActiveAttempt(attemptId) {
    const attempt = await attempts.getById(attemptId);
    if (!attempt || attempt.mode !== 'practice') {
      throw new PracticeSessionError(`Practice attempt ${attemptId} does not exist.`, {
        code: 'attempt-not-found',
      });
    }
    if (attempt.status !== 'in-progress') {
      throw new PracticeSessionError(
        `Practice attempt ${attemptId} is ${attempt.status} and cannot be resumed or changed.`,
        { code: 'immutable-attempt' },
      );
    }
    return attempt;
  }

  async function getSnapshotForQuestion(attemptId, questionId) {
    const snapshot = await snapshots.getByAttemptAndQuestion(attemptId, questionId);
    if (!snapshot) {
      throw new PracticeSessionError(
        `Practice attempt ${attemptId} has no snapshot for question ${questionId}.`,
        { code: 'missing-snapshot' },
      );
    }
    return snapshot;
  }

  async function saveResponse(attemptId, questionId, updates) {
    const attempt = await getActiveAttempt(attemptId);
    if (!attempt.questionIds.includes(questionId)) {
      throw new PracticeSessionError(
        `Question ${questionId} is not part of practice attempt ${attemptId}.`,
        { code: 'question-not-in-attempt' },
      );
    }
    const snapshot = await getSnapshotForQuestion(attemptId, questionId);
    const updatedAt = getCurrentTime();
    return responses.saveForAttempt({
      responseId: createResponseId(),
      attemptId,
      questionId,
      questionVersion: snapshot.questionVersion,
      updatedAt,
      updates,
    });
  }

  async function loadSession(attemptId) {
    const attempt = await getActiveAttempt(attemptId);
    const [savedSnapshots, savedResponses] = await Promise.all([
      questionSnapshotService.getByAttemptId(attemptId),
      responses.getByAttemptId(attemptId),
    ]);
    const responsesByQuestionId = new Map(
      savedResponses.map((response) => [response.questionId, response]),
    );
    return {
      attempt,
      questions: savedSnapshots.map((snapshot) => ({
        snapshot,
        response: responsesByQuestionId.get(snapshot.questionId) ?? null,
      })),
    };
  }

  async function loadWeaknessTopics() {
    const completedAttempts = (await attempts.getByMode('practice')).filter(
      (attempt) => attempt.status === 'completed',
    );
    const scoredAttempts = [];
    const allResponses = [];
    const allSnapshots = [];

    for (const attempt of completedAttempts) {
      const result = await results.getByAttemptId(attempt.attemptId);
      const isScored =
        result?.scoringStatus === 'scored' ||
        (result?.schemaVersion === 1 &&
          Number.isFinite(result.correctCount) &&
          Number.isFinite(result.accuracy));
      if (!isScored) {
        continue;
      }
      scoredAttempts.push(attempt);
      allResponses.push(...(await responses.getByAttemptId(attempt.attemptId)));
      allSnapshots.push(...(await questionSnapshotService.getByAttemptId(attempt.attemptId)));
    }

    return findWeaknessTopics({
      attempts: scoredAttempts,
      responses: allResponses,
      snapshots: allSnapshots,
    });
  }

  return Object.freeze({
    async startSession(configuration) {
      if (configuration?.mode === 'weakness-based') {
        const availableWeaknesses = await loadWeaknessTopics();
        if (
          !availableWeaknesses.some(
            (entry) =>
              entry.category === configuration.category && entry.topic === configuration.topic,
          )
        ) {
          throw new PracticeSessionError(
            'This topic is not available as a weakness-based recommendation from scored practice history.',
            { code: 'no-weakness-evidence' },
          );
        }
      }
      const selectedQuestions = selectPracticeQuestions(
        questionContentService.getAllQuestions(),
        configuration,
      );
      const startedAt = getCurrentTime();
      const examSections = new Set(selectedQuestions.map((question) => question.examSection));
      const attemptId = createAttemptId();
      const attempt = {
        attemptId,
        mode: 'practice',
        section: examSections.size === 1 ? [...examSections][0] : null,
        testSetId: null,
        status: 'in-progress',
        startedAt,
        completedAt: null,
        durationSeconds: 0,
        questionIds: selectedQuestions.map((question) => question.id),
        currentQuestionIndex: 0,
        currentSection: null,
        sections: [],
        configuration: {
          practiceMode: configuration.mode,
          categories:
            configuration.mode === 'custom'
              ? [...configuration.categories]
              : configuration.category === 'all'
                ? [...new Set(selectedQuestions.map((question) => question.category))]
                : [configuration.category],
          topic: configuration.topic ?? null,
          topics: configuration.topics ? [...configuration.topics] : [],
          difficulty: configuration.difficulty ?? null,
          questionCount: selectedQuestions.length,
          timeLimitSeconds: null,
        },
        createdAt: startedAt,
        updatedAt: startedAt,
        schemaVersion: 1,
      };

      await attempts.create(attempt);
      try {
        await questionSnapshotService.createForAttempt(attemptId);
      } catch (error) {
        try {
          await attempts.update(attemptId, {
            status: 'abandoned',
            completedAt: getCurrentTime(),
            updatedAt: getCurrentTime(),
          });
        } catch (cleanupError) {
          throw new PracticeSessionError(
            `Practice attempt ${attemptId} could not be snapshotted or safely closed.`,
            { code: 'snapshot-and-cleanup-failed', cause: cleanupError },
          );
        }
        throw new PracticeSessionError(
          `Practice attempt ${attemptId} could not be started because its question snapshots failed.`,
          {
            code: 'snapshot-creation-failed',
            cause:
              error instanceof QuestionSnapshotError
                ? error
                : new Error(error instanceof Error ? error.message : String(error)),
          },
        );
      }
      return attempt;
    },

    async getSession(attemptId) {
      return loadSession(attemptId);
    },

    async getResumableAttempts() {
      return attempts.getByModeAndStatus('practice', 'in-progress');
    },

    async getWeaknessTopics() {
      return loadWeaknessTopics();
    },

    async setAnswer(attemptId, questionId, answerId) {
      const snapshot = await getSnapshotForQuestion(attemptId, questionId);
      if (!getAnswerIds(snapshot.questionContent).includes(answerId)) {
        throw new PracticeSessionError(
          `Answer ${answerId} is not available for question ${questionId}.`,
          { code: 'invalid-answer' },
        );
      }
      return saveResponse(attemptId, questionId, {
        selectedAnswer: answerId,
        answeredAt: getCurrentTime(),
        isCorrect: null,
      });
    },

    async toggleFlag(attemptId, questionId) {
      const attempt = await getActiveAttempt(attemptId);
      if (!attempt.questionIds.includes(questionId)) {
        throw new PracticeSessionError(
          `Question ${questionId} is not part of practice attempt ${attemptId}.`,
          { code: 'question-not-in-attempt' },
        );
      }
      const existing = await responses.getByAttemptAndQuestion(attemptId, questionId);
      return saveResponse(attemptId, questionId, {
        isFlagged: !existing?.isFlagged,
      });
    },

    async goToQuestion(attemptId, questionIndex) {
      const attempt = await getActiveAttempt(attemptId);
      if (
        !Number.isInteger(questionIndex) ||
        questionIndex < 0 ||
        questionIndex >= attempt.questionIds.length
      ) {
        throw new PracticeSessionError('Question navigation index is outside this session.', {
          code: 'invalid-question-index',
        });
      }
      const updatedAt = getCurrentTime();
      await attempts.update(attemptId, { currentQuestionIndex: questionIndex, updatedAt });
      return loadSession(attemptId);
    },

    async completeAttempt(attemptId) {
      return results.completePracticeAttempt(attemptId);
    },
  });
}

export const practiceSessionService = createPracticeSessionService();
